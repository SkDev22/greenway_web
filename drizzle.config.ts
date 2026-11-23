import { config } from "dotenv";
import { defineConfig } from "drizzle-kit";

// drizzle-kit runs outside Next.js, so load the env file ourselves.
// Default .env.local; set ENV_FILE to migrate another database, e.g. ENV_FILE=.env.demo.local (docs/DEMO-DEPLOYMENT.md)
const envFile = process.env.ENV_FILE || ".env.local";
config({ path: envFile, quiet: true });

if (!process.env.DATABASE_URL) throw new Error(`DATABASE_URL is not set in ${envFile}`);
console.log(`Using the database from ${envFile}`);

export default defineConfig({
  schema: ["./lib/db/schema.ts", "./lib/db/auth-schema.ts"],
  out: "./drizzle",
  dialect: "postgresql",
  dbCredentials: { url: process.env.DATABASE_URL },
  strict: true,
  verbose: true,
});
