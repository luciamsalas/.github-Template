# Manual RLS test cases

Automated coverage lives in `supabase/tests/rls_test.sql` (pgTAP), run with
`npx supabase test db`. This document is the fallback checklist for verifying
Row Level Security by hand — e.g. from the Supabase Studio SQL editor with two
real accounts, or when Docker/pgTAP isn't available.

Set up two accounts: **Alice** and **Bob**. Sign in as each in turn (the app,
or `supabase.auth.signInWithPassword` in a script) so RLS runs with their JWT.

## Groups & membership

| # | Acting as | Action | Expected |
|---|-----------|--------|----------|
| 1 | Alice | Create a group | Succeeds; Alice appears in `group_members` with role `creator` |
| 2 | Bob | `select * from groups` | Alice's group is **not** returned |
| 3 | Bob | `select * from group_members` for Alice's group | Empty |
| 4 | Bob | `join_group_by_code('<Alice code>')` | Succeeds; Bob added as `member` |
| 5 | Bob | `select * from groups` again | Alice's group **is** now returned |
| 6 | Bob | `join_group_by_code('bogus')` | Errors (`invalid_invite_code`) |
| 7 | Bob | `delete from groups where id = <Alice group>` | Deletes 0 rows (blocked) |
| 8 | Bob | `delete from group_members` removing Alice | Deletes 0 rows (creator row protected) |
| 9 | Bob | `delete from group_members` removing himself | Succeeds (a member may leave) |
| 10 | Alice | Remove Bob, then delete the group | Both succeed |

## Profiles

| # | Acting as | Action | Expected |
|---|-----------|--------|----------|
| 11 | Bob (not sharing a group) | `select * from profiles where id = <Alice>` | Empty |
| 12 | Bob (after joining Alice's group) | same query | Alice's profile returned |
| 13 | Bob | `update profiles set display_name=… where id = <Alice>` | Updates 0 rows |

## Events, options & votes

Precondition: Alice and Bob share a group; Alice proposed an event with 2–5 options.

| # | Acting as | Action | Expected |
|---|-----------|--------|----------|
| 14 | Bob (member) | `select * from events` | Sees the event |
| 15 | Stranger (no shared group) | `select * from events` | Empty |
| 16 | Bob | Insert a `votes` row for himself | Succeeds while event is `proposed` and pre-deadline |
| 17 | Bob | Insert a `votes` row with `user_id = Alice` | Blocked (can only vote as self) |
| 18 | Bob | Update his vote before decision | Succeeds |
| 19 | Anyone | Insert/update a vote after the event is `confirmed`/`undecided` | Blocked (`event_is_open` false) |
| 20 | Bob | Insert a 6th date option | Blocked (`too_many_options` trigger) |
| 21 | Bob (not author, not creator) | `update events set status='cancelled'` | Blocked |
| 22 | Alice (author) | Cancel the event while `proposed` | Succeeds |

## Push tokens

| # | Acting as | Action | Expected |
|---|-----------|--------|----------|
| 23 | Bob | Upsert his own `push_tokens` row | Succeeds |
| 24 | Bob | `select * from push_tokens where user_id = <Alice>` | Empty |

## Decision (service-role only)

| # | Check | Expected |
|---|-------|----------|
| 25 | Confirm/undecided transitions | Only ever written by the `decide-event` function (service role); no client policy allows setting `status` to `confirmed`/`undecided` |
| 26 | Winner correctness | Most yes votes; tie → earliest date; zero yes → `undecided` (see `__tests__/decision.test.ts`) |
