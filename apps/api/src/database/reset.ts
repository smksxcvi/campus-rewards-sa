import { pool } from "./db.js";
import { assertSafeDemoDatabase } from "./safety.js";

/** Truncate only an explicitly local CRSA database; preserve migration history. */
async function main() {
  assertSafeDemoDatabase();
  if (!process.argv.includes("--yes")) throw new Error("Refusing to delete data. Re-run with --yes to confirm.");
  const { rows } = await pool.query<{ tablename: string }>(
    "select tablename from pg_tables where schemaname = 'public' order by tablename",
  );
  if (rows.length === 0) { console.log("no public tables to reset"); return; }
  const tables = rows.map((row) => '"public"."' + row.tablename.replace(/"/g, '""') + '"').join(", ");
  await pool.query("TRUNCATE TABLE " + tables + " RESTART IDENTITY CASCADE");
  console.log("truncated " + rows.length + " public tables (migration history kept)");
}
main().catch((error) => { console.error(error instanceof Error ? error.message : error); process.exitCode = 1; })
  .finally(async () => { await pool.end(); });
