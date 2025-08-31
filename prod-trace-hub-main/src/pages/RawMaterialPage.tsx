import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { ProductionHeader } from "@/components/ProductionHeader";
import { Card, CardHeader, CardTitle, CardContent } from "@/components/ui/card";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Package, Send } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

const RawMaterialPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [materialName, setMaterialName] = useState("");
  const [quantity, setQuantity] = useState("");
  const [recipientStage, setRecipientStage] = useState<'smt' | 'mi'>('smt');
  const [date, setDate] = useState(new Date().toISOString().split('T')[0]);

  const handleIssue = async () => {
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

    const { error } = await supabase.from('raw_material_issuances').insert({
      material_name: materialName.trim(),
      quantity: qty,
      issued_to: recipientStage,
      issue_date: date,
      issued_by: user.id,
      status: 'issued'
    });

    if (error) {
      toast({ title: "Error", description: error.message, variant: "destructive" });
    } else {
      toast({ title: "Material Issued", description: `${qty} ${materialName} issued to ${recipientStage.toUpperCase()}.` });
      setMaterialName("");
      setQuantity("");
      setDate(new Date().toISOString().split('T')[0]);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <ProductionHeader
        title="Raw Material Management"
        subtitle="Issue raw materials to SMT and MI stages"
        variant="admin"
        onHome={() => navigate('/')}
      />
      <div className="container mx-auto px-4 py-6">
        <Card className="max-w-2xl mx-auto">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-admin">
              <Package size={24} />
              Issue Raw Material
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="material">Material Name</Label>
              <Input 
                id="material" 
                value={materialName} 
                onChange={(e) => setMaterialName(e.target.value)} 
                placeholder="e.g. Nails, Screws, Components" 
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="qty">Quantity</Label>
              <Input 
                id="qty" 
                type="number" 
                min="1" 
                value={quantity} 
                onChange={(e) => setQuantity(e.target.value)} 
                placeholder="e.g. 100" 
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="recipient">Issue To</Label>
              <Select value={recipientStage} onValueChange={(value: 'smt' | 'mi') => setRecipientStage(value)}>
                <SelectTrigger>
                  <SelectValue placeholder="Select recipient stage" />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="smt">SMT Stage</SelectItem>
                  <SelectItem value="mi">MI Stage</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="date">Issue Date</Label>
              <Input 
                id="date" 
                type="date" 
                value={date} 
                onChange={(e) => setDate(e.target.value)} 
              />
            </div>
            <div className="flex gap-2">
              <Button className="bg-admin text-white" onClick={handleIssue}>
                <Send size={16} className="mr-2" />
                Issue Material
              </Button>
              <Button variant="secondary" onClick={() => navigate('/')}>
                Back
              </Button>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
};

export default RawMaterialPage;
