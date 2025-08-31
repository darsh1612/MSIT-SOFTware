import { ProductionHeader } from "@/components/ProductionHeader";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useNavigate } from "react-router-dom";
import { BarChart3, Download, TrendingUp, AlertTriangle, Package } from "lucide-react";
import * as XLSX from 'xlsx';
import { useEffect, useState } from "react";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/hooks/useAuth";
import { productionLines, getProductsByLineId } from "@/data/productData";

const AdminPage = () => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [productionSummary, setProductionSummary] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>({});
  const [rawReceipts, setRawReceipts] = useState<any[]>([]);
  const [rawIssuances, setRawIssuances] = useState<any[]>([]);

  useEffect(() => {
    if (user) {
      fetchProductionData();
      fetchRawReceipts();
      fetchRawIssuances();
    }
  }, [user]);

  const fetchProductionData = async () => {
    // 1. Fetch all data from the three stages
    const { data: smtData, error: smtError } = await supabase.from('smt_entries').select('*');
    const { data: miData, error: miError } = await supabase.from('mi_entries').select('*');
    const { data: dispatchData, error: dispatchError } = await supabase.from('dispatch_entries').select('*');

    if (smtError || miError || dispatchError) {
      console.error("Error fetching data:", smtError || miError || dispatchError);
      return;
    }

    // 2. Process and link the data
    const summary = smtData.map(smt => {
      let miReceived = 0, miSent = 0, dispatchReceived = 0, finalQuantity = 0;

      if (smt.destination_stage === 'mi') {
        const mi = miData.find(m => m.smt_id === smt.smt_id);
        if (mi) {
          miReceived = mi.received_quantity || 0;
          miSent = mi.sent_quantity || 0;
          const dispatch = dispatchData.find(d => d.mi_id === mi.mi_id);
          if (dispatch) {
            dispatchReceived = dispatch.received_quantity || 0;
            finalQuantity = dispatch.final_quantity || 0;
          }
        }
      } else { // Direct to dispatch
        const dispatch = dispatchData.find(d => d.smt_id === smt.smt_id);
        if (dispatch) {
          dispatchReceived = dispatch.received_quantity || 0;
          finalQuantity = dispatch.final_quantity || 0;
        }
      }

      const line = productionLines.find(l => l.id === smt.line_id);
      const products = getProductsByLineId(smt.line_id);
      const product = products.find(p => p.id === smt.product_id);

      return {
        id: smt.smt_id,
        product: product?.name || 'Unknown Product',
        line: line?.name || 'Unknown Line',
        date: new Date(smt.entry_date).toLocaleDateString(),
        smtSent: smt.sent_quantity || 0,
        miReceived,
        miSent,
        dispatchReceived,
        finalQuantity,
      };
    });

    setProductionSummary(summary);

    // 3. Calculate analytics
    const totalProduction = summary.reduce((acc, item) => acc + item.smtSent, 0);
    const finalOutput = summary.reduce((acc, item) => acc + item.finalQuantity, 0);
    const totalLoss = totalProduction - finalOutput;
    const smtMiLoss = summary.reduce((acc, item) => acc + (item.smtSent - item.miReceived), 0);
    const miDispatchLoss = summary.reduce((acc, item) => acc + (item.miSent - item.dispatchReceived), 0);
    const dispatchFinalLoss = summary.reduce((acc, item) => acc + (item.dispatchReceived - item.finalQuantity), 0);

    setAnalytics({
      totalProduction,
      finalOutput,
      totalLoss,
      lossRate: totalProduction > 0 ? ((totalLoss / totalProduction) * 100).toFixed(1) : 0,
      smtMiLoss,
      smtMiLossRate: totalProduction > 0 ? ((smtMiLoss / totalProduction) * 100).toFixed(1) : 0,
      miDispatchLoss,
      miDispatchLossRate: totalProduction > 0 ? ((miDispatchLoss / totalProduction) * 100).toFixed(1) : 0,
      dispatchFinalLoss,
      dispatchFinalLossRate: totalProduction > 0 ? ((dispatchFinalLoss / totalProduction) * 100).toFixed(1) : 0,
    });
  };

  const fetchRawReceipts = async () => {
    const { data, error } = await (supabase as any)
      .from('raw_material_receipts')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && data) {
      setRawReceipts(data);
    }
  };

  const fetchRawIssuances = async () => {
    const { data, error } = await (supabase as any)
      .from('raw_material_issuances')
      .select('*')
      .order('created_at', { ascending: false });
    if (!error && data) {
      setRawIssuances(data);
    }
  };

  const calculateLoss = (sent: number, received: number) => {
    return sent - received;
  };

  const calculateLossPercentage = (sent: number, received: number) => {
    return ((sent - received) / sent * 100).toFixed(1);
  };

    const handleExportReport = () => {
    const ws = XLSX.utils.json_to_sheet(productionSummary);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Production Report");
    XLSX.writeFile(wb, "production_report.xlsx");
  };

  return (
    <div className="min-h-screen bg-background">
      <ProductionHeader
        title="Admin Dashboard"
        subtitle="Comprehensive production tracking and reporting"
        variant="admin"
        onHome={() => navigate('/')}
      />

      <div className="container mx-auto px-4 py-6">
        <Tabs defaultValue="reports" className="max-w-6xl mx-auto">
          <TabsList className="grid w-full grid-cols-4">
            <TabsTrigger value="reports" className="flex items-center gap-2">
              <BarChart3 size={16} />
              Production Reports
            </TabsTrigger>
            <TabsTrigger value="analytics" className="flex items-center gap-2">
              <TrendingUp size={16} />
              Analytics
            </TabsTrigger>
            <TabsTrigger value="raw" className="flex items-center gap-2">
              <Package size={16} />
              Raw Materials
            </TabsTrigger>
            <TabsTrigger value="issuances" className="flex items-center gap-2">
              <Package size={16} />
              Material Issuances
            </TabsTrigger>
          </TabsList>

          {/* Reports Tab */}
          <TabsContent value="reports" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold">Production Tracking Report</h2>
              <Button onClick={handleExportReport} className="bg-admin hover:bg-admin/90 text-white">
                <Download size={16} className="mr-2" />
                Export Report
              </Button>
            </div>

            <div className="space-y-4">
              {productionSummary.map((item) => (
                <Card key={item.id} className="overflow-hidden">
                  <CardHeader className="bg-gradient-to-r from-admin/10 to-admin/5">
                    <CardTitle className="flex items-center justify-between">
                      <div>
                        <h3 className="text-lg">{item.product}</h3>
                        <p className="text-sm text-muted-foreground font-normal">{item.line}</p>
                      </div>
                      <span className="text-sm text-muted-foreground">{item.date}</span>
                    </CardTitle>
                  </CardHeader>
                  <CardContent className="p-6">
                    <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
                      {/* SMT */}
                      <div className="text-center p-3 bg-smt/10 rounded-lg">
                        <p className="text-sm font-medium text-smt">SMT Sent</p>
                        <p className="text-2xl font-bold">{item.smtSent}</p>
                      </div>

                      {/* MI Received */}
                      <div className="text-center p-3 bg-mi/10 rounded-lg">
                        <p className="text-sm font-medium text-mi">MI Received</p>
                        <p className="text-2xl font-bold">{item.miReceived}</p>
                        <p className="text-xs text-red-600">
                          -{calculateLoss(item.smtSent, item.miReceived)} 
                          ({calculateLossPercentage(item.smtSent, item.miReceived)}%)
                        </p>
                      </div>

                      {/* MI Sent */}
                      <div className="text-center p-3 bg-mi/10 rounded-lg">
                        <p className="text-sm font-medium text-mi">MI Sent</p>
                        <p className="text-2xl font-bold">{item.miSent}</p>
                      </div>

                      {/* Dispatch Received */}
                      <div className="text-center p-3 bg-dispatch/10 rounded-lg">
                        <p className="text-sm font-medium text-dispatch">Dispatch Received</p>
                        <p className="text-2xl font-bold">{item.dispatchReceived}</p>
                        <p className="text-xs text-red-600">
                          -{calculateLoss(item.miSent, item.dispatchReceived)} 
                          ({calculateLossPercentage(item.miSent, item.dispatchReceived)}%)
                        </p>
                      </div>

                      {/* Final */}
                      <div className="text-center p-3 bg-success/10 rounded-lg">
                        <p className="text-sm font-medium text-success">Final Output</p>
                        <p className="text-2xl font-bold">{item.finalQuantity}</p>
                        <p className="text-xs text-red-600">
                          -{calculateLoss(item.dispatchReceived, item.finalQuantity)} 
                          ({calculateLossPercentage(item.dispatchReceived, item.finalQuantity)}%)
                        </p>
                      </div>
                    </div>

                    {/* Overall Efficiency */}
                    <div className="mt-4 p-3 bg-muted/50 rounded-lg">
                      <div className="flex justify-between items-center">
                        <span className="font-medium">Overall Efficiency:</span>
                        <span className="text-lg font-bold">
                          {((item.finalQuantity / item.smtSent) * 100).toFixed(1)}%
                        </span>
                      </div>
                      <div className="text-sm text-muted-foreground mt-1">
                        Total Loss: {item.smtSent - item.finalQuantity} units
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          </TabsContent>

          {/* Analytics Tab */}
          <TabsContent value="analytics" className="space-y-6">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* Summary Cards */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Production</CardTitle>
                  <Package className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{analytics.totalProduction || 0}</div>
                  <p className="text-xs text-muted-foreground">units started</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Final Output</CardTitle>
                  <TrendingUp className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{analytics.finalOutput || 0}</div>
                  <p className="text-xs text-muted-foreground">units completed</p>
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total Loss</CardTitle>
                  <AlertTriangle className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">{analytics.totalLoss || 0}</div>
                  <p className="text-xs text-muted-foreground">{analytics.lossRate || 0}% loss rate</p>
                </CardContent>
              </Card>
            </div>

            {/* Stage Loss Analysis */}
            <Card>
              <CardHeader>
                <CardTitle>Stage-wise Loss Analysis</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex justify-between items-center p-3 bg-smt/10 rounded-lg">
                    <span className="font-medium">SMT → MI Loss</span>
                    <span className="font-bold">{analytics.smtMiLoss || 0} units ({analytics.smtMiLossRate || 0}%)</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-mi/10 rounded-lg">
                    <span className="font-medium">MI → Dispatch Loss</span>
                    <span className="font-bold">{analytics.miDispatchLoss || 0} units ({analytics.miDispatchLossRate || 0}%)</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-dispatch/10 rounded-lg">
                    <span className="font-medium">Dispatch → Final Loss</span>
                    <span className="font-bold">{analytics.dispatchFinalLoss || 0} units ({analytics.dispatchFinalLossRate || 0}%)</span>
                  </div>
                </div>
              </CardContent>
            </Card>
          </TabsContent>
          {/* Raw Materials Tab */}
          <TabsContent value="raw" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold">Raw Material Receipts</h2>
            </div>
            <div className="space-y-4">
              {rawReceipts.length === 0 ? (
                <div className="text-center text-muted-foreground py-12">
                  <p>No raw material receipts yet</p>
                </div>
              ) : (
                rawReceipts.map((r) => (
                  <Card key={r.id}>
                    <CardContent className="p-4 flex items-center justify-between">
                      <div>
                        <div className="font-semibold">{r.material_name}</div>
                        <div className="text-xs text-muted-foreground">
                          Stage: {r.stage.toUpperCase()} · Date: {new Date(r.entry_date).toLocaleDateString()}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold">{r.quantity}</div>
                        <div className="text-xs text-muted-foreground">By: {r.entered_by}</div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>
          {/* Raw Material Issuances Tab */}
          <TabsContent value="issuances" className="space-y-6">
            <div className="flex justify-between items-center">
              <h2 className="text-2xl font-bold">Raw Material Issuances</h2>
            </div>
            <div className="space-y-4">
              {rawIssuances.length === 0 ? (
                <div className="text-center text-muted-foreground py-12">
                  <p>No raw material issuances yet</p>
                </div>
              ) : (
                rawIssuances.map((r) => (
                  <Card key={r.id}>
                    <CardContent className="p-4 flex items-center justify-between">
                      <div>
                        <div className="font-semibold">{r.material_name}</div>
                        <div className="text-xs text-muted-foreground">
                          Issued to: {r.issued_to.toUpperCase()} · Date: {new Date(r.issue_date).toLocaleDateString()}
                        </div>
                      </div>
                      <div className="text-right">
                        <div className="text-lg font-bold">{r.quantity}</div>
                        <div className="text-xs text-muted-foreground">By: {r.issued_by}</div>
                      </div>
                    </CardContent>
                  </Card>
                ))
              )}
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </div>
  );
};

export default AdminPage;