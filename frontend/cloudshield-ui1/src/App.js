import { useEffect, useState } from "react";
import axios from "axios";
import {
  LineChart, Line, XAxis, YAxis,
  Tooltip, CartesianGrid, ResponsiveContainer
} from "recharts";
import "./App.css";

const API = "http://localhost:8000";

export default function App() {
  const [health, setHealth] = useState(null);
  const [status, setStatus] = useState(null);
  const [cpu, setCpu] = useState(null);
  const [summary, setSummary] = useState(null);
  const [lastUpdated, setLastUpdated] = useState("");
  const [loading, setLoading] = useState(true);

  const fetchAll = async () => {
    try {
      const [h, s, c, su] = await Promise.all([
        axios.get(`${API}/health`),
        axios.get(`${API}/instance/status`),
        axios.get(`${API}/metrics/cpu`),
        axios.get(`${API}/metrics/summary`)
      ]);
      setHealth(h.data);
      setStatus(s.data);
      setCpu(c.data);
      setSummary(su.data);
      setLastUpdated(new Date().toLocaleTimeString());
      setLoading(false);
    } catch (err) {
      console.error("API error:", err);
    }
  };

  useEffect(() => {
    fetchAll();
    const interval = setInterval(fetchAll, 30000);
    return () => clearInterval(interval);
  }, []);

  if (loading) return (
    <div style={{ display: "flex", justifyContent: "center",
      alignItems: "center", height: "100vh", color: "#38bdf8",
      fontSize: 20 }}>
      Loading CloudShield AI...
    </div>
  );

  return (
    <div className="dashboard">

      {/* Header */}
      <div className="header">
        <h1>☁️ CloudShield AI</h1>
        <p>AI-powered cloud infrastructure monitoring</p>
      </div>

      {/* Summary Cards */}
      <div className="cards">

        {/* Card 1: Server Status */}
        <div className="card">
          <h3>Server Status</h3>
          <div className={`value status-${status?.state === "running" ? "healthy" : "critical"}`}>
            {status?.state?.toUpperCase()}
          </div>
          <div className="label" style={{ color: "#94a3b8" }}>
            {status?.instance_type} • {status?.public_ip}
          </div>
        </div>

        {/* Card 2: Current CPU */}
        <div className="card">
          <h3>Current CPU</h3>
          <div className={`value status-${cpu?.status?.toLowerCase()}`}>
            {cpu?.current_cpu}%
          </div>
          <div className="label" style={{ color: "#94a3b8" }}>
            Status: {cpu?.status}
          </div>
        </div>

        {/* Card 3: Health Score */}
        <div className="card">
          <h3>Health Score</h3>
          <div className={`value status-${summary?.health?.toLowerCase()}`}>
            {summary?.health}
          </div>
          <div className="label" style={{ color: "#94a3b8" }}>
            Avg: {summary?.avg_cpu_1hr}% | Max: {summary?.max_cpu_1hr}%
          </div>
        </div>

      </div>

      {/* CPU Chart */}
      <div className="chart-card">
        <div style={{ display: "flex", alignItems: "center", marginBottom: 20 }}>
          <h2 style={{ margin: 0 }}>CPU Utilization — Last 1 Hour</h2>
          <button className="refresh-btn" onClick={fetchAll}>
            ↻ Refresh
          </button>
        </div>
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={cpu?.datapoints}>
            <CartesianGrid strokeDasharray="3 3" stroke="#334155" />
            <XAxis dataKey="time" stroke="#64748b" fontSize={12} />
            <YAxis stroke="#64748b" fontSize={12} domain={[0, 100]}
              tickFormatter={(v) => `${v}%`} />
            <Tooltip
              contentStyle={{ background: "#1e293b", border: "1px solid #334155",
                borderRadius: 8 }}
              labelStyle={{ color: "#94a3b8" }}
              formatter={(v) => [`${v}%`, "CPU"]}
            />
            <Line type="monotone" dataKey="cpu" stroke="#38bdf8"
              strokeWidth={2} dot={{ fill: "#38bdf8", r: 3 }} />
          </LineChart>
        </ResponsiveContainer>
        <div className="last-updated">Last updated: {lastUpdated}</div>
      </div>

      {/* Instance Details */}
      <div className="chart-card">
        <h2>Instance Details</h2>
        <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr",
          gap: 16, marginTop: 8 }}>
          {[
            ["Instance ID", status?.instance_id],
            ["Instance Type", status?.instance_type],
            ["Public IP", status?.public_ip],
            ["Launch Time", status?.launch_time],
            ["API Status", health?.status?.toUpperCase()],
            ["Version", health?.version]
          ].map(([label, value]) => (
            <div key={label} style={{ background: "#0f172a", padding: "12px 16px",
              borderRadius: 8 }}>
              <div style={{ fontSize: 12, color: "#64748b", marginBottom: 4 }}>
                {label}
              </div>
              <div style={{ fontSize: 14, color: "#e2e8f0" }}>{value}</div>
            </div>
          ))}
        </div>
      </div>

    </div>
  );
}
