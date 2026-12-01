import { Link, Outlet, useNavigate } from "react-router-dom";
import { useAuth } from "../lib/auth";

const NAV = [
  { to: "/dashboard", label: "Dashboard" },
  { to: "/collections", label: "Collections" },
  { to: "/verify", label: "Verify" },
  { to: "/reports", label: "Reports" },
];

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  return (
    <div style={{ display: "flex", minHeight: "100vh", fontFamily: "system-ui, sans-serif" }}>
      <aside style={{ width: 220, background: "#18365D", color: "white", padding: 16 }}>
        <h2 style={{ margin: "0 0 24px", fontSize: 18 }}>CRSA</h2>
        {NAV.map((n) => (
          <Link key={n.to} to={n.to} style={{ display: "block", color: "white", textDecoration: "none", padding: "8px 12px", borderRadius: 4, marginBottom: 4 }}>
            {n.label}
          </Link>
        ))}
        <div style={{ marginTop: 40, fontSize: 12, opacity: 0.8 }}>
          {user?.roles?.join(", ")}
          <br />
          <button onClick={() => { logout(); navigate("/login"); }} style={{ marginTop: 8, background: "transparent", color: "white", border: "1px solid white", borderRadius: 4, padding: "4px 8px", cursor: "pointer" }}>Sign out</button>
        </div>
      </aside>
      <main style={{ flex: 1, padding: 24, background: "#F0F3F7" }}>
        <Outlet />
      </main>
    </div>
  );
}
