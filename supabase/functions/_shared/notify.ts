import type { SupabaseClient } from 'jsr:@supabase/supabase-js@2';

import { sendExpoPush, type ExpoPushMessage } from './expo-push.ts';

export interface NotifyGroupParams {
  groupId: string;
  title: string;
  body: string;
  data?: Record<string, unknown>;
  /** Don't notify this user (e.g. the person who triggered the event). */
  excludeUserId?: string;
  /** If set, only notify these users (subset of the group). */
  onlyUserIds?: string[];
}

/**
 * Push a notification to a group's members. Resolves each member's Expo push
 * tokens, sends, and prunes tokens the push service reports as unregistered.
 */
export async function notifyGroup(
  admin: SupabaseClient,
  params: NotifyGroupParams,
): Promise<void> {
  const { data: members, error } = await admin
    .from('group_members')
    .select('user_id')
    .eq('group_id', params.groupId);
  if (error) throw error;

  let userIds = (members ?? []).map((m) => m.user_id as string);
  if (params.excludeUserId) {
    userIds = userIds.filter((id) => id !== params.excludeUserId);
  }
  if (params.onlyUserIds) {
    const allowed = new Set(params.onlyUserIds);
    userIds = userIds.filter((id) => allowed.has(id));
  }
  if (userIds.length === 0) return;

  const { data: tokens, error: tokenError } = await admin
    .from('push_tokens')
    .select('expo_token')
    .in('user_id', userIds);
  if (tokenError) throw tokenError;

  const messages: ExpoPushMessage[] = (tokens ?? []).map((row) => ({
    to: row.expo_token as string,
    title: params.title,
    body: params.body,
    data: params.data,
  }));
  if (messages.length === 0) return;

  const invalidTokens = await sendExpoPush(messages);
  if (invalidTokens.length > 0) {
    await admin.from('push_tokens').delete().in('expo_token', invalidTokens);
  }
}
