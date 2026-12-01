import { createContext, useContext, useState, useEffect, useCallback } from "react";

const API = import.meta.env.VITE_API_URL ?? "http://localhost:3000";
export const API_BASE = API;

interface User { sub: string; orgId: string | null; roles: string[]; mfaComplete: boolean; }
interface AuthCtx { user: User | null; token: string | null; login: (email: string, password: string) => Promise<void>; logout: () => void; loading: boolean; }

const AuthContext = createContext<AuthCtx | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(() => localStorage.getItem("crsa_token"));
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(true);

  const loadMe = useCallback(async (t: string) => {
    const r = await fetch(`${API}/auth/me`, { headers: { Authorization: `Bearer ${t}` } });
    if (!r.ok) { setToken(null); localStorage.removeItem("crsa_token"); setUser(null); return; }
    const u = await r.json();
    setUser(u);
  }, []);

  useEffect(() => {
    if (token) loadMe(token).finally(() => setLoading(false));
    else setLoading(false);
  }, [token, loadMe]);

  const login = async (email: string, password: string) => {
    const r = await fetch(`${API}/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password }) });
    if (!r.ok) throw new Error("invalid credentials");
    const data = await r.json();
    if (data.mfaRequired) throw new Error("MFA required (not yet wired in this UI)");
    setToken(data.accessToken);
    localStorage.setItem("crsa_token", data.accessToken);
    setUser(data.user ? { ...data.user, mfaComplete: true } : null);
    await loadMe(data.accessToken);
  };

  const logout = () => { setToken(null); setUser(null); localStorage.removeItem("crsa_token"); };

  return <AuthContext.Provider value={{ user, token, login, logout, loading }}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth outside provider");
  return ctx;
}

export async function apiFetch(path: string, token: string | null, init?: RequestInit) {
  const r = await fetch(`${API}${path}`, {
    ...init,
    headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}), ...(init?.headers ?? {}) },
  });
  if (!r.ok) throw new Error(`${r.status} ${await r.text()}`);
  return r.json();
}
