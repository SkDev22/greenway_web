"use client";

import { useActionState, useEffect, useRef } from "react";
import { changePassword, updateName, type PasswordState } from "@/app/admin/(console)/account/actions";
import { Button } from "@/components/ui/button";
import { Field, inputClass } from "@/components/ui/field";
import { Notice, Panel } from "@/components/admin/ui";

const idle: PasswordState = { status: "idle" };

export function AccountForms({ name, passwordRequired }: { name: string; passwordRequired: boolean }) {
  const [pwState, pwAction, pwPending] = useActionState(changePassword, idle);
  const [nameState, nameAction, namePending] = useActionState(updateName, idle);
  const pwForm = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (pwState.status === "success") pwForm.current?.reset();
  }, [pwState]);

  return (
    <div className="flex flex-col gap-5">
      <Panel title={passwordRequired ? "Set your own password" : "Change password"} description="At least 12 characters. A short sentence is easy to remember and hard to guess. Changing it signs you out on other devices.">
        <form ref={pwForm} action={pwAction} className="flex flex-col gap-3.5" noValidate>
          {pwState.status === "error" && <Notice tone="error">{pwState.message}</Notice>}
          {pwState.status === "success" && <Notice tone="success">Password changed.</Notice>}
          <Field label={passwordRequired ? "Temporary password" : "Current password"} htmlFor="pw-current">
            <input id="pw-current" name="current" type="password" autoComplete="current-password" className={inputClass} />
          </Field>
          <Field label="New password" htmlFor="pw-next">
            <input id="pw-next" name="next" type="password" autoComplete="new-password" minLength={12} className={inputClass} />
          </Field>
          <Field label="Repeat new password" htmlFor="pw-confirm">
            <input id="pw-confirm" name="confirm" type="password" autoComplete="new-password" className={inputClass} />
          </Field>
          <Button type="submit" disabled={pwPending} className="self-start">
            {pwPending ? "Saving…" : "Save password"}
          </Button>
        </form>
      </Panel>

      <Panel title="Your name" description="Shown to other staff in the console and the activity log.">
        <form action={nameAction} className="flex flex-col gap-3.5 sm:flex-row sm:items-end" noValidate>
          <Field label="Name" htmlFor="acc-name" className="flex-1">
            <input id="acc-name" name="name" defaultValue={name} autoComplete="name" className={inputClass} />
          </Field>
          <Button type="submit" variant="outline" disabled={namePending}>
            {namePending ? "Saving…" : "Save"}
          </Button>
        </form>
        {nameState.status === "error" && <Notice tone="error" className="mt-3">{nameState.message}</Notice>}
        {nameState.status === "success" && <Notice tone="success" className="mt-3">Saved.</Notice>}
      </Panel>
    </div>
  );
}
