-- Comments on events and optional per-vote notes.
-- Keeps discussion close to the plan while respecting the same membership
-- boundaries as events and votes.

-- General event discussion --------------------------------------------------

create table public.event_comments (
  id uuid primary key default gen_random_uuid(),
  event_id uuid not null references public.events (id) on delete cascade,
  user_id uuid not null references public.profiles (id) on delete cascade,
  content text not null check (char_length(content) between 1 and 500),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index event_comments_event_idx on public.event_comments (event_id);

create trigger event_comments_set_updated_at
  before update on public.event_comments
  for each row execute function public.set_updated_at();

-- Ownership column is set by the database; never trust client-sent values.
create or replace function public.set_event_comment_user_id()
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

create trigger event_comments_set_user_id
  before insert on public.event_comments
  for each row execute function public.set_event_comment_user_id();

-- Optional note attached to a member's vote ----------------------------------

alter table public.votes
  add column comment text check (comment is null or char_length(comment) between 1 and 200);

-- Row Level Security --------------------------------------------------------

alter table public.event_comments enable row level security;

-- Members of the event's group can read all comments.
create policy "event_comments_select_members"
  on public.event_comments for select
  to authenticated
  using (public.is_event_member(event_id));

-- Members can comment. The trigger enforces the real author.
create policy "event_comments_insert_members"
  on public.event_comments for insert
  to authenticated
  with check (public.is_event_member(event_id));

-- Authors can edit their own comments while the event is still proposed.
create policy "event_comments_update_own"
  on public.event_comments for update
  to authenticated
  using (
    user_id = (select auth.uid())
    and exists (
      select 1 from public.events where id = event_id and status = 'proposed'
    )
  )
  with check (
    user_id = (select auth.uid())
    and public.is_event_member(event_id)
  );

-- Authors can delete their own comments; group creators can delete any.
create policy "event_comments_delete"
  on public.event_comments for delete
  to authenticated
  using (
    user_id = (select auth.uid())
    or public.is_group_creator((select group_id from public.events where id = event_id))
  );

-- Vote comments are readable by event members (covered by votes_select_members)
-- and editable only by the vote owner while the event is open. The votes_update_own
-- policy already restricts user_id, event membership, and event_is_open; we only
-- need to allow the new column to be updated.

-- Realtime ------------------------------------------------------------------

alter publication supabase_realtime add table public.event_comments;
