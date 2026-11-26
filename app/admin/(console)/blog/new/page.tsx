import type { Metadata } from "next";
import { BlogEditor } from "@/components/admin/blog-editor";
import { PageHeader } from "@/components/admin/ui";
import { requirePermission } from "@/lib/auth-guard";
import { todayInColombo } from "@/lib/ielts";

export const metadata: Metadata = { title: "New article" };

export default async function NewArticlePage() {
  await requirePermission("content.manage");
  return (
    <>
      <PageHeader title="New article" description="Saved as a draft until you press Publish. Drafts are never shown on the website." />
      <BlogEditor
        id={null}
        wasPublished={false}
        initial={{
          title: "",
          slug: "",
          excerpt: "",
          category: "news",
          author: "Greenway Visa Center team",
          publishedOn: todayInColombo(),
          status: "draft",
          cover: { kind: "library", key: "office" },
          coverPosition: "center",
          body: [{ type: "p", text: "" }],
        }}
      />
    </>
  );
}
