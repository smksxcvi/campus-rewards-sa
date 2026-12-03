import { fileURLToPath } from "node:url";
import { migrate } from "drizzle-orm/node-postgres/migrator";
import { db, pool } from "./db.js";

/**
 * Applies pending SQL migrations at container start.
 *
 * Dev uses `pnpm db:migrate` (drizzle-kit); this runner ships inside the API
 * image so a fresh database becomes usable without extra tooling. The Docker
 * build copies `src/database/migrations` next to the compiled file, and
 * MIGRATIONS_DIR can override the location.
 */
const DEFAULT_DIR = fileURLToPath(new URL("./migrations", import.meta.url));

async function main() {
  const folder = process.env.MIGRATIONS_DIR ?? DEFAULT_DIR;
  await migrate(db, { migrationsFolder: folder });
  console.log(`migrations applied from ${folder}`);
}

main()
  .catch((error) => {
    console.error("migration failed", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
