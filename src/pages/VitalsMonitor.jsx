import React, { useState, useEffect, useRef } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { base } from "@/api/Client";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Activity, Heart, Thermometer, AlertTriangle, Play, Pause } from "lucide-react";
import { LineChart, Line, XAxis, YAxis, ResponsiveContainer, ReferenceLine } from "recharts";
import { motion, AnimatePresence } from "framer-motion";

const HR_MIN = 50, HR_MAX = 120, TEMP_MIN = 35.5, TEMP_MAX = 38.5;
const HR_DANGER_LOW = 50, HR_DANGER_HIGH = 120;
const TEMP_DANGER_LOW = 35.5, TEMP_DANGER_HIGH = 38.5;

function generateVital(prev, min, max, variance) {
  const delta = (Math.random() - 0.5) * variance;
  return Math.max(min - 5, Math.min(max + 5, +(prev + delta).toFixed(1)));
}

export default function VitalsMonitor() {
  const queryClient = useQueryClient();
  const { data: workers = [] } = useQuery({
    queryKey: ["workers"],
    queryFn: () => base.entities.Worker.list(),
    initialData: [],
  });

  const [selectedWorker, setSelectedWorker] = useState(null);
  const [isStreaming, setIsStreaming] = useState(false);
  const [hrData, setHrData] = useState([]);
  const [tempData, setTempData] = useState([]);
  const [currentHR, setCurrentHR] = useState(75);
  const [currentTemp, setCurrentTemp] = useState(36.8);
  const [dangerAlert, setDangerAlert] = useState(null);
  const intervalRef = useRef(null);

  const alertMutation = useMutation({
    mutationFn: (data) => base.entities.SafetyAlert.create(data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["alerts"] }),
  });

  useEffect(() => {
    if (workers.length > 0 && !selectedWorker) {
      setSelectedWorker(workers[0].id);
    }
  }, [workers]);

  useEffect(() => {
    if (isStreaming) {
      intervalRef.current = setInterval(() => {
        const time = new Date().toLocaleTimeString("en-US", { hour12: false, hour: "2-digit", minute: "2-digit", second: "2-digit" });
        
        setCurrentHR(prev => {
          const newHR = generateVital(prev, 55, 110, 6);
          setHrData(d => [...d.slice(-30), { time, value: newHR }]);
          
          if (newHR > HR_DANGER_HIGH || newHR < HR_DANGER_LOW) {
            setDangerAlert({ type: "Heart Rate", value: newHR, unit: "bpm" });
            if (selectedWorker) {
              alertMutation.mutate({
                worker_id: selectedWorker,
                alert_type: "vital_danger",
                severity: "critical",
                message: `Heart rate ${newHR > HR_DANGER_HIGH ? "elevated" : "low"}: ${newHR} bpm`,
              });
            }
          }
          return newHR;
        });

        setCurrentTemp(prev => {
          const newTemp = generateVital(prev, 36.0, 38.0, 0.3);
          setTempData(d => [...d.slice(-30), { time, value: newTemp }]);
          
          if (newTemp > TEMP_DANGER_HIGH || newTemp < TEMP_DANGER_LOW) {
            setDangerAlert({ type: "Body Temp", value: newTemp, unit: "°C" });
            if (selectedWorker) {
              alertMutation.mutate({
                worker_id: selectedWorker,
                alert_type: "vital_danger",
                severity: newTemp > 39 ? "critical" : "danger",
                message: `Body temperature ${newTemp > TEMP_DANGER_HIGH ? "elevated" : "low"}: ${newTemp}°C`,
              });
            }
          }
          return newTemp;
        });
      }, 1500);
    }

    return () => clearInterval(intervalRef.current);
  }, [isStreaming, selectedWorker]);

  const toggleStream = () => {
    if (isStreaming) {
      clearInterval(intervalRef.current);
    }
    setIsStreaming(!isStreaming);
  };

  const hrDanger = currentHR > HR_DANGER_HIGH || currentHR < HR_DANGER_LOW;
  const tempDanger = currentTemp > TEMP_DANGER_HIGH || currentTemp < TEMP_DANGER_LOW;
  const worker = workers.find(w => w.id === selectedWorker);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Vitals Monitor</h2>
          <p className="text-sm text-muted-foreground mt-1">Simulated real-time biometric feed</p>
        </div>
        <div className="flex items-center gap-3">
          <Select value={selectedWorker || ""} onValueChange={setSelectedWorker}>
            <SelectTrigger className="w-52">
              <SelectValue placeholder="Select worker" />
            </SelectTrigger>
            <SelectContent>
              {workers.map(w => (
                <SelectItem key={w.id} value={w.id}>{w.full_name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Button onClick={toggleStream} variant={isStreaming ? "destructive" : "default"}>
            {isStreaming ? <><Pause className="w-4 h-4 mr-2" />Stop</> : <><Play className="w-4 h-4 mr-2" />Start</>}
          </Button>
        </div>
      </div>

      {/* Danger Alert Banner */}
      <AnimatePresence>
        {dangerAlert && isStreaming && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            className="bg-destructive/10 border border-destructive/30 rounded-xl p-4 flex items-center gap-3"
          >
            <div className="w-10 h-10 rounded-full bg-destructive/20 flex items-center justify-center animate-pulse">
              <AlertTriangle className="w-5 h-5 text-destructive" />
            </div>
            <div>
              <p className="text-sm font-semibold text-destructive">DANGER ALERT</p>
              <p className="text-xs text-destructive/80">
                {dangerAlert.type} threshold exceeded: {dangerAlert.value} {dangerAlert.unit}
                {worker && ` — ${worker.full_name}`}
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Live Readouts */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className={`transition-colors ${hrDanger && isStreaming ? "border-destructive/50 bg-destructive/5" : ""}`}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Heart className={`w-4 h-4 ${hrDanger && isStreaming ? "text-destructive animate-pulse" : "text-chart-4"}`} />
              Heart Rate
              {isStreaming && (
                <Badge variant="outline" className={`text-[10px] ml-auto ${hrDanger ? "border-destructive/30 text-destructive" : "border-accent/30 text-accent"}`}>
                  {hrDanger ? "DANGER" : "NORMAL"}
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className={`text-4xl font-mono font-bold mb-4 ${hrDanger && isStreaming ? "text-destructive" : "text-foreground"}`}>
              {currentHR.toFixed(0)} <span className="text-lg font-normal text-muted-foreground">bpm</span>
            </p>
            <ResponsiveContainer width="100%" height={120}>
              <LineChart data={hrData}>
                <XAxis dataKey="time" hide />
                <YAxis domain={[40, 140]} hide />
                <ReferenceLine y={HR_DANGER_HIGH} stroke="hsl(0,72%,51%)" strokeDasharray="3 3" />
                <ReferenceLine y={HR_DANGER_LOW} stroke="hsl(0,72%,51%)" strokeDasharray="3 3" />
                <Line type="monotone" dataKey="value" stroke={hrDanger ? "hsl(0,72%,51%)" : "hsl(152,60%,42%)"} strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>

        <Card className={`transition-colors ${tempDanger && isStreaming ? "border-destructive/50 bg-destructive/5" : ""}`}>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm flex items-center gap-2">
              <Thermometer className={`w-4 h-4 ${tempDanger && isStreaming ? "text-destructive animate-pulse" : "text-chart-3"}`} />
              Body Temperature
              {isStreaming && (
                <Badge variant="outline" className={`text-[10px] ml-auto ${tempDanger ? "border-destructive/30 text-destructive" : "border-accent/30 text-accent"}`}>
                  {tempDanger ? "DANGER" : "NORMAL"}
                </Badge>
              )}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className={`text-4xl font-mono font-bold mb-4 ${tempDanger && isStreaming ? "text-destructive" : "text-foreground"}`}>
              {currentTemp.toFixed(1)} <span className="text-lg font-normal text-muted-foreground">°C</span>
            </p>
            <ResponsiveContainer width="100%" height={120}>
              <LineChart data={tempData}>
                <XAxis dataKey="time" hide />
                <YAxis domain={[34, 40]} hide />
                <ReferenceLine y={TEMP_DANGER_HIGH} stroke="hsl(0,72%,51%)" strokeDasharray="3 3" />
                <ReferenceLine y={TEMP_DANGER_LOW} stroke="hsl(0,72%,51%)" strokeDasharray="3 3" />
                <Line type="monotone" dataKey="value" stroke={tempDanger ? "hsl(0,72%,51%)" : "hsl(38,92%,50%)"} strokeWidth={2} dot={false} />
              </LineChart>
            </ResponsiveContainer>
          </CardContent>
        </Card>
      </div>

      {!isStreaming && hrData.length === 0 && (
        <div className="text-center py-12 text-muted-foreground">
          <Activity className="w-12 h-12 mx-auto mb-3 opacity-30" />
          <p className="text-sm">Select a worker and press Start to begin monitoring</p>
        </div>
      )}
    </div>
  );
}