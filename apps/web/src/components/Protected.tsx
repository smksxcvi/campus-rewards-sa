import { Navigate } from "react-router-dom";
import { useAuth } from "../lib/auth";

export default function Protected({ children }: { children: React.ReactNode }) {
  const { user, loading, token } = useAuth();
  if (loading) return <div style={{ padding: 40 }}>Loading…</div>;
  if (!token || !user) return <Navigate to="/login" replace />;
  return <>{children}</>;
}
