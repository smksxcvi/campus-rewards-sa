import { useEffect, useState } from "react";
import { useAuth, apiFetch } from "../lib/auth";

export default function Collections() {
  const { token } = useAuth();
  const [items, setItems] = useState<any[]>([]);
  const [orgs, setOrgs] = useState<any[]>([]);
  const [sites, setSites] = useState<any[]>([]);
  const [form, setForm] = useState({ orgId: "", siteId: "", materialVersionId: "", submittedQuantity: "10", unit: "kg", occurredAt: new Date().toISOString().slice(0, 16) });
  const [msg, setMsg] = useState("");

  const load = () => apiFetch("/collections", token).then(setItems).catch((e) => setMsg(String(e)));
  useEffect(() => { load(); apiFetch("/organisations", token).then(setOrgs); apiFetch("/sites", token).then(setSites); }, [token]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiFetch("/collections", token, { method: "POST", body: JSON.stringify({ ...form, measurementMethod: "manual", idempotencyKey: `web-${Date.now()}` }) });
      setMsg("Created"); load();
    } catch (ex: any) { setMsg(ex.message); }
  };

  return (
    <div>
      <h1 style={{ color: "#18365D" }}>Collections</h1>
      <form onSubmit={submit} style={{ background: "white", padding: 16, borderRadius: 8, marginBottom: 16, display: "grid", gridTemplateColumns: "1fr 1fr", gap: 8 }}>
        <select value={form.orgId} onChange={(e) => setForm({ ...form, orgId: e.target.value })} required style={{ padding: 8 }}>
          <option value="">Org</option>
          {orgs.map((o) => <option key={o.id} value={o.id}>{o.displayName}</option>)}
        </select>
        <select value={form.siteId} onChange={(e) => setForm({ ...form, siteId: e.target.value })} required style={{ padding: 8 }}>
          <option value="">Site</option>
          {sites.filter((s) => !form.orgId || s.orgId === form.orgId).map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
        </select>
        <input placeholder="Material version id" value={form.materialVersionId} onChange={(e) => setForm({ ...form, materialVersionId: e.target.value })} required style={{ padding: 8, gridColumn: "1 / -1" }} />
        <input type="number" value={form.submittedQuantity} onChange={(e) => setForm({ ...form, submittedQuantity: e.target.value })} style={{ padding: 8 }} />
        <input type="datetime-local" value={form.occurredAt} onChange={(e) => setForm({ ...form, occurredAt: e.target.value })} style={{ padding: 8 }} />
        <button type="submit" style={{ gridColumn: "1 / -1", padding: 10, background: "#23966B", color: "white", border: "none", borderRadius: 4, cursor: "pointer" }}>Submit collection</button>
      </form>
      {msg && <p style={{ fontSize: 13 }}>{msg}</p>}
      <div style={{ background: "white", borderRadius: 8, overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead style={{ background: "#18365D", color: "white" }}><tr><th style={{ padding: 8, textAlign: "left" }}>ID</th><th style={{ padding: 8, textAlign: "left" }}>Status</th><th style={{ padding: 8, textAlign: "left" }}>Occurred</th></tr></thead>
          <tbody>{items.map((it) => <tr key={it.id} style={{ borderBottom: "1px solid #eee" }}><td style={{ padding: 8, fontSize: 12 }}>{it.id.slice(0, 8)}</td><td style={{ padding: 8 }}>{it.status}</td><td style={{ padding: 8, fontSize: 12 }}>{it.occurredAt}</td></tr>)}</tbody>
        </table>
      </div>
    </div>
  );
}
