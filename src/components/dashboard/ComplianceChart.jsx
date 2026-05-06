import React from "react";
import { PieChart, Pie, Cell, ResponsiveContainer, Legend, Tooltip } from "recharts";

export default function ComplianceChart({ workers }) {
  const green = workers.filter(w => w.access_status === "green").length;
  const red = workers.filter(w => w.access_status === "red").length;
  const pending = workers.filter(w => w.access_status === "pending").length;

  const data = [
    { name: "Compliant", value: green, color: "hsl(152, 60%, 42%)" },
    { name: "Non-Compliant", value: red, color: "hsl(0, 72%, 51%)" },
    { name: "Pending", value: pending, color: "hsl(38, 92%, 50%)" },
  ].filter(d => d.value > 0);

  if (data.length === 0) {
    return (
      <div className="bg-card rounded-xl border border-border p-6">
        <h3 className="text-base font-semibold mb-4">Compliance Overview</h3>
        <div className="flex items-center justify-center h-48 text-muted-foreground text-sm">
          No worker data yet
        </div>
      </div>
    );
  }

  return (
    <div className="bg-card rounded-xl border border-border p-6">
      <h3 className="text-base font-semibold mb-4">Compliance Overview</h3>
      <ResponsiveContainer width="100%" height={220}>
        <PieChart>
          <Pie
            data={data}
            cx="50%"
            cy="50%"
            innerRadius={55}
            outerRadius={85}
            paddingAngle={4}
            dataKey="value"
          >
            {data.map((entry, index) => (
              <Cell key={index} fill={entry.color} stroke="none" />
            ))}
          </Pie>
          <Tooltip
            contentStyle={{
              background: "hsl(var(--card))",
              border: "1px solid hsl(var(--border))",
              borderRadius: "8px",
              fontSize: "12px",
            }}
          />
          <Legend
            wrapperStyle={{ fontSize: "12px" }}
            formatter={(value) => <span className="text-foreground">{value}</span>}
          />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}