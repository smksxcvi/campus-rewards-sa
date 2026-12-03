import { useEffect, useState } from "react";
import { API_BASE, useAuth, apiFetch } from "../lib/auth";
import { Panel } from "../components/ui";
import { fmtNumber } from "../lib/format";

interface Feedback {
  tone: "info" | "bad";
  text: string;
}

const YEAR = new Date().getFullYear();
const FROM = `${YEAR}-01-01T00:00:00.000Z`;
const TO = `${YEAR}-12-31T23:59:59.999Z`;
const PERIOD_LABEL = `1 January – 31 December ${YEAR}`;

function display(value: number | null | undefined, unit: string): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return "Unknown";
  return unit === "%" ? `${fmtNumber(value)}%` : `${fmtNumber(value)} ${unit}`;
}

export default function Reports() {
  const { token } = useAuth();
  const [data, setData] = useState<Record<string, any> | null>(null);
  const [err, setErr] = useState("");
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const [exporting, setExporting] = useState<string | null>(null);

  useEffect(() => {
    const qs = `from=${FROM}&to=${TO}`;
    Promise.all([
      apiFetch(`/reports/m1?${qs}`, token),
      apiFetch(`/reports/m2?${qs}&checkpoint=collection`, token),
      apiFetch(`/reports/m3?${qs}`, token),
      apiFetch(`/reports/m4?${qs}`, token),
      apiFetch(`/reports/m5?${qs}`, token),
      apiFetch(`/reports/m6?${qs}`, token),
      apiFetch(`/reports/m7?${qs}`, token),
    ])
      .then(([m1, m2, m3, m4, m5, m6, m7]) => setData({ m1, m2, m3, m4, m5, m6, m7 }))
      .catch((e) => setErr(e instanceof Error ? e.message : String(e)));
  }, [token]);

  const download = async (metric: string) => {
    setExporting(metric);
    setFeedback(null);
    try {
      const response = await fetch(
        `${API_BASE}/reports/export?metric=${metric}&from=${encodeURIComponent(FROM)}&to=${encodeURIComponent(TO)}`,
        { headers: token ? { Authorization: `Bearer ${token}` } : {} },
      );
      if (!response.ok) throw new Error(`${response.status} ${await response.text()}`);
      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `crsa-${metric}-${YEAR}.csv`;
      anchor.click();
      URL.revokeObjectURL(url);
      setFeedback({ tone: "info", text: `${metric.toUpperCase()} export generated with period and basis attached.` });
    } catch (e) {
      setFeedback({ tone: "bad", text: e instanceof Error ? e.message : String(e) });
    } finally {
      setExporting(null);
    }
  };

  const m6Value =
    data?.m6?.value === null || data?.m6?.value === undefined ? null : data.m6.value * 100;
  const m7Total =
    data?.m7?.rows && data.m7.rows.length > 0
      ? data.m7.rows.reduce((sum: number, row: { value: number }) => sum + row.value, 0)
      : null;

  const rows = [
    {
      id: "m1",
      code: "M1",
      label: "Submitted material",
      value: data?.m1?.value,
      unit: data?.m1?.unit ?? "kg",
      basis: data?.m1?.basis ?? "measured",
      note: "As submitted at the collection site",
    },
    {
      id: "m2",
      code: "M2",
      label: "Accepted — collection site",
      value: data?.m2?.value,
      unit: data?.m2?.unit ?? "kg",
      basis: data?.m2?.basis ?? "measured",
      note: "Verifier-confirmed quantity at collection, not downstream receipt",
    },
    {
      id: "m3",
      code: "M3",
      label: "Downstream confirmed",
      value: data?.m3?.value,
      unit: data?.m3?.unit ?? "kg",
      basis: data?.m3?.basis ?? "measured",
      note:
        data?.m3?.unknownTransfers > 0
          ? `Recovery evidence only; ${data?.m3?.unknownTransfers} dispatched transfer(s) unconfirmed`
          : "Recovery evidence only",
    },
    {
      id: "m4",
      code: "M4",
      label: "Rejected material",
      value: data?.m4?.value,
      unit: data?.m4?.unit ?? "kg",
      basis: data?.m4?.basis ?? "measured",
      note: "Rejected or contaminated at verification; never silently removed",
    },
    {
      id: "m5",
      code: "M5",
      label: "Reconciliation variance",
      value: data?.m5?.variance,
      unit: data?.m5?.unit ?? "kg",
      basis: data?.m5?.basis ?? "measured",
      note: data?.m5
        ? `Declared ${fmtNumber(data.m5.declared)} − received ${fmtNumber(data.m5.received)}; ${data.m5.openExceptions} open exception(s)`
        : "Declared minus received",
    },
    {
      id: "m6",
      code: "M6",
      label: "Chain-of-custody completeness",
      value: m6Value,
      unit: "%",
      basis: data?.m6?.basis ?? "measured",
      note: data?.m6
        ? data.m6.denominator === 0
          ? "No transfers dispatched in the period"
          : `${data.m6.numerator} of ${data.m6.denominator} transfers have a receipt confirmation`
        : "Transfers with a receipt confirmation",
    },
    {
      id: "m7",
      code: "M7",
      label: "Material mix",
      value: m7Total,
      unit: "kg",
      basis: data?.m7?.basis ?? "measured",
      note:
        data?.m7?.rows && data.m7.rows.length > 0
          ? data.m7.rows.map((row: { key: string; value: number }) => `${row.key} ${fmtNumber(row.value)} kg`).join(" · ")
          : "No material lines in the period",
    },
  ];

  return (
    <div className="content">
      <p className="page-intro">
        M1–M7 for the selected period, each with its basis. A figure with no evidence basis is shown as unknown, not
        zero. CSV downloads keep the period, filters and metric definition with the data.
      </p>

      {err && (
        <div className="alert alert-bad" role="alert">
          <span className="ico" aria-hidden="true">
            ✕
          </span>
          <span>
            <strong>Reports could not load.</strong>
            {err}
          </span>
        </div>
      )}

      {feedback && (
        <div className={feedback.tone === "bad" ? "alert alert-bad" : "alert alert-info"} role="status">
          <span className="ico" aria-hidden="true">
            {feedback.tone === "bad" ? "✕" : "ℹ"}
          </span>
          <span>{feedback.text}</span>
        </div>
      )}

      <Panel
        title="Metric catalogue"
        aside={<span className="status status-neutral">{PERIOD_LABEL}</span>}
        flush
      >
        {!data && !err ? (
          <div className="panel-body">
            <p className="metric-note">Loading metric catalogue…</p>
            <div className="skeleton-row" />
            <div className="skeleton-row" style={{ width: "78%" }} />
            <div className="skeleton-row" style={{ width: "64%" }} />
          </div>
        ) : (
          <div className="table-wrap">
            <table className="data">
              <caption>Review period: {PERIOD_LABEL} · basis and definition travel with every row</caption>
              <thead>
                <tr>
                  <th scope="col">ID</th>
                  <th scope="col">Metric</th>
                  <th scope="col">Basis</th>
                  <th scope="col" className="num">
                    Value
                  </th>
                  <th scope="col">Note</th>
                  <th scope="col">Export</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((row) => (
                  <tr key={row.id}>
                    <td>{row.code}</td>
                    <td>
                      <strong>{row.label}</strong>
                    </td>
                    <td>{row.basis}</td>
                    <td className="num">{display(row.value, row.unit)}</td>
                    <td className="muted" style={{ maxWidth: 360 }}>
                      {row.note}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="btn btn-sm"
                        disabled={exporting !== null}
                        onClick={() => download(row.id)}
                      >
                        {exporting === row.id ? "Working…" : "CSV"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Panel>

      <Panel title="Definitions & limits" aside={<span className="status status-neutral">methodology v1</span>}>
        <dl className="dl">
          <div>
            <dt>Checkpoints are not interchangeable</dt>
            <dd>Submitted, accepted at collection, received and recovery-confirmed are separate quantities.</dd>
          </div>
          <div>
            <dt>Unknown is not zero</dt>
            <dd>An unknown figure has no basis in the retained records; it is never coerced to zero.</dd>
          </div>
          <div>
            <dt>Calculated values are labelled</dt>
            <dd>Variance and completeness are calculated; no carbon or recovery claim is made without an approved method.</dd>
          </div>
          <div>
            <dt>Synthetic pilot data</dt>
            <dd>Figures on this deployment are synthetic unless a production source is explicitly named.</dd>
          </div>
        </dl>
      </Panel>

      <p className="page-foot">
        Period: {PERIOD_LABEL} · Reports are scoped by your signed-in organisation. Unknown ≠ zero.
      </p>
    </div>
  );
}
