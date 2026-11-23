import { describe, expect, it } from "vitest";
import { nextColomboMidnight, staffSessionExpiry } from "@/lib/staff-session";

/** A moment in Sri Lanka time, e.g. at("2026-11-24", "09:00") */
const at = (day: string, time: string) => new Date(`${day}T${time}:00+05:30`);

describe("staff sessions end at the end of the day", () => {
  it("finds the next midnight in Sri Lanka, whatever the UTC date", () => {
    expect(nextColomboMidnight(at("2026-11-24", "09:00")).toISOString()).toBe(at("2026-11-25", "00:00").toISOString());
    // 02:00 in Colombo is still the previous day in UTC
    expect(nextColomboMidnight(at("2026-11-25", "02:00")).toISOString()).toBe(at("2026-11-26", "00:00").toISOString());
  });

  it("a morning sign-in lasts until midnight", () => {
    expect(staffSessionExpiry(at("2026-11-24", "08:15")).toISOString()).toBe(at("2026-11-25", "00:00").toISOString());
  });

  it("never lasts more than 16 hours", () => {
    // 07:00 + 16h = 23:00, before midnight
    expect(staffSessionExpiry(at("2026-11-24", "07:00")).toISOString()).toBe(at("2026-11-24", "23:00").toISOString());
  });

  it("a late sign-in still gets an hour", () => {
    expect(staffSessionExpiry(at("2026-11-24", "23:50")).toISOString()).toBe(at("2026-11-25", "00:50").toISOString());
  });
});
