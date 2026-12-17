// One-off: creates the Trimline tables in your Neon database from db/schema.sql.
// Run:  node --env-file=.env.local scripts/setup-db.mjs
// Safe to re-run (the SQL uses "if not exists"). Prints no secrets.
import { readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error(
    "DATABASE_URL is missing. Put it in .env.local and run with --env-file=.env.local",
  );
  process.exit(1);
}

// Drop comment lines, then split into single statements (Neon HTTP runs one at a time).
const statements = readFileSync("db/schema.sql", "utf8")
  .split("\n")
  .filter((line) => !line.trim().startsWith("--"))
  .join("\n")
  .split(";")
  .map((s) => s.trim())
  .filter(Boolean);

const sql = neon(url);
try {
  for (const statement of statements) {
    await sql.query(statement);
  }
  const rows = await sql.query(
    "select table_name from information_schema.tables where table_schema = 'public' order by table_name",
  );
  console.log(
    `Ran ${statements.length} statements. Tables now in your database:`,
  );
  for (const r of rows) console.log(" -", r.table_name);
} catch (err) {
  console.error(
    "Database setup failed:",
    err instanceof Error ? err.message : err,
  );
  process.exit(1);
}
