import { useState } from "react";
import { useAuth } from "../lib/auth";

export default function Login() {
  const { login } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true); setErr("");
    try { await login(email, password); }
    catch (ex: any) { setErr(ex.message); }
    finally { setBusy(false); }
  };

  return (
    <div style={{ minHeight: "100vh", display: "flex", alignItems: "center", justifyContent: "center", background: "#F0F3F7" }}>
      <form onSubmit={submit} style={{ background: "white", padding: 32, borderRadius: 8, width: 360, boxShadow: "0 2px 8px rgba(0,0,0,0.08)" }}>
        <h1 style={{ color: "#18365D", margin: "0 0 4px" }}>Campus Rewards SA</h1>
        <p style={{ color: "#555", margin: "0 0 24px", fontSize: 14 }}>Making recycling rewarding. Making impact measurable.</p>
        <label style={{ display: "block", marginBottom: 12 }}>
          <span style={{ fontSize: 13, color: "#333" }}>Email</span>
          <input value={email} onChange={(e) => setEmail(e.target.value)} type="email" required style={{ width: "100%", padding: 8, marginTop: 4, border: "1px solid #ccc", borderRadius: 4 }} />
        </label>
        <label style={{ display: "block", marginBottom: 16 }}>
          <span style={{ fontSize: 13, color: "#333" }}>Password</span>
          <input value={password} onChange={(e) => setPassword(e.target.value)} type="password" required style={{ width: "100%", padding: 8, marginTop: 4, border: "1px solid #ccc", borderRadius: 4 }} />
        </label>
        {err && <p style={{ color: "#c00", fontSize: 13, marginBottom: 12 }}>{err}</p>}
        <button disabled={busy} type="submit" style={{ width: "100%", padding: 10, background: "#2459C4", color: "white", border: "none", borderRadius: 4, cursor: "pointer", fontWeight: 600 }}>
          {busy ? "Signing in…" : "Sign in"}
        </button>
        <p style={{ fontSize: 12, color: "#888", marginTop: 16 }}>Dev seed password: DevOnly!ChangeMe-2026</p>
      </form>
    </div>
  );
}
