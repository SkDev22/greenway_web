import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";

// Better Auth endpoints: sign-in, sign-out, session, two-factor (see lib/auth.ts)
export const { GET, POST } = toNextJsHandler(auth);
