import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import * as appSchema from "./schema";
import * as authSchema from "./auth-schema";

const schema = { ...appSchema, ...authSchema };

/*
 * Drizzle client over Neon's HTTP driver: fastest for one-off queries from serverless functions.
 * It has no interactive transactions; use db.batch([...]) when several writes must succeed together.
 * Only import this from server code (server actions, route handlers, server components).
 */

const url = process.env.DATABASE_URL;
if (!url) throw new Error("DATABASE_URL is not set. Add it to .env.local (see .env.example).");

export const db = drizzle({ client: neon(url), schema });
export { schema };
