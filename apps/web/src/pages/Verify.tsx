import { useEffect, useState } from "react";
import { API_BASE, useAuth, apiFetch } from "../lib/auth";
import { Modal, Panel, Status } from "../components/ui";
import { fmtAge, fmtDateTime, fmtNumber } from "../lib/format";

interface PendingRow {
  id: string;
  sourceSystemRef?: string | null;
  status: string;
  occurredAt: string;
  quantity: { submittedQuantity: string; quantityUnit: string } | null;
}

interface EvidenceRow {
  id: string;
  attachmentType: string;
  contentType: string;
  malwareScanStatus: string;
  uploadedAt: string;
}

interface Detail extends PendingRow {
  evidence: EvidenceRow[];
  history: Array<{ id: string; fromStatus: string | null; toStatus: string; occurredAt: string; note: string | null }>;
}

interface Feedback {
  tone: "info" | "bad";
  text: string;
}

const REASON_CODES = [
  { value: "contamination", label: "Contamination" },
  { value: "mixed_material", label: "Mixed material" },
  { value: "wrong_material", label: "Wrong material" },
  { value: "damaged", label: "Damaged" },
  { value: "excess_moisture", label: "Excess moisture" },
  { value: "other", label: "Other" },
];

export default function Verify() {
  const { token } = useAuth();
  const [items, setItems] = useState<PendingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [accepted, setAccepted] = useState("");
  const [reasonCodes, setReasonCodes] = useState<string[]>([]);
  const [qualityCategory, setQualityCategory] = useState("");
  const [contaminationPct, setContaminationPct] = useState("");
  const [uploading, setUploading] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const list: Array<{ id: string; status: string }> = await apiFetch("/collections", token);
      const pending = list.filter((item) => item.status === "submitted" || item.status === "pending_verification");
      const detailed = await Promise.all(
        pending.map(async (item) => {
          try {
            return (await apiFetch(`/collections/${item.id}`, token)) as PendingRow;
          } catch {
            return { ...item, occurredAt: new Date().toISOString(), quantity: null } as PendingRow;
          }
        }),
      );
      setItems(detailed.sort((a, b) => new Date(a.occurredAt).getTime() - new Date(b.occurredAt).getTime()));
    } catch (e) {
      setFeedback({ tone: "bad", text: e instanceof Error ? e.message : String(e) });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const openDetail = async (row: PendingRow) => {
    setBusyId(row.id);
    setFeedback(null);
    try {
      const full = (await apiFetch(`/collections/${row.id}`, token)) as Detail;
      setDetail(full);
      setAccepted(full.quantity ? String(Number(full.quantity.submittedQuantity)) : "");
      setReasonCodes([]);
      setQualityCategory("");
      setContaminationPct("");
    } catch (e) {
      setFeedback({ tone: "bad", text: e instanceof Error ? e.message : String(e) });
    } finally {
      setBusyId(null);
    }
  };

  const submitted = Number(detail?.quantity?.submittedQuantity ?? 0);
  const acceptedNumber = Number(accepted);
  const rejected = Number.isFinite(acceptedNumber) ? Math.max(0, submitted - acceptedNumber) : submitted;

  const submitDecision = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!detail) return;
    if (rejected > 0 && reasonCodes.length === 0) {
      setFeedback({ tone: "bad", text: "Choose at least one reason code when any quantity is rejected." });
      return;
    }
    setBusyId(detail.id);
    setFeedback(null);
    try {
      await apiFetch(`/collections/${detail.id}/verify`, token, {
        method: "POST",
        body: JSON.stringify({
          acceptedQuantity: accepted,
          rejectedQuantity: rejected.toString(),
          reasonCodes,
          qualityCategory: qualityCategory || undefined,
          contaminationPct: contaminationPct === "" ? undefined : Number(contaminationPct),
        }),
      });
      setFeedback({ tone: "info", text: "Decision recorded. The accepted quantity becomes the reward basis; the submitted record is unchanged." });
      setDetail(null);
      await load();
    } catch (e) {
      setFeedback({ tone: "bad", text: e instanceof Error ? e.message : String(e) });
    } finally {
      setBusyId(null);
    }
  };

  const uploadEvidence = async (file: File) => {
    if (!detail) return;
    setUploading(true);
    setFeedback(null);
    try {
      const base64 = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => {
          const result = String(reader.result ?? "");
          resolve(result.includes(",") ? result.slice(result.indexOf(",") + 1) : result);
        };
        reader.onerror = () => reject(new Error("The file could not be read."));
        reader.readAsDataURL(file);
      });
      await apiFetch("/evidence/upload", token, {
        method: "POST",
        body: JSON.stringify({
          eventId: detail.id,
          type: file.type === "application/pdf" ? "doc" : "photo",
          contentType: file.type,
          base64,
        }),
      });
      const refreshed = (await apiFetch(`/collections/${detail.id}`, token)) as Detail;
      setDetail(refreshed);
      setFeedback({ tone: "info", text: "Evidence attached. It is stored privately and needs a malware scan before it can be opened." });
    } catch (e) {
      setFeedback({ tone: "bad", text: e instanceof Error ? e.message : String(e) });
    } finally {
      setUploading(false);
    }
  };

  const openEvidence = async (evidenceId: string) => {
    try {
      const result = (await apiFetch("/evidence/signed-url", token, {
        method: "POST",
        body: JSON.stringify({ evidenceId }),
      })) as { url: string };
      window.open(`${API_BASE}${result.url}`, "_blank", "noopener,noreferrer");
    } catch (e) {
      setFeedback({ tone: "bad", text: e instanceof Error ? e.message : String(e) });
    }
  };

  const over48h = items.filter((item) => Date.now() - new Date(item.occurredAt).getTime() > 48 * 60 * 60 * 1000).length;

  return (
    <div className="content">
      <p className="page-intro">
        Oldest submissions first. Open a review to accept part of a load, record a rejection reason and inspect
        evidence. Accepting records the verified quantity and creates the reward basis; it never rewrites the submitted
        record. Submitters and verifiers are separate roles.
      </p>

      {feedback && (
        <div className={feedback.tone === "bad" ? "alert alert-bad" : "alert alert-info"} role="status">
          <span className="ico" aria-hidden="true">
            {feedback.tone === "bad" ? "✕" : "ℹ"}
          </span>
          <span>{feedback.text}</span>
        </div>
      )}

      <Panel
        title="Awaiting verification"
        aside={
          <Status
            label={items.length === 0 ? "Queue clear" : `${items.length} pending · ${over48h} over 48 h`}
            tone={over48h > 0 ? "bad" : items.length > 0 ? "warn" : "ok"}
          />
        }
        flush
      >
        {loading ? (
          <div className="panel-body">
            <p className="metric-note">Loading the verification queue…</p>
            <div className="skeleton-row" />
            <div className="skeleton-row" style={{ width: "70%" }} />
          </div>
        ) : items.length === 0 ? (
          <div className="empty">
            <span className="ico" aria-hidden="true">
              ✓
            </span>
            <h3>Nothing awaiting verification</h3>
            <p>New submissions from your organisation's sites will appear here in age order.</p>
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th scope="col">Event</th>
                  <th scope="col">Deposited</th>
                  <th scope="col">Age</th>
                  <th scope="col" className="num">
                    Submitted
                  </th>
                  <th scope="col">Decision</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const ageHours = Math.max(0, Math.round((Date.now() - new Date(item.occurredAt).getTime()) / 3_600_000));
                  return (
                    <tr key={item.id} className={ageHours > 48 ? "is-exception" : undefined}>
                      <td>
                        <strong>{item.sourceSystemRef ?? item.id.slice(0, 8)}</strong>
                        <div className="muted">{item.status.replace(/_/g, " ")}</div>
                      </td>
                      <td>{fmtDateTime(item.occurredAt)}</td>
                      <td>{fmtAge(ageHours)}</td>
                      <td className="num">
                        {item.quantity
                          ? `${fmtNumber(Number(item.quantity.submittedQuantity), 3)} ${item.quantity.quantityUnit}`
                          : "Unknown"}
                      </td>
                      <td>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="btn btn-sm btn-primary"
                            disabled={busyId !== null || !item.quantity}
                            onClick={() => openDetail(item)}
                          >
                            {busyId === item.id ? "Loading…" : "Review"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel title="Review rules" aside={<span className="status status-neutral">audited</span>}>
        <dl className="dl">
          <div>
            <dt>Separate roles</dt>
            <dd>A verifier cannot approve their own submission.</dd>
          </div>
          <div>
            <dt>Quantity basis</dt>
            <dd>Decisions use the submitted quantity; accepted and rejected quantities are recorded separately.</dd>
          </div>
          <div>
            <dt>Immutable history</dt>
            <dd>Every decision creates a status transition in the audit log; history is not deleted.</dd>
          </div>
          <div>
            <dt>Partial acceptance</dt>
            <dd>Accepted and rejected quantities can differ; a rejection needs a reason code.</dd>
          </div>
        </dl>
      </Panel>

      <p className="page-foot">
        Queue scoped to your organisation. Submitted ≠ accepted ≠ rewarded. Unknown ≠ zero.
      </p>

      {detail && (
        <Modal title={`Review ${detail.sourceSystemRef ?? detail.id.slice(0, 8)}`} onClose={() => setDetail(null)}>
          <div className="alert alert-info">
            <span className="ico" aria-hidden="true">
              ℹ
            </span>
            <span>
              Submitted {detail.quantity ? fmtNumber(Number(detail.quantity.submittedQuantity), 3) : "Unknown"}{" "}
              {detail.quantity?.quantityUnit ?? ""} on {fmtDateTime(detail.occurredAt)}.
            </span>
          </div>

          <form className="form-grid" onSubmit={submitDecision}>
            <div className="form-field">
              <label htmlFor="accepted">Accepted quantity</label>
              <input
                id="accepted"
                type="number"
                min="0"
                max={submitted}
                step="0.001"
                required
                value={accepted}
                onChange={(event) => setAccepted(event.target.value)}
              />
            </div>
            <div className="form-field">
              <label htmlFor="rejected">Rejected quantity</label>
              <input id="rejected" readOnly value={rejected} />
              <span className="hint">Calculated as submitted minus accepted.</span>
            </div>
            <div className="form-field">
              <label htmlFor="quality">Quality category</label>
              <input
                id="quality"
                value={qualityCategory}
                onChange={(event) => setQualityCategory(event.target.value)}
                placeholder="e.g. grade_a"
              />
            </div>
            <div className="form-field">
              <label htmlFor="contamination">Contamination %</label>
              <input
                id="contamination"
                type="number"
                min="0"
                max="100"
                step="0.1"
                value={contaminationPct}
                onChange={(event) => setContaminationPct(event.target.value)}
                placeholder="Leave blank if not measured"
              />
            </div>

            {rejected > 0 && (
              <div className="form-field" style={{ gridColumn: "1 / -1" }}>
                <label>Reason codes</label>
                <div className="check-list">
                  {REASON_CODES.map((reason) => (
                    <label key={reason.value}>
                      <input
                        type="checkbox"
                        checked={reasonCodes.includes(reason.value)}
                        onChange={(event) =>
                          setReasonCodes((current) =>
                            event.target.checked
                              ? [...current, reason.value]
                              : current.filter((value) => value !== reason.value),
                          )
                        }
                      />
                      {reason.label}
                    </label>
                  ))}
                </div>
              </div>
            )}

            <div style={{ gridColumn: "1 / -1" }}>
              <h3 style={{ fontSize: "0.85rem", margin: "4px 0 8px" }}>Evidence</h3>
              {detail.evidence.length === 0 ? (
                <p className="form-note">No evidence attached yet.</p>
              ) : (
                <ul className="evidence-list">
                  {detail.evidence.map((item) => (
                    <li key={item.id}>
                      <span>{item.attachmentType}</span>
                      <span className="muted">{item.contentType}</span>
                      <span className="muted">{item.malwareScanStatus}</span>
                      <button type="button" className="btn btn-sm" onClick={() => openEvidence(item.id)}>
                        Open
                      </button>
                    </li>
                  ))}
                </ul>
              )}
              <div className="form-field" style={{ marginTop: 10 }}>
                <label htmlFor="evidence-file">Attach evidence</label>
                <input
                  id="evidence-file"
                  type="file"
                  accept="image/jpeg,image/png,image/webp,application/pdf"
                  disabled={uploading}
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    if (file) void uploadEvidence(file);
                    event.target.value = "";
                  }}
                />
                <span className="hint">JPEG, PNG, WebP or PDF; 8 MB maximum.</span>
              </div>
            </div>

            <div className="btn-row" style={{ gridColumn: "1 / -1" }}>
              <button className="btn btn-primary" type="submit" disabled={busyId !== null}>
                {busyId === detail.id ? "Recording…" : "Record decision"}
              </button>
              <button className="btn" type="button" onClick={() => setDetail(null)}>
                Cancel
              </button>
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
