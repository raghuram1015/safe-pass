import React from "react";
import { Bell, Search, LogOut } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { base } from "@/api/Client";
import { Badge } from "@/components/ui/badge";
import { useAuth } from "@/lib/AuthContext";

export default function TopBar() {
  const { logout, user } = useAuth();
  const { data: alerts = [] } = useQuery({
    queryKey: ["unresolved-alerts"],
    queryFn: () => base.entities.SafetyAlert.filter({ resolved: false }, "-created_date", 50),
    initialData: [],
  });

  const criticalCount = alerts.filter(a => a.severity === "critical" || a.severity === "danger").length;

  return (
    <header className="h-16 border-b border-border bg-card/80 backdrop-blur-md flex items-center justify-between px-6 sticky top-0 z-30">
      <div className="flex items-center gap-3 flex-1">
        <div className="relative max-w-md w-full">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <input
            type="text"
            placeholder="Search workers, zones, alerts..."
            className="w-full h-9 pl-9 pr-4 rounded-lg bg-muted/50 border border-border text-sm placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring focus:bg-background transition-all"
          />
        </div>
      </div>
      <div className="flex items-center gap-4">
        <div className="relative">
          <Bell className="w-5 h-5 text-muted-foreground" />
          {criticalCount > 0 && (
            <span className="absolute -top-1.5 -right-1.5 w-4 h-4 rounded-full bg-destructive text-destructive-foreground text-[10px] font-bold flex items-center justify-center">
              {criticalCount}
            </span>
          )}
        </div>
        <div className="h-8 w-8 rounded-full bg-primary/10 flex items-center justify-center">
          <span className="text-xs font-semibold text-primary">
            {user?.full_name?.split(" ").map(n => n[0]).join("").slice(0, 2) || "AD"}
          </span>
        </div>
        <button
          onClick={() => logout()}
          className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-destructive transition-colors"
          title="Sign Out"
        >
          <LogOut className="w-4 h-4" />
          <span className="hidden sm:inline">Sign Out</span>
        </button>
      </div>
    </header>
  );
}