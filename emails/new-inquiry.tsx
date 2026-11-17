import { Body, Button, Column, Container, Head, Heading, Hr, Html, Preview, Row, Section, Text } from "@react-email/components";
import type { NewInquiry } from "@/lib/inquiries";

/** Staff alert for a new enquiry. React Email escapes all values, so visitor input can't inject HTML. */

type Props = NewInquiry & { ref: string; phoneE164: string; adminUrl: string };

const ANSWER_LABELS: Record<string, string> = {
  goal: "Goal",
  dest: "Destination",
  age: "Age",
  edu: "Highest education",
  eng: "English test",
  work: "Work experience",
  budget: "Budget",
};

const colors = { deep: "#0B3B2C", primary: "#17804A", muted: "#5B6B63", border: "#E6E2D8", bg: "#F6F5F1", whatsapp: "#1FA855" };

function Field({ label, value }: { label: string; value?: string | null }) {
  if (!value) return null;
  return (
    <Row style={{ marginBottom: 6 }}>
      <Column style={{ width: 150, verticalAlign: "top", color: colors.muted, fontSize: 14 }}>{label}</Column>
      <Column style={{ verticalAlign: "top", color: "#14211B", fontSize: 14, fontWeight: 600 }}>{value}</Column>
    </Row>
  );
}

export default function NewInquiryEmail(p: Props) {
  const wa = `https://wa.me/${p.phoneE164.replace(/^\+/, "")}`;
  const answers = p.answers ? Object.entries(p.answers).filter(([, v]) => v) : [];

  return (
    <Html lang="en">
      <Head />
      <Preview>{`${p.ref} · ${p.source} · ${p.name} – ${p.service}`}</Preview>
      <Body style={{ backgroundColor: colors.bg, fontFamily: "Inter, Segoe UI, Arial, sans-serif", margin: 0, padding: "24px 12px" }}>
        <Container style={{ backgroundColor: "#ffffff", borderRadius: 16, border: `1px solid ${colors.border}`, maxWidth: 560, padding: 28 }}>
          <Text style={{ margin: 0, color: colors.primary, fontSize: 12, fontWeight: 700, letterSpacing: "0.12em", textTransform: "uppercase" }}>
            New {p.source.toLowerCase()} enquiry
          </Text>
          <Heading as="h1" style={{ margin: "6px 0 18px", color: colors.deep, fontSize: 24 }}>
            {p.name} · {p.ref}
          </Heading>

          <Section>
            <Field label="Service" value={p.service} />
            <Field label="Phone" value={p.phone} />
            <Field label="Prefers" value={p.method === "Call" ? "Phone call" : p.method} />
            <Field label="Email" value={p.email} />
          </Section>

          {p.message && (
            <Section style={{ marginTop: 12, backgroundColor: colors.bg, borderRadius: 12, padding: "12px 16px" }}>
              <Text style={{ margin: 0, color: colors.muted, fontSize: 13 }}>Message</Text>
              <Text style={{ margin: "4px 0 0", color: "#14211B", fontSize: 14, whiteSpace: "pre-wrap" }}>{p.message}</Text>
            </Section>
          )}

          {answers.length > 0 && (
            <Section style={{ marginTop: 12 }}>
              <Text style={{ margin: "0 0 8px", color: colors.muted, fontSize: 13 }}>Eligibility answers</Text>
              {answers.map(([k, v]) => (
                <Field key={k} label={ANSWER_LABELS[k] ?? k} value={v} />
              ))}
            </Section>
          )}

          <Hr style={{ borderColor: colors.border, margin: "22px 0" }} />

          <Button href={wa} style={{ backgroundColor: colors.whatsapp, color: "#fff", padding: "12px 18px", borderRadius: 10, fontWeight: 600, fontSize: 14 }}>
            WhatsApp {p.name.split(" ")[0]}
          </Button>
          <span style={{ display: "inline-block", width: 8 }} />
          <Button href={p.adminUrl} style={{ backgroundColor: colors.deep, color: "#fff", padding: "12px 18px", borderRadius: 10, fontWeight: 600, fontSize: 14 }}>
            Open in console
          </Button>

          <Text style={{ marginTop: 20, color: colors.muted, fontSize: 12 }}>
            Sent automatically by the Greenway Visa Center website. Reply to this email to answer {p.email ? p.name : "the office"}.
          </Text>
        </Container>
      </Body>
    </Html>
  );
}
