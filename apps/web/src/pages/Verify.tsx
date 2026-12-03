import { useEffect, useState } from "react";
import { useAuth, apiFetch } from "../lib/auth";
import { Panel, Status } from "../components/ui";
import { fmtAge, fmtDateTime } from "../lib/format";

interface PendingRow {
  id: string;
  sourceSystemRef?: string | null;
  status: string;
  occurredAt: string;
  quantity: { submittedQuantity: string; quantityUnit: string } | null;
}

interface Feedback {
  tone: "info" | "bad";
  text: string;
}

export default function Verify() {
  const { token } = useAuth();
  const [items, setItems] = useState<PendingRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<Feedback | null>(null);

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
      setItems(
        detailed.sort((a, b) => new Date(a.occurredAt).getTime() - new Date(b.occurredAt).getTime()),
      );
    } catch (e) {
      setFeedback({ tone: "bad", text: e instanceof Error ? e.message : String(e) });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token]);

  const decide = async (row: PendingRow, decision: "accept" | "reject") => {
    const submitted = row.quantity?.submittedQuantity;
    if (!submitted) {
      setFeedback({
        tone: "bad",
        text: "The submitted quantity could not be loaded. Refresh before deciding; the decision needs a quantity basis.",
      });
      return;
    }

    setBusyId(row.id);
    setFeedback(null);
    try {
      await apiFetch(`/collections/${row.id}/verify`, token, {
        method: "POST",
        body: JSON.stringify({
          acceptedQuantity: decision === "accept" ? submitted : "0",
          rejectedQuantity: decision === "accept" ? "0" : submitted,
        }),
      });
      setFeedback({
        tone: "info",
        text:
          decision === "accept"
            ? "Quantities accepted. The decision is attributed and recorded in the audit log."
            : "Quantities rejected. A reason code can be added from the review detail when that screen is built.",
      });
      await load();
    } catch (e) {
      setFeedback({ tone: "bad", text: e instanceof Error ? e.message : String(e) });
    } finally {
      setBusyId(null);
    }
  };

  const over48h = items.filter(
    (item) => Date.now() - new Date(item.occurredAt).getTime() > 48 * 60 * 60 * 1000,
  ).length;

  return (
    <div className="content">
      <p className="page-intro">
        Oldest submissions first. Accepting records the verified quantity and creates the reward basis; it does not
        rewrite the submitted record. Submitters and verifiers are separate roles.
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
                  const ageHours = Math.max(
                    0,
                    Math.round((Date.now() - new Date(item.occurredAt).getTime()) / 3_600_000),
                  );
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
                          ? `${item.quantity.submittedQuantity} ${item.quantity.quantityUnit}`
                          : "Unknown"}
                      </td>
                      <td>
                        <div className="row-actions">
                          <button
                            type="button"
                            className="btn btn-sm btn-primary"
                            disabled={busyId !== null || !item.quantity}
                            onClick={() => decide(item, "accept")}
                          >
                            {busyId === item.id ? "Working…" : "Accept all"}
                          </button>
                          <button
                            type="button"
                            className="btn btn-sm btn-danger"
                            disabled={busyId !== null || !item.quantity}
                            onClick={() => decide(item, "reject")}
                          >
                            Reject all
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
            <dd>Accepted and rejected quantities can differ on the full review screen when it is built.</dd>
          </div>
        </dl>

        <div className="form-note">
          This queue approves the full submitted quantity. It is intentionally conservative until per-line
          acceptance, reason codes and evidence review are available.
        </div>
      </Panel>

      <p className="page-foot">
        Queue scoped to your organisation. Submitted ≠ accepted ≠ rewarded. Unknown ≠ zero.
      </p>
    </div>
  );
}
