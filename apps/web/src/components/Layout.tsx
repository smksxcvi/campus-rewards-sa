import { useEffect, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth";

const ROLE_LABELS: Record<string, string> = {
  platform_admin: "Platform administrator",
  org_admin: "Institution administrator",
  collector: "Site operator",
  verifier: "Verifier",
  transfers_officer: "Transfers officer",
  finance_reporter: "Finance reporter",
};

interface NavItem {
  to: string;
  label: string;
  icon: string;
}

const NAV: Record<string, NavItem[]> = {
  platform_admin: [
    { to: "/dashboard", label: "Tenant health", icon: "▦" },
    { to: "/collections", label: "Collections", icon: "▤" },
    { to: "/transfers", label: "Transfers", icon: "⇄" },
    { to: "/reports", label: "Reports", icon: "◫" },
    { to: "/admin", label: "Administration", icon: "⚙" },
  ],
  org_admin: [
    { to: "/dashboard", label: "Overview", icon: "▦" },
    { to: "/collections", label: "Collections", icon: "▤" },
    { to: "/transfers", label: "Transfers", icon: "⇄" },
    { to: "/reports", label: "Reports", icon: "◫" },
    { to: "/admin", label: "Administration", icon: "⚙" },
  ],
  verifier: [
    { to: "/dashboard", label: "Overview", icon: "▦" },
    { to: "/verify", label: "Review queue", icon: "✓" },
    { to: "/collections", label: "Collections", icon: "▤" },
    { to: "/reports", label: "Reports", icon: "◫" },
  ],
  collector: [
    { to: "/dashboard", label: "Today", icon: "▦" },
    { to: "/collections", label: "Record collection", icon: "＋" },
    { to: "/reports", label: "Reports", icon: "◫" },
  ],
  transfers_officer: [
    { to: "/dashboard", label: "Overview", icon: "▦" },
    { to: "/transfers", label: "Transfers", icon: "⇄" },
    { to: "/collections", label: "Collections", icon: "▤" },
    { to: "/reports", label: "Reports", icon: "◫" },
  ],
  finance_reporter: [
    { to: "/dashboard", label: "Overview", icon: "▦" },
    { to: "/reports", label: "Reports", icon: "◫" },
  ],
};

const DASHBOARD_TITLES: Record<string, string> = {
  platform_admin: "Tenant health",
  org_admin: "Institution overview",
  collector: "Today",
  verifier: "Verification queue",
  transfers_officer: "Transfers & reconciliation",
  finance_reporter: "Reports & exports",
};

function initials(value: string) {
  return value
    .split(" ")
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
}

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [navOpen, setNavOpen] = useState(false);

  const role = user?.roles?.[0] ?? "";
  const roleLabel = ROLE_LABELS[role] ?? "Staff";
  const nav = NAV[role] ?? [{ to: "/dashboard", label: "Overview", icon: "▦" }];

  useEffect(() => {
    setNavOpen(false);
  }, [location.pathname]);

  const page =
    location.pathname === "/dashboard"
      ? { title: DASHBOARD_TITLES[role] ?? "Overview", crumb: "Overview" }
      : location.pathname === "/collections"
        ? { title: "Collections", crumb: "Operations" }
        : location.pathname === "/verify"
          ? { title: "Verification queue", crumb: "Operations" }
          : location.pathname === "/transfers"
            ? { title: "Transfers & reconciliation", crumb: "Operations" }
            : location.pathname === "/account"
              ? { title: "Your account", crumb: "Settings" }
              : location.pathname === "/admin"
                ? { title: "Administration", crumb: "Settings" }
                : location.pathname === "/reports"
                ? { title: "Reports & exports", crumb: "Reporting" }
                : { title: "Portal", crumb: "Campus Rewards SA" };

  useEffect(() => {
    document.title = `${page.title} · Campus Rewards SA`;
  }, [page.title]);

  const today = new Intl.DateTimeFormat("en-ZA", {
    day: "numeric",
    month: "short",
    year: "numeric",
  }).format(new Date());

  const signOut = async () => {
    await logout();
    navigate("/login", { replace: true });
  };

  return (
    <div className={navOpen ? "app-shell nav-open" : "app-shell"}>
      <aside className="app-sidebar" aria-label="Portal navigation">
        <div className="brand">
          <Link className="wordmark" to="/dashboard">
            Campus <span className="accent">Rewards</span> SA
          </Link>
          <div className="sub">Impact operations platform</div>
        </div>

        <div className="nav-group-label">Workspace</div>
        <nav className="app-nav">
          {nav.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/dashboard"}
              onClick={() => setNavOpen(false)}
            >
              <span className="ico" aria-hidden="true">
                {item.icon}
              </span>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="app-sidebar-foot">
          <div className="who">
            {roleLabel}
            <span className="role">Pilot workspace · synthetic data</span>
          </div>
          <div className="foot-links">
            <Link to="/">Back to website</Link>
            <Link to="/account">Account</Link>
            <button type="button" onClick={() => void signOut()}>
              Sign out
            </button>
          </div>
        </div>
      </aside>

      <button
        type="button"
        className="sidebar-scrim"
        aria-label="Close navigation"
        onClick={() => setNavOpen(false)}
      />

      <main className="app-main">
        <header className="topbar">
          <button
            type="button"
            className="menu-btn"
            aria-label={navOpen ? "Close navigation" : "Open navigation"}
            aria-expanded={navOpen}
            onClick={() => setNavOpen((open) => !open)}
          >
            {navOpen ? "✕" : "☰"}
          </button>
          <div>
            <div className="crumb">{page.crumb}</div>
            <h1>{page.title}</h1>
          </div>
          <div className="spacer" />
          <span className="freshness">
            <span className="dot" aria-hidden="true">
              ●
            </span>
            {today} · synthetic pilot data
          </span>
          <div className="userchip">
            <span className="avatar" aria-hidden="true">
              {initials(roleLabel)}
            </span>
            {roleLabel}
          </div>
        </header>

        <Outlet />
      </main>
    </div>
  );
}
