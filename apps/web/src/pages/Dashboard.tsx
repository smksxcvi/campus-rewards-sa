import { useEffect, useState } from "react";
import { useAuth, apiFetch } from "../lib/auth";

export default function Dashboard() {
  const { token } = useAuth();
  const [kpis, setKpis] = useState<any>(null);
  const [err, setErr] = useState("");
  useEffect(() => {
    const from = "2026-01-01"; const to = "2026-12-31";
    Promise.all([
      apiFetch(`/reports/m1?from=${from}T00:00:00Z&to=${to}T23:59:59Z`, token),
      apiFetch(`/reports/m2?from=${from}T00:00:00Z&to=${to}T23:59:59Z&checkpoint=collection`, token),
      apiFetch(`/reports/m3?from=${from}T00:00:00Z&to=${to}T23:59:59Z`, token),
      apiFetch(`/reports/m4?from=${from}T00:00:00Z&to=${to}T23:59:59Z`, token),
    ]).then(([m1, m2, m3, m4]) => setKpis({ m1, m2, m3, m4 })).catch((e) => setErr(String(e)));
  }, [token]);

  const card = (label: string, value: any, unit = "kg") => (
    <div style={{ background: "white", padding: 16, borderRadius: 8, minWidth: 160 }}>
      <div style={{ fontSize: 12, color: "#555" }}>{label}</div>
      <div style={{ fontSize: 24, fontWeight: 700, color: "#18365D", marginTop: 4 }}>{value ?? "—"} <span style={{ fontSize: 12, fontWeight: 400 }}>{unit}</span></div>
    </div>
  );

  return (
    <div>
      <h1 style={{ color: "#18365D" }}>Dashboard</h1>
      {err && <p style={{ color: "#c00" }}>{err}</p>}
      <div style={{ display: "flex", gap: 16, flexWrap: "wrap", marginTop: 16 }}>
        {card("Submitted (M1)", kpis?.m1?.value)}
        {card("Accepted, collection site (M2)", kpis?.m2?.value)}
        {card("Downstream-confirmed (M3)", kpis?.m3?.value)}
        {card("Rejected (M4)", kpis?.m4?.value)}
      </div>
      <p style={{ marginTop: 24, fontSize: 13, color: "#666" }}>Chain-of-custody quantities are never interchangeable. Missing downstream data renders as unknown, never zero.</p>
    </div>
  );
}
