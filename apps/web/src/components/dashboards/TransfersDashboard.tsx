import { Link } from "react-router-dom";
import type { DashboardSummaryFor } from "@crsa/shared";
import { Activity, Alerts, Empty, Metrics, Panel, Status } from "../ui";
import { fmtDate, fmtNumber, transferStatus } from "../../lib/format";

export default function TransfersDashboard({ data }: { data: DashboardSummaryFor<"transfers_officer"> }) {
  const waiting = data.transfers.filter((transfer) => transfer.status === "dispatched");

  return (
    <>
      <p className="page-intro">
        Dispatch, receipt and recovery are separate checkpoints. A variance stays open until the receiving facility
        confirms, and dispatch is never treated as recovery.
      </p>

      <Alerts alerts={data.alerts} />
      <Metrics metrics={data.metrics} />

      <div className="cols-2">
        <Panel
          title="Active transfers"
          aside={<Status label={`${data.period.label} · measured`} tone="neutral" />}
          flush
        >
          {data.transfers.length === 0 ? (
            <Empty
              title="No transfers yet"
              body="Dispatches from your organisation will appear here with declared, received and variance quantities."
            />
          ) : (
            <div className="table-wrap">
              <table className="data">
                <thead>
                  <tr>
                    <th scope="col">Transfer</th>
                    <th scope="col">Receiver</th>
                    <th scope="col" className="num">
                      Declared
                    </th>
                    <th scope="col" className="num">
                      Received
                    </th>
                    <th scope="col" className="num">
                      Variance
                    </th>
                    <th scope="col">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {data.transfers.map((transfer) => {
                    const status = transferStatus(transfer.status);
                    return (
                      <tr key={transfer.id} className={transfer.status === "exception" ? "is-exception" : undefined}>
                        <td>
                          <strong>{transfer.id.slice(0, 8)}</strong>
                          <div className="muted">Dispatched {fmtDate(transfer.dispatchedAt)}</div>
                        </td>
                        <td>{transfer.receiverName}</td>
                        <td className="num">
                          {transfer.declaredKg === null ? "—" : `${fmtNumber(transfer.declaredKg)} kg`}
                        </td>
                        <td className="num">
                          {transfer.receivedKg === null ? "—" : `${fmtNumber(transfer.receivedKg)} kg`}
                        </td>
                        <td className="num">
                          {transfer.varianceKg === null ? "—" : `${fmtNumber(transfer.varianceKg)} kg`}
                        </td>
                        <td>
                          <Status label={status.label} tone={status.tone} />
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </Panel>

        <Panel
          title="Receipts inbox"
          aside={
            <Status
              label={waiting.length === 0 ? "Nothing pending" : `${waiting.length} pending`}
              tone={waiting.length === 0 ? "ok" : "warn"}
            />
          }
        >
          {waiting.length === 0 ? (
            <Empty title="No receipts pending" body="Every dispatched transfer has a receipt or recovery decision." />
          ) : (
            waiting.map((transfer) => (
              <div className="qty-line" key={transfer.id}>
                <span>
                  <strong>{transfer.id.slice(0, 8)}</strong> · {transfer.receiverName}
                  <div className="muted">Dispatched {fmtDate(transfer.dispatchedAt)}</div>
                </span>
                <span className="v">
                  {transfer.declaredKg === null ? "Unknown" : `${fmtNumber(transfer.declaredKg)} kg`}
                </span>
              </div>
            ))
          )}

          <div className="form-note">
            Receipt confirms the received weight and quality. A variance opens an exception; it does not overwrite the
            dispatch record.
          </div>
          <div className="btn-row" style={{ marginTop: 14 }}>
            <Link className="btn btn-sm" to="/collections">
              View collections
            </Link>
            <Link className="btn btn-sm" to="/reports">
              Open reports
            </Link>
          </div>
        </Panel>
      </div>

      <Panel title="Recent audit events" aside={<span className="status status-neutral">immutable log</span>}>
        <Activity items={data.activity} />
      </Panel>

      <p className="page-foot">
        Chain of custody: dispatch → receipt → acceptance → recovery confirmation. Each stage keeps its own quantity
        and evidence. Unknown ≠ zero.
      </p>
    </>
  );
}
