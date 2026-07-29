-- M3: event proposals, date options and approval voting.

create type public.event_status as enum ('proposed', 'confirmed', 'cancelled', 'undecided');

create table public.events (
  id uuid primary key default gen_random_uuid(),
  group_id uuid not null references public.groups (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 80),
  description text,
  emoji text not null default '📅',
  status public.event_status not null default 'proposed',
  voting_deadline timestamptz,
  decided_option_id uuid,
  decided_at timestamptz,
  created_by uuid not null default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now()
);

create index events_group_idx on public.events (group_id);

create table public.event_date_options (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  start_date date not null,
  end_date date not null check (end_date >= start_date),
  position int not null,
  unique (event_id, position)
);

alter table public.events
  add constraint events_decided_option_fkey
  foreign key (decided_option_id) references public.event_date_options (id);

create table public.votes (
  option_id uuid not null references public.event_date_options (id) on delete cascade,
  user_id uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  value boolean not null,
  updated_at timestamptz not null default now(),
  primary key (option_id, user_id)
);

create trigger votes_set_updated_at
  before update on public.votes
  for each row execute function public.set_updated_at();

-- Helpers ---------------------------------------------------------------------

create or replace function public.is_event_member(eid uuid)
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1
    from public.events e
    join public.group_members gm on gm.group_id = e.group_id
    where e.id = eid and gm.user_id = auth.uid()
  );
$$;

-- Ownership columns are set by the database; never trust client-sent values.
create or replace function public.set_event_created_by()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.created_by := auth.uid();
  return new;
end;
$$;

create trigger events_set_created_by
  before insert on public.events
  for each row execute function public.set_event_created_by();

create or replace function public.set_vote_user_id()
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

create trigger votes_set_user_id
  before insert on public.votes
  for each row execute function public.set_vote_user_id();

-- An event accepts votes/options while proposed and before its deadline.
create or replace function public.event_is_open(eid uuid)
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1 from public.events
    where id = eid
      and status = 'proposed'
      and (voting_deadline is null or voting_deadline > now())
  );
$$;

create or replace function public.option_event(oid uuid)
returns uuid
language sql
security definer
set search_path = ''
stable
as $$
  select event_id from public.event_date_options where id = oid;
$$;

-- Cap options at 5 per event and freeze them once voting is no longer open.
-- (The 2-option minimum is enforced in the app and by the decision function.)
create or replace function public.check_option_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.event_is_open(new.event_id) then
    raise exception 'event_not_open' using errcode = 'P0001';
  end if;
  if (select count(*) from public.event_date_options where event_id = new.event_id) >= 5 then
    raise exception 'too_many_options' using errcode = 'P0001';
  end if;
  return new;
end;
$$;

create trigger event_date_options_check_insert
  before insert on public.event_date_options
  for each row execute function public.check_option_insert();

-- Row Level Security ---------------------------------------------------------

alter table public.events enable row level security;
alter table public.event_date_options enable row level security;
alter table public.votes enable row level security;

create policy "events_select_members"
  on public.events for select
  to authenticated
  using (public.is_group_member(group_id));

create policy "events_insert_members"
  on public.events for insert
  to authenticated
  with check (
    public.is_group_member(group_id)
  );

-- Clients may only cancel (event author or group creator, while proposed).
-- confirmed/undecided transitions are made by the decide-event Edge Function
-- with the service role, which bypasses RLS.
create policy "events_cancel"
  on public.events for update
  to authenticated
  using (
    status = 'proposed'
    and (created_by = (select auth.uid()) or public.is_group_creator(group_id))
  )
  with check (status = 'cancelled');

create policy "event_date_options_select_members"
  on public.event_date_options for select
  to authenticated
  using (public.is_event_member(event_id));

create policy "event_date_options_insert_members"
  on public.event_date_options for insert
  to authenticated
  with check (public.is_event_member(event_id));

-- No update/delete on options: they are fixed once proposed (MVP).

create policy "votes_select_members"
  on public.votes for select
  to authenticated
  using (public.is_event_member(public.option_event(option_id)));

create policy "votes_insert_own"
  on public.votes for insert
  to authenticated
  with check (
    public.is_event_member(public.option_event(option_id))
    and public.event_is_open(public.option_event(option_id))
  );

create policy "votes_update_own"
  on public.votes for update
  to authenticated
  using (
    user_id = (select auth.uid())
    and public.event_is_open(public.option_event(option_id))
  )
  with check (
    user_id = (select auth.uid())
    and public.event_is_open(public.option_event(option_id))
  );

-- Vote comment column (added in 20260727000001_comments.sql) is covered by
-- the same insert/update/delete policies as value.

-- Realtime --------------------------------------------------------------------
-- Live vote counts and status changes. RLS is enforced for postgres_changes.

alter publication supabase_realtime add table public.votes;
alter publication supabase_realtime add table public.events;
