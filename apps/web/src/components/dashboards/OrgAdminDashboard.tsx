import { Link } from "react-router-dom";
import type { DashboardSummaryFor } from "@crsa/shared";
import { Activity, Alerts, Empty, Metrics, Panel, Status } from "../ui";
import { fmtNumber } from "../../lib/format";

export default function OrgAdminDashboard({ data }: { data: DashboardSummaryFor<"org_admin"> }) {
  const pending = data.queues.find((queue) => queue.key === "pending_review")?.value ?? 0;
  const unconfirmed = data.queues.find((queue) => queue.key === "unknown_downstream")?.value ?? 0;
  const reportingSites = data.sites.filter((site) => site.submittedKg !== null && site.submittedKg > 0).length;

  return (
    <>
      <p className="page-intro">
        Stage-labelled recycling performance for {data.org?.name ?? "your organisation"}. Quantities keep their
        collection-site or downstream checkpoint; a missing figure is shown as unknown, never as zero.
      </p>

      <Alerts alerts={data.alerts} />
      <Metrics metrics={data.metrics} />

      <div className="cols-2">
        <Panel
          title="Campus performance"
          aside={<Status label={`${data.period.label} · measured`} tone="neutral" />}
          flush
        >
          {data.sites.length === 0 ? (
            <Empty title="No sites configured" body="Sites appear here once they are registered for this organisation." />
          ) : (
            <div className="table-wrap">
              <table className="data">
                <caption>kg · {data.period.label} · collection-site checkpoint</caption>
                <thead>
                  <tr>
                    <th scope="col">Site</th>
                    <th scope="col" className="num">
                      Submitted
                    </th>
                    <th scope="col" className="num">
                      Accepted
                    </th>
                    <th scope="col" className="num">
                      Contamination
                    </th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.sites.map((site) => {
                    const hasData = site.submittedKg !== null && site.submittedKg > 0;
                    const state = !hasData
                      ? { label: "No data", tone: "neutral" as const }
                      : site.contaminationPct !== null && site.contaminationPct > 5
                        ? { label: "Review", tone: "bad" as const }
                        : site.pendingReview > 5
                          ? { label: "Backlog", tone: "warn" as const }
                          : { label: "On track", tone: "ok" as const };

                    return (
                      <tr key={site.id}>
                        <td>
                          <strong>{site.name}</strong>
                          <div className="muted">{site.code}</div>
                        </td>
                        <td className="num">{site.submittedKg === null ? "—" : fmtNumber(site.submittedKg)}</td>
                        <td className="num">{site.acceptedKg === null ? "—" : fmtNumber(site.acceptedKg)}</td>
                        <td className="num">
                          {site.contaminationPct === null ? "—" : `${fmtNumber(site.contaminationPct, 1)}%`}
                        </td>
                        <td>
                          <Status label={state.label} tone={state.tone} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <div>
          <Panel title="Verification & participation" aside={<span className="status status-neutral">current</span>}>
            <div className="qty-line">
              <span>Awaiting verification</span>
              <span className="v">{pending} items</span>
            </div>
            <div className="qty-line">
              <span>Unconfirmed downstream transfers</span>
              <span className="v">{unconfirmed}</span>
            </div>
            <div className="qty-line">
              <span>Active participants</span>
              <span className="v">
                {data.participation.activeParticipants === null
                  ? "Unknown"
                  : fmtNumber(data.participation.activeParticipants, 0)}
              </span>
            </div>
            <div className="qty-line">
              <span>Sites reporting this period</span>
              <span className="v">
                {reportingSites} of {data.sites.length}
              </span>
            </div>
            <p className="hint-text">{data.participation.note}</p>
            <p className="hint-text">
              Targets are not configured for this pilot, so progress against a target is not shown.
            </p>
            <div className="btn-row" style={{ marginTop: 14 }}>
              <Link className="btn btn-sm" to="/verify">
                Review queue
              </Link>
              <Link className="btn btn-sm" to="/reports">
                Open reports
              </Link>
            </div>
          </Panel>
        </div>
      </div>

      <Panel title="Recent audit events" aside={<span className="status status-neutral">immutable log</span>}>
        <Activity items={data.activity} />
      </Panel>

      <p className="page-foot">
        Period: {data.period.label} · Generated {new Date(data.generatedAt).toLocaleString("en-ZA")} · Quantities are
        never interchangeable across checkpoints. Unknown ≠ zero.
      </p>
    </>
  );
}
