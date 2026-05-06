import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base } from "@/api/Client";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Textarea } from "@/components/ui/textarea";
import { Plus, Upload, CheckCircle, XCircle, Clock, FileText, Search } from "lucide-react";
import { format, isPast } from "date-fns";
import { motion } from "framer-motion";

const certTypes = ["safety_training", "equipment_license", "health_clearance", "hazmat", "first_aid", "fire_safety", "working_at_height", "confined_space"];

const statusConfig = {
  valid: { style: "bg-accent/10 text-accent border-accent/20", icon: CheckCircle },
  expired: { style: "bg-destructive/10 text-destructive border-destructive/20", icon: XCircle },
  pending_review: { style: "bg-chart-3/10 text-chart-3 border-chart-3/20", icon: Clock },
  rejected: { style: "bg-destructive/10 text-destructive border-destructive/20", icon: XCircle },
};

export default function Compliance() {
  const queryClient = useQueryClient();
  const [tab, setTab] = useState("all");
  const [search, setSearch] = useState("");
  const [dialogOpen, setDialogOpen] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploading, setUploading] = useState(false);
  const [form, setForm] = useState({
    worker_id: "", cert_name: "", cert_type: "safety_training",
    issuing_authority: "", issue_date: "", expiry_date: "",
  });

  const { data: certifications = [] } = useQuery({
    queryKey: ["certifications"],
    queryFn: () => base.entities.Certification.list("-created_date"),
    initialData: [],
  });

  const { data: workers = [] } = useQuery({
    queryKey: ["workers"],
    queryFn: () => base.entities.Worker.list(),
    initialData: [],
  });

  const createMutation = useMutation({
    mutationFn: async (data) => {
      let file_url = "";
      if (selectedFile) {
        setUploading(true);
        const res = await base.integrations.Core.UploadFile({ file: selectedFile });
        file_url = res.file_url;
        setUploading(false);
      }
      return base.entities.Certification.create({
        ...data,
        file_url,
        status: "pending_review",
      });
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["certifications"] });
      setDialogOpen(false);
      setSelectedFile(null);
      setForm({ worker_id: "", cert_name: "", cert_type: "safety_training", issuing_authority: "", issue_date: "", expiry_date: "" });
    },
  });

  const verifyMutation = useMutation({
    mutationFn: ({ id, status, notes }) => base.entities.Certification.update(id, { status, verification_notes: notes }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["certifications"] }),
  });

  const getWorkerName = (id) => workers.find(w => w.id === id)?.full_name || "Unknown";

  const filtered = certifications.filter(c => {
    const matchTab = tab === "all" || c.status === tab;
    const matchSearch = c.cert_name?.toLowerCase().includes(search.toLowerCase()) ||
      getWorkerName(c.worker_id).toLowerCase().includes(search.toLowerCase());
    return matchTab && matchSearch;
  });

  // Auto-detect expired certs
  const processedCerts = filtered.map(c => {
    if (c.status !== "expired" && c.expiry_date && isPast(new Date(c.expiry_date))) {
      return { ...c, _autoExpired: true };
    }
    return c;
  });

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Compliance Manager</h2>
          <p className="text-sm text-muted-foreground mt-1">Upload, verify, and track safety certifications</p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button><Plus className="w-4 h-4 mr-2" />Upload Certification</Button>
          </DialogTrigger>
          <DialogContent className="max-w-lg">
            <DialogHeader>
              <DialogTitle>Upload Certification</DialogTitle>
            </DialogHeader>
            <form onSubmit={e => { e.preventDefault(); createMutation.mutate(form); }} className="space-y-4 mt-2">
              <div className="space-y-1.5">
                <Label>Worker</Label>
                <Select value={form.worker_id} onValueChange={v => setForm({ ...form, worker_id: v })}>
                  <SelectTrigger><SelectValue placeholder="Select worker" /></SelectTrigger>
                  <SelectContent>
                    {workers.map(w => <SelectItem key={w.id} value={w.id}>{w.full_name} ({w.employee_id})</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Certificate Name</Label>
                  <Input value={form.cert_name} onChange={e => setForm({ ...form, cert_name: e.target.value })} required />
                </div>
                <div className="space-y-1.5">
                  <Label>Type</Label>
                  <Select value={form.cert_type} onValueChange={v => setForm({ ...form, cert_type: v })}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      {certTypes.map(t => <SelectItem key={t} value={t}>{t.replace(/_/g, " ")}</SelectItem>)}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Issuing Authority</Label>
                <Input value={form.issuing_authority} onChange={e => setForm({ ...form, issuing_authority: e.target.value })} />
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <Label>Issue Date</Label>
                  <Input type="date" value={form.issue_date} onChange={e => setForm({ ...form, issue_date: e.target.value })} />
                </div>
                <div className="space-y-1.5">
                  <Label>Expiry Date</Label>
                  <Input type="date" value={form.expiry_date} onChange={e => setForm({ ...form, expiry_date: e.target.value })} required />
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Certificate File (PDF/Image)</Label>
                <Input type="file" accept=".pdf,.png,.jpg,.jpeg" onChange={e => setSelectedFile(e.target.files[0])} />
              </div>
              <Button type="submit" className="w-full" disabled={createMutation.isPending || uploading}>
                {uploading ? "Uploading..." : createMutation.isPending ? "Saving..." : "Upload Certificate"}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input placeholder="Search certifications..." value={search} onChange={e => setSearch(e.target.value)} className="pl-9" />
        </div>
        <Tabs value={tab} onValueChange={setTab}>
          <TabsList>
            <TabsTrigger value="all">All</TabsTrigger>
            <TabsTrigger value="pending_review">Pending</TabsTrigger>
            <TabsTrigger value="valid">Valid</TabsTrigger>
            <TabsTrigger value="expired">Expired</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      <div className="bg-card rounded-xl border border-border overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow className="bg-muted/50">
              <TableHead>Worker</TableHead>
              <TableHead>Certificate</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Expiry</TableHead>
              <TableHead>Status</TableHead>
              <TableHead>Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {processedCerts.map(cert => {
              const expired = cert._autoExpired;
              const sc = statusConfig[expired ? "expired" : cert.status] || statusConfig.pending_review;
              const Icon = sc.icon;
              return (
                <TableRow key={cert.id} className={expired ? "bg-destructive/5" : ""}>
                  <TableCell className="font-medium text-sm">{getWorkerName(cert.worker_id)}</TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      <FileText className="w-4 h-4 text-muted-foreground" />
                      <span className="text-sm">{cert.cert_name}</span>
                    </div>
                  </TableCell>
                  <TableCell className="text-xs capitalize text-muted-foreground">{cert.cert_type?.replace(/_/g, " ")}</TableCell>
                  <TableCell className={`text-sm ${expired ? "text-destructive font-medium" : ""}`}>
                    {cert.expiry_date ? format(new Date(cert.expiry_date), "MMM d, yyyy") : "—"}
                  </TableCell>
                  <TableCell>
                    <Badge variant="outline" className={`text-[10px] ${sc.style}`}>
                      <Icon className="w-3 h-3 mr-1" />
                      {expired ? "Expired" : cert.status?.replace(/_/g, " ")}
                    </Badge>
                  </TableCell>
                  <TableCell>
                    {(cert.status === "pending_review") && (
                      <div className="flex gap-1.5">
                        <Button size="sm" variant="ghost" className="h-7 text-xs text-accent hover:text-accent"
                          onClick={() => verifyMutation.mutate({ id: cert.id, status: "valid", notes: "Verified by admin" })}>
                          Approve
                        </Button>
                        <Button size="sm" variant="ghost" className="h-7 text-xs text-destructive hover:text-destructive"
                          onClick={() => verifyMutation.mutate({ id: cert.id, status: "rejected", notes: "Rejected" })}>
                          Reject
                        </Button>
                      </div>
                    )}
                    {cert.file_url && (
                      <a href={cert.file_url} target="_blank" rel="noopener noreferrer" className="text-xs text-primary hover:underline ml-2">
                        View
                      </a>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
        {processedCerts.length === 0 && (
          <div className="text-center py-12 text-muted-foreground text-sm">
            No certifications found
          </div>
        )}
      </div>
    </div>
  );
}