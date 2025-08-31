import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { productionLines, getProductsByLineId } from "@/data/productData";
import { ProductionHeader } from "@/components/ProductionHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useNavigate } from "react-router-dom";
import { CheckCircle, Send, Package, AlertCircle, Truck } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const DispatchPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [pendingEntries, setPendingEntries] = useState<any[]>([]);
  const [inventory, setInventory] = useState<any[]>([]);
  const [receivedQuantities, setReceivedQuantities] = useState<{ [key: string]: string }>({});
  const [finalQuantities, setFinalQuantities] = useState<{ [key: string]: string }>({});

  useEffect(() => {
    if (user) {
      fetchPendingEntries();
      fetchInventory();
    }
  }, [user]);

  const fetchPendingEntries = async () => {
    // Fetch entries from MI sent to Dispatch
    const { data: miData, error: miError } = await supabase
      .from('mi_entries')
      .select('*')
      .not('sent_quantity', 'is', null);

    if (miError) {
      toast({ title: "Error fetching MI entries", description: miError.message, variant: "destructive" });
      return;
    }

    // Fetch entries from SMT sent directly to Dispatch
    const { data: smtData, error: smtError } = await supabase
      .from('smt_entries')
      .select('*')
      .eq('destination_stage', 'dispatch');

    if (smtError) {
      toast({ title: "Error fetching SMT entries for dispatch", description: smtError.message, variant: "destructive" });
      return;
    }

    // Get IDs of already processed entries
    const { data: dispatchData, error: dispatchError } = await supabase
      .from('dispatch_entries')
      .select('mi_id, smt_id');

    if (dispatchError) {
      toast({ title: "Error checking dispatch entries", description: dispatchError.message, variant: "destructive" });
      return;
    }

    const processedMiIds = dispatchData.map(e => e.mi_id).filter(id => id !== null);
    const processedSmtIds = dispatchData.map(e => e.smt_id).filter(id => id !== null);

    const pendingMi = miData.filter(item => !processedMiIds.includes(item.mi_id));
    const pendingSmt = smtData.filter(item => !processedSmtIds.includes(item.smt_id));

    const combinedPending = [
      ...pendingMi.map(item => ({ ...item, sourceType: 'mi' })),
      ...pendingSmt.map(item => ({ 
        ...item, 
        sourceType: 'smt', 
        mi_id: `smt-${item.smt_id}`,
        sent_quantity: item.sent_quantity // Explicitly map sent_quantity
      }))
    ];

    const enrichedData = combinedPending.map(entry => {
      const product = productionLines.flatMap(l => getProductsByLineId(l.id)).find(p => p.id === entry.product_id);
      return {
        ...entry,
        products: { name: product?.name || 'Unknown Product' },
      };
    });
    setPendingEntries(enrichedData);
  };

  const fetchInventory = async () => {
    const { data, error } = await supabase
      .from('dispatch_entries')
      .select('*')
      .gt('received_quantity', 0);

    if (error) {
      toast({ title: "Error fetching dispatch inventory", description: error.message, variant: "destructive" });
      return;
    }

    const enrichedData = data.map(entry => {
      const product = productionLines.flatMap(l => getProductsByLineId(l.id)).find(p => p.id === entry.product_id);
      return {
        ...entry,
        products: { name: product?.name || 'Unknown Product' },
      };
    });

    const finalInventory = enrichedData.filter(item => {
      const received = item.received_quantity || 0;
      const sent = item.final_quantity || 0;
      return received > sent;
    });
    setInventory(finalInventory);
  };

  const handleConfirmReceived = async (item: any) => {
    if (!user) return;
    const quantityStr = receivedQuantities[item.mi_id] || '0';
    const received = parseInt(quantityStr, 10);

    if (isNaN(received) || received <= 0) {
      toast({ title: "Invalid Quantity", description: "Please enter a valid received quantity.", variant: "destructive" });
      return;
    }

    if (received > item.sent_quantity) {
      toast({ title: "Invalid Quantity", description: `Received quantity cannot exceed the ${item.sent_quantity} units sent.`, variant: "destructive" });
      return;
    }

    const entryToInsert = {
      product_id: item.product_id,
      received_quantity: received,
      entry_date: new Date().toISOString(),
      entered_by: user.id,
      final_quantity: 0,
      mi_id: item.sourceType === 'mi' ? item.mi_id : null,
      smt_id: item.sourceType === 'smt' ? item.smt_id : null,
    };

    const { error } = await supabase.from('dispatch_entries').insert(entryToInsert);

    if (error) {
      toast({ title: "Error Confirming Receipt", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Receipt Confirmed", description: `Confirmed receipt of ${received} units.` });
      fetchPendingEntries();
      fetchInventory();
      setReceivedQuantities(prev => ({ ...prev, [item.mi_id]: '' }));
    }
  };

  const handleSendToAdmin = async (item: any) => {
    const quantityStr = finalQuantities[item.dispatch_id] || '0';
    const quantityToSend = parseInt(quantityStr, 10);
    const alreadySent = item.final_quantity || 0;
    const available = item.received_quantity - alreadySent;

    if (isNaN(quantityToSend) || quantityToSend <= 0) {
      toast({ title: "Invalid Quantity", description: "Please enter a valid quantity to send.", variant: "destructive" });
      return;
    }

    if (quantityToSend > available) {
      toast({ title: "Invalid Quantity", description: `Cannot send more than the available ${available} units.`, variant: "destructive" });
      return;
    }

    const newFinalQuantity = alreadySent + quantityToSend;

    const { error } = await supabase
      .from('dispatch_entries')
      .update({ final_quantity: newFinalQuantity })
      .eq('dispatch_id', item.dispatch_id);

    if (error) {
      toast({ title: "Error Sending to Admin", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Sent to Admin", description: `${quantityToSend} units sent to Admin.` });
      fetchInventory();
      setFinalQuantities(prev => ({ ...prev, [item.dispatch_id]: '' }));
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <ProductionHeader
        title="Dispatch Management"
        subtitle="Process final quantities and complete production tracking"
        variant="dispatch"
        onHome={() => navigate('/')}
      />

      <div className="container mx-auto px-4 py-6">
        <Tabs defaultValue="receive" className="max-w-4xl mx-auto">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="receive" className="flex items-center gap-2">
              <CheckCircle size={16} />
              Confirm Receipts
            </TabsTrigger>
            <TabsTrigger value="final" className="flex items-center gap-2">
              <Truck size={16} />
              Final Processing
            </TabsTrigger>
          </TabsList>

          {/* Receive from MI Tab */}
          <TabsContent value="receive" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-dispatch">
                  <Package size={24} />
                  Pending Receipts
                </CardTitle>
              </CardHeader>
              <CardContent>
                {pendingEntries.length > 0 ? (
                  <div className="space-y-4">
                    {pendingEntries.map((item) => (
                      <Card key={item.mi_id} className="border-dispatch/20">
                        <CardContent className="p-4">
                          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="flex-1">
                              <h4 className="font-semibold">{item.products.name}</h4>
                              <p className="text-sm mt-1">
                                <span className="font-medium">{item.sourceType === 'mi' ? 'MI' : 'SMT'} Sent:</span> {item.sent_quantity} units
                              </p>
                              <p className="text-sm text-muted-foreground">Date: {new Date(item.entry_date).toLocaleDateString()}</p>
                            </div>
                            <div className="flex items-center gap-4">
                              <div className="space-y-2">
                                <Label htmlFor={`received-${item.mi_id}`}>Received Qty</Label>
                                <Input
                                  id={`received-${item.mi_id}`}
                                  type="number"
                                  placeholder="Enter received"
                                  value={receivedQuantities[item.mi_id] || ''}
                                  onChange={(e) => setReceivedQuantities(prev => ({ ...prev, [item.mi_id]: e.target.value }))}
                                  max={item.sent_quantity}
                                  className="w-32"
                                />
                              </div>
                              <Button 
                                onClick={() => handleConfirmReceived(item)}
                                className="bg-dispatch hover:bg-dispatch/90 text-white"
                              >
                                <CheckCircle size={16} className="mr-2" />
                                Confirm
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="text-center text-muted-foreground py-8">
                    <AlertCircle size={48} className="mx-auto mb-4 opacity-50" />
                    <p>No pending receipts</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Final Processing Tab */}
          <TabsContent value="final" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-dispatch">
                  <Truck size={24} />
                  Final Processing & Send to Admin
                </CardTitle>
              </CardHeader>
              <CardContent>
                {inventory.length > 0 ? (
                  <div className="space-y-4">
                    {inventory.map((item) => {
                      const available = item.received_quantity - (item.final_quantity || 0);
                      return (
                        <Card key={item.dispatch_id} className="border-success/20">
                          <CardContent className="p-4">
                            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                              <div className="flex-1">
                                <h4 className="font-semibold">{item.products.name}</h4>
                                <p className="text-sm mt-1">
                                  <span className="font-medium">Available:</span> {available} / {item.received_quantity} units
                                </p>
                                <p className="text-sm text-muted-foreground">Date: {new Date(item.entry_date).toLocaleDateString()}</p>
                              </div>
                              <div className="flex items-center gap-4">
                                <div className="space-y-2">
                                  <Label htmlFor={`final-${item.dispatch_id}`}>Send Qty</Label>
                                  <Input
                                    id={`final-${item.dispatch_id}`}
                                    type="number"
                                    placeholder="Quantity"
                                    value={finalQuantities[item.dispatch_id] || ''}
                                    onChange={(e) => setFinalQuantities(prev => ({ ...prev, [item.dispatch_id]: e.target.value }))}
                                    max={available}
                                    className="w-32"
                                  />
                                </div>
                                <Button 
                                  onClick={() => handleSendToAdmin(item)}
                                  className="bg-success hover:bg-success/90 text-white"
                                >
                                  <Send size={16} className="mr-2" />
                                  Send to Admin
                                </Button>
                              </div>
                            </div>
                          </CardContent>
                        </Card>
                      );
                    })}
                  </div>
                ) : (
                  <div className="text-center text-muted-foreground py-8">
                    <Package size={48} className="mx-auto mb-4 opacity-50" />
                    <p>No items ready for final processing</p>
                    <p className="text-sm mt-2">Confirmed receipts will appear here</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default DispatchPage;