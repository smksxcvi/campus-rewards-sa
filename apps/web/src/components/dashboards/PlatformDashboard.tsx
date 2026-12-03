import type { DashboardSummaryFor } from "@crsa/shared";
import { Activity, Alerts, Metrics, Panel, Status } from "../ui";
import { fmtDate, orgTypeLabel, qualityTone } from "../../lib/format";

export default function PlatformDashboard({ data }: { data: DashboardSummaryFor<"platform_admin"> }) {
  const failing = data.quality.filter((row) => row.status === "action").length;
  const warnings = data.quality.filter((row) => row.status === "warning").length;

  return (
    <>
      <p className="page-intro">
        Cross-tenant health for the pilot: who is onboarded, whether their sites and staff are set up, and which data
        quality gates need attention. Platform views are not institution performance figures.
      </p>

      <Alerts alerts={data.alerts} />
      <Metrics metrics={data.metrics} />

      <div className="cols-2">
        <Panel
          title="Organisations"
          aside={
            <Status
              label={failing > 0 ? `${failing} action item${failing === 1 ? "" : "s"}` : warnings > 0 ? `${warnings} warning${warnings === 1 ? "" : "s"}` : "All clear"}
              tone={failing > 0 ? "bad" : warnings > 0 ? "warn" : "ok"}
            />
          }
          flush
        >
          <div className="table-wrap">
            <table className="data">
              <caption>Tenants registered on this deployment</caption>
              <thead>
                <tr>
                  <th scope="col">Organisation</th>
                  <th scope="col">Type</th>
                  <th scope="col" className="num">
                    Sites
                  </th>
                  <th scope="col" className="num">
                    Users
                  </th>
                  <th scope="col">Last activity</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {data.organisations.map((org) => (
                  <tr key={org.id}>
                    <td>
                      <strong>{org.name}</strong>
                    </td>
                    <td className="type-tag">{orgTypeLabel(org.type)}</td>
                    <td className="num">{org.sites}</td>
                    <td className="num">{org.users}</td>
                    <td>{org.lastActivityAt ? fmtDate(org.lastActivityAt) : "No activity"}</td>
                    <td>
                      <Status
                        label={org.status === "active" ? "Active" : org.status === "suspended" ? "Suspended" : "Inactive"}
                        tone={org.status === "active" ? "ok" : org.status === "suspended" ? "bad" : "neutral"}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel title="Data quality gates" aside={<span className="status status-neutral">checked now</span>} flush>
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th scope="col">Check</th>
                  <th scope="col">Result</th>
                  <th scope="col">Status</th>
                </tr>
              </thead>
              <tbody>
                {data.quality.map((row) => (
                  <tr key={row.check}>
                    <td>
                      <strong>{row.check}</strong>
                      <div className="muted">{row.detail}</div>
                    </td>
                    <td className="num">{row.result}</td>
                    <td>
                      <Status
                        label={
                          row.status === "pass"
                            ? "Pass"
                            : row.status === "warning"
                              ? "Review"
                              : row.status === "action"
                                ? "Action"
                                : "Unknown"
                        }
                        tone={qualityTone(row.status)}
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>
      </div>

      <Panel title="Platform audit stream" aside={<span className="status status-neutral">immutable log</span>}>
        <Activity items={data.activity} />
      </Panel>

      <p className="page-foot">
        Period: {data.period.label} · Generated {new Date(data.generatedAt).toLocaleString("en-ZA")} · Cross-tenant
        view. Security and data-quality signals are operational checks, not compliance certifications.
      </p>
    </>
  );
}
