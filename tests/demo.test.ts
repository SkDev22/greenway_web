import { afterEach, describe, expect, it, vi } from "vitest";
import { demoPasswordOk, isDemo, isDemoPublicPath } from "@/lib/demo";

const basic = (user: string, pass: string) => `Basic ${btoa(`${user}:${pass}`)}`;

describe("demo mode", () => {
  afterEach(() => vi.unstubAllEnvs());

  it("is off unless DEMO_MODE is exactly 1 (the real site never sets it)", () => {
    vi.stubEnv("DEMO_MODE", "");
    expect(isDemo()).toBe(false);
    vi.stubEnv("DEMO_MODE", "true");
    expect(isDemo()).toBe(false);
    vi.stubEnv("DEMO_MODE", "1");
    expect(isDemo()).toBe(true);
  });

  it("accepts the right password with any username", () => {
    expect(demoPasswordOk(basic("demo", "green-42"), "green-42")).toBe(true);
    expect(demoPasswordOk(basic("anything", "green-42"), "green-42")).toBe(true);
    // passwords may contain colons; only the first one separates the username
    expect(demoPasswordOk(basic("demo", "a:b"), "a:b")).toBe(true);
  });

  it("refuses a wrong, partial or missing password", () => {
    expect(demoPasswordOk(basic("demo", "green-4"), "green-42")).toBe(false);
    expect(demoPasswordOk(basic("demo", "green-420"), "green-42")).toBe(false);
    expect(demoPasswordOk(basic("demo", ""), "green-42")).toBe(false);
    expect(demoPasswordOk(null, "green-42")).toBe(false);
    expect(demoPasswordOk("Bearer xyz", "green-42")).toBe(false);
    expect(demoPasswordOk("Basic %%%not-base64", "green-42")).toBe(false);
  });

  it("lets only the daily job, health check and uploaded photos through without the password", () => {
    expect(isDemoPublicPath("/api/cron/daily")).toBe(true);
    expect(isDemoPublicPath("/api/health")).toBe(true);
    expect(isDemoPublicPath("/media/abc123")).toBe(true);
    expect(isDemoPublicPath("/")).toBe(false);
    expect(isDemoPublicPath("/admin")).toBe(false);
    expect(isDemoPublicPath("/api/auth/sign-in/email")).toBe(false);
    expect(isDemoPublicPath("/mediafoo")).toBe(false);
  });
});
