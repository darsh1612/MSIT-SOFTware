import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { ProductionHeader } from "@/components/ProductionHeader";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Package } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const MIRawMaterialPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [materialName, setMaterialName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  const handleSubmit = async () => {
    if (!user) {
      toast({ title: "Authentication Error", description: "You must be logged in.", variant: "destructive" });
      return;
    }
    if (!materialName.trim() || !quantity.trim()) {
      toast({ title: "Missing Information", description: "Enter material name and quantity.", variant: "destructive" });
      return;
    }
    const qty = Number(quantity);
    if (!Number.isFinite(qty) || qty <= 0) {
      toast({ title: "Invalid Quantity", description: "Enter a positive number.", variant: "destructive" });
      return;
    }

    const { error } = await supabase.from('raw_material_receipts').insert({
      stage: 'mi',
      material_name: materialName.trim(),
      quantity: qty,
      entry_date: date,
      entered_by: user.id,
      status: 'sent_to_admin'
    });

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Submitted", description: `Sent ${qty} ${materialName} to Admin.` });
      setMaterialName("");
      setQuantity("");
      setDate(new Date().toISOString().split('T')[0]);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <ProductionHeader
        title="MI Raw Material Receipt"
        subtitle="Record purchases from shops and send to Admin"
        variant="mi"
        onHome={() => navigate('/')}
      />
      <div className="container mx-auto px-4 py-6">
        <Card className="max-w-2xl mx-auto">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-mi">
              <Package size={24} />
              New Raw Material Receipt
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="material">Material Name</Label>
              <Input id="material" value={materialName} onChange={(e) => setMaterialName(e.target.value)} placeholder="e.g. Blue Meth" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="qty">Quantity</Label>
              <Input id="qty" type="number" min="1" value={quantity} onChange={(e) => setQuantity(e.target.value)} placeholder="e.g. 100" />
            </div>
            <div className="space-y-2">
              <Label htmlFor="date">Date</Label>
              <Input id="date" type="date" value={date} onChange={(e) => setDate(e.target.value)} />
            </div>
            <div className="flex gap-2">
              <Button className="bg-mi text-white" onClick={handleSubmit}>Send to Admin</Button>
              <Button variant="secondary" onClick={() => navigate('/mi')}>Back</Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default MIRawMaterialPage;


