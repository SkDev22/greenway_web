import { createAuthClient } from "better-auth/react";
import { twoFactorClient } from "better-auth/client/plugins";

/** Browser-side auth calls: sign in, sign out, two-factor setup and verification. */
export const authClient = createAuthClient({
  // Sign-in returns { twoFactorRedirect: true } instead of redirecting; the login page handles it.
  plugins: [twoFactorClient()],
});
