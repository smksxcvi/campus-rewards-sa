import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { apiFetch, useAuth } from "../lib/auth";
import { Panel } from "../components/ui";

interface MfaStatus {
  mfaEnabled: boolean;
  recoveryCodesRemaining: number;
}

export default function Account() {
  const { changePassword, token } = useAuth();
  const navigate = useNavigate();
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const [mfaStatus, setMfaStatus] = useState<MfaStatus | null>(null);
  const [mfaError, setMfaError] = useState("");
  const [enrolment, setEnrolment] = useState<{ secret: string; otpauthUrl: string } | null>(null);
  const [mfaCode, setMfaCode] = useState("");
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);
  const [mfaBusy, setMfaBusy] = useState(false);

  useEffect(() => {
    if (!token) return;
    apiFetch("/auth/mfa/manage/status", token)
      .then((value) => setMfaStatus(value as MfaStatus))
      .catch(() => setMfaStatus(null));
  }, [token]);

  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    setError("");
    if (newPassword !== confirmPassword) {
      setError("The two new passwords do not match.");
      return;
    }
    if (newPassword.length < 12) {
      setError("Use at least 12 characters.");
      return;
    }
    setBusy(true);
    try {
      await changePassword(currentPassword, newPassword);
      navigate("/login", { replace: true });
    } catch (ex) {
      setError(ex instanceof Error ? ex.message : "The password could not be changed.");
    } finally {
      setBusy(false);
    }
  };

  const beginMfa = async () => {
    setMfaBusy(true);
    setMfaError("");
    try {
      const result = (await apiFetch("/auth/mfa/manage/enrol", token, { method: "POST" })) as {
        secret: string;
        otpauthUrl: string;
      };
      setEnrolment(result);
    } catch (ex) {
      setMfaError(ex instanceof Error ? ex.message : "MFA enrolment could not be started.");
    } finally {
      setMfaBusy(false);
    }
  };

  const enableMfa = async (event: React.FormEvent) => {
    event.preventDefault();
    setMfaBusy(true);
    setMfaError("");
    try {
      const result = (await apiFetch("/auth/mfa/manage/enable", token, {
        method: "POST",
        body: JSON.stringify({ code: mfaCode.trim() }),
      })) as { recoveryCodes: string[] };
      setRecoveryCodes(result.recoveryCodes);
      setMfaStatus({ mfaEnabled: true, recoveryCodesRemaining: result.recoveryCodes.length });
      setEnrolment(null);
      setMfaCode("");
    } catch (ex) {
      setMfaError(ex instanceof Error ? ex.message : "The authenticator code was not accepted.");
    } finally {
      setMfaBusy(false);
    }
  };

  return (
    <div className="content">
      <p className="page-intro">
        Change the password on your staff account and manage the second factor used at sign-in. Every other session
        is signed out when the password changes.
      </p>

      {error && (
        <div className="alert alert-bad" role="alert">
          <span className="ico" aria-hidden="true">
            ✕
          </span>
          <span>{error}</span>
        </div>
      )}

      <Panel title="Password" aside={<span className="status status-neutral">12 characters minimum</span>}>
        <form className="form-grid" onSubmit={submit}>
          <div className="form-field" style={{ gridColumn: "1 / -1" }}>
            <label htmlFor="current-password">Current password</label>
            <input
              id="current-password"
              type="password"
              autoComplete="current-password"
              required
              value={currentPassword}
              onChange={(event) => setCurrentPassword(event.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="new-password">New password</label>
            <input
              id="new-password"
              type="password"
              autoComplete="new-password"
              minLength={12}
              required
              value={newPassword}
              onChange={(event) => setNewPassword(event.target.value)}
            />
          </div>
          <div className="form-field">
            <label htmlFor="confirm-password">Confirm new password</label>
            <input
              id="confirm-password"
              type="password"
              autoComplete="new-password"
              minLength={12}
              required
              value={confirmPassword}
              onChange={(event) => setConfirmPassword(event.target.value)}
            />
          </div>
          <div className="btn-row" style={{ gridColumn: "1 / -1" }}>
            <button className="btn btn-primary" type="submit" disabled={busy}>
              {busy ? "Changing…" : "Change password"}
            </button>
          </div>
        </form>
        <p className="form-note">
          Password changes are audited. If you suspect your account was used by someone else, change the password and
          ask a platform administrator to review the audit trail.
        </p>
      </Panel>

      <Panel
        title="Two-factor authentication"
        aside={
          <span className={`status ${mfaStatus?.mfaEnabled ? "status-ok" : "status-neutral"}`}>
            {mfaStatus === null ? "Unknown" : mfaStatus.mfaEnabled ? "Enabled" : "Not enabled"}
          </span>
        }
      >
        {mfaError && (
          <div className="alert alert-bad" role="alert">
            <span className="ico" aria-hidden="true">
              ✕
            </span>
            <span>{mfaError}</span>
          </div>
        )}

        {recoveryCodes ? (
          <>
            <div className="alert alert-info" role="status">
              <span className="ico" aria-hidden="true">
                ℹ
              </span>
              <span>Store these recovery codes now. Each one works once and they will not be shown again.</span>
            </div>
            <div className="site-auth-codes">
              <ul>
                {recoveryCodes.map((value) => (
                  <li key={value}>
                    <code>{value}</code>
                  </li>
                ))}
              </ul>
            </div>
          </>
        ) : enrolment ? (
          <form className="form-grid" onSubmit={enableMfa}>
            <div className="form-field" style={{ gridColumn: "1 / -1" }}>
              <label>Authenticator setup key</label>
              <div className="site-auth-secret">
                <code>{enrolment.secret}</code>
              </div>
              <span className="hint">
                Add this key to your authenticator app, or open the setup link on the device that has it.
              </span>
              <a className="btn" href={enrolment.otpauthUrl}>
                Open authenticator setup link
              </a>
            </div>
            <div className="form-field">
              <label htmlFor="mfa-code">Six-digit code</label>
              <input
                id="mfa-code"
                inputMode="numeric"
                autoComplete="one-time-code"
                required
                value={mfaCode}
                onChange={(event) => setMfaCode(event.target.value)}
              />
            </div>
            <div className="btn-row" style={{ gridColumn: "1 / -1" }}>
              <button className="btn btn-primary" type="submit" disabled={mfaBusy}>
                {mfaBusy ? "Confirming…" : "Enable two-factor authentication"}
              </button>
              <button className="btn" type="button" onClick={() => setEnrolment(null)}>
                Cancel
              </button>
            </div>
          </form>
        ) : mfaStatus?.mfaEnabled ? (
          <>
            <p className="form-note" style={{ marginTop: 0 }}>
              Your account asks for an authenticator code at sign-in. {mfaStatus.recoveryCodesRemaining} unused
              recovery code{mfaStatus.recoveryCodesRemaining === 1 ? "" : "s"} remain.
            </p>
            <p className="form-note">
              Privileged roles are required to use two-factor authentication in production. If you lose your
              authenticator, use a recovery code at sign-in and ask a platform administrator to reset your second
              factor.
            </p>
          </>
        ) : (
          <>
            <p className="form-note" style={{ marginTop: 0 }}>
              Add a time-based authenticator app. This is required for platform, organisation, transfer and finance
              roles in production.
            </p>
            <button className="btn btn-primary" type="button" onClick={() => void beginMfa()} disabled={mfaBusy}>
              {mfaBusy ? "Starting…" : "Set up authenticator"}
            </button>
          </>
        )}
      </Panel>
    </div>
  );
}
