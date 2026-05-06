import React from "react";
import { motion } from "framer-motion";
import { Users, ShieldCheck, ShieldAlert, AlertTriangle } from "lucide-react";

export default function StatsGrid({ workers, certifications, alerts }) {
  const compliantCount = workers.filter(w => w.access_status === "green").length;
  const nonCompliantCount = workers.filter(w => w.access_status === "red").length;
  const expiredCerts = certifications.filter(c => c.status === "expired").length;
  const activeAlerts = alerts.filter(a => !a.resolved).length;

  const stats = [
    {
      label: "Total Workers",
      value: workers.length,
      icon: Users,
      color: "bg-primary/10 text-primary",
      iconBg: "bg-primary/10",
    },
    {
      label: "Compliant",
      value: compliantCount,
      icon: ShieldCheck,
      color: "text-accent",
      iconBg: "bg-accent/10",
    },
    {
      label: "Non-Compliant",
      value: nonCompliantCount,
      icon: ShieldAlert,
      color: "text-destructive",
      iconBg: "bg-destructive/10",
    },
    {
      label: "Active Alerts",
      value: activeAlerts,
      icon: AlertTriangle,
      color: "text-chart-3",
      iconBg: "bg-chart-3/10",
    },
  ];

  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
      {stats.map((stat, idx) => (
        <motion.div
          key={stat.label}
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: idx * 0.08 }}
          className="bg-card rounded-xl border border-border p-5 flex items-center gap-4 shadow-sm hover:shadow-md transition-shadow"
        >
          <div className={`w-12 h-12 rounded-xl ${stat.iconBg} flex items-center justify-center shrink-0`}>
            <stat.icon className={`w-6 h-6 ${stat.color}`} />
          </div>
          <div>
            <p className="text-2xl font-bold text-foreground">{stat.value}</p>
            <p className="text-xs text-muted-foreground font-medium">{stat.label}</p>
          </div>
        </motion.div>
      ))}
    </div>
  );
}