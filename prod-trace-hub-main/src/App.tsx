import { Toaster } from "@/components/ui/toaster";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Routes, Route } from "react-router-dom";
import { AuthProvider } from "@/hooks/useAuth";
import HomePage from "./pages/HomePage";
import SMTPage from "./pages/SMTPage";
import MIPage from "./pages/MIPage";
import DispatchPage from "./pages/DispatchPage";
import AdminPage from "./pages/AdminPage";
import AuthPage from "./pages/AuthPage";
import NotFound from "./pages/NotFound";
import SMTRawMaterialPage from "./pages/SMTRawMaterialPage";
import MIRawMaterialPage from "./pages/MIRawMaterialPage";
import RawMaterialPage from "./pages/RawMaterialPage";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <TooltipProvider>
        <Toaster />
        <Sonner />
        <BrowserRouter>
          <Routes>
            <Route path="/" element={<HomePage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/smt" element={<SMTPage />} />
            <Route path="/smt/raw" element={<SMTRawMaterialPage />} />
            <Route path="/mi" element={<MIPage />} />
            <Route path="/mi/raw" element={<MIRawMaterialPage />} />
            <Route path="/raw" element={<RawMaterialPage />} />
            <Route path="/dispatch" element={<DispatchPage />} />
            <Route path="/admin" element={<AdminPage />} />
            {/* ADD ALL CUSTOM ROUTES ABOVE THE CATCH-ALL "*" ROUTE */}
            <Route path="*" element={<NotFound />} />
          </Routes>
        </BrowserRouter>
      </TooltipProvider>
    </AuthProvider>
  </QueryClientProvider>
);

export default App;
