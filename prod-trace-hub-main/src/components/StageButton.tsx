import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface StageButtonProps {
  title: string;
  description: string;
  Icon: LucideIcon;
  variant: "smt" | "mi" | "dispatch" | "admin";
  onClick: () => void;
  className?: string;
}

const variantStyles = {
  smt: "bg-gradient-to-br from-smt to-smt/80 hover:from-smt/90 hover:to-smt/70",
  mi: "bg-gradient-to-br from-mi to-mi/80 hover:from-mi/90 hover:to-mi/70",
  dispatch: "bg-gradient-to-br from-dispatch to-dispatch/80 hover:from-dispatch/90 hover:to-dispatch/70",
  admin: "bg-gradient-to-br from-admin to-admin/80 hover:from-admin/90 hover:to-admin/70",
};

export const StageButton = ({ title, description, Icon, variant, onClick, className }: StageButtonProps) => {
  return (
    <Card className={cn("overflow-hidden transition-all duration-300 hover:scale-[1.02] hover:shadow-lg border-2", className)}>
      <CardContent className="p-0">
        <Button
          onClick={onClick}
          className={cn(
            "w-full h-full p-8 text-white border-0 rounded-lg flex flex-col items-center gap-4 min-h-[160px]",
            variantStyles[variant]
          )}
          variant="ghost"
        >
          <Icon size={48} className="text-white" />
          <div className="text-center">
            <h3 className="text-xl font-bold mb-2">{title}</h3>
            <p className="text-sm opacity-90 leading-relaxed">{description}</p>
          </div>
        </Button>
      </CardContent>
    </Card>
  );
};