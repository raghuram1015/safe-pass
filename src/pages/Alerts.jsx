import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base } from "@/api/Client";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { AlertTriangle, Heart, MapPin, ShieldX, Wrench, CheckCircle, Clock } from "lucide-react";
import { formatDistanceToNow, format } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";

const alertIcons = {
  vital_danger: Heart,
  zone_breach: MapPin,
  cert_expired: ShieldX,
  emergency: AlertTriangle,
  equipment_failure: Wrench,
};

const severityStyles = {
  info: "border-primary/20 bg-primary/5",
  warning: "border-chart-3/20 bg-chart-3/5",
  danger: "border-destructive/20 bg-destructive/5",
  critical: "border-destructive/40 bg-destructive/10",
};

const severityBadge = {
  info: "bg-primary/10 text-primary",
  warning: "bg-chart-3/10 text-chart-3",
  danger: "bg-destructive/10 text-destructive",
  critical: "bg-destructive text-destructive-foreground",
};

export default function Alerts() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState("active");

  const { data: alerts = [] } = useQuery({
    queryKey: ["alerts"],
    queryFn: () => base.entities.SafetyAlert.list("-created_date", 100),
    initialData: [],
  });

  const { data: workers = [] } = useQuery({
    queryKey: ["workers"],
    queryFn: () => base.entities.Worker.list(),
    initialData: [],
  });

  const resolveMutation = useMutation({
    mutationFn: (id) => base.entities.SafetyAlert.update(id, {
      resolved: true,
      resolved_at: new Date().toISOString(),
    }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["alerts"] }),
  });

  const getWorkerName = (id) => workers.find(w => w.id === id)?.full_name || "—";

  const filtered = alerts.filter(a => {
    if (tab === "active") return !a.resolved;
    if (tab === "resolved") return a.resolved;
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Safety Alerts</h2>
          <p className="text-sm text-muted-foreground mt-1">
            {alerts.filter(a => !a.resolved).length} active alerts
          </p>
        </div>
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="active">Active</TabsTrigger>
            <TabsTrigger value="resolved">Resolved</TabsTrigger>
            <TabsTrigger value="all">All</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className="space-y-3">
        <AnimatePresence>
          {filtered.map((alert, idx) => {
            const Icon = alertIcons[alert.alert_type] || AlertTriangle;
            return (
              <motion.div
                key={alert.id}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, x: -20 }}
                transition={{ delay: idx * 0.03 }}
                className={`flex items-start gap-4 p-4 rounded-xl border ${severityStyles[alert.severity]} ${alert.resolved ? "opacity-60" : ""}`}
              >
                <div className="w-10 h-10 rounded-xl bg-card flex items-center justify-center shrink-0 border border-border">
                  <Icon className="w-5 h-5 text-muted-foreground" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap mb-1">
                    <Badge className={`text-[10px] ${severityBadge[alert.severity]}`}>
                      {alert.severity}
                    </Badge>
                    <span className="text-[10px] text-muted-foreground capitalize">{alert.alert_type?.replace(/_/g, " ")}</span>
                  </div>
                  <p className="text-sm font-medium">{alert.message}</p>
                  <div className="flex items-center gap-3 mt-1.5 text-xs text-muted-foreground">
                    {alert.worker_id && <span>{getWorkerName(alert.worker_id)}</span>}
                    <span>{formatDistanceToNow(new Date(alert.created_date), { addSuffix: true })}</span>
                    {alert.resolved && alert.resolved_at && (
                      <span className="flex items-center gap-1 text-accent">
                        <CheckCircle className="w-3 h-3" />
                        Resolved {format(new Date(alert.resolved_at), "MMM d, HH:mm")}
                      </span>
                    )}
                  </div>
                </div>
                {!alert.resolved && (
                  <Button
                    variant="outline"
                    size="sm"
                    className="shrink-0"
                    onClick={() => resolveMutation.mutate(alert.id)}
                    disabled={resolveMutation.isPending}
                  >
                    <CheckCircle className="w-3.5 h-3.5 mr-1.5" />
                    Resolve
                  </Button>
                )}
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-16 text-muted-foreground">
          <AlertTriangle className="w-12 h-12 mx-auto mb-3 opacity-20" />
          <p className="text-sm">No {tab === "active" ? "active" : tab === "resolved" ? "resolved" : ""} alerts</p>
        </div>
      )}
    </div>
  );
}