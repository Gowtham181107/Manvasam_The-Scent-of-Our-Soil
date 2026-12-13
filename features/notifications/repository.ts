import "server-only";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { Database } from "@/types/database";
import type { NotificationRecord } from "@/types/domain";

type NotificationRow = Database["public"]["Tables"]["notifications"]["Row"];

function mapNotificationRow(row: NotificationRow): NotificationRecord {
  return {
    id: row.id,
    recipientUserId: row.recipient_user_id,
    bookingId: row.booking_id,
    eventType: row.event_type,
    channel: row.channel,
    title: row.title,
    body: row.body,
    actionUrl: row.action_url,
    isRead: row.is_read,
    readAt: row.read_at,
    deliveryStatus: row.delivery_status,
    createdAt: row.created_at,
  };
}

/**
 * In-app notifications only. Rows are written by the notify_booking_event()
 * trigger inside the booking transaction, so a notification can never exist for
 * a booking change that was rolled back. No SMS, email or WhatsApp delivery is
 * attempted, and delivery_status is reported exactly as stored.
 */
export async function listNotifications(limit = 25): Promise<NotificationRecord[]> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return [];

  const { data, error } = await supabase
    .from("notifications")
    .select("*")
    .order("created_at", { ascending: false })
    .limit(limit);

  if (error || !data) return [];
  return data.map(mapNotificationRow);
}

export async function countUnreadNotifications(): Promise<number> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return 0;

  const { count, error } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("is_read", false);

  if (error) return 0;
  return count ?? 0;
}

export async function markNotificationRead(id: string): Promise<boolean> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return false;

  const { error } = await supabase
    .from("notifications")
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq("id", id);

  return !error;
}

/** Marks every unread notification of the signed-in user as read. */
export async function markAllNotificationsRead(): Promise<number> {
  const supabase = await createSupabaseServerClient();
  if (!supabase) return 0;

  const { data, error } = await supabase
    .from("notifications")
    .update({ is_read: true, read_at: new Date().toISOString() })
    .eq("is_read", false)
    .select("id");

  if (error) return 0;
  return data?.length ?? 0;
}
