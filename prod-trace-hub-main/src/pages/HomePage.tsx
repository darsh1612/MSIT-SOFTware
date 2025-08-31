import { StageButton } from "@/components/StageButton";
import { Button } from "@/components/ui/button";
import { Building2, Package, Truck, Settings, LogOut, Factory } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useAuth } from "@/hooks/useAuth";
import { useEffect } from "react";

const HomePage = () => {
  const navigate = useNavigate();
  const { user, profile, loading, signOut } = useAuth();

  useEffect(() => {
    if (!loading && !user) {
      navigate('/auth');
    }
  }, [user, loading, navigate]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex items-center justify-center">
        <div className="text-center">
          <Factory size={48} className="mx-auto mb-4 text-primary animate-pulse" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user || !profile) {
    return null;
  }

  const handleSignOut = async () => {
    await signOut();
    navigate('/auth');
  };

  // Filter available stages based on user role
  const getAvailableStages = () => {
    const allStages = [
      {
        title: "SMT Entry",
        description: "Record production quantities and send to MI stage",
        Icon: Building2,
        variant: "smt" as const,
        path: "/smt"
      },
      {
        title: "MI Entry",
        description: "Confirm received quantities and manage dispatch workflow",
        Icon: Package,
        variant: "mi" as const,
        path: "/mi"
      },
      {
        title: "Dispatch Entry",
        description: "Process final quantities and complete production tracking",
        Icon: Truck,
        variant: "dispatch" as const,
        path: "/dispatch"
      },
      {
        title: "Raw Material Management",
        description: "Issue raw materials to SMT and MI stages",
        Icon: Package,
        variant: "raw" as const,
        path: "/raw"
      },
      {
        title: "Admin Reports",
        description: "View comprehensive reports and manage system oversight",
        Icon: Settings,
        variant: "admin" as const,
        path: "/admin"
      }
    ];

    if (profile.role === 'admin') {
      return allStages;
    }

    return allStages.filter(stage => stage.variant === profile.role);
  };

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <div className="bg-gradient-to-r from-background to-muted border-b">
        <div className="container mx-auto px-4 py-6">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <Factory size={32} className="text-primary" />
              <div>
                <h1 className="text-3xl font-bold text-foreground">Production Tracking System</h1>
                <p className="text-muted-foreground">Manufacturing Process Management</p>
              </div>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <p className="text-sm font-medium text-foreground">{profile.full_name}</p>
                <p className="text-xs text-muted-foreground capitalize">{profile.role} Supervisor</p>
              </div>
              <Button 
                variant="outline" 
                size="sm" 
                onClick={handleSignOut}
                className="flex items-center gap-2"
              >
                <LogOut size={16} />
                Sign Out
              </Button>
            </div>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="container mx-auto px-4 py-8">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
          {getAvailableStages().map((stage) => (
            <StageButton
              key={stage.variant}
              title={stage.title}
              description={stage.description}
              Icon={stage.Icon}
              variant={stage.variant}
              onClick={() => navigate(stage.path)}
            />
          ))}
        </div>

        <div className="mt-12 text-center">
          <div className="bg-muted/50 rounded-lg p-6 max-w-2xl mx-auto">
            <h3 className="font-semibold text-lg mb-3">Production Flow</h3>
            <div className="flex items-center justify-center gap-4 text-sm font-medium">
              <span className="text-smt">SMT</span>
              <span className="text-muted-foreground">→</span>
              <span className="text-mi">MI</span>
              <span className="text-muted-foreground">→</span>
              <span className="text-dispatch">Dispatch</span>
              <span className="text-muted-foreground">→</span>
              <span className="text-admin">Admin</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default HomePage;