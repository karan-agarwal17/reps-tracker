#!/usr/bin/env node
/**
 * Marks the pre-CLI baseline migrations as already applied on the linked
 * remote project. The live database had these applied manually (via SQL
 * editor), so `supabase db push` must be told not to re-run them.
 *
 * Usage:  npm run db:mark-applied   (requires `supabase link` first)
 */
import { execFileSync } from "node:child_process";
import { readdirSync } from "node:fs";
import { join } from "node:path";

const BASELINE_DATE_PREFIX = "20240101"; // versions applied manually before CLI adoption
const migrationsDir = join(process.cwd(), "supabase", "migrations");

const versions = readdirSync(migrationsDir)
  .filter((f) => f.endsWith(".sql") && f.startsWith(BASELINE_DATE_PREFIX))
  .map((f) => f.split("_")[0])
  .sort();

if (versions.length === 0) {
  console.error("No baseline migrations found in supabase/migrations");
  process.exit(1);
}

console.log(`Marking ${versions.length} baseline migrations as applied...`);
for (const version of versions) {
  execFileSync("supabase", ["migration", "repair", version, "--status", "applied"], {
    stdio: "inherit",
  });
}
console.log("Done. Run `npm run db:push` to apply any pending migrations.");
