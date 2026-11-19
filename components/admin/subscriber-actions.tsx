"use client";

import { useTransition } from "react";
import { removeSubscriber } from "@/app/admin/(console)/newsletter/actions";

export function SubscriberActions({ id, email }: { id: string; email: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() => {
        if (!window.confirm(`Remove ${email} from the list completely? (Use this for privacy requests.)`)) return;
        start(async () => {
          const r = await removeSubscriber(id);
          if (!r.ok) window.alert(r.error);
        });
      }}
      className="text-[13px] font-semibold text-error underline disabled:opacity-50"
    >
      {pending ? "Removing…" : "Remove"}
    </button>
  );
}
