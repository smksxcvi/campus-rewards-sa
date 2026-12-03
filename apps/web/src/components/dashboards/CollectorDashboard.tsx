import { Link } from "react-router-dom";
import type { DashboardSummaryFor } from "@crsa/shared";
import { Alerts, Empty, Metrics, Panel, Status } from "../ui";
import { eventStatus, fmtDateTime, fmtNumber } from "../../lib/format";

export default function CollectorDashboard({ data }: { data: DashboardSummaryFor<"collector"> }) {
  const { today } = data;

  return (
    <>
      <p className="page-intro">
        Record what arrives at your site. Drafts stay unsubmitted until you are ready, and points are only awarded
        after a verifier approves the deposit.
      </p>

      <Alerts alerts={data.alerts} />
      <Metrics metrics={data.metrics} />

      <div className="collector-grid">
        <Panel title="Record a collection" aside={<span className="status status-neutral">one hand at the scale</span>}>
          <div className="collector-capture">
            <p className="metric-note">
              Large targets, gross–tare–net computed from the measured weights, and a clear submit step. The site and
              date default to your assigned location.
            </p>
            <Link className="btn btn-primary" to="/collections">
              ＋ Record collection
            </Link>

            <div className="mini-grid">
              <div className="mini-card">
                <div className="n">{today.drafts}</div>
                <div className="l">Drafts not submitted</div>
              </div>
              <div className="mini-card">
                <div className="n">{today.rejectedLast7Days}</div>
                <div className="l">Rejected in 7 days</div>
              </div>
              <div className="mini-card">
                <div className="n">
                  {today.acceptedKg === null ? "Unknown" : `${fmtNumber(today.acceptedKg)} kg`}
                </div>
                <div className="l">Accepted today</div>
              </div>
              <div className="mini-card">
                <div className="n">
                  {today.pendingPoints === null ? "Unknown" : fmtNumber(today.pendingPoints, 0)}
                </div>
                <div className="l">Points pending</div>
              </div>
            </div>

            <p className="hint-text">
              Drafts are not visible to verifiers. Submitting is idempotent, so a retry will not create a duplicate
              event.
            </p>
          </div>
        </Panel>

        <Panel title="My submissions" aside={<Link className="btn btn-sm" to="/collections">View all</Link>}>
          {data.submissions.length === 0 ? (
            <Empty
              title="No submissions yet"
              body="Your recorded collections will appear here, newest first."
              action={{ to: "/collections", label: "Record a collection" }}
            />
          ) : (
            data.submissions.map((submission) => {
              const status = eventStatus(submission.status);
              return (
                <div className="item-card" key={submission.id}>
                  <div className="top">
                    <span className="title">
                      {submission.material} · {submission.id.slice(0, 8)}
                    </span>
                    <span className="amount">
                      {fmtNumber(submission.quantity)} {submission.unit}
                    </span>
                  </div>
                  <div className="meta">Deposited {fmtDateTime(submission.occurredAt)}</div>
                  <div className="card-foot">
                    <Status label={status.label} tone={status.tone} />
                  </div>
                </div>
              );
            })
          )}
        </Panel>
      </div>

      <Panel title="What the states mean" aside={<span className="status status-neutral">plain language</span>}>
        <dl className="dl">
          <div>
            <dt>Submitted</dt>
            <dd>Recorded at the scale. Not yet accepted, and not yet rewarded.</dd>
          </div>
          <div>
            <dt>Accepted</dt>
            <dd>Confirmed by a verifier. The accepted quantity is what rewards are calculated from.</dd>
          </div>
          <div>
            <dt>Rejected</dt>
            <dd>Not accepted. No reward is earned, and the reason code is recorded.</dd>
          </div>
          <div>
            <dt>Draft</dt>
            <dd>Saved but not submitted. It stays out of the verification queue.</dd>
          </div>
        </dl>
      </Panel>

      <p className="page-foot">
        Scoped to your own submissions at {data.org?.name ?? "your organisation"}. Submitted ≠ accepted ≠ rewarded.
        Unknown ≠ zero.
      </p>
    </>
  );
}
