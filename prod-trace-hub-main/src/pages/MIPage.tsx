import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { ProductionHeader } from "@/components/ProductionHeader";
import { productionLines, getProductsByLineId } from "@/data/productData";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useNavigate } from "react-router-dom";
import { CheckCircle, Send, Package, AlertCircle } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const MIPage = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const { toast } = useToast();
  const [dispatchQuantities, setDispatchQuantities] = useState<{ [key: string]: string }>({});
  const [pendingEntries, setPendingEntries] = useState<any[]>([]);
  const [receivedQuantities, setReceivedQuantities] = useState<{ [key: string]: string }>({});
  const [inventory, setInventory] = useState<any[]>([]);

  const fetchPendingEntries = async () => {
    // 1. Get all smt_id's that have already been processed in mi_entries
    const { data: miData, error: miError } = await supabase
      .from('mi_entries')
      .select('smt_id');

    if (miError) {
      toast({ title: "Error checking for processed entries", description: miError.message, variant: "destructive" });
      return;
    }

    const processedSmtIds = miData.map(entry => entry.smt_id);

    // 2. Fetch smt_entries whose IDs are NOT in the processed list and are destined for MI
    let query = supabase
      .from('smt_entries')
      .select('*')
      .eq('destination_stage', 'mi');

    if (processedSmtIds.length > 0) {
      query = query.not('smt_id', 'in', `(${processedSmtIds.join(',')})`);
    }
    
    const { data, error } = await query.order('created_at', { ascending: true });

    if (error) {
      toast({ title: "Error fetching pending entries", description: error.message, variant: "destructive" });
    } else {
      const enrichedData = data.map(entry => {
        const line = productionLines.find(l => l.id === entry.line_id);
        const products = getProductsByLineId(entry.line_id);
        const product = products.find(p => p.id === entry.product_id);
        return {
          ...entry,
          production_lines: { name: line?.name || 'Unknown Line' },
          products: { name: product?.name || 'Unknown Product' },
        };
      });
      setPendingEntries(enrichedData);
    }
  };

  const fetchInventory = async () => {
    const { data, error } = await supabase
      .from('mi_entries')
      .select('*')
      .gt('received_quantity', 0)
      .order('created_at', { ascending: true });

    if (error) {
      toast({ title: "Error fetching inventory", description: error.message, variant: "destructive" });
    } else {
      const enrichedData = data.map(entry => {
        const product = productionLines.flatMap(l => getProductsByLineId(l.id)).find(p => p.id === entry.product_id);
        return {
          ...entry,
          products: { name: product?.name || 'Unknown Product' },
        };
      });
      const finalInventory = enrichedData.filter(item => {
        const received = item.received_quantity || 0;
        const sent = item.sent_quantity || 0;
        return received > sent;
      });
      setInventory(finalInventory);
    }
  };

  useEffect(() => {
    fetchPendingEntries();
    fetchInventory();
  }, []);

  const handleConfirmReceived = async (entry: any) => {
    const receivedQuantity = receivedQuantities[entry.smt_id] || '';
    if (!receivedQuantity) {
      toast({
        title: "Missing Information",
        description: "Please enter the received quantity.",
        variant: "destructive",
      });
      return;
    }

    const received = parseInt(receivedQuantity, 10);
    if (isNaN(received) || received <= 0) {
        toast({ title: "Invalid Quantity", description: "Please enter a valid positive number.", variant: "destructive" });
        return;
    }

    if (received > entry.sent_quantity) {
      toast({
        title: "Invalid Quantity",
        description: "Received quantity cannot exceed SMT sent quantity.",
        variant: "destructive",
      });
      return;
    }

    if (!user) {
        toast({ title: "Authentication Error", description: "You must be logged in.", variant: "destructive" });
        return;
    }

    const { error } = await supabase.from('mi_entries').insert({
      smt_id: entry.smt_id,
      product_id: entry.product_id,
      received_quantity: received,
      entry_date: new Date().toISOString().split('T')[0],
      entered_by: user.id,
    });

    if (error) {
      toast({ title: "Error confirming receipt", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Receipt Confirmed", description: `Confirmed receipt of ${received} units.` });
      setReceivedQuantities(prev => ({ ...prev, [entry.smt_id]: '' }));
      fetchPendingEntries(); // Refresh the list
      fetchInventory(); // Refresh inventory
    }
  };

  const handleSendToDispatch = async (item: any) => {
    const quantityStr = dispatchQuantities[item.mi_id] || '0';
    const quantityToDispatch = parseInt(quantityStr, 10);
    const alreadySent = item.sent_quantity || 0;
    const available = item.received_quantity - alreadySent;

    if (isNaN(quantityToDispatch) || quantityToDispatch <= 0) {
      toast({ title: "Invalid Quantity", description: "Please enter a valid quantity to dispatch.", variant: "destructive" });
      return;
    }

    if (quantityToDispatch > available) {
      toast({ title: "Invalid Quantity", description: `Cannot dispatch more than the available ${available} units.`, variant: "destructive" });
      return;
    }

    const newSentQuantity = alreadySent + quantityToDispatch;

    const { error } = await supabase
      .from('mi_entries')
      .update({ sent_quantity: newSentQuantity })
      .eq('mi_id', item.mi_id);

    if (error) {
      toast({ title: "Error Sending to Dispatch", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Sent to Dispatch", description: `${quantityToDispatch} units of ${item.products.name} sent to dispatch.` });
      fetchInventory(); // Refresh inventory
      setDispatchQuantities(prev => ({ ...prev, [item.mi_id]: '' }));
    }
  };

  return (
    <>
    <div className="min-h-screen bg-background">
      <ProductionHeader
        title="MI Production Management"
        subtitle="Confirm received quantities and manage dispatch workflow"
        variant="mi"
        onHome={() => navigate('/')}
      />

      <div className="container mx-auto px-4 py-6">
        <Tabs defaultValue="receive" className="max-w-4xl mx-auto">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="receive" className="flex items-center gap-2">
              <CheckCircle size={16} />
              Confirm Receipts
            </TabsTrigger>
            <TabsTrigger value="send" className="flex items-center gap-2">
              <Send size={16} />
              Send to Dispatch
            </TabsTrigger>
          </TabsList>

          {/* Receive Confirmation Tab */}
          <TabsContent value="receive" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-mi">
                  <Package size={24} />
                  Pending Receipts from SMT
                </CardTitle>
              </CardHeader>
              <CardContent>
                {pendingEntries.length > 0 ? (
                  <div className="space-y-4">
                    {pendingEntries.map((item) => (
                      <Card key={item.smt_id} className="border-mi/20">
                        <CardContent className="p-4">
                          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="flex-1">
                              <h4 className="font-semibold">{item.products.name}</h4>
                              <p className="text-sm text-muted-foreground">{item.production_lines.name}</p>
                              <p className="text-sm mt-1">
                                <span className="font-medium">SMT Sent:</span> {item.sent_quantity} units
                              </p>
                              <p className="text-sm text-muted-foreground">Date: {new Date(item.entry_date).toLocaleDateString()}</p>
                            </div>
                            <div className="flex items-center gap-4">
                              <div className="space-y-2">
                                <Label htmlFor={`received-${item.smt_id}`}>Received Qty</Label>
                                <Input
                                  id={`received-${item.smt_id}`}
                                  type="number"
                                  placeholder="Enter received"
                                  value={receivedQuantities[item.smt_id] || ''}
                                  onChange={(e) => setReceivedQuantities(prev => ({ ...prev, [item.smt_id]: e.target.value }))}
                                  max={item.sent_quantity}
                                  className="w-32"
                                />
                              </div>
                              <Button 
                                onClick={() => handleConfirmReceived(item)}
                                className="bg-mi hover:bg-mi/90 text-white"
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
                    <p>No pending receipts from SMT</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Send to Dispatch Tab */}
          <TabsContent value="send" className="space-y-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-mi">
                  <Send size={24} />
                  Send to Dispatch
                </CardTitle>
              </CardHeader>
              <CardContent>
                {inventory.length > 0 ? (
                  <div className="space-y-4">
                    {inventory.map((item) => (
                      <Card key={item.mi_id} className="border-mi/20">
                        <CardContent className="p-4">
                          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                            <div className="flex-1">
                              <h4 className="font-semibold">{item.products.name}</h4>
                              <p className="text-sm text-muted-foreground">
                                Available: {item.received_quantity - (item.sent_quantity || 0)} / {item.received_quantity} units
                              </p>
                            </div>
                            <div className="flex items-center gap-4">
                              <Input
                                type="number"
                                placeholder="Quantity"
                                value={dispatchQuantities[item.mi_id] || ''}
                                onChange={(e) => setDispatchQuantities(prev => ({ ...prev, [item.mi_id]: e.target.value }))}
                                max={item.received_quantity - (item.sent_quantity || 0)}
                                className="w-32"
                              />
                              <Button onClick={() => handleSendToDispatch(item)} className="bg-mi hover:bg-mi/90 text-white">
                                <Send size={16} className="mr-2" />
                                Send
                              </Button>
                            </div>
                          </div>
                        </CardContent>
                      </Card>
                    ))}
                  </div>
                ) : (
                  <div className="text-center text-muted-foreground py-8">
                    <Package size={48} className="mx-auto mb-4 opacity-50" />
                    <p>No inventory to dispatch</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Available Inventory */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Available Inventory</CardTitle>
              </CardHeader>
              <CardContent>
                {inventory.length > 0 ? (
                  <ul className="space-y-4">
                    {inventory.map((item) => (
                      <li key={item.mi_id} className="flex justify-between items-center p-3 bg-muted rounded-lg">
                        <div className="flex-1">
                          <p className="font-semibold">{item.products.name}</p>
                          <p className="text-sm text-muted-foreground">Received on: {new Date(item.entry_date).toLocaleDateString()}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-lg">{item.received_quantity - (item.sent_quantity || 0)}</p>
                          <p className="text-xs text-muted-foreground">Available</p>
                        </div>
                        <div className="text-right ml-4">
                          <p className="font-bold text-lg text-muted-foreground">{item.received_quantity}</p>
                          <p className="text-xs text-muted-foreground">Received</p>
                        </div>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <div className="text-center text-muted-foreground py-8">
                    <Package size={48} className="mx-auto mb-4 opacity-50" />
                    <p>No inventory available</p>
                    <p className="text-sm mt-2">Confirmed receipts will appear here</p>
                  </div>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </div>
    <div className="container mx-auto px-4 pb-6">
      <div className="max-w-4xl mx-auto">
        <Button className="w-full bg-mi text-white" onClick={() => navigate('/mi/raw')}>
          Record Raw Material Purchase (Send to Admin)
        </Button>
      </div>
    </div>
    </>
  );
};

export default MIPage;