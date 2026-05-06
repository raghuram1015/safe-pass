import React, { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base } from "@/api/Client";
import { MapContainer, TileLayer, Circle, Popup, useMapEvents } from "react-leaflet";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Plus, MapPin } from "lucide-react";
import "leaflet/dist/leaflet.css";

const zoneTypes = ["electrical", "chemical", "confined_space", "heavy_machinery", "fall_risk", "radiation", "excavation"];
const severities = ["low", "medium", "high", "critical"];

const severityColors = {
  low: "#22c55e",
  medium: "#eab308",
  high: "#f97316",
  critical: "#ef4444",
};

function ClickHandler({ onClick }) {
  useMapEvents({
    click(e) {
      onClick(e.latlng);
    },
  });
  return null;
}

export default function HazardMap() {
  const queryClient = useQueryClient();
  const [dialogOpen, setDialogOpen] = useState(false);
  const [clickedPos, setClickedPos] = useState(null);
  const [form, setForm] = useState({
    name: "",
    zone_type: "electrical",
    severity: "medium",
    radius_meters: 100,
    description: "",
    site_name: "Main Site",
  });

  const { data: zones = [] } = useQuery({
    queryKey: ["hazard-zones"],
    queryFn: () => base.entities.HazardZone.list(),
    initialData: [],
  });

  const createMutation = useMutation({
    mutationFn: (data) => base.entities.HazardZone.create(data),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["hazard-zones"] });
      setDialogOpen(false);
      setClickedPos(null);
      setForm({ name: "", zone_type: "electrical", severity: "medium", radius_meters: 100, description: "", site_name: "Main Site" });
    },
  });

  const handleMapClick = (latlng) => {
    setClickedPos(latlng);
    setDialogOpen(true);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!clickedPos) return;
    createMutation.mutate({
      ...form,
      latitude: clickedPos.lat,
      longitude: clickedPos.lng,
      radius_meters: Number(form.radius_meters),
      active: true,
    });
  };

  // Default center: NYC construction area
  const center = zones.length > 0
    ? [zones[0].latitude, zones[0].longitude]
    : [40.7128, -74.0060];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Hazard Map</h2>
          <p className="text-sm text-muted-foreground mt-1">
            Geofenced danger zones — click map to add a new zone
          </p>
        </div>
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-2 text-xs">
            {Object.entries(severityColors).map(([sev, color]) => (
              <span key={sev} className="flex items-center gap-1 capitalize">
                <span className="w-3 h-3 rounded-full" style={{ background: color }} />
                {sev}
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-xl overflow-hidden border border-border shadow-sm" style={{ height: "65vh" }}>
        <MapContainer center={center} zoom={13} style={{ height: "100%", width: "100%" }} className="z-0">
          <TileLayer
            attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          <ClickHandler onClick={handleMapClick} />
          {zones.filter(z => z.active !== false).map(zone => (
            <Circle
              key={zone.id}
              center={[zone.latitude, zone.longitude]}
              radius={zone.radius_meters || 100}
              pathOptions={{
                color: severityColors[zone.severity] || severityColors.medium,
                fillColor: severityColors[zone.severity] || severityColors.medium,
                fillOpacity: 0.2,
                weight: 2,
              }}
            >
              <Popup>
                <div className="font-sans text-sm space-y-1">
                  <p className="font-semibold">{zone.name}</p>
                  <p className="text-xs capitalize text-gray-600">{zone.zone_type?.replace(/_/g, " ")}</p>
                  <p className="text-xs capitalize">Severity: <strong>{zone.severity}</strong></p>
                  {zone.description && <p className="text-xs text-gray-500">{zone.description}</p>}
                </div>
              </Popup>
            </Circle>
          ))}
        </MapContainer>
      </div>

      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Hazard Zone</DialogTitle>
          </DialogHeader>
          <form onSubmit={handleSubmit} className="space-y-4 mt-2">
            {clickedPos && (
              <p className="text-xs text-muted-foreground flex items-center gap-1">
                <MapPin className="w-3 h-3" />
                {clickedPos.lat.toFixed(5)}, {clickedPos.lng.toFixed(5)}
              </p>
            )}
            <div className="space-y-1.5">
              <Label>Zone Name</Label>
              <Input value={form.name} onChange={e => setForm({ ...form, name: e.target.value })} required />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <Label>Type</Label>
                <Select value={form.zone_type} onValueChange={v => setForm({ ...form, zone_type: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {zoneTypes.map(t => <SelectItem key={t} value={t}>{t.replace(/_/g, " ")}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-1.5">
                <Label>Severity</Label>
                <Select value={form.severity} onValueChange={v => setForm({ ...form, severity: v })}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {severities.map(s => <SelectItem key={s} value={s}>{s}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-1.5">
              <Label>Radius (meters)</Label>
              <Input type="number" value={form.radius_meters} onChange={e => setForm({ ...form, radius_meters: e.target.value })} />
            </div>
            <div className="space-y-1.5">
              <Label>Description</Label>
              <Input value={form.description} onChange={e => setForm({ ...form, description: e.target.value })} />
            </div>
            <Button type="submit" className="w-full" disabled={createMutation.isPending}>
              {createMutation.isPending ? "Creating..." : "Create Zone"}
            </Button>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}