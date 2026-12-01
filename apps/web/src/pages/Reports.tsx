import { useEffect, useState } from "react";
import { useAuth, apiFetch } from "../lib/auth";

export default function Reports() {
  const { token } = useAuth();
  const [data, setData] = useState<any>({});
  const [err, setErr] = useState("");
  useEffect(() => {
    const from = "2026-01-01"; const to = "2026-12-31";
    const qs = `from=${from}T00:00:00Z&to=${to}T23:59:59Z`;
    Promise.all([
      apiFetch(`/reports/m1?${qs}`, token),
      apiFetch(`/reports/m2?${qs}&checkpoint=collection`, token),
      apiFetch(`/reports/m3?${qs}`, token),
      apiFetch(`/reports/m4?${qs}`, token),
      apiFetch(`/reports/m5?${qs}`, token),
      apiFetch(`/reports/m6?${qs}`, token),
      apiFetch(`/reports/m7?${qs}`, token),
    ]).then(([m1, m2, m3, m4, m5, m6, m7]) => setData({ m1, m2, m3, m4, m5, m6, m7 })).catch((e) => setErr(String(e)));
  }, [token]);

  const row = (m: any) => m ? `${m.value ?? m.variance ?? "—"} ${m.unit ?? ""}` : "—";

  return (
    <div>
      <h1 style={{ color: "#18365D" }}>Reports (M1–M7)</h1>
      {err && <p style={{ color: "#c00" }}>{err}</p>}
      <div style={{ background: "white", borderRadius: 8, overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead style={{ background: "#18365D", color: "white" }}><tr><th style={{ padding: 8, textAlign: "left" }}>Metric</th><th style={{ padding: 8, textAlign: "left" }}>Value</th><th style={{ padding: 8, textAlign: "left" }}>Notes</th></tr></thead>
          <tbody>
            <tr style={{ borderBottom: "1px solid #eee" }}><td style={{ padding: 8 }}>M1 Submitted (kg)</td><td style={{ padding: 8 }}>{row(data.m1)}</td><td style={{ padding: 8, fontSize: 12 }}>as submitted at collection site</td></tr>
            <tr style={{ borderBottom: "1px solid #eee" }}><td style={{ padding: 8 }}>M2 Accepted, collection site (kg)</td><td style={{ padding: 8 }}>{row(data.m2)}</td><td style={{ padding: 8, fontSize: 12 }}>checkpoint stated</td></tr>
            <tr style={{ borderBottom: "1px solid #eee" }}><td style={{ padding: 8 }}>M3 Downstream-confirmed (kg)</td><td style={{ padding: 8 }}>{row(data.m3)}</td><td style={{ padding: 8, fontSize: 12 }}>unknown ≠ 0; unknown transfers: {data.m3?.unknownTransfers ?? 0}</td></tr>
            <tr style={{ borderBottom: "1px solid #eee" }}><td style={{ padding: 8 }}>M4 Rejected/contaminated (kg)</td><td style={{ padding: 8 }}>{row(data.m4)}</td><td style={{ padding: 8, fontSize: 12 }}>never silently removed</td></tr>
            <tr style={{ borderBottom: "1px solid #eee" }}><td style={{ padding: 8 }}>M5 Variance (kg)</td><td style={{ padding: 8 }}>{data.m5?.variance ?? "—"} kg</td><td style={{ padding: 8, fontSize: 12 }}>declared {data.m5?.declared} − received {data.m5?.received}; open exceptions {data.m5?.openExceptions}</td></tr>
            <tr style={{ borderBottom: "1px solid #eee" }}><td style={{ padding: 8 }}>M6 Chain-of-custody completeness</td><td style={{ padding: 8 }}>{data.m6?.value === null ? "n/a" : (data.m6?.value * 100).toFixed(1) + "%"}</td><td style={{ padding: 8, fontSize: 12 }}>numerator {data.m6?.numerator} / denominator {data.m6?.denominator}</td></tr>
            <tr><td style={{ padding: 8 }}>M7 Material mix</td><td style={{ padding: 8 }} colSpan={2}>{(data.m7?.rows ?? []).map((r: any) => `${r.key}: ${r.value} kg`).join(", ") || "—"}</td></tr>
          </tbody>
        </table>
      </div>
      <p style={{ marginTop: 16, fontSize: 12, color: "#666" }}>CSV export: GET /reports/export?metric=m1&from=...&to=...</p>
    </div>
  );
}
