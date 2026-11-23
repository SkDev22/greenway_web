/**
 * True for a Sri Lankan number as people type it: "077 123 4567", "0771234567",
 * "+94 77 123 4567", "94771234567" (10 digits starting 0, or 11 digits starting 94).
 * Shared by every form (public, admin and site settings) so they all accept the same numbers.
 */
export function isLkPhone(input: string): boolean {
  const d = input.replace(/\D/g, "");
  return (d.length === 10 && d.startsWith("0")) || (d.length === 11 && d.startsWith("94"));
}

/** Sri Lankan numbers → E.164. "077 123 4567" | "0771234567" | "+94 77 123 4567" → "+94771234567" */
export function toE164(input: string): string {
  const digits = input.replace(/\D/g, "");
  if (digits.startsWith("94") && digits.length === 11) return `+${digits}`;
  if (digits.startsWith("0") && digits.length === 10) return `+94${digits.slice(1)}`;
  return `+${digits}`; // unexpected format: keep the digits so nothing is lost
}

/** https://wa.me link for an E.164 number */
export const waLink = (e164: string) => `https://wa.me/${e164.replace(/^\+/, "")}`;
