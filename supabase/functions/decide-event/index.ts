// decide-event: evaluates one event (or sweeps all overdue events) and, when
// ready, confirms the winning date or marks it undecided — then notifies the
// group. Never called from the app; invoked by:
//   1. a pg_net trigger on votes insert/update  -> { event_id }
//   2. a pg_cron scheduled sweep                -> { mode: "sweep" }
// Deciding always uses the service role so it can write the final status and
// read every member's tokens regardless of RLS.
import type { SupabaseClient } from 'jsr:@supabase/supabase-js@2';

import { decideEvent, type DecisionOption, type DecisionVote } from '../_shared/decision.ts';
import { formatOptionShort, messages } from '../_shared/messages.ts';
import { notifyGroup } from '../_shared/notify.ts';
import { createAdminClient } from '../_shared/supabase-admin.ts';

interface EventRow {
  id: string;
  group_id: string;
  title: string;
  emoji: string;
  status: string;
  voting_deadline: string | null;
  event_date_options: DecisionOption[];
}

async function processEvent(admin: SupabaseClient, eventId: string): Promise<void> {
  const { data: event, error } = await admin
    .from('events')
    .select('id, group_id, title, emoji, status, voting_deadline, event_date_options(*)')
    .eq('id', eventId)
    .single<EventRow>();
  if (error || !event || event.status !== 'proposed') return;

  const [{ count: memberCount }, { data: voteRows }] = await Promise.all([
    admin
      .from('group_members')
      .select('*', { count: 'exact', head: true })
      .eq('group_id', event.group_id),
    admin
      .from('votes')
      .select('option_id, user_id, value, event_date_options!inner(event_id)')
      .eq('event_date_options.event_id', eventId),
  ]);

  const votes: DecisionVote[] = (voteRows ?? []).map((row) => ({
    option_id: row.option_id as string,
    user_id: row.user_id as string,
    value: row.value as boolean,
  }));

  const result = decideEvent({
    options: event.event_date_options,
    votes,
    memberCount: memberCount ?? 0,
    deadline: event.voting_deadline,
    now: new Date(),
  });

  if (result.outcome === 'wait') return;

  if (result.outcome === 'undecided') {
    // Guard against a concurrent decision: only transition from 'proposed'.
    const { data: updated } = await admin
      .from('events')
      .update({ status: 'undecided', decided_at: new Date().toISOString() })
      .eq('id', eventId)
      .eq('status', 'proposed')
      .select('id')
      .maybeSingle();
    if (!updated) return;

    const copy = messages.undecided(event.title);
    await notifyGroup(admin, {
      groupId: event.group_id,
      title: copy.title,
      body: copy.body,
      data: { type: 'event_undecided', eventId },
    });
    return;
  }

  const winner = event.event_date_options.find((o) => o.id === result.winningOptionId);
  if (!winner) return;

  const { data: updated } = await admin
    .from('events')
    .update({
      status: 'confirmed',
      decided_option_id: winner.id,
      decided_at: new Date().toISOString(),
    })
    .eq('id', eventId)
    .eq('status', 'proposed')
    .select('id')
    .maybeSingle();
  if (!updated) return; // someone else decided it first

  const dates = formatOptionShort(winner.start_date, winner.end_date);
  const copy = messages.confirmed(event.emoji, event.title, dates);
  await notifyGroup(admin, {
    groupId: event.group_id,
    title: copy.title,
    body: copy.body,
    data: { type: 'event_confirmed', eventId },
  });
}

async function sweepOverdue(admin: SupabaseClient): Promise<number> {
  const { data: overdue, error } = await admin
    .from('events')
    .select('id')
    .eq('status', 'proposed')
    .not('voting_deadline', 'is', null)
    .lte('voting_deadline', new Date().toISOString());
  if (error) throw error;

  for (const row of overdue ?? []) {
    await processEvent(admin, row.id as string);
  }
  return overdue?.length ?? 0;
}

Deno.serve(async (req) => {
  try {
    const admin = createAdminClient();
    const body = await req.json().catch(() => ({}));

    if (body.mode === 'sweep') {
      const processed = await sweepOverdue(admin);
      return Response.json({ ok: true, processed });
    }

    if (typeof body.event_id === 'string') {
      await processEvent(admin, body.event_id);
      return Response.json({ ok: true });
    }

    return Response.json({ ok: false, error: 'missing event_id or mode' }, { status: 400 });
  } catch (err) {
    console.error('decide-event error', err);
    return Response.json({ ok: false, error: String(err) }, { status: 500 });
  }
});
