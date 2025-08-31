import { Button } from "@/components/ui/button";
import { ArrowLeft, Home } from "lucide-react";

interface ProductionHeaderProps {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  onHome?: () => void;
  variant?: "smt" | "mi" | "dispatch" | "admin";
}

const variantStyles = {
  smt: "from-smt/10 to-smt/5 border-smt/20",
  mi: "from-mi/10 to-mi/5 border-mi/20",
  dispatch: "from-dispatch/10 to-dispatch/5 border-dispatch/20",
  admin: "from-admin/10 to-admin/5 border-admin/20",
};

export const ProductionHeader = ({ title, subtitle, onBack, onHome, variant = "smt" }: ProductionHeaderProps) => {
  return (
    <div className={`bg-gradient-to-r border-b p-4 ${variantStyles[variant]}`}>
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-3">
          {onBack && (
            <Button variant="ghost" size="icon" onClick={onBack} className="shrink-0">
              <ArrowLeft size={20} />
            </Button>
          )}
          {onHome && (
            <Button variant="ghost" size="icon" onClick={onHome} className="shrink-0">
              <Home size={20} />
            </Button>
          )}
        </div>
      </div>
      <div>
        <h1 className="text-2xl font-bold text-foreground">{title}</h1>
        {subtitle && <p className="text-muted-foreground mt-1">{subtitle}</p>}
      </div>
    </div>
  );
};