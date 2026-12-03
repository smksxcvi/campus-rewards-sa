import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth";

type Challenge =
  | { kind: "mfa"; token: string }
  | { kind: "enrol"; token: string; secret: string; otpauthUrl: string };

export default function Login() {
  const { login, token, verifyMfa, verifyRecovery, beginMfaEnrolment, activateMfa } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [challenge, setChallenge] = useState<Challenge | null>(null);
  const [code, setCode] = useState("");
  const [useRecovery, setUseRecovery] = useState(false);
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    document.title = "Staff sign in — Campus Rewards SA";
  }, []);

  useEffect(() => {
    if (token && !recoveryCodes) navigate("/dashboard", { replace: true });
  }, [token, recoveryCodes, navigate]);

  const startEnrolment = async (enrolToken: string) => {
    const enrolment = await beginMfaEnrolment(enrolToken);
    setChallenge({ kind: "enrol", token: enrolToken, secret: enrolment.secret, otpauthUrl: enrolment.otpauthUrl });
  };

  const submitCredentials = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setErr("");
    try {
      const result = await login(email, password);
      if (result.accessToken) {
        navigate("/dashboard", { replace: true });
        return;
      }
      if (result.mfaRequired && result.mfaToken) {
        setChallenge({ kind: "mfa", token: result.mfaToken });
        return;
      }
      if (result.mfaEnrolmentRequired && result.enrolToken) {
        await startEnrolment(result.enrolToken);
        return;
      }
      throw new Error("The server did not return a usable session.");
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Sign in failed");
    } finally {
      setBusy(false);
    }
  };

  const submitCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!challenge) return;
    setBusy(true);
    setErr("");
    try {
      if (challenge.kind === "mfa") {
        if (useRecovery) await verifyRecovery(challenge.token, code.trim());
        else await verifyMfa(challenge.token, code.trim());
        navigate("/dashboard", { replace: true });
        return;
      }
      const codes = await activateMfa(challenge.token, code.trim());
      setRecoveryCodes(codes);
      setCode("");
    } catch (ex) {
      setErr(ex instanceof Error ? ex.message : "Verification failed");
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
          <h1>
            {recoveryCodes
              ? "Save your recovery codes"
              : challenge?.kind === "mfa"
                ? "Two-factor verification"
                : challenge?.kind === "enrol"
                  ? "Set up two-factor authentication"
                  : "Sign in to the portal"}
          </h1>
          <p className="site-auth-sub">
            {recoveryCodes
              ? "Each code works once. Store them somewhere safe; they are the only way back in if you lose your authenticator."
              : challenge?.kind === "mfa"
                ? "Enter the six-digit code from your authenticator app, or use a one-time recovery code."
                : challenge?.kind === "enrol"
                  ? "Privileged accounts require an authenticator app. Add the account below, then confirm the code."
                  : "Institution, verification, transfers, finance and platform staff. Access is scoped to the role and organisation on your account."}
          </p>

          {recoveryCodes ? (
            <div className="site-auth-codes" aria-label="Recovery codes">
              <ul>
                {recoveryCodes.map((value) => (
                  <li key={value}>
                    <code>{value}</code>
                  </li>
                ))}
              </ul>
              <button className="site-btn site-btn-primary" type="button" onClick={() => navigate("/dashboard", { replace: true })}>
                I have saved these codes
              </button>
            </div>
          ) : challenge?.kind === "enrol" ? (
            <div className="site-auth-form">
              <p className="site-auth-sub">
                Enter this key in your authenticator app, or open the setup link on the device that has it.
              </p>
              <div className="site-auth-secret">
                <code>{challenge.secret}</code>
              </div>
              <a className="site-btn" href={challenge.otpauthUrl}>
                Open authenticator setup link
              </a>
              <form className="site-auth-form" onSubmit={submitCode}>
                <div className="site-field">
                  <label htmlFor="otp">Six-digit code</label>
                  <input
                    id="otp"
                    inputMode="numeric"
                    autoComplete="one-time-code"
                    required
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                  />
                </div>
                {err && (
                  <div className="site-error" role="alert">
                    <span aria-hidden="true">!</span>
                    <span>{err}</span>
                  </div>
                )}
                <button className="site-btn site-btn-primary" type="submit" disabled={busy}>
                  {busy ? "Confirming…" : "Confirm and finish"}
                </button>
              </form>
            </div>
          ) : challenge?.kind === "mfa" ? (
            <form className="site-auth-form" onSubmit={submitCode}>
              <div className="site-field">
                <label htmlFor="otp">{useRecovery ? "Recovery code" : "Authenticator code"}</label>
                <input
                  id="otp"
                  inputMode={useRecovery ? "text" : "numeric"}
                  autoComplete="one-time-code"
                  required
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                />
              </div>
              {err && (
                <div className="site-error" role="alert">
                  <span aria-hidden="true">!</span>
                  <span>{err}</span>
                </div>
              )}
              <button className="site-btn site-btn-primary" type="submit" disabled={busy}>
                {busy ? "Verifying…" : "Verify"}
              </button>
              <button
                className="site-link-button"
                type="button"
                onClick={() => {
                  setUseRecovery((value) => !value);
                  setCode("");
                  setErr("");
                }}
              >
                {useRecovery ? "Use my authenticator instead" : "Use a recovery code instead"}
              </button>
            </form>
          ) : (
            <form className="site-auth-form" onSubmit={submitCredentials}>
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
          )}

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
