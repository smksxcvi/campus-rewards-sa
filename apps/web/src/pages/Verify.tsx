import { useEffect, useState } from "react";
import { useAuth, apiFetch } from "../lib/auth";

export default function Verify() {
  const { token } = useAuth();
  const [items, setItems] = useState<any[]>([]);
  const [msg, setMsg] = useState("");
  const load = () => apiFetch("/collections", token).then((d) => setItems(d.filter((x: any) => x.status === "submitted" || x.status === "pending_verification"))).catch((e) => setMsg(String(e)));
  useEffect(() => { load(); }, [token]);

  const verify = async (id: string, accepted: string, rejected: string) => {
    try { await apiFetch(`/collections/${id}/verify`, token, { method: "POST", body: JSON.stringify({ acceptedQuantity: accepted, rejectedQuantity: rejected }) }); setMsg("Verified"); load(); }
    catch (e: any) { setMsg(e.message); }
  };

  return (
    <div>
      <h1 style={{ color: "#18365D" }}>Verification queue</h1>
      {msg && <p style={{ fontSize: 13 }}>{msg}</p>}
      <div style={{ background: "white", borderRadius: 8, overflow: "hidden" }}>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead style={{ background: "#18365D", color: "white" }}><tr><th style={{ padding: 8 }}>ID</th><th style={{ padding: 8 }}>Status</th><th style={{ padding: 8 }}>Actions</th></tr></thead>
          <tbody>{items.map((it) => (
            <tr key={it.id} style={{ borderBottom: "1px solid #eee" }}>
              <td style={{ padding: 8, fontSize: 12 }}>{it.id.slice(0, 8)}</td>
              <td style={{ padding: 8 }}>{it.status}</td>
              <td style={{ padding: 8 }}>
                <button onClick={() => verify(it.id, "100", "0")} style={{ marginRight: 4, padding: "4px 8px", background: "#23966B", color: "white", border: "none", borderRadius: 4, cursor: "pointer" }}>Accept all</button>
                <button onClick={() => verify(it.id, "0", "100")} style={{ padding: "4px 8px", background: "#c00", color: "white", border: "none", borderRadius: 4, cursor: "pointer" }}>Reject all</button>
              </td>
            </tr>
          ))}</tbody>
        </table>
      </div>
    </div>
  );
}
