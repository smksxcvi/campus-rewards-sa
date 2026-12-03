import { createContext, useContext, useState, useEffect, useCallback, useRef } from "react";

const API = import.meta.env.VITE_API_URL ?? "http://localhost:3000";
export const API_BASE = API;
const TOKEN_KEY = "crsa_token";
const TOKEN_EVENT = "crsa:token";

export interface SessionUser {
  sub: string;
  orgId: string | null;
  roles: string[];
  mfaComplete: boolean;
  siteIds?: string[];
}

export interface LoginResult {
  accessToken?: string;
  refreshToken?: string;
  mfaRequired?: boolean;
  mfaToken?: string;
  mfaEnrolmentRequired?: boolean;
  enrolToken?: string;
  recoveryCodes?: string[];
  user?: { id: string; orgId: string | null; role: string };
}

interface AuthCtx {
  user: SessionUser | null;
  token: string | null;
  loading: boolean;
  login: (email: string, password: string) => Promise<LoginResult>;
  verifyMfa: (mfaToken: string, code: string) => Promise<void>;
  verifyRecovery: (mfaToken: string, code: string) => Promise<void>;
  beginMfaEnrolment: (enrolToken: string) => Promise<{ otpauthUrl: string; secret: string }>;
  activateMfa: (enrolToken: string, code: string) => Promise<string[]>;
  logout: () => Promise<void>;
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>;
}

const AuthContext = createContext<AuthCtx | null>(null);

function readToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

function storeToken(value: string | null) {
  try {
    if (value) localStorage.setItem(TOKEN_KEY, value);
    else localStorage.removeItem(TOKEN_KEY);
  } catch {
    // Storage can be blocked; the in-memory token still works for this tab.
  }
  window.dispatchEvent(new CustomEvent(TOKEN_EVENT, { detail: value }));
}

let refreshInFlight: Promise<string | null> | null = null;

/** Exchange the httpOnly refresh cookie for a new access token (single-flight). */
export function refreshAccessToken(): Promise<string | null> {
  if (!refreshInFlight) {
    refreshInFlight = fetch(`${API}/auth/refresh`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: "{}",
    })
      .then(async (response) => {
        if (!response.ok) {
          storeToken(null);
          return null;
        }
        const data = (await response.json()) as { accessToken?: string };
        if (!data.accessToken) return null;
        storeToken(data.accessToken);
        return data.accessToken;
      })
      .catch(() => null)
      .finally(() => {
        refreshInFlight = null;
      });
  }
  return refreshInFlight;
}

