-- M2: groups + membership.
-- Private friend groups; join via invite code; creator manages members.

create type public.member_role as enum ('creator', 'member');

create table public.groups (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 1 and 60),
  emoji text not null default '🎉',
  invite_code text not null unique
    default substr(replace(gen_random_uuid()::text, '-', ''), 1, 8),
  created_by uuid not null default auth.uid() references public.profiles (id),
  created_at timestamptz not null default now()
);

create table public.group_members (
  group_id uuid not null references public.groups (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  role public.member_role not null default 'member',
  joined_at timestamptz not null default now(),
  primary key (group_id, user_id)
);

create index group_members_user_idx on public.group_members (user_id);

-- Helpers used by RLS policies. security definer so policies can consult
-- membership without tripping over group_members' own RLS (recursion).
create or replace function public.is_group_member(gid uuid)
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1 from public.group_members
    where group_id = gid and user_id = auth.uid()
  );
$$;

create or replace function public.is_group_creator(gid uuid)
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1 from public.group_members
    where group_id = gid and user_id = auth.uid() and role = 'creator'
  );
$$;

create or replace function public.shares_group_with(target uuid)
returns boolean
language sql
security definer
set search_path = ''
stable
as $$
  select exists (
    select 1
    from public.group_members mine
    join public.group_members theirs on theirs.group_id = mine.group_id
    where mine.user_id = auth.uid() and theirs.user_id = target
  );
$$;

-- The creator becomes a member automatically. security definer because the
-- inserting user has no direct insert rights on group_members.
create or replace function public.handle_new_group()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.group_members (group_id, user_id, role)
  values (new.id, new.created_by, 'creator');
  return new;
end;
$$;

create trigger on_group_created
  after insert on public.groups
  for each row execute function public.handle_new_group();

-- Joining happens only through this RPC so the invite code is the sole way
-- in and members can never insert arbitrary membership rows.
create or replace function public.join_group_by_code(code text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  gid uuid;
begin
  select id into gid from public.groups where invite_code = code;
  if gid is null then
    raise exception 'invalid_invite_code' using errcode = 'P0001';
  end if;
  insert into public.group_members (group_id, user_id)
  values (gid, auth.uid())
  on conflict (group_id, user_id) do nothing;
  return gid;
end;
$$;

revoke execute on function public.join_group_by_code(text) from public, anon;
grant execute on function public.join_group_by_code(text) to authenticated;

-- Row Level Security ---------------------------------------------------------

alter table public.groups enable row level security;
alter table public.group_members enable row level security;

create policy "groups_select_members"
  on public.groups for select
  to authenticated
  using (public.is_group_member(id));

create policy "groups_insert_own"
  on public.groups for insert
  to authenticated
  with check (created_by = (select auth.uid()));

create policy "groups_update_creator"
  on public.groups for update
  to authenticated
  using (public.is_group_creator(id))
  with check (public.is_group_creator(id));

create policy "groups_delete_creator"
  on public.groups for delete
  to authenticated
  using (public.is_group_creator(id));

create policy "group_members_select_members"
  on public.group_members for select
  to authenticated
  using (public.is_group_member(group_id));

-- Leaving / removing: a member can remove themself; the creator can remove
-- anyone. The creator's own row is immovable (delete the group instead) so a
-- group can never end up creator-less.
create policy "group_members_delete"
  on public.group_members for delete
  to authenticated
  using (
    role <> 'creator'
    and (user_id = (select auth.uid()) or public.is_group_creator(group_id))
  );

-- No insert/update policies on group_members: rows are created only by the
-- new-group trigger and join_group_by_code (both security definer).

-- Group mates can now see each other's profiles.
create policy "profiles_select_group_mates"
  on public.profiles for select
  to authenticated
  using (public.shares_group_with(id));
