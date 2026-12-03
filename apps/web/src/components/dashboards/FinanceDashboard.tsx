import { Link } from "react-router-dom";
import type { DashboardSummaryFor } from "@crsa/shared";
import { Activity, Alerts, Empty, Metrics, Panel, Status } from "../ui";
import { fmtNumber } from "../../lib/format";

export default function FinanceDashboard({ data }: { data: DashboardSummaryFor<"finance_reporter"> }) {
  const value = (amount: number | null, unit: string) => {
    if (amount === null) return "Unknown";
    return unit === "%" ? `${fmtNumber(amount)}%` : `${fmtNumber(amount)} ${unit}`;
  };

  return (
    <>
      <p className="page-intro">
        Every figure carries its definition, period and basis. Exports reconcile exactly to this screen, and missing
        downstream data is shown as unknown, never zero.
      </p>

      <Alerts alerts={data.alerts} />
      <Metrics metrics={data.metrics} />

      <div className="cols-2">
        <Panel
          title="Metric catalogue"
          aside={<Status label={`${data.period.label} · v1`} tone="neutral" />}
          flush
        >
          <div className="table-wrap">
            <table className="data">
              <thead>
                <tr>
                  <th scope="col">ID</th>
                  <th scope="col">Metric</th>
                  <th scope="col">Basis</th>
                  <th scope="col">Definition</th>
                  <th scope="col" className="num">
                    Value
                  </th>
                </tr>
              </thead>
              <tbody>
                {data.catalogue.map((row) => (
                  <tr key={row.id}>
                    <td>{row.id}</td>
                    <td>{row.label}</td>
                    <td>{row.basis}</td>
                    <td>{row.definitionRef}</td>
                    <td className="num">{value(row.value, row.unit)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Panel>

        <Panel
          title="Export history"
          aside={
            <Link className="btn btn-sm btn-primary" to="/reports">
              Generate report
            </Link>
          }
        >
          {data.exports.length === 0 ? (
            <Empty
              title="No exports recorded yet"
              body="Every export is logged with actor, time, period, filters and file hash. Re-downloading creates a new audit event."
              action={{ to: "/reports", label: "Open reports" }}
            />
          ) : (
            <Activity items={data.exports} />
          )}

          <div className="form-note">
            Metric definitions travel with every export: period, filters, basis and methodology version. Calculated
            estimates are labelled; no carbon claim is made without an approved methodology.
          </div>
        </Panel>
      </div>

      <p className="page-foot">
        Period: {data.period.label} · All figures are synthetic pilot data unless a production source is explicitly
        named. Unknown ≠ zero.
      </p>
    </>
  );
}