async function fetchMe(token: string): Promise<SessionUser | null> {
  const response = await fetch(`${API}/auth/me`, {
    headers: { Authorization: `Bearer ${token}` },
    credentials: "include",
  });
  if (!response.ok) return null;
  return (await response.json()) as SessionUser;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [token, setToken] = useState<string | null>(() => readToken());
  const [user, setUser] = useState<SessionUser | null>(null);
  const [loading, setLoading] = useState(true);
  const mounted = useRef(true);

  useEffect(() => {
    mounted.current = true;
    const onToken = (event: Event) => {
      setToken((event as CustomEvent<string | null>).detail ?? readToken());
    };
    window.addEventListener(TOKEN_EVENT, onToken);
    return () => {
      mounted.current = false;
      window.removeEventListener(TOKEN_EVENT, onToken);
    };
  }, []);

  const loadMe = useCallback(async (accessToken: string): Promise<boolean> => {
    const me = await fetchMe(accessToken);
    if (!mounted.current) return Boolean(me);
    if (me) {
      setUser(me);
      return true;
    }
    setUser(null);
    return false;
  }, []);

  const acceptSession = useCallback(
    async (result: LoginResult) => {
      if (!result.accessToken) return;
      storeToken(result.accessToken);
      setToken(result.accessToken);
      await loadMe(result.accessToken);
    },
    [loadMe],
  );

  useEffect(() => {
    let cancelled = false;
    const bootstrap = async () => {
      const existing = readToken();
      if (existing && (await loadMe(existing))) {
        if (!cancelled) setLoading(false);
        return;
      }
      const refreshed = await refreshAccessToken();
      if (refreshed) await loadMe(refreshed);
      if (!cancelled) setLoading(false);
    };
    void bootstrap();
    return () => {
      cancelled = true;
    };
  }, [loadMe]);

  const login = async (email: string, password: string): Promise<LoginResult> => {
    const response = await fetch(`${API}/auth/login`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password }),
    });
    if (!response.ok) {
      if (response.status === 429) throw new Error("Too many attempts. Wait a minute and try again.");
      throw new Error("Email or password is incorrect.");
    }
    const data = (await response.json()) as LoginResult;
    if (data.accessToken) await acceptSession(data);
    return data;
  };

  const verifyMfa = async (mfaToken: string, code: string) => {
    const response = await fetch(`${API}/auth/mfa/verify`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mfaToken, code }),
    });
    if (!response.ok) throw new Error("That authenticator code was not accepted.");
    await acceptSession((await response.json()) as LoginResult);
  };

  const verifyRecovery = async (mfaToken: string, code: string) => {
    const response = await fetch(`${API}/auth/mfa/recovery`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ mfaToken, code }),
    });
    if (!response.ok) throw new Error("That recovery code is invalid or has already been used.");
    await acceptSession((await response.json()) as LoginResult);
  };

  const beginMfaEnrolment = async (enrolToken: string) => {
    const response = await fetch(`${API}/auth/mfa/enrol`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enrolToken }),
    });
    if (!response.ok) throw new Error("MFA enrolment could not be started. Sign in again.");
    return (await response.json()) as { otpauthUrl: string; secret: string };
  };

  const activateMfa = async (enrolToken: string, code: string): Promise<string[]> => {
    const response = await fetch(`${API}/auth/mfa/activate`, {
      method: "POST",
      credentials: "include",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ enrolToken, code }),
    });
    if (!response.ok) throw new Error("That authenticator code was not accepted.");
    const data = (await response.json()) as LoginResult;
    await acceptSession(data);
    return data.recoveryCodes ?? [];
  };

  const logout = async () => {
    try {
      await fetch(`${API}/auth/logout`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: "{}",
      });
    } finally {
      storeToken(null);
      setToken(null);
      setUser(null);
    }
  };

  const changePassword = async (currentPassword: string, newPassword: string) => {
    const response = await fetch(`${API}/auth/password`, {
      method: "POST",
      credentials: "include",
      headers: {
        "Content-Type": "application/json",
        ...(readToken() ? { Authorization: `Bearer ${readToken()}` } : {}),
      },
      body: JSON.stringify({ currentPassword, newPassword }),
    });
    if (!response.ok) {
      const text = await response.text();
      throw new Error(text || "The password could not be changed.");
    }
    // Changing the password revokes every session, including this one.
    storeToken(null);
    setToken(null);
    setUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        token,
        loading,
        login,
        verifyMfa,
        verifyRecovery,
        beginMfaEnrolment,
        activateMfa,
        logout,
        changePassword,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error("useAuth outside provider");
  return ctx;
}

/**
 * Fetch a JSON API resource. A 401 triggers one refresh-and-retry so an
 * expired 15-minute access token does not sign the user out mid-task.
 */
export async function apiFetch(path: string, token: string | null, init?: RequestInit) {
  const call = (accessToken: string | null) =>
    fetch(`${API}${path}`, {
      ...init,
      credentials: "include",
      headers: {
        ...(init?.body ? { "Content-Type": "application/json" } : {}),
        ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        ...(init?.headers ?? {}),
      },
    });

  let response = await call(token);
  if (response.status === 401) {
    const refreshed = await refreshAccessToken();
    if (refreshed) response = await call(refreshed);
  }
  if (!response.ok) throw new Error(`${response.status} ${await response.text()}`);
  if (response.status === 204) return null;
  const text = await response.text();
  return text ? JSON.parse(text) : null;
}
