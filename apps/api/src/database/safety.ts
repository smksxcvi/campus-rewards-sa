const LOCAL_DATABASE_HOSTS = new Set(["localhost", "127.0.0.1", "::1", "[::1]"]);
const LOCAL_DATABASE_NAMES = new Set(["crsa", "crsa_demo", "crsa_test"]);

/**
 * Guard destructive/demo-only database operations. This is intentionally
 * stricter than the API connection guard: demo data and resets are only
 * allowed against an explicitly local CRSA database.
 */
export function assertSafeDemoDatabase(
  connectionString = process.env.DATABASE_URL ?? "postgres://crsa:crsa@localhost:5432/crsa",
  nodeEnv = process.env.NODE_ENV,
): void {
  if (nodeEnv === "production") {
    throw new Error("Demo database operations are disabled when NODE_ENV=production.");
  }

  let url: URL;
  try {
    url = new URL(connectionString);
  } catch {
    throw new Error("Demo database operations require a valid DATABASE_URL.");
  }

  if (url.protocol !== "postgres:" && url.protocol !== "postgresql:") {
    throw new Error("Demo database operations require a PostgreSQL DATABASE_URL.");
  }

  const databaseName = decodeURIComponent(url.pathname.replace(/^\\//, ""));
  if (!LOCAL_DATABASE_HOSTS.has(url.hostname) || !LOCAL_DATABASE_NAMES.has(databaseName)) {
    throw new Error(
      "Refusing demo database operation: DATABASE_URL must target localhost and a database named crsa, crsa_demo or crsa_test.",
    );
  }
}
