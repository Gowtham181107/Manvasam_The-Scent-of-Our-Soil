"use server";

import { revalidatePath } from "next/cache";
import { requireAuthenticatedContext } from "@/lib/rbac/guards";
import { markAllNotificationsRead } from "./repository";

/**
 * Marks the caller's own unread notifications as read. No id is accepted from
 * the client: RLS scopes the update to rows addressed to the signed-in user, and
 * the page revalidates so the unread badge clears.
 */
export async function markAllReadAction(): Promise<void> {
  await requireAuthenticatedContext("/notifications");
  await markAllNotificationsRead();
  revalidatePath("/notifications");
}
