import { useEffect, useState } from "react";
import type { DashboardSummary } from "@crsa/shared";
import { useAuth, apiFetch } from "../lib/auth";
import OrgAdminDashboard from "../components/dashboards/OrgAdminDashboard";
import VerifierDashboard from "../components/dashboards/VerifierDashboard";
import CollectorDashboard from "../components/dashboards/CollectorDashboard";
import TransfersDashboard from "../components/dashboards/TransfersDashboard";
import FinanceDashboard from "../components/dashboards/FinanceDashboard";
import PlatformDashboard from "../components/dashboards/PlatformDashboard";

function Loading() {
  return (
    <div className="panel" aria-busy="true" aria-live="polite">
      <div className="panel-body">
        <p className="metric-note">Loading your dashboard…</p>
        <div className="skeleton-row" />
        <div className="skeleton-row" style={{ width: "72%" }} />
        <div className="skeleton-row" style={{ width: "84%" }} />
      </div>
    </div>
  );
}

export default function Dashboard() {
  const { token } = useAuth();
  const [data, setData] = useState<DashboardSummary | null>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    let cancelled = false;
    setData(null);
    setErr("");
    apiFetch("/dashboard/summary", token)
      .then((summary: DashboardSummary) => {
        if (!cancelled) setData(summary);
      })
      .catch((e) => {
        if (!cancelled) setErr(e instanceof Error ? e.message : String(e));
      });
    return () => {
      cancelled = true;
    };
  }, [token]);

  if (err) {
    return (
      <div className="content">
        <div className="alert alert-bad" role="alert">
          <span className="ico" aria-hidden="true">
            ✕
          </span>
          <span>
            <strong>The dashboard could not load.</strong>
            {err}
          </span>
        </div>
        <p className="page-foot">
          If this is a fresh deployment, confirm the API is running and that your account has a role and organisation
          scope.
        </p>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="content">
        <Loading />
      </div>
    );
  }

  return (
    <div className="content">
      {data.role === "org_admin" && <OrgAdminDashboard data={data} />}
      {data.role === "verifier" && <VerifierDashboard data={data} />}
      {data.role === "collector" && <CollectorDashboard data={data} />}
      {data.role === "transfers_officer" && <TransfersDashboard data={data} />}
      {data.role === "finance_reporter" && <FinanceDashboard data={data} />}
      {data.role === "platform_admin" && <PlatformDashboard data={data} />}
    </div>
  );
}
