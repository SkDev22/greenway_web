"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import {
  changeRole,
  createStaff,
  removeStaff,
  resetPassword,
  resetTwoFactor,
  setDisabled,
  signOutStaff,
  type StaffActionResult,
} from "@/app/admin/(console)/staff/actions";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import { CheckIcon, CloseIcon, CopyIcon, ShieldCheckIcon } from "@/components/icons";
import { adminControl, formatDateTime, Notice, Panel } from "@/components/admin/ui";
import { ROLE_DESCRIPTIONS, ROLE_LABELS, type Role } from "@/lib/roles";
import { cn } from "@/lib/utils";

export type StaffRow = {
  id: string;
  name: string;
  email: string;
  role: Role;
  banned: boolean;
  twoFactorEnabled: boolean;
  mustChangePassword: boolean;
  createdAt: string;
  lastSignIn: string | null;
};

const roleVariant = { super_admin: "featured", admin: "info", consultant: "mint", content_editor: "cream" } as const;

export function StaffManager({ staff, actorId, assignableRoles }: { staff: StaffRow[]; actorId: string; assignableRoles: Role[] }) {
  const [adding, setAdding] = useState(false);
  const [managing, setManaging] = useState<StaffRow | null>(null);
  const [result, setResult] = useState<StaffActionResult | null>(null);

  // Keep the open dialog in sync after the list refreshes
  const current = managing ? (staff.find((s) => s.id === managing.id) ?? null) : null;

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted">{staff.length} {staff.length === 1 ? "person" : "people"}</p>
        <Button onClick={() => { setResult(null); setAdding(true); }}>Add staff member</Button>
      </div>

      {result && !adding && !managing && <ResultNotice result={result} />}

      <div className="overflow-hidden rounded-2xl border border-[#E6E2D8] bg-white">
        <div className="relative overflow-x-auto">
          <table className="w-full min-w-[760px] border-collapse text-sm">
            <thead>
              <tr className="bg-[#FBFAF6] text-left text-xs tracking-[.06em] text-muted uppercase">
                <th scope="col" className="px-4 py-3">Name</th>
                <th scope="col" className="px-4 py-3">Role</th>
                <th scope="col" className="px-4 py-3">Status</th>
                <th scope="col" className="px-4 py-3">Last sign-in</th>
                <th scope="col" className="px-4 py-3 text-right"><span className="sr-only">Actions</span></th>
              </tr>
            </thead>
            <tbody>
              {staff.map((s) => {
                const self = s.id === actorId;
                const manageable = !self && assignableRoles.includes(s.role);
                return (
                  <tr key={s.id} className="border-t border-[#EEEAE0]">
                    <td className="px-4 py-3">
                      <strong className="block text-heading">{s.name}{self && <span className="ml-1.5 font-normal text-muted">(you)</span>}</strong>
                      <span className="text-muted">{s.email}</span>
                    </td>
                    <td className="px-4 py-3"><Badge variant={roleVariant[s.role]}>{ROLE_LABELS[s.role]}</Badge></td>
                    <td className="px-4 py-3">
                      <div className="flex flex-wrap gap-1.5">
                        {s.banned ? <Badge variant="error">Disabled</Badge> : <Badge variant="mint">Active</Badge>}
                        {s.twoFactorEnabled && <Badge variant="neutral"><ShieldCheckIcon size={12} /> 2FA</Badge>}
                        {s.mustChangePassword && !s.banned && <Badge variant="cream">Setup pending</Badge>}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-muted">{s.lastSignIn ? formatDateTime(s.lastSignIn) : "Never"}</td>
                    <td className="px-4 py-3 text-right">
                      {manageable ? (
                        <button type="button" onClick={() => { setResult(null); setManaging(s); }} className={cn(adminControl, "h-10 font-semibold hover:bg-[#F3F0E8]")}>
                          Manage
                        </button>
                      ) : self ? (
                        <a href="/admin/account" className="text-sm font-semibold">My account</a>
                      ) : null}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      {adding && <AddStaffDialog roles={assignableRoles} onClose={() => setAdding(false)} />}
      {current && <ManageDialog member={current} roles={assignableRoles} onClose={() => setManaging(null)} onResult={setResult} />}
    </>
  );
}

/* ---------- Dialog shell (native <dialog>: focus trap, Esc to close) ---------- */

function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    ref.current?.showModal();
  }, []);
  return (
    <dialog
      ref={ref}
      aria-labelledby="dlg-h"
      onClose={onClose}
      onClick={(e) => e.target === e.currentTarget && ref.current?.close()}
      className="m-auto w-[min(520px,calc(100%-32px))] rounded-2xl border border-[#E6E2D8] bg-white p-0 text-ink shadow-[0_40px_80px_-30px_rgb(0_0_0/0.45)] backdrop:bg-ink/40"
    >
      <div className="flex max-h-[calc(100dvh-48px)] flex-col gap-4 overflow-y-auto p-6">
        <div className="flex items-start justify-between gap-3">
          <h2 id="dlg-h" className="font-display text-[22px] text-heading">{title}</h2>
          <button type="button" onClick={() => ref.current?.close()} aria-label="Close" className="inline-flex size-10 shrink-0 items-center justify-center rounded-[10px] border border-[#DAD5C8]">
            <CloseIcon size={18} />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}

function TempPassword({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <div className="flex flex-col gap-2 rounded-xl bg-[#F6F5F1] p-4">
      <span className="text-[13px] text-muted">Temporary password (shown once)</span>
      <div className="flex flex-wrap items-center gap-3">
        <code className="font-mono text-lg tracking-wide text-heading select-all">{value}</code>
        <Button type="button" variant="outline" size="sm" onClick={async () => { await navigator.clipboard.writeText(value); setCopied(true); }}>
          {copied ? <CheckIcon size={16} /> : <CopyIcon size={16} />}
          {copied ? "Copied" : "Copy"}
        </Button>
      </div>
      <span className="text-[13px] text-muted">Give it to them in person or by phone, not by email. They&apos;ll choose their own password when they sign in.</span>
    </div>
  );
}

function ResultNotice({ result }: { result: StaffActionResult }) {
  if (!result.ok) return <Notice tone="error">{result.error}</Notice>;
  return (
    <div className="flex flex-col gap-3">
      <Notice tone="success">{result.message}</Notice>
      {result.tempPassword && <TempPassword value={result.tempPassword} />}
    </div>
  );
}

/* ---------- Add ---------- */

function AddStaffDialog({ roles, onClose }: { roles: Role[]; onClose: () => void }) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<StaffActionResult | null>(null);
  const [role, setRole] = useState<Role>(roles.includes("consultant") ? "consultant" : roles[0]!);

  const submit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    start(async () => setResult(await createStaff({ name: String(f.get("name")), email: String(f.get("email")), role })));
  };

  return (
    <Dialog title="Add staff member" onClose={onClose}>
      {result?.ok ? (
        <>
          <ResultNotice result={result} />
          <Button className="self-start" onClick={onClose}>Done</Button>
        </>
      ) : (
        <form onSubmit={submit} className="flex flex-col gap-3.5" noValidate>
          {result && !result.ok && <Notice tone="error">{result.error}</Notice>}
          <Field label="Full name" htmlFor="st-name">
            <input id="st-name" name="name" autoComplete="off" className={inputClass} />
          </Field>
          <Field label="Email" htmlFor="st-email" hint="(they sign in with this)">
            <input id="st-email" name="email" type="email" autoComplete="off" className={inputClass} />
          </Field>
          <fieldset className="m-0 border-0 p-0">
            <legend className="mb-2 p-0 text-sm font-semibold">Role</legend>
            <div className="flex flex-col gap-2">
              {roles.map((r) => (
                <label key={r} className="flex cursor-pointer items-start gap-3 rounded-xl border border-[#E6E2D8] p-3 has-checked:border-primary has-checked:bg-mint/40">
                  <input type="radio" name="role" value={r} checked={role === r} onChange={() => setRole(r)} className="mt-0.5 size-5 accent-primary" />
                  <span>
                    <strong className="block text-sm text-heading">{ROLE_LABELS[r]}</strong>
                    <span className="text-[13px] text-muted">{ROLE_DESCRIPTIONS[r]}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>
          <Button type="submit" disabled={pending} className="self-start">{pending ? "Adding…" : "Add and create password"}</Button>
        </form>
      )}
    </Dialog>
  );
}

/* ---------- Manage ---------- */

function ManageDialog({ member, roles, onClose, onResult }: { member: StaffRow; roles: Role[]; onClose: () => void; onResult: (r: StaffActionResult) => void }) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<StaffActionResult | null>(null);
  const [role, setRole] = useState<Role>(member.role);

  const act = (fn: () => Promise<StaffActionResult>, confirmText?: string, closeAfter = false) => {
    if (confirmText && !window.confirm(confirmText)) return;
    start(async () => {
      const r = await fn();
      if (closeAfter && r.ok) {
        onResult(r);
        onClose();
      } else setResult(r);
    });
  };

  return (
    <Dialog title={member.name} onClose={onClose}>
      <p className="-mt-2 text-sm text-muted">{member.email} · added {formatDateTime(member.createdAt)}</p>
      {result && <ResultNotice result={result} />}

      <Panel className="p-4 md:p-4">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
          <div className="flex flex-1 flex-col gap-1.5">
            <label htmlFor="mg-role" className="text-sm font-semibold">Role</label>
            <select id="mg-role" value={role} onChange={(e) => setRole(e.target.value as Role)} className={adminControl}>
              {roles.map((r) => <option key={r} value={r}>{ROLE_LABELS[r]}</option>)}
            </select>
          </div>
          <Button variant="outline" size="sm" disabled={pending || role === member.role} onClick={() => act(() => changeRole({ userId: member.id, role }))}>
            Save role
          </Button>
        </div>
        <p className="mt-2 text-[13px] text-muted">{ROLE_DESCRIPTIONS[role]}</p>
      </Panel>

      <div className="flex flex-col gap-2">
        <ActionRow label="Reset password" help="Creates a new temporary password and signs them out." disabled={pending}
          onClick={() => act(() => resetPassword({ userId: member.id }), `Reset the password for ${member.name}?`)} />
        {member.twoFactorEnabled && (
          <ActionRow label="Reset two-factor" help="Lost phone? They'll set it up again at next sign-in." disabled={pending}
            onClick={() => act(() => resetTwoFactor({ userId: member.id }), `Turn off two-factor for ${member.name}? They'll set it up again at next sign-in.`)} />
        )}
        <ActionRow label="Sign out everywhere" help="Ends all their sessions on every device." disabled={pending}
          onClick={() => act(() => signOutStaff({ userId: member.id }))} />
        <ActionRow label={member.banned ? "Re-enable account" : "Disable account"} help={member.banned ? "They can sign in again." : "Blocks sign-in but keeps the account and its history."} disabled={pending}
          onClick={() => act(() => setDisabled({ userId: member.id, disabled: !member.banned }), member.banned ? undefined : `Disable ${member.name}? They won't be able to sign in.`)} />
        <ActionRow label="Remove" danger help="Deletes the account. Their past activity stays in the log." disabled={pending}
          onClick={() => act(() => removeStaff({ userId: member.id }), `Remove ${member.name} permanently? This can't be undone. Disabling is usually better.`, true)} />
      </div>
    </Dialog>
  );
}

function ActionRow({ label, help, onClick, disabled, danger }: { label: string; help: string; onClick: () => void; disabled?: boolean; danger?: boolean }) {
  return (
    <div className="flex items-center justify-between gap-3 rounded-xl border border-[#EEEAE0] px-4 py-3">
      <span className="text-sm">
        <strong className={cn("block", danger ? "text-error" : "text-heading")}>{label}</strong>
        <span className="text-[13px] text-muted">{help}</span>
      </span>
      <button type="button" disabled={disabled} onClick={onClick}
        className={cn(adminControl, "h-10 shrink-0 font-semibold", danger ? "border-error-border text-error hover:bg-error-bg" : "hover:bg-[#F3F0E8]")}>
        {label.split(" ")[0]}
      </button>
    </div>
  );
}
