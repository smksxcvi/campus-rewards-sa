import type { ReactNode } from "react";
import { Link } from "react-router-dom";
import type { DashboardActivity, DashboardAlert, DashboardMetric } from "@crsa/shared";
import { fmtDateTime, humaniseAction, type StatusTone } from "../lib/format";

export function Metrics({ metrics }: { metrics: DashboardMetric[] }) {
  if (metrics.length === 0) return null;
  return (
    <section className={`kpi-strip kpi-strip-${metrics.length}`} aria-label="Key figures">
      {metrics.map((metric) => (
        <div className="kpi" key={metric.key}>
          <div className="label">
            {metric.label}
            {metric.definitionRef && (
              <span className="def" title={`Definition reference: ${metric.definitionRef}`}>
                {metric.definitionRef}
              </span>
            )}
          </div>
          <div className={metric.value === null ? "value is-unknown" : "value"}>
            {metric.value === null ? "Unknown" : metric.value.toLocaleString("en-ZA")}
            {metric.value !== null && <span className="unit"> {metric.unit}</span>}
          </div>
          <div className="sub">
            {metric.basis} basis{metric.note ? ` · ${metric.note}` : ""}
          </div>
        </div>
      ))}
    </section>
  );
}

export function Status({ label, tone }: { label: string; tone: StatusTone }) {
  return <span className={`status status-${tone}`}>{label}</span>;
}

export function Alerts({ alerts }: { alerts: DashboardAlert[] }) {
  if (alerts.length === 0) return null;
  return (
    <>
      {alerts.map((alert) => {
        const tone =
          alert.severity === "critical" ? "alert-bad" : alert.severity === "warning" ? "alert-warn" : "alert-info";
        const icon = alert.severity === "critical" ? "✕" : alert.severity === "warning" ? "▲" : "ℹ";
        return (
          <div className={`alert ${tone}`} key={alert.id}>
            <span className="ico" aria-hidden="true">
              {icon}
            </span>
            <span>
              {alert.message}
              {alert.href && (
                <>
                  {" "}
                  <Link to={alert.href}>Open</Link>
                </>
              )}
            </span>
          </div>
        );
      })}
    </>
  );
}

export function Panel({
  title,
  aside,
  flush = false,
  children,
}: {
  title: string;
  aside?: ReactNode;
  flush?: boolean;
  children: ReactNode;
}) {
  return (
    <section className="panel">
      <header>
        <h2>{title}</h2>
        <div className="spacer" />
        {aside}
      </header>
      <div className={flush ? "panel-body flush" : "panel-body"}>{children}</div>
    </section>
  );
}

export function Activity({ items }: { items: DashboardActivity[] }) {
  if (items.length === 0) {
    return (
      <div className="empty">
        <span className="ico" aria-hidden="true">
          ○
        </span>
        <h3>No activity recorded yet</h3>
        <p>Audit events appear here as staff work.</p>
      </div>
    );
  }

  return (
    <ul className="timeline">
      {items.map((item, index) => (
        <li key={item.id} className={!item.success ? "rejected" : index === 0 ? "current" : "done"}>
          <div className="t-title">{humaniseAction(item.action)}</div>
          <div className="t-meta">
            {item.actor ?? "System"} · {fmtDateTime(item.occurredAt)}
          </div>
          <div className="t-note">
            {item.detail ??
              `${item.objectType.replace(/_/g, " ")}${item.objectId ? ` · ${item.objectId.slice(0, 8)}` : ""}`}
          </div>
        </li>
      ))}
    </ul>
  );
}

export function Empty({
  title,
  body,
  action,
}: {
  title: string;
  body: string;
  action?: { to: string; label: string };
}) {
  return (
    <div className="empty">
      <span className="ico" aria-hidden="true">
        ○
      </span>
      <h3>{title}</h3>
      <p>{body}</p>
      {action && (
        <Link className="btn btn-sm" to={action.to}>
          {action.label}
        </Link>
      )}
    </div>
  );
}

export function Pager({
  page,
  pageSize,
  total,
  onPage,
}: {
  page: number;
  pageSize: number;
  total: number;
  onPage: (page: number) => void;
}) {
  const pages = Math.max(1, Math.ceil(total / pageSize));
  if (total <= pageSize) return null;
  const current = Math.min(Math.max(page, 1), pages);
  return (
    <nav className="pager" aria-label="Pagination">
      <button type="button" className="btn btn-sm" disabled={current <= 1} onClick={() => onPage(current - 1)}>
        Previous
      </button>
      <span className="pager-summary">
        Page {current} of {pages} · {total} items
      </span>
      <button type="button" className="btn btn-sm" disabled={current >= pages} onClick={() => onPage(current + 1)}>
        Next
      </button>
    </nav>
  );
}

export function Modal({
  title,
  onClose,
  children,
}: {
  title: string;
  onClose: () => void;
  children: ReactNode;
}) {
  return (
    <div
      className="modal-backdrop"
      role="presentation"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div className="modal" role="dialog" aria-modal="true" aria-label={title}>
        <header>
          <h2>{title}</h2>
          <button type="button" className="modal-close" onClick={onClose} aria-label="Close">
            ✕
          </button>
        </header>
        <div className="modal-body">{children}</div>
      </div>
    </div>
  );
}

