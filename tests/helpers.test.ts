import { describe, expect, it } from "vitest";
import { formatDay, ieltsHeadline, ieltsMenuLabel, seatsText, type PublicBatch } from "@/lib/ielts";
import { isLkPhone, toE164 } from "@/lib/phone";
import { deriveContact, formatCommonTimes, formatHours, formatOpenDays, lkDigits, openingHoursSpecification, SETTINGS_DEFAULTS } from "@/lib/settings/schema";

describe("phone numbers", () => {
  it("normalises Sri Lankan numbers to +94", () => {
    expect(toE164("077 123 4567")).toBe("+94771234567");
    expect(toE164("0771234567")).toBe("+94771234567");
    expect(toE164("+94 77 123 4567")).toBe("+94771234567");
    expect(lkDigits("077 6 450 100")).toBe("94776450100");
  });

  it("accepts Sri Lankan numbers in every common format, and nothing else", () => {
    for (const ok of ["077 123 4567", "0771234567", "+94 77 123 4567", "94771234567", "037 7 100 170"]) expect(isLkPhone(ok)).toBe(true);
    for (const bad of ["7712345678", "077 123 456", "+1 555 123 4567", ""]) expect(isLkPhone(bad)).toBe(false);
  });
});

describe("opening hours", () => {
  it("groups consecutive days with the same hours", () => {
    expect(formatHours(SETTINGS_DEFAULTS.hours)).toBe("Mon–Sat, 8:00 AM – 5:00 PM");
    const halfSat = structuredClone(SETTINGS_DEFAULTS.hours);
    halfSat.days.sat.to = "13:00";
    expect(formatHours(halfSat)).toBe("Mon–Fri, 8:00 AM – 5:00 PM · Sat, 8:00 AM – 1:00 PM");
  });

  it("summarises open days and common times", () => {
    expect(formatOpenDays(SETTINGS_DEFAULTS.hours)).toBe("Mon–Sat");
    expect(formatCommonTimes(SETTINGS_DEFAULTS.hours)).toBe("8:00 AM – 5:00 PM");
    const varied = structuredClone(SETTINGS_DEFAULTS.hours);
    varied.days.sat.to = "13:00";
    varied.days.wed.open = false;
    expect(formatOpenDays(varied)).toBe("Mon–Tue · Thu–Sat");
    expect(formatCommonTimes(varied)).toBeNull();
  });

  it("produces Google opening-hours data", () => {
    const spec = openingHoursSpecification(SETTINGS_DEFAULTS.hours);
    expect(spec).toHaveLength(1);
    expect(spec[0]!.dayOfWeek).toHaveLength(6);
    expect(spec[0]!.opens).toBe("08:00");
  });

  it("builds WhatsApp and phone links from the settings", () => {
    const c = deriveContact(SETTINGS_DEFAULTS);
    expect(c.whatsappHref).toBe("https://wa.me/94776450100");
    expect(c.phoneHref).toBe("tel:+94377100170");
  });
});

describe("IELTS wording", () => {
  const batch: PublicBatch = { id: "1", name: "January batch", startsOn: "2027-01-12", endsOn: null, schedule: "Mon–Wed", mode: "In office", seatsLeft: 3, fee: null };

  it("formats dates and seats", () => {
    expect(formatDay("2027-01-12")).toBe("Tue, 12 Jan 2027");
    expect(seatsText(batch)).toBe("Only 3 seats left");
    expect(seatsText({ ...batch, seatsLeft: 12 })).toBe("Limited seats");
  });

  it("headline for next batch / all full / none", () => {
    expect(ieltsHeadline({ upcoming: [batch], next: batch })).toBe("Next batch starts Tue, 12 Jan 2027 · Only 3 seats left");
    expect(ieltsHeadline({ upcoming: [{ ...batch, seatsLeft: 0 }], next: null })).toMatch(/full/);
    expect(ieltsHeadline({ upcoming: [], next: null })).toMatch(/announced soon/);
  });

  it("menu label never says a batch is open when none is", () => {
    expect(ieltsMenuLabel({ upcoming: [batch], next: batch })).toBe("New batch open");
    expect(ieltsMenuLabel({ upcoming: [{ ...batch, seatsLeft: 0 }], next: null })).toBe("Join the waiting list");
    expect(ieltsMenuLabel({ upcoming: [], next: null })).toBe("Register your interest");
  });
});
