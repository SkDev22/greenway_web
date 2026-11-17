import { Body, Container, Head, Heading, Hr, Html, Link, Preview, Text } from "@react-email/components";
import type { ContactInfo } from "@/lib/settings/schema";
import type { InquiryMethod } from "@/lib/inquiries";

/** Confirmation to the visitor. Deliberately short: no copy of their message or answers. */

type Props = { name: string; ref: string; method: InquiryMethod; contact: ContactInfo };

const colors = { deep: "#0B3B2C", primary: "#17804A", muted: "#5B6B63", border: "#E6E2D8", bg: "#F6F5F1" };
const methodText: Record<InquiryMethod, string> = { WhatsApp: "WhatsApp", Call: "phone", Email: "email" };

export default function InquiryReceivedEmail({ name, ref, method, contact }: Props) {
  const firstName = name.split(" ")[0] || "there";
  return (
    <Html lang="en">
      <Head />
      <Preview>{`Thank you, ${firstName}. Your reference is ${ref}.`}</Preview>
      <Body style={{ backgroundColor: colors.bg, fontFamily: "Inter, Segoe UI, Arial, sans-serif", margin: 0, padding: "24px 12px" }}>
        <Container style={{ backgroundColor: "#ffffff", borderRadius: 16, border: `1px solid ${colors.border}`, maxWidth: 520, padding: 28 }}>
          <Heading as="h1" style={{ margin: "0 0 12px", color: colors.deep, fontSize: 24 }}>
            Thank you, {firstName}
          </Heading>
          <Text style={{ color: "#14211B", fontSize: 15, lineHeight: "24px" }}>
            We&apos;ve received your enquiry. A consultant will contact you by {methodText[method]} within one working day.
          </Text>
          <Text style={{ color: "#14211B", fontSize: 15 }}>
            Your reference: <strong>{ref}</strong>
          </Text>
          <Text style={{ color: colors.muted, fontSize: 14, lineHeight: "22px" }}>
            Need us sooner? WhatsApp{" "}
            <Link href={contact.whatsappHref} style={{ color: colors.primary }}>
              {contact.whatsappDisplay}
            </Link>{" "}
            or call{" "}
            <Link href={contact.phoneHref} style={{ color: colors.primary }}>
              {contact.phoneDisplay}
            </Link>
            . Office hours: {contact.hours}.
          </Text>
          <Hr style={{ borderColor: colors.border, margin: "20px 0" }} />
          <Text style={{ margin: 0, color: colors.muted, fontSize: 12, lineHeight: "18px" }}>
            {contact.name} · {contact.address}
            <br />
            Consultations are always free. You received this email because you sent an enquiry on our website.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
