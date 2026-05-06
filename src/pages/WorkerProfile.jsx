import React, { useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { base } from "@/api/Client";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";
import { Link } from "react-router-dom";
import {
  ArrowLeft,
  ShieldCheck,
  ShieldAlert,
  Clock,
  Phone,
  Mail,
  MapPin,
  FileText,
  QrCode,
  AlertTriangle,
} from "lucide-react";
import { format, isPast } from "date-fns";

const statusConfig = {
  green: { bg: "bg-accent/10", text: "text-accent", border: "border-accent/30", label: "Access Granted", icon: ShieldCheck },
  red: { bg: "bg-destructive/10", text: "text-destructive", border: "border-destructive/30", label: "Access Denied", icon: ShieldAlert },
  pending: { bg: "bg-chart-3/10", text: "text-chart-3", border: "border-chart-3/30", label: "Pending Review", icon: Clock },
};

export default function WorkerProfile() {
  const urlParams = new URLSearchParams(window.location.search);
  const path = window.location.pathname;
  const workerId = path.split("/worker/")[1];

  const { data: workers = [] } = useQuery({
    queryKey: ["workers"],
    queryFn: () => base.entities.Worker.list(),
    initialData: [],
  });

  const worker = workers.find(w => w.id === workerId);

  const { data: certifications = [] } = useQuery({
    queryKey: ["certifications"],
    queryFn: () => base.entities.Certification.list(),
    initialData: [],
  });

  const workerCerts = certifications.filter(c => c.worker_id === workerId);

  if (!worker) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-8 w-48" />
        <Skeleton className="h-64 rounded-xl" />
      </div>
    );
  }

  const sc = statusConfig[worker.access_status] || statusConfig.pending;
  const StatusIcon = sc.icon;

  return (
    <div className="space-y-6 max-w-4xl">
      <Link to="/workers" className="inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground transition-colors">
        <ArrowLeft className="w-4 h-4" />
        Back to Workers
      </Link>

      {/* Profile Header */}
      <div className={`rounded-xl border ${sc.border} ${sc.bg} p-6`}>
        <div className="flex flex-col sm:flex-row items-start gap-5">
          <div className="w-20 h-20 rounded-2xl bg-card flex items-center justify-center text-2xl font-bold text-primary shadow-sm">
            {worker.full_name?.split(" ").map(n => n[0]).join("").slice(0, 2)}
          </div>
          <div className="flex-1">
            <div className="flex flex-wrap items-center gap-3 mb-1">
              <h2 className="text-2xl font-bold">{worker.full_name}</h2>
              <Badge className={`${sc.bg} ${sc.text} border ${sc.border}`}>
                <StatusIcon className="w-3.5 h-3.5 mr-1" />
                {sc.label}
              </Badge>
            </div>
            <p className="text-muted-foreground text-sm capitalize">{worker.role?.replace(/_/g, " ")} — {worker.department}</p>
            <div className="flex flex-wrap gap-4 mt-3 text-xs text-muted-foreground">
              <span className="flex items-center gap-1"><Mail className="w-3.5 h-3.5" />{worker.email || "—"}</span>
              <span className="flex items-center gap-1"><Phone className="w-3.5 h-3.5" />{worker.phone || "—"}</span>
              <span className="flex items-center gap-1"><MapPin className="w-3.5 h-3.5" />{worker.site_location || "—"}</span>
            </div>
          </div>
          <Link to={`/qr-scanner?worker=${worker.id}`}>
            <Button variant="outline" size="sm">
              <QrCode className="w-4 h-4 mr-2" />QR Code
            </Button>
          </Link>
        </div>
      </div>

      {/* Certifications */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <FileText className="w-4 h-4" />
            Certifications ({workerCerts.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {workerCerts.length === 0 ? (
            <p className="text-sm text-muted-foreground py-4 text-center">No certifications on file</p>
          ) : (
            <div className="space-y-3">
              {workerCerts.map(cert => {
                const expired = cert.expiry_date && isPast(new Date(cert.expiry_date));
                return (
                  <div key={cert.id} className={`flex items-center justify-between p-3 rounded-lg border ${expired ? "border-destructive/20 bg-destructive/5" : "border-border"}`}>
                    <div>
                      <p className="text-sm font-medium">{cert.cert_name}</p>
                      <p className="text-xs text-muted-foreground capitalize">{cert.cert_type?.replace(/_/g, " ")}</p>
                    </div>
                    <div className="flex items-center gap-3 text-xs">
                      {cert.expiry_date && (
                        <span className={expired ? "text-destructive font-medium" : "text-muted-foreground"}>
                          {expired ? "Expired" : "Expires"} {format(new Date(cert.expiry_date), "MMM d, yyyy")}
                        </span>
                      )}
                      <Badge variant="outline" className={
                        cert.status === "valid" ? "bg-accent/10 text-accent border-accent/20" :
                        cert.status === "expired" ? "bg-destructive/10 text-destructive border-destructive/20" :
                        cert.status === "rejected" ? "bg-destructive/10 text-destructive border-destructive/20" :
                        "bg-chart-3/10 text-chart-3 border-chart-3/20"
                      }>
                        {cert.status}
                      </Badge>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Emergency Contact */}
      {(worker.emergency_contact_name || worker.emergency_contact_phone) && (
        <Card>
          <CardHeader>
            <CardTitle className="text-base flex items-center gap-2">
              <AlertTriangle className="w-4 h-4" />
              Emergency Contact
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-sm font-medium">{worker.emergency_contact_name || "—"}</p>
            <p className="text-sm text-muted-foreground">{worker.emergency_contact_phone || "—"}</p>
          </CardContent>
        </Card>
      )}
    </div>
  );
}