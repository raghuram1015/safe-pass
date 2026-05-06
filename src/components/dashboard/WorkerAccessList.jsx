import React from "react";
import { Link } from "react-router-dom";
import { motion } from "framer-motion";
import { Badge } from "@/components/ui/badge";
import { ChevronRight } from "lucide-react";

const statusBadge = {
  green: "bg-accent/10 text-accent border-accent/20",
  red: "bg-destructive/10 text-destructive border-destructive/20",
  pending: "bg-chart-3/10 text-chart-3 border-chart-3/20",
};

const statusLabel = {
  green: "Access Granted",
  red: "Access Denied",
  pending: "Pending Review",
};

export default function WorkerAccessList({ workers }) {
  const sorted = [...workers].sort((a, b) => {
    const order = { red: 0, pending: 1, green: 2 };
    return (order[a.access_status] || 2) - (order[b.access_status] || 2);
  });

  return (
    <div className="bg-card rounded-xl border border-border p-6">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-base font-semibold">Worker Access Status</h3>
        <Link to="/workers" className="text-xs text-primary font-medium hover:underline">
          View All
        </Link>
      </div>
      <div className="space-y-2">
        {sorted.slice(0, 8).map((worker, idx) => (
          <motion.div
            key={worker.id}
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: idx * 0.04 }}
            className="flex items-center justify-between p-3 rounded-lg hover:bg-muted/50 transition-colors group"
          >
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-xs font-semibold text-primary">
                {worker.full_name?.split(" ").map(n => n[0]).join("").slice(0, 2)}
              </div>
              <div>
                <p className="text-sm font-medium">{worker.full_name}</p>
                <p className="text-xs text-muted-foreground">{worker.role?.replace(/_/g, " ")}</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline" className={`text-[10px] ${statusBadge[worker.access_status] || statusBadge.pending}`}>
                {statusLabel[worker.access_status] || "Pending"}
              </Badge>
              <ChevronRight className="w-4 h-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition-opacity" />
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}