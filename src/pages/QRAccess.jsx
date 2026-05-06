import React, { useState, useMemo } from "react";
import { useQuery } from "@tanstack/react-query";
import { base } from "@/api/Client";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { QrCode, Search, ShieldCheck, ShieldAlert, Clock, User, FileText, Calendar } from "lucide-react";
import { isPast, format } from "date-fns";
import { motion, AnimatePresence } from "framer-motion";

const statusConfig = {
  green: { bg: "bg-accent", text: "text-accent-foreground", label: "ACCESS GRANTED", icon: ShieldCheck },
  red: { bg: "bg-destructive", text: "text-destructive-foreground", label: "ACCESS DENIED", icon: ShieldAlert },
  pending: { bg: "bg-chart-3", text: "text-white", label: "PENDING REVIEW", icon: Clock },
};

export default function QRAccess() {
  const urlParams = new URLSearchParams(window.location.search);
  const preselected = urlParams.get("worker");

  const [selectedWorker, setSelectedWorker] = useState(preselected || "");
  const [scanInput, setScanInput] = useState("");
  const [scannedWorker, setScannedWorker] = useState(null);

  const { data: workers = [] } = useQuery({
    queryKey: ["workers"],
    queryFn: () => base.entities.Worker.list(),
    initialData: [],
  });

  const { data: certifications = [] } = useQuery({
    queryKey: ["certifications"],
    queryFn: () => base.entities.Certification.list(),
    initialData: [],
  });

  const worker = workers.find(w => w.id === selectedWorker) || scannedWorker;

  const workerCerts = useMemo(() => {
    if (!worker) return [];
    return certifications.filter(c => c.worker_id === worker.id);
  }, [worker, certifications]);

  const handleScan = () => {
    const found = workers.find(w => w.qr_code === scanInput || w.employee_id === scanInput);
    if (found) {
      setScannedWorker(found);
      setSelectedWorker(found.id);
    } else {
      setScannedWorker(null);
    }
    setScanInput("");
  };

  const sc = worker ? (statusConfig[worker.access_status] || statusConfig.pending) : null;

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">QR Access Check</h2>
        <p className="text-sm text-muted-foreground mt-1">
          Scan or enter a worker code to verify real-time compliance
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Scan / Select Panel */}
        <Card>
          <CardContent className="p-6 space-y-6">
            <div className="space-y-3">
              <h3 className="text-sm font-semibold">Simulate QR Scan</h3>
              <div className="flex gap-2">
                <Input
                  placeholder="Enter QR code or Employee ID..."
                  value={scanInput}
                  onChange={e => setScanInput(e.target.value)}
                  onKeyDown={e => e.key === "Enter" && handleScan()}
                  className="font-mono"
                />
                <Button onClick={handleScan}><Search className="w-4 h-4" /></Button>
              </div>
            </div>

            <div className="relative flex items-center gap-4 py-2">
              <div className="flex-1 h-px bg-border" />
              <span className="text-xs text-muted-foreground">or select worker</span>
              <div className="flex-1 h-px bg-border" />
            </div>

            <Select value={selectedWorker} onValueChange={v => { setSelectedWorker(v); setScannedWorker(null); }}>
              <SelectTrigger>
                <SelectValue placeholder="Select a worker..." />
              </SelectTrigger>
              <SelectContent>
                {workers.map(w => (
                  <SelectItem key={w.id} value={w.id}>{w.full_name} — {w.employee_id}</SelectItem>
                ))}
              </SelectContent>
            </Select>

            {/* QR Code Visual */}
            {worker && (
              <div className="flex flex-col items-center pt-4">
                <div className="w-48 h-48 bg-white border-2 border-border rounded-2xl p-4 flex items-center justify-center shadow-inner">
                  <div className="w-full h-full relative">
                    {/* Simulated QR pattern */}
                    <svg viewBox="0 0 100 100" className="w-full h-full">
                      {Array.from({ length: 10 }).map((_, row) =>
                        Array.from({ length: 10 }).map((_, col) => {
                          const hash = (worker.id || "").charCodeAt(((row * 10 + col) % (worker.id?.length || 1))) || 0;
                          const filled = (hash + row * col) % 3 !== 0;
                          // Corner squares
                          const isCorner = (row < 3 && col < 3) || (row < 3 && col > 6) || (row > 6 && col < 3);
                          return filled || isCorner ? (
                            <rect key={`${row}-${col}`} x={col * 10} y={row * 10} width="9" height="9" rx="1" fill="#1a1a2e" />
                          ) : null;
                        })
                      )}
                    </svg>
                  </div>
                </div>
                <p className="text-xs font-mono text-muted-foreground mt-3">
                  {worker.qr_code || `SP-${worker.employee_id}`}
                </p>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Result Panel */}
        <AnimatePresence mode="wait">
          {worker && sc ? (
            <motion.div
              key={worker.id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.95 }}
            >
              <Card className="overflow-hidden">
                <div className={`${sc.bg} ${sc.text} px-6 py-5 flex items-center gap-3`}>
                  <sc.icon className="w-8 h-8" />
                  <div>
                    <p className="text-xl font-bold">{sc.label}</p>
                    <p className="text-sm opacity-80">{worker.full_name}</p>
                  </div>
                </div>
                <CardContent className="p-6 space-y-4">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div className="flex items-center gap-2 text-muted-foreground">
                      <User className="w-4 h-4" />
                      <span>{worker.employee_id}</span>
                    </div>
                    <div className="flex items-center gap-2 text-muted-foreground capitalize">
                      <FileText className="w-4 h-4" />
                      <span>{worker.role?.replace(/_/g, " ")}</span>
                    </div>
                  </div>

                  <div>
                    <h4 className="text-xs font-semibold text-muted-foreground uppercase tracking-wider mb-2">Certifications</h4>
                    {workerCerts.length === 0 ? (
                      <p className="text-sm text-muted-foreground">No certifications on file</p>
                    ) : (
                      <div className="space-y-2">
                        {workerCerts.map(cert => {
                          const expired = cert.expiry_date && isPast(new Date(cert.expiry_date));
                          return (
                            <div key={cert.id} className={`flex items-center justify-between p-2.5 rounded-lg border text-sm ${expired ? "border-destructive/20 bg-destructive/5" : "border-border"}`}>
                              <span className="font-medium">{cert.cert_name}</span>
                              <div className="flex items-center gap-2">
                                <span className={`text-xs ${expired ? "text-destructive" : "text-muted-foreground"}`}>
                                  {cert.expiry_date && format(new Date(cert.expiry_date), "MMM yyyy")}
                                </span>
                                <Badge variant="outline" className={`text-[10px] ${
                                  expired || cert.status === "expired" ? "bg-destructive/10 text-destructive" :
                                  cert.status === "valid" ? "bg-accent/10 text-accent" :
                                  "bg-chart-3/10 text-chart-3"
                                }`}>
                                  {expired ? "Expired" : cert.status}
                                </Badge>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ) : (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              className="flex flex-col items-center justify-center h-full text-muted-foreground"
            >
              <QrCode className="w-16 h-16 mb-4 opacity-20" />
              <p className="text-sm">Scan or select a worker to view access status</p>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}