import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema/index.js";

const pool = new Pool({ connectionString: process.env.DATABASE_URL ?? "postgres://crsa:crsa@localhost:5432/crsa" });
export const db = drizzle(pool, { schema });
export { pool };
