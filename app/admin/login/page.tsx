import type { Metadata } from "next";
import { Suspense } from "react";
import { redirect } from "next/navigation";
import { LoginForm } from "@/components/admin/login-form";
import { GlobeIcon } from "@/components/icons";
import { getStaff } from "@/lib/auth-guard";

export const metadata: Metadata = { title: "Sign in" };

export default async function LoginPage() {
  if (await getStaff()) redirect("/admin");

  return (
    <div className="flex min-h-dvh items-center justify-center bg-[#F6F5F1] px-4 py-10">
      <div className="w-full max-w-[420px]">
        <div className="mb-6 flex items-center justify-center gap-2.5">
          <span className="inline-flex size-10 items-center justify-center rounded-[12px] bg-deep text-gold-light">
            <GlobeIcon size={22} strokeWidth={2} />
          </span>
          <span className="flex flex-col leading-[1.1]">
            <strong className="font-display text-lg text-heading">Greenway</strong>
            <span className="text-xs text-muted">Staff console</span>
          </span>
        </div>
        <div className="rounded-3xl border border-[#E6E2D8] bg-white p-6 shadow-[0_30px_60px_-40px_rgb(11_59_44/0.45)] md:p-8">
          <Suspense>
            <LoginForm />
          </Suspense>
        </div>
        <p className="mt-5 text-center text-[13px] text-muted">Staff only. Forgot your password? Ask an admin to reset it.</p>
      </div>
    </div>
  );
}
