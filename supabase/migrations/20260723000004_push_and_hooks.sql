-- M4: push tokens + backend automation (decide on vote, sweep deadlines,
-- announce new events, remind non-voters). Decisions never happen in the
-- client — these hooks invoke Edge Functions with the service role.

create table public.push_tokens (
  user_id uuid not null references public.profiles (id) on delete cascade,
  expo_token text not null,
  platform text not null default 'unknown',
  updated_at timestamptz not null default now(),
  primary key (user_id, expo_token)
);

create unique index push_tokens_token_idx on public.push_tokens (expo_token);

create trigger push_tokens_set_updated_at
  before update on public.push_tokens
  for each row execute function public.set_updated_at();

alter table public.push_tokens enable row level security;

-- Ownership column is set by the database; never trust client-sent values.
create or replace function public.set_push_token_user_id()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.user_id := auth.uid();
  return new;
end;
$$;

create trigger push_tokens_set_user_id
  before insert on public.push_tokens
  for each row execute function public.set_push_token_user_id();

-- A user manages only their own tokens; nobody reads others' tokens from the
-- client (the notify path runs with the service role).
create policy "push_tokens_select_own"
  on public.push_tokens for select
  to authenticated
  using (user_id = (select auth.uid()));

create policy "push_tokens_insert_own"
  on public.push_tokens for insert
  to authenticated
  with check (true);

create policy "push_tokens_update_own"
  on public.push_tokens for update
  to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

create policy "push_tokens_delete_own"
  on public.push_tokens for delete
  to authenticated
  using (user_id = (select auth.uid()));

-- Backend configuration (private) --------------------------------------------
-- Holds the Functions base URL and service-role key so DB hooks can call Edge
-- Functions. Never exposed to anon/authenticated. Populate after deploy:
--
--   insert into private.config(key, value) values
--     ('edge_base_url', 'https://<ref>.supabase.co/functions/v1'),
--     ('service_role_key', '<service-role-key>')
--   on conflict (key) do update set value = excluded.value;
--
-- Locally (supabase start), use http://host.docker.internal:54321/functions/v1
-- and the local service_role key. See CLAUDE.md.

create schema if not exists private;
create extension if not exists pg_net;

create table private.config (
  key text primary key,
  value text not null
);

-- Fire-and-forget HTTP call to an Edge Function. No-ops (rather than failing
-- the surrounding insert/update) when config is absent, so the app still
-- works before the backend hooks are wired up.
create or replace function private.invoke_edge(fn text, payload jsonb)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  base_url text;
  service_key text;
begin
  select value into base_url from private.config where key = 'edge_base_url';
  select value into service_key from private.config where key = 'service_role_key';
  if base_url is null or service_key is null then
    return;
  end if;
  perform net.http_post(
    url := base_url || '/' || fn,
    headers := jsonb_build_object(
      'Content-Type', 'application/json',
      'Authorization', 'Bearer ' || service_key
    ),
    body := payload
  );
end;
$$;

-- Trigger: a vote changed → re-evaluate the event.
create or replace function public.on_vote_changed()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  eid uuid;
begin
  select event_id into eid from public.event_date_options where id = new.option_id;
  if eid is not null then
    perform private.invoke_edge('decide-event', jsonb_build_object('event_id', eid));
  end if;
  return new;
end;
$$;

create trigger votes_decide_on_change
  after insert or update on public.votes
  for each row execute function public.on_vote_changed();

-- Trigger: a new event was proposed → announce it to the group.
create or replace function public.on_event_created()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform private.invoke_edge(
    'send-push',
    jsonb_build_object('mode', 'new_event', 'event_id', new.id)
  );
  return new;
end;
$$;

create trigger events_announce_on_insert
  after insert on public.events
  for each row execute function public.on_event_created();

-- Scheduled sweeps: decide events whose deadline passed (every 5 min) and
-- remind non-voters (hourly). Wrapped in a DO block so the migration still
-- applies on a stack without pg_cron (e.g. a plain Postgres in CI).
do $$
begin
  if exists (select 1 from pg_available_extensions where name = 'pg_cron') then
    create extension if not exists pg_cron;

    perform cron.schedule(
      'decide-event-sweep',
      '*/5 * * * *',
      $cron$ select private.invoke_edge('decide-event', '{"mode":"sweep"}'::jsonb) $cron$
    );
    perform cron.schedule(
      'vote-reminders',
      '0 * * * *',
      $cron$ select private.invoke_edge('send-push', '{"mode":"reminders"}'::jsonb) $cron$
    );
  end if;
end;
$$;
