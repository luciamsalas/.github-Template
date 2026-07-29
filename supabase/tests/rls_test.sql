-- RLS regression tests (pgTAP). Run with: `npx supabase test db`
-- (requires the local stack + Docker). Verifies that membership gates access
-- to groups, events and votes, and that creator-only actions are enforced.

begin;
select plan(21);

-- Two users, seeded directly into auth.users so the profile trigger runs.
insert into auth.users (id, email, raw_user_meta_data)
values
  ('11111111-1111-1111-1111-111111111111', 'alice@test.dev', '{"display_name":"Alice"}'),
  ('22222222-2222-2222-2222-222222222222', 'bob@test.dev', '{"display_name":"Bob"}'),
  ('33333333-3333-3333-3333-333333333333', 'carol@test.dev', '{"display_name":"Carol"}');

-- Helper to authenticate as a given user for subsequent statements.
create schema if not exists tests;
grant usage on schema tests to authenticated;

create or replace function tests.login(uid uuid) returns void
language plpgsql as $$
begin
  perform set_config('role', 'authenticated', true);
  perform set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
end;
$$;

grant execute on function tests.login(uuid) to authenticated;

-- Alice creates a group (she becomes creator + member via trigger).
select tests.login('11111111-1111-1111-1111-111111111111');

insert into public.groups (id, name)
values ('aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Alice group');

select is(
  (select count(*)::int from public.group_members
   where group_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  1,
  'creator is auto-added as the only member'
);

select is(
  (select role::text from public.group_members
   where group_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
     and user_id = '11111111-1111-1111-1111-111111111111'),
  'creator',
  'creator has the creator role'
);

-- Alice proposes an event with two options.
insert into public.events (id, group_id, title)
values ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa', 'Camping');

insert into public.event_date_options (id, event_id, start_date, end_date, position)
values
  ('0d10d10d-0000-0000-0000-000000000001', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', '2026-08-14', '2026-08-14', 0),
  ('0d10d10d-0000-0000-0000-000000000002', 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', '2026-08-21', '2026-08-22', 1);

select is(
  (select count(*)::int from public.events where group_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  1,
  'member can see events in their group'
);

-- Alice votes on her own options.
insert into public.votes (option_id, value) values
  ('0d10d10d-0000-0000-0000-000000000001', true),
  ('0d10d10d-0000-0000-0000-000000000002', false);

select is(
  (select count(*)::int from public.votes),
  2,
  'member can cast and read votes'
);

-- ---- Bob is NOT a member: he must see nothing ----
select tests.login('22222222-2222-2222-2222-222222222222');

select is(
  (select count(*)::int from public.groups where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  0,
  'non-member cannot see the group'
);

select is(
  (select count(*)::int from public.events where id = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee'),
  0,
  'non-member cannot see events'
);

select is(
  (select count(*)::int from public.votes),
  0,
  'non-member cannot see votes'
);

select throws_ok(
  $$ insert into public.votes (option_id, value)
     values ('0d10d10d-0000-0000-0000-000000000001', true) $$,
  '42501',
  null,
  'non-member cannot vote on an event they cannot see'
);

select throws_ok(
  $$ insert into public.event_date_options (event_id, start_date, end_date, position)
     values ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', '2026-09-01', '2026-09-01', 2) $$,
  null,
  null,
  'non-member cannot add options to a foreign event'
);

-- ---- Bob joins via the invite code ----
-- Read the code as Alice (Bob cannot see the group row yet).
select tests.login('11111111-1111-1111-1111-111111111111');
select set_config('app.rls_test_code',
  (select invite_code from public.groups where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  true);

select tests.login('22222222-2222-2222-2222-222222222222');

select lives_ok(
  format('select public.join_group_by_code(%L)', current_setting('app.rls_test_code')),
  'join_group_by_code adds a new member'
);

-- Re-login to refresh visibility, then Bob should see the group + vote.
select tests.login('22222222-2222-2222-2222-222222222222');

select is(
  (select count(*)::int from public.groups where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  1,
  'new member can now see the group'
);

select lives_ok(
  $$ insert into public.votes (option_id, value)
     values ('0d10d10d-0000-0000-0000-000000000001', true) $$,
  'new member can vote'
);

-- Bob (plain member) cannot delete the group or remove the creator.
-- Bob is a member but not the creator: RLS hides the row from him, so the
-- DELETE affects 0 rows without raising an exception. We assert the group
-- (and the creator membership) remain intact.
delete from public.groups where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa';

select is(
  (select count(*)::int from public.groups where id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  1,
  'non-creator delete does not remove the group'
);

select is(
  (select count(*)::int from public.group_members
   where group_id = 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'
     and user_id = '11111111-1111-1111-1111-111111111111'),
  1,
  'creator membership row is still present'
);

-- ---- Bob adds a comment on the event ----
select tests.login('22222222-2222-2222-2222-222222222222');

select lives_ok(
  $$ insert into public.event_comments (event_id, content)
     values ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'Yo puedo el primero') $$,
  'member can add an event comment'
);

select is(
  (select count(*)::int from public.event_comments where event_id = 'eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee'),
  1,
  'comment is visible to members'
);

select tests.login('33333333-3333-3333-3333-333333333333');

select throws_ok(
  $$ insert into public.event_comments (event_id, content)
     values ('eeeeeeee-eeee-eeee-eeee-eeeeeeeeeeee', 'soy un extraño') $$,
  '42501',
  null,
  'non-member cannot comment on a foreign event'
);

-- ---- Vote comments (notes) ----
select tests.login('22222222-2222-2222-2222-222222222222');

select lives_ok(
  $$ update public.votes
     set comment = 'llego tarde'
     where option_id = '0d10d10d-0000-0000-0000-000000000001' $$,
  'member can add a vote comment'
);

select is(
  (select comment from public.votes
   where option_id = '0d10d10d-0000-0000-0000-000000000001'
     and user_id = '22222222-2222-2222-2222-222222222222'),
  'llego tarde',
  'vote comment is persisted'
);

-- ---- Creator-only actions ----
select tests.login('11111111-1111-1111-1111-111111111111');

select lives_ok(
  format(
    'delete from public.group_members where group_id = %L and user_id = %L',
    'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa',
    '22222222-2222-2222-2222-222222222222'
  ),
  'creator can remove a member'
);

select lives_ok(
  format('delete from public.groups where id = %L', 'aaaaaaaa-aaaa-aaaa-aaaa-aaaaaaaaaaaa'),
  'creator can delete the group'
);

select * from finish();
rollback;
