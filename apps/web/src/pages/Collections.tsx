import { useEffect, useState } from "react";
import { useAuth, apiFetch } from "../lib/auth";
import { Panel, Status } from "../components/ui";
import { eventStatus, fmtDateTime } from "../lib/format";

interface CollectionRow {
  id: string;
  sourceSystemRef?: string | null;
  status: string;
  occurredAt: string;
}

interface OrganisationRow {
  id: string;
  displayName: string;
}

interface SiteRow {
  id: string;
  orgId: string;
  name: string;
}

interface Feedback {
  tone: "info" | "bad";
  text: string;
}

function localDateTimeValue() {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 16);
}

export default function Collections() {
  const { token } = useAuth();
  const [items, setItems] = useState<CollectionRow[]>([]);
  const [orgs, setOrgs] = useState<OrganisationRow[]>([]);
  const [sites, setSites] = useState<SiteRow[]>([]);
  const [form, setForm] = useState({
    orgId: "",
    siteId: "",
    materialVersionId: "",
    submittedQuantity: "",
    unit: "kg",
    occurredAt: localDateTimeValue(),
  });
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [busy, setBusy] = useState(false);

  const load = () =>
    apiFetch("/collections", token)
      .then((rows: CollectionRow[]) =>
        setItems([...rows].sort((a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime())),
      )
      .catch((e) => setFeedback({ tone: "bad", text: e instanceof Error ? e.message : String(e) }));

  useEffect(() => {
    load();
    apiFetch("/organisations", token).then(setOrgs).catch(() => setOrgs([]));
    apiFetch("/sites", token).then(setSites).catch(() => setSites([]));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    setFeedback(null);
    try {
      await apiFetch("/collections", token, {
        method: "POST",
        body: JSON.stringify({
          ...form,
          measurementMethod: "manual",
          idempotencyKey: `web-${Date.now()}`,
        }),
      });
      setFeedback({ tone: "info", text: "Collection recorded as submitted. It now waits for verification." });
      setForm((current) => ({ ...current, submittedQuantity: "", occurredAt: localDateTimeValue() }));
      load();
    } catch (ex) {
      setFeedback({ tone: "bad", text: ex instanceof Error ? ex.message : String(ex) });
    } finally {
      setBusy(false);
    }
  };

  const visibleSites = form.orgId ? sites.filter((site) => site.orgId === form.orgId) : sites;

  return (
    <div className="content">
      <p className="page-intro">
        Record what arrives at the scale. A submitted collection is not yet accepted, and acceptance is what rewards
        are calculated from. Drafts stay in the collector workspace and are not sent to verification.
      </p>

      {feedback && (
        <div className={feedback.tone === "bad" ? "alert alert-bad" : "alert alert-info"} role="status">
          <span className="ico" aria-hidden="true">
            {feedback.tone === "bad" ? "✕" : "ℹ"}
          </span>
          <span>{feedback.text}</span>
        </div>
      )}

      <Panel title="New collection" aside={<span className="status status-neutral">manual entry</span>}>
        <form className="form-grid" onSubmit={submit}>
          <div className="form-field">
            <label htmlFor="collection-org">Organisation</label>
            <select
              id="collection-org"
              required
              value={form.orgId}
              onChange={(e) => setForm({ ...form, orgId: e.target.value, siteId: "" })}
            >
              <option value="">Select organisation</option>
              {orgs.map((org) => (
                <option key={org.id} value={org.id}>
                  {org.displayName}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="collection-site">Collection site</label>
            <select
              id="collection-site"
              required
              value={form.siteId}
              onChange={(e) => setForm({ ...form, siteId: e.target.value })}
            >
              <option value="">Select site</option>
              {visibleSites.map((site) => (
                <option key={site.id} value={site.id}>
                  {site.name}
                </option>
              ))}
            </select>
          </div>

          <div className="form-field" style={{ gridColumn: "1 / -1" }}>
            <label htmlFor="collection-material">Material version ID</label>
            <input
              id="collection-material"
              required
              value={form.materialVersionId}
              onChange={(e) => setForm({ ...form, materialVersionId: e.target.value })}
              placeholder="Catalogue version identifier"
            />
            <span className="hint">
              The versioned catalogue ID is used until the material picker is wired into this screen.
            </span>
          </div>

          <div className="form-field">
            <label htmlFor="collection-quantity">Submitted quantity</label>
            <input
              id="collection-quantity"
              type="number"
              min="0"
              step="0.001"
              required
              value={form.submittedQuantity}
              onChange={(e) => setForm({ ...form, submittedQuantity: e.target.value })}
              placeholder="0.000"
            />
          </div>

          <div className="form-field">
            <label htmlFor="collection-unit">Unit</label>
            <select
              id="collection-unit"
              value={form.unit}
              onChange={(e) => setForm({ ...form, unit: e.target.value })}
            >
              <option value="kg">kg</option>
              <option value="g">g</option>
              <option value="litres">litres</option>
              <option value="units">units</option>
            </select>
          </div>

          <div className="form-field">
            <label htmlFor="collection-occurred">Deposited at</label>
            <input
              id="collection-occurred"
              type="datetime-local"
              required
              value={form.occurredAt}
              onChange={(e) => setForm({ ...form, occurredAt: e.target.value })}
            />
          </div>

          <div className="btn-row" style={{ gridColumn: "1 / -1", marginTop: 4 }}>
            <button className="btn btn-primary" type="submit" disabled={busy}>
              {busy ? "Submitting…" : "Submit collection"}
            </button>
          </div>
        </form>

        <p className="form-note">
          Submitting is idempotent: retrying the same entry does not create a duplicate event. A verifier records
          accepted and rejected quantities separately, and the submitted record is never overwritten.
        </p>
      </Panel>

      <Panel
        title="Recent collections"
        aside={<span className="status status-neutral">{items.length} in scope</span>}
        flush
      >
        {items.length === 0 ? (
          <div className="empty">
            <span className="ico" aria-hidden="true">
              ○
            </span>
            <h3>No collections yet</h3>
            <p>Submitted collections for your organisation will appear here, newest first.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th scope="col">Event</th>
                  <th scope="col">Status</th>
                  <th scope="col">Deposited</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const status = eventStatus(item.status);
                  return (
                    <tr key={item.id}>
                      <td>
                        <strong>{item.sourceSystemRef ?? item.id.slice(0, 8)}</strong>
                      </td>
                      <td>
                        <Status label={status.label} tone={status.tone} />
                      </td>
                      <td>{fmtDateTime(item.occurredAt)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <p className="page-foot">
        Scope comes from your signed-in account. Submitted ≠ accepted ≠ rewarded, and a missing quantity stays
        unknown rather than becoming zero.
      </p>
    </div>
  );
}
