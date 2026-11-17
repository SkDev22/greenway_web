import type { Metadata } from "next";
import { AccountForms } from "@/components/admin/account-forms";
import { TwoFactorSettings } from "@/components/admin/two-factor-settings";
import { Notice, PageHeader, Panel } from "@/components/admin/ui";
import { pendingSetup, requireStaff } from "@/lib/auth-guard";
import { ROLE_DESCRIPTIONS, ROLE_LABELS, requiresTwoFactor } from "@/lib/roles";

export const metadata: Metadata = { title: "My account" };

export default async function AccountPage() {
  const staff = await requireStaff({ allowSetup: true });
  const setup = pendingSetup(staff);

  return (
    <>
      <PageHeader title="My account" description={`${staff.email} · ${ROLE_LABELS[staff.role]}: ${ROLE_DESCRIPTIONS[staff.role]}`} />

      {(setup.password || setup.twoFactor) && (
        <Notice tone="warning">
          <strong className="block">Finish setting up your account to open the console</strong>
          <ol className="mt-1 list-decimal pl-5">
            {setup.password && <li>Replace your temporary password with your own.</li>}
            {setup.twoFactor && <li>Turn on two-factor authentication (required for your role).</li>}
          </ol>
        </Notice>
      )}

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-2">
        <AccountForms name={staff.name} passwordRequired={setup.password} />
        <Panel
          title="Two-factor authentication"
          description="After your password, sign-in asks for a 6-digit code from an authenticator app on your phone (Google Authenticator, Microsoft Authenticator or similar)."
        >
          <TwoFactorSettings enabled={staff.twoFactorEnabled} required={requiresTwoFactor(staff.role)} blockedByPassword={setup.password} />
        </Panel>
      </div>
    </>
  );
}
