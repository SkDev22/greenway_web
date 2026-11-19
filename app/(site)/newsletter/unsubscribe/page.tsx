import type { Metadata } from "next";
import { NewsletterLinkPage } from "@/components/site/newsletter-link-page";

export const metadata: Metadata = { title: "Unsubscribe", robots: { index: false, follow: false } };

export default async function UnsubscribePage({ searchParams }: { searchParams: Promise<{ token?: string }> }) {
  const { token = "" } = await searchParams;
  return <NewsletterLinkPage mode="unsubscribe" token={token} />;
}
