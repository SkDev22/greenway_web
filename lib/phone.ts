/** Sri Lankan numbers → E.164. "077 123 4567" | "0771234567" | "+94 77 123 4567" → "+94771234567" */
export function toE164(input: string): string {
  const digits = input.replace(/\D/g, "");
  if (digits.startsWith("94") && digits.length === 11) return `+${digits}`;
  if (digits.startsWith("0") && digits.length === 10) return `+94${digits.slice(1)}`;
  return `+${digits}`; // unexpected format: keep the digits so nothing is lost
}

/** https://wa.me link for an E.164 number */
export const waLink = (e164: string) => `https://wa.me/${e164.replace(/^\+/, "")}`;
