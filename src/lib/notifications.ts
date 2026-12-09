import { supabase } from './supabase';
import type { DbNotificationRow, NotificationItem } from '../types';

function formatNotificationTime(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return 'Just now';
  return date.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function mapDbNotification(row: DbNotificationRow): NotificationItem {
  return {
    id: row.id,
    title: row.title,
    description: row.message,
    timestamp: formatNotificationTime(row.created_at),
    severity: 'warning',
    module: 'Complaints',
    read: row.is_read,
    towerId: row.tower_id,
    serviceRequestId: row.service_request_id,
  };
}

export async function fetchUserNotifications(userId: string): Promise<NotificationItem[]> {
  const { data, error } = await supabase
    .from('notifications')
    .select('id, recipient_user_id, tower_id, service_request_id, title, message, is_read, created_at')
    .eq('recipient_user_id', userId)
    .order('created_at', { ascending: false })
    .limit(30);

  if (error) {
    throw new Error(`Notifications fetch failed: ${error.message}`);
  }

  return ((data || []) as DbNotificationRow[]).map(mapDbNotification);
}

export async function markNotificationAsRead(notificationId: string, userId: string): Promise<void> {
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('id', notificationId)
    .eq('recipient_user_id', userId);

  if (error) {
    throw new Error(`Failed to mark notification read: ${error.message}`);
  }
}

export async function markAllNotificationsAsRead(userId: string): Promise<void> {
  const { error } = await supabase
    .from('notifications')
    .update({ is_read: true })
    .eq('recipient_user_id', userId)
    .eq('is_read', false);

  if (error) {
    throw new Error(`Failed to mark all notifications read: ${error.message}`);
  }
}

export function subscribeToUserNotifications(
  userId: string,
  onNewNotification: (item: NotificationItem) => void
): () => void {
  const channel = supabase
    .channel(`user-notifications-${userId}`)
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'notifications',
        filter: `recipient_user_id=eq.${userId}`,
      },
      (payload) => {
        const row = payload.new as DbNotificationRow;
        if (row && row.recipient_user_id === userId) {
          onNewNotification(mapDbNotification(row));
        }
      }
    )
    .subscribe();

  return () => {
    supabase.removeChannel(channel);
  };
}
