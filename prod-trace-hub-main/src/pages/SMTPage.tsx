import { useState, useEffect } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { ProductionHeader } from "@/components/ProductionHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useNavigate } from "react-router-dom";
import { productionLines, getProductsByLineId, addProduct } from "@/data/productData";
import { Send, Calendar, Package, ArrowRight } from "lucide-react";
import { Switch } from "@/components/ui/switch";
import { useToast } from "@/hooks/use-toast";

const SMTPage = () => {
    const navigate = useNavigate();
  const { user } = useAuth();
  const { toast } = useToast();
  const [selectedLine, setSelectedLine] = useState<string>("");
  const [selectedProduct, setSelectedProduct] = useState<string>("");
  const [quantity, setQuantity] = useState<string>("");
  const [date, setDate] = useState<string>(new Date().toISOString().split('T')[0]);
  const [destination, setDestination] = useState<'mi' | 'dispatch'>('mi');
  const [recentEntries, setRecentEntries] = useState<any[]>([]);
  const [newProductName, setNewProductName] = useState<string>("");

    const availableProducts = getProductsByLineId(selectedLine);

  const fetchRecentEntries = async () => {
    if (!user) return;

    const { data, error } = await supabase
      .from('smt_entries')
      .select('*')
      .eq('entered_by', user.id)
      .order('created_at', { ascending: false })
      .limit(5);

    if (error) {
      toast({ title: "Error fetching recent entries", description: error.message, variant: "destructive" });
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
      setRecentEntries(enrichedData);
    }
  };

  useEffect(() => {
    fetchRecentEntries();
  }, [user]);

  const handleAddProduct = () => {
    if (!selectedLine || !newProductName.trim()) {
      toast({ title: "Missing Information", description: "Select a line and enter product name.", variant: "destructive" });
      return;
    }
    const created = addProduct(selectedLine, newProductName.trim());
    if (created) {
      toast({ title: "Product Added", description: `${created.name} added under ${productionLines.find(l => l.id === selectedLine)?.name}.` });
      setNewProductName("");
    } else {
      toast({ title: "Unable to Add", description: "Selected production line not found.", variant: "destructive" });
    }
  };

    const handleSend = async () => {
    if (!selectedLine || !selectedProduct || !quantity || !date) {
      toast({
        title: "Missing Information",
        description: `Please fill in all fields before sending to ${destination.toUpperCase()}.`,
        variant: "destructive",
      });
      return;
    }

    if (!user) {
      toast({
        title: "Authentication Error",
        description: "You must be logged in to perform this action.",
        variant: "destructive",
      });
      return;
    }

    const { error } = await supabase.from('smt_entries').insert([
      {
        line_id: selectedLine,
        product_id: selectedProduct,
        sent_quantity: parseInt(quantity, 10),
        entry_date: date,
        entered_by: user.id,
        destination_stage: destination,
      },
    ]);

    if (error) {
      toast({
        title: `Error Sending to ${destination.toUpperCase()}`,
        description: error.message,
        variant: "destructive",
      });
    } else {
      toast({
        title: `Sent to ${destination.toUpperCase()}`,
        description: `${quantity} units of ${availableProducts.find(p => p.id === selectedProduct)?.name} sent to the ${destination.toUpperCase()} stage.`,
      });
      fetchRecentEntries(); // Refresh recent entries

      // Reset form
      setSelectedLine("");
      setSelectedProduct("");
      setQuantity("");
      setDate(new Date().toISOString().split('T')[0]);
    }
  };

  return (
    <div className="min-h-screen bg-background">
      <ProductionHeader
        title="SMT Production Entry"
        subtitle="Record production quantities and send to MI stage"
        variant="smt"
        onHome={() => navigate('/')}
      />

      <div className="container mx-auto px-4 py-6">
        <Card className="max-w-2xl mx-auto">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-smt">
              <Package size={24} />
              Production Entry Form
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Production Line Selection */}
            <div className="space-y-2">
              <Label htmlFor="production-line">Production Line</Label>
              <Select value={selectedLine} onValueChange={(value) => {
                setSelectedLine(value);
                setSelectedProduct(""); // Reset product when line changes
              }}>
                <SelectTrigger>
                  <SelectValue placeholder="Select a production line" />
                </SelectTrigger>
                <SelectContent>
                  {productionLines.map((line) => (
                    <SelectItem key={line.id} value={line.id}>
                      {line.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Product Selection */}
            <div className="space-y-2">
              <Label htmlFor="product">Product</Label>
              <Select 
                value={selectedProduct} 
                onValueChange={setSelectedProduct}
                disabled={!selectedLine}
              >
                <SelectTrigger>
                  <SelectValue placeholder={selectedLine ? "Select a product" : "First select a production line"} />
                </SelectTrigger>
                <SelectContent>
                  {availableProducts.map((product) => (
                    <SelectItem key={product.id} value={product.id}>
                      {product.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* Add Product Inline */}
            <div className="space-y-2">
              <Label htmlFor="new-product">Add Product (selected line)</Label>
              <div className="flex gap-2">
                <Input
                  id="new-product"
                  type="text"
                  placeholder="Enter new product name"
                  value={newProductName}
                  onChange={(e) => setNewProductName(e.target.value)}
                  disabled={!selectedLine}
                />
                <Button onClick={handleAddProduct} disabled={!selectedLine}>
                  Add
                </Button>
              </div>
            </div>

            {/* Quantity Input */}
            <div className="space-y-2">
              <Label htmlFor="quantity">Quantity</Label>
              <Input
                id="quantity"
                type="number"
                placeholder="Enter quantity"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                min="1"
              />
            </div>

            {/* Destination Switch */}
            <div className="space-y-2">
              <Label htmlFor="destination-switch" className="flex items-center justify-between">
                <span>Destination Stage</span>
                <div className="flex items-center gap-2 font-bold">
                  <span className={destination === 'mi' ? 'text-mi' : 'text-muted-foreground'}>MI</span>
                  <Switch
                    id="destination-switch"
                    checked={destination === 'dispatch'}
                    onCheckedChange={(checked) => setDestination(checked ? 'dispatch' : 'mi')}
                  />
                  <span className={destination === 'dispatch' ? 'text-dispatch' : 'text-muted-foreground'}>Dispatch</span>
                </div>
              </Label>
            </div>

            {/* Date Input */}
            <div className="space-y-2">
              <Label htmlFor="date" className="flex items-center gap-2">
                <Calendar size={16} />
                Production Date
              </Label>
              <Input
                id="date"
                type="date"
                value={date}
                onChange={(e) => setDate(e.target.value)}
              />
            </div>

            {/* Submit Button */}
            <Button 
              onClick={handleSend}
              className="w-full bg-smt hover:bg-smt/90 text-white transition-all duration-300"
              size="lg"
            >
              <Send size={20} className="mr-2" />
              Send to {destination === 'mi' ? 'MI' : 'Dispatch'} Stage
              <ArrowRight size={20} className="ml-2" />
            </Button>
          </CardContent>
        </Card>

        {/* Recent Entries Preview */}
        <Card className="max-w-2xl mx-auto mt-6">
          <CardHeader>
            <CardTitle className="text-lg">Recent SMT Entries</CardTitle>
          </CardHeader>
          <CardContent>
            {recentEntries.length > 0 ? (
              <ul className="space-y-4">
                {recentEntries.map((entry) => (
                  <li key={entry.id} className="flex justify-between items-center p-3 bg-muted rounded-lg">
                    <div>
                      <p className="font-semibold">{entry.products.name}</p>
                      <p className="text-sm text-muted-foreground">{entry.production_lines.name}</p>
                    </div>
                    <div className="text-right">
                      <p className="font-bold text-lg">{entry.sent_quantity}</p>
                      <p className="text-xs text-muted-foreground">{new Date(entry.entry_date).toLocaleDateString()}</p>
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <div className="text-center text-muted-foreground py-8">
                <Package size={48} className="mx-auto mb-4 opacity-50" />
                <p>No recent entries to display</p>
                <p className="text-sm mt-2">Your production entries will appear here</p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Raw Material Shortcut */}
        <div className="max-w-2xl mx-auto mt-6">
          <Button className="w-full bg-smt text-white" onClick={() => navigate('/smt/raw')}>
            Record Raw Material Purchase (Send to Admin)
          </Button>
        </div>
      </div>
    </div>
  );
};

export default SMTPage;