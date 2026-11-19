"use server";

import { confirm, unsubscribe, type ConfirmResult } from "@/lib/newsletter";

/*
 * Buttons on /newsletter/confirm and /newsletter/unsubscribe. These act only when the person
 * presses the button: email security scanners open links automatically, and would otherwise
 * confirm or cancel subscriptions nobody asked for.
 */

export async function confirmSubscription(token: string): Promise<ConfirmResult> {
  try {
    return await confirm(token);
  } catch (e) {
    console.error("[newsletter] confirm failed", e);
    return "invalid";
  }
}

export async function unsubscribeSubscription(token: string): Promise<"unsubscribed" | "invalid"> {
  try {
    return await unsubscribe(token);
  } catch (e) {
    console.error("[newsletter] unsubscribe failed", e);
    return "invalid";
  }
}
