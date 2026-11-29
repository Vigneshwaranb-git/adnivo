// Local development helper: marks an email as verified in the LOCAL database.
// Usage: npm run dev:verify -- you@example.com
import { config } from "dotenv";
import pg from "pg";

config({ path: ".env.local", quiet: true });

const email = process.argv[2]?.trim().toLowerCase();
const url = process.env.DATABASE_URL ?? "";
if (process.env.NODE_ENV === "production") throw new Error("Refusing to run in production.");
if (!email) throw new Error("Usage: npm run dev:verify -- <email>");
if (!/@(localhost|127\.0\.0\.1)[:/]|localhost|127\.0\.0\.1/.test(url)) throw new Error("DATABASE_URL is not local; refusing.");

async function main() {
  const client = new pg.Client({ connectionString: url });
  await client.connect();
  const r = await client.query('update "user" set email_verified = true where lower(email) = $1', [email]);
  await client.end();
  console.log(r.rowCount ? `Verified ${email}` : `No user found for ${email}`);
}

main().catch((e) => {
  console.error(e.message);
  process.exit(1);
});
