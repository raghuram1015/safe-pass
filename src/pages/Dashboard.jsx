import React from "react";
import { useQuery } from "@tanstack/react-query";
import { base } from "@/api/Client";
import StatsGrid from "@/components/dashboard/StatsGrid";
import RecentAlerts from "@/components/dashboard/RecentAlerts";
import ComplianceChart from "@/components/dashboard/ComplianceChart";
import WorkerAccessList from "@/components/dashboard/WorkerAccessList";
import { Skeleton } from "@/components/ui/skeleton";

export default function Dashboard() {
  const { data: workers = [], isLoading: wLoading } = useQuery({
    queryKey: ["workers"],
    queryFn: () => base.entities.Worker.list("-created_date"),
    initialData: [],
  });

  const { data: certifications = [], isLoading: cLoading } = useQuery({
    queryKey: ["certifications"],
    queryFn: () => base.entities.Certification.list("-created_date"),
    initialData: [],
  });

  const { data: alerts = [], isLoading: aLoading } = useQuery({
    queryKey: ["alerts"],
    queryFn: () => base.entities.SafetyAlert.list("-created_date", 50),
    initialData: [],
  });

  const isLoading = wLoading || cLoading || aLoading;

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div>
          <Skeleton className="h-8 w-48 mb-2" />
          <Skeleton className="h-4 w-72" />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map(i => <Skeleton key={i} className="h-24 rounded-xl" />)}
        </div>
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <Skeleton className="h-80 rounded-xl lg:col-span-2" />
          <Skeleton className="h-80 rounded-xl" />
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Safety Dashboard</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Real-time overview of site safety, compliance, and worker status.
        </p>
      </div>

      <StatsGrid workers={workers} certifications={certifications} alerts={alerts} />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2">
          <WorkerAccessList workers={workers} />
        </div>
        <ComplianceChart workers={workers} />
      </div>

      <RecentAlerts alerts={alerts} workers={workers} />
    </div>
  );
}