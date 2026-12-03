import { Link } from "react-router-dom";
import type { DashboardSummaryFor } from "@crsa/shared";
import { Activity, Alerts, Empty, Metrics, Panel, Status } from "../ui";
import { fmtAge, fmtDateTime, fmtNumber } from "../../lib/format";

export default function VerifierDashboard({ data }: { data: DashboardSummaryFor<"verifier"> }) {
  const oldest = data.queue[0];
  const pending = data.queues.find((queue) => queue.key === "pending_review")?.value ?? 0;

  return (
    <>
      <p className="page-intro">
        Review submitted collections in age order. Every decision is attributed, recorded as a status transition and
        written to the audit log. Submitted quantity is not accepted quantity.
      </p>

      <Alerts alerts={data.alerts} />
      <Metrics metrics={data.metrics} />

      <div className="cols-2">
        <Panel
          title="Oldest first"
          aside={
            <Status label={pending === 0 ? "Queue clear" : `${pending} awaiting review`} tone={pending === 0 ? "ok" : "warn"} />
          }
          flush
        >
          {data.queue.length === 0 ? (
            <Empty
              title="Nothing awaiting verification"
              body="New submissions from your organisation's sites will appear here in age order."
            />
          ) : (
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr>
                    <th scope="col">Event</th>
                    <th scope="col">Material</th>
                    <th scope="col" className="num">
                      Submitted
                    </th>
                    <th scope="col">Age</th>
                    <th scope="col" />
                  </tr>
                </thead>
                <tbody>
                  {data.queue.map((row) => (
                    <tr key={row.id} className={row.ageHours > 48 ? "is-exception" : undefined}>
                      <td>
                        <strong>{row.id.slice(0, 8)}</strong>
                        <div className="muted">
                          {row.siteName}
                          {row.submitter ? ` · ${row.submitter}` : ""}
                        </div>
                      </td>
                      <td>{row.material}</td>
                      <td className="num">
                        {fmtNumber(row.submittedQuantity)} {row.unit}
                      </td>
                      <td>{fmtAge(row.ageHours)}</td>
                      <td>
                        <Link className="btn btn-sm" to="/verify">
                          Review
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <Panel title="Review rules" aside={<span className="status status-neutral">audited</span>}>
          <dl className="dl">
            <div>
              <dt>Oldest pending</dt>
              <dd>{oldest ? `${oldest.id.slice(0, 8)} · ${fmtAge(oldest.ageHours)}` : "None"}</dd>
            </div>
            <div>
              <dt>Oldest submitted</dt>
              <dd>{data.oldestPendingAt ? fmtDateTime(data.oldestPendingAt) : "No pending items"}</dd>
            </div>
            <div>
              <dt>Reviewed today</dt>
              <dd>{fmtNumber(data.reviewedToday, 0)} items</dd>
            </div>
            <div>
              <dt>Over 48 hours</dt>
              <dd>{fmtNumber(data.over48h, 0)} items</dd>
            </div>
          </dl>

          <div className="form-note">
            Enter accepted and rejected quantities separately. Approving creates a ledger entry and a pending reward
            under the versioned rule; it does not rewrite the submitted record.
          </div>
          <p className="hint-text">
            Submitter and verifier are separate roles. A verifier cannot approve their own submission.
          </p>

          <div className="btn-row" style={{ marginTop: 14 }}>
            <Link className="btn btn-primary" to="/verify">
              Open review queue
            </Link>
            <Link className="btn" to="/collections">
              View collections
            </Link>
          </div>
        </Panel>
      </div>

      <Panel title="Recent audit events" aside={<span className="status status-neutral">immutable log</span>}>
        <Activity items={data.activity} />
      </Panel>

      <p className="page-foot">
        Queue scoped to {data.org?.name ?? "your organisation"} · {data.period.label} · Decisions are attributed and
        cannot be deleted. Unknown ≠ zero.
      </p>
    </>
  );
}
