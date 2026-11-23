/**
 * Form messages by code. Server actions return codes (e.g. "phoneInvalid"), and forms turn them
 * into text here, so they can be translated later without touching the server
 * (docs/LANGUAGE-IMPLEMENTATION.md §5.10).
 */
export const FORM_MESSAGES = {
  nameRequired: "Enter your name",
  phoneInvalid: "Enter a Sri Lankan number, e.g. 077 123 4567",
  emailInvalid: "Enter a valid email, e.g. you@example.com",
  serviceRequired: "Choose a service",
  consentRequired: "Please agree so we can contact you",
  messageTooLong: "Keep your message under 2,000 characters",
  checkDetails: "Please check your details and try again.",
  verificationFailed: "The security check didn’t complete. Please wait a moment and try again.",
  tooManyRequests: "We’ve already received several messages from you. Please wait a while before sending another.",
  sendFailed: "We couldn’t send your details. Please try again.",
  formChanged: "We’ve just updated this form. Please refresh the page and answer again. Sorry about that!",
  maintenance: "Our online forms are paused for a short update. Please WhatsApp or call us, and we’ll help you straight away.",
} as const;

export type FormMessageCode = keyof typeof FORM_MESSAGES;

export function formMessage(code: string | undefined): string {
  return (code && FORM_MESSAGES[code as FormMessageCode]) || FORM_MESSAGES.checkDetails;
}
