// send-push: notification entry point for events other than the decision
// itself. Invoked server-side only:
//   - pg_net trigger on events insert -> { mode: "new_event", event_id }
//   - pg_cron reminder sweep          -> { mode: "reminders" }
// Reminders nudge members who haven't finished voting on a proposed event
// whose deadline is within the next 48h (so people get one timely nudge
// rather than repeated spam).
import type { SupabaseClient } from 'jsr:@supabase/supabase-js@2';

import { membersDoneVoting } from '../_shared/decision.ts';
import { messages } from '../_shared/messages.ts';
import { notifyGroup } from '../_shared/notify.ts';
import { createAdminClient } from '../_shared/supabase-admin.ts';

const REMINDER_WINDOW_HOURS = 48;

async function announceNewEvent(admin: SupabaseClient, eventId: string): Promise<void> {
  const { data: event } = await admin
    .from('events')
    .select('id, group_id, title, emoji, created_by, groups(name)')
    .eq('id', eventId)
    .single<{
      id: string;
      group_id: string;
      title: string;
      emoji: string;
      created_by: string;
      groups: { name: string } | null;
    }>();
  if (!event) return;

  const copy = messages.newEvent(event.groups?.name ?? '', event.emoji, event.title);
  await notifyGroup(admin, {
    groupId: event.group_id,
    title: copy.title,
    body: copy.body,
    data: { type: 'event_proposed', eventId },
    excludeUserId: event.created_by,
  });
}

async function sendReminders(admin: SupabaseClient): Promise<number> {
  const cutoff = new Date(Date.now() + REMINDER_WINDOW_HOURS * 3600_000).toISOString();
  const { data: events } = await admin
    .from('events')
    .select('id, group_id, title, event_date_options(id)')
    .eq('status', 'proposed')
    .not('voting_deadline', 'is', null)
    .gt('voting_deadline', new Date().toISOString())
    .lte('voting_deadline', cutoff);

  let reminded = 0;
  for (const event of events ?? []) {
    const optionIds = (event.event_date_options as { id: string }[]).map((o) => o.id);
    if (optionIds.length === 0) continue;

    const [{ data: members }, { data: voteRows }] = await Promise.all([
      admin.from('group_members').select('user_id').eq('group_id', event.group_id),
      admin
        .from('votes')
        .select('option_id, user_id, event_date_options!inner(event_id)')
        .eq('event_date_options.event_id', event.id),
    ]);

    const votes = (voteRows ?? []).map((row) => ({
      option_id: row.option_id as string,
      user_id: row.user_id as string,
      value: true,
    }));

    // A member is "done" once they have a vote on every option.
    const doneUsers = new Set<string>();
    for (const userId of (members ?? []).map((m) => m.user_id as string)) {
      if (membersDoneVoting(votes.filter((v) => v.user_id === userId), optionIds) === 1) {
        doneUsers.add(userId);
      }
    }
    const pending = (members ?? [])
      .map((m) => m.user_id as string)
      .filter((id) => !doneUsers.has(id));
    if (pending.length === 0) continue;

    const copy = messages.reminder(event.title);
    await notifyGroup(admin, {
      groupId: event.group_id,
      title: copy.title,
      body: copy.body,
      data: { type: 'vote_reminder', eventId: event.id },
      onlyUserIds: pending,
    });
    reminded += pending.length;
  }
  return reminded;
}

Deno.serve(async (req) => {
  try {
    const admin = createAdminClient();
    const body = await req.json().catch(() => ({}));

    if (body.mode === 'new_event' && typeof body.event_id === 'string') {
      await announceNewEvent(admin, body.event_id);
      return Response.json({ ok: true });
    }
    if (body.mode === 'reminders') {
      const reminded = await sendReminders(admin);
      return Response.json({ ok: true, reminded });
    }
    return Response.json({ ok: false, error: 'invalid payload' }, { status: 400 });
  } catch (err) {
    console.error('send-push error', err);
    return Response.json({ ok: false, error: String(err) }, { status: 500 });
  }
});
