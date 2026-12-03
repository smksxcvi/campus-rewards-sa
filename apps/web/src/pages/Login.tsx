import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth";

export default function Login() {
  const { login, token } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = "Staff sign in — Campus Rewards SA";
  }, []);

  useEffect(() => {
    if (token) navigate("/dashboard", { replace: true });
  }, [token, navigate]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      await login(email, password);
      navigate("/dashboard", { replace: true });
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Sign in failed");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="site site-auth">
      <header className="site-auth-top">
        <Link to="/" className="site-brand" aria-label="Campus Rewards SA home">
          <span className="site-brand-name">Campus Rewards SA</span>
          <span className="site-brand-sub">A project of SMKSXCVI</span>
        </Link>
        <Link to="/" className="site-back" style={{ marginTop: 0 }}>
          <span aria-hidden="true">←</span> Back to website
        </Link>
      </header>

      <main className="site-auth-main">
        <div className="site-auth-card">
          <p className="site-eyebrow">Staff access</p>
          <h1>Sign in to the portal</h1>
          <p className="site-auth-sub">
            Institution, verification, transfers, finance and platform staff. Access is scoped to the role and
            organisation on your account.
          </p>

          <form className="site-auth-form" onSubmit={submit}>
            <div className="site-field">
              <label htmlFor="email">Email</label>
              <input
                id="email"
                type="email"
                autoComplete="username"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
            <div className="site-field">
              <label htmlFor="password">Password</label>
              <input
                id="password"
                type="password"
                autoComplete="current-password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </div>

            {err && (
              <div className="site-error" role="alert">
                <span aria-hidden="true">!</span>
                <span>{err}</span>
              </div>
            )}

            <button className="site-btn site-btn-primary" type="submit" disabled={busy}>
              {busy ? "Signing in…" : "Sign in"}
            </button>
          </form>

          <div className="site-auth-foot">
            Participant accounts are not open yet.{" "}
            <Link to="/students">Read about the student model</Link>.
            {import.meta.env.DEV && (
              <div className="site-auth-demo">Dev seed password: DevOnly!ChangeMe-2026</div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
}
