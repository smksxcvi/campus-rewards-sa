import { Routes, Route, Navigate } from "react-router-dom";
import SiteLayout from "./components/SiteLayout";
import Layout from "./components/Layout";
import Protected from "./components/Protected";
import { useAuth } from "./lib/auth";
import Login from "./pages/Login";
import Landing from "./pages/Landing";
import AudiencePage from "./pages/AudiencePage";
import Dashboard from "./pages/Dashboard";
import Collections from "./pages/Collections";
import Verify from "./pages/Verify";
import Reports from "./pages/Reports";
import Transfers from "./pages/Transfers";
import Account from "./pages/Account";
import Admin from "./pages/Admin";
import Faq from "./pages/Faq";
import Privacy from "./pages/Privacy";
import Terms from "./pages/Terms";
import Contact from "./pages/Contact";
import { AUDIENCE_CONTENT } from "./content/site";

function RequireRole({ roles, children }: { roles: string[]; children: React.ReactNode }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user || !user.roles.some((role) => roles.includes(role))) {
    return <Navigate to="/dashboard" replace />;
  }
  return <>{children}</>;
}

export default function App() {
  return (
    <Routes>
      <Route element={<SiteLayout />}>
        <Route path="/" element={<Landing />} />
        <Route path="/universities" element={<AudiencePage audience={AUDIENCE_CONTENT.universities} />} />
        <Route path="/students" element={<AudiencePage audience={AUDIENCE_CONTENT.students} />} />
        <Route path="/brands" element={<AudiencePage audience={AUDIENCE_CONTENT.brands} />} />
        <Route
          path="/recovery-partners"
          element={<AudiencePage audience={AUDIENCE_CONTENT["recovery-partners"]} />}
        />
        <Route path="/faq" element={<Faq />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/contact" element={<Contact />} />
      </Route>
      <Route path="/login" element={<Login />} />
      <Route
        element={
          <Protected>
            <Layout />
          </Protected>
        }
      >
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/collections" element={<Collections />} />
        <Route
          path="/verify"
          element={
            <RequireRole roles={["verifier", "org_admin", "platform_admin"]}>
              <Verify />
            </RequireRole>
          }
        />
        <Route path="/reports" element={<Reports />} />
        <Route
          path="/transfers"
          element={
            <RequireRole roles={["transfers_officer", "org_admin", "platform_admin"]}>
              <Transfers />
            </RequireRole>
          }
        />
        <Route path="/account" element={<Account />} />
        <Route
          path="/admin"
          element={
            <RequireRole roles={["platform_admin", "org_admin"]}>
              <Admin />
            </RequireRole>
          }
        />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
