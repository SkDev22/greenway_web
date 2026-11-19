import { Body, Button, Container, Head, Heading, Hr, Html, Preview, Text } from "@react-email/components";
import type { ContactInfo } from "@/lib/settings/schema";

/** Double opt-in: the subscription only starts when they press the button. */
export default function ConfirmSubscriptionEmail({ confirmUrl, contact }: { confirmUrl: string; contact: ContactInfo }) {
  return (
    <Html lang="en">
      <Head />
      <Preview>Please confirm your subscription to Greenway visa updates</Preview>
      <Body style={{ backgroundColor: "#F6F5F1", fontFamily: "Inter, Segoe UI, Arial, sans-serif", margin: 0, padding: "24px 12px" }}>
        <Container style={{ backgroundColor: "#ffffff", borderRadius: 16, border: "1px solid #E6E2D8", maxWidth: 520, padding: 28 }}>
          <Heading as="h1" style={{ margin: "0 0 12px", color: "#0B3B2C", fontSize: 24 }}>
            Confirm your subscription
          </Heading>
          <Text style={{ color: "#14211B", fontSize: 15, lineHeight: "24px" }}>
            Thanks for signing up for visa updates from {contact.name}: intake dates, IELTS batches, scholarship news and changes to visa rules.
            Press the button to start receiving them.
          </Text>
          <Button href={confirmUrl} style={{ backgroundColor: "#17804A", color: "#fff", padding: "12px 20px", borderRadius: 10, fontWeight: 600, fontSize: 15 }}>
            Yes, subscribe me
          </Button>
          <Text style={{ color: "#5B6B63", fontSize: 13, lineHeight: "20px", marginTop: 20 }}>
            Didn&apos;t sign up? Ignore this email and you won&apos;t hear from us. The link works for 7 days.
          </Text>
          <Hr style={{ borderColor: "#E6E2D8", margin: "20px 0" }} />
          <Text style={{ margin: 0, color: "#5B6B63", fontSize: 12, lineHeight: "18px" }}>
            {contact.name} · {contact.address} · {contact.phoneDisplay}
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
