import type { Metadata } from "next";
import { NewsletterLinkPage } from "@/components/site/newsletter-link-page";

export const metadata: Metadata = { title: "Confirm your subscription", robots: { index: false, follow: false } };

export default async function ConfirmPage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  return <NewsletterLinkPage mode="confirm" token={token} />;
}
