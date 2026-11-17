import type { Metadata } from "next";

// Applies to every /admin page, including the login page: keep the console out of search engines.
export const metadata: Metadata = {
  title: { default: "Staff console", template: "%s · Greenway staff console" },
  robots: { index: false, follow: false },
};

export default function AdminRootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return children;
}
