import React from "react";
import { motion } from "framer-motion";
import { AlertTriangle, Heart, MapPin, ShieldX, Zap, Wrench } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { formatDistanceToNow } from "date-fns";

const alertIcons = {
  vital_danger: Heart,
  zone_breach: MapPin,
  cert_expired: ShieldX,
  emergency: AlertTriangle,
  equipment_failure: Wrench,
};

const severityStyles = {
  info: "bg-primary/10 text-primary border-primary/20",
  warning: "bg-chart-3/10 text-chart-3 border-chart-3/20",
  danger: "bg-destructive/10 text-destructive border-destructive/20",
  critical: "bg-destructive text-destructive-foreground border-destructive",
};

export default function RecentAlerts({ alerts, workers }) {
  const recentAlerts = alerts
    .filter(a => !a.resolved)
    .slice(0, 6);

  const getWorkerName = (workerId) => {
    const worker = workers.find(w => w.id === workerId);
    return worker?.full_name || "Unknown";
  };

  if (recentAlerts.length === 0) {
    return (
      <div className="bg-card rounded-xl border border-border p-6">
        <h3 className="text-base font-semibold mb-4">Active Alerts</h3>
        <div className="flex flex-col items-center justify-center py-8 text-muted-foreground">
          <ShieldX className="w-10 h-10 mb-2 opacity-30" />
          <p className="text-sm">No active alerts</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-card rounded-xl border border-border p-6">
      <h3 className="text-base font-semibold mb-4">Active Alerts</h3>
      <div className="space-y-3">
        {recentAlerts.map((alert, idx) => {
          const Icon = alertIcons[alert.alert_type] || AlertTriangle;
          return (
            <motion.div
              key={alert.id}
              initial={{ opacity: 0, x: -10 }}
              animate={{ opacity: 1, x: 0 }}
              transition={{ delay: idx * 0.05 }}
              className={`flex items-start gap-3 p-3 rounded-lg border ${severityStyles[alert.severity]}`}
            >
              <Icon className="w-4 h-4 mt-0.5 shrink-0" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{alert.message}</p>
                {alert.worker_id && (
                  <p className="text-xs opacity-70 mt-0.5">{getWorkerName(alert.worker_id)}</p>
                )}
              </div>
              <span className="text-[10px] opacity-60 whitespace-nowrap">
                {formatDistanceToNow(new Date(alert.created_date), { addSuffix: true })}
              </span>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}