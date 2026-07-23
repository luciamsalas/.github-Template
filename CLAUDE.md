# Someday — CLAUDE.md

## Vision

**Someday** (working title) turns "someday we should go camping" plans among friends into real events with a confirmed date. Friends form private groups; anyone proposes an event with 2–5 candidate dates (single days or ranges); members vote yes/no per date (approval voting); when everyone voted or the deadline passes, the backend confirms the winning date (most yes votes, tie → earliest date), notifies everyone, and the event lands on the group calendar with export to personal calendars.

## Stack (fixed)

- **App**: Expo SDK 57 (React Native 0.86) + TypeScript strict, Expo Router (routes in `src/app`)
- **Backend**: Supabase — Postgres + RLS, Auth (email+password & magic link), Realtime, Edge Functions; local dev via Supabase CLI with versioned migrations
- **Data**: TanStack Query + `@supabase/supabase-js` (typed via `src/lib/database.types.ts`)
- **Push**: Expo Notifications
- **Tests**: Jest (`jest-expo` preset) + React Native Testing Library

## Conventions

- **UI strings: Spanish**, via the typed `t()` helper in `src/i18n` (`es.ts` is the source of truth; `en.ts` is a Phase 2 stub that falls back to Spanish). Never hardcode user-facing text in components.
- **Code, comments, docs, commits: English.**
- UI style: clean, warm, playful. Light **and** dark mode always: components take colors only from `ThemeColor` keys in `src/constants/theme.ts` via `useTheme()` — no raw hex in components.
- Decision logic lives **only** in the backend (`supabase/functions`), never in the client. The pure logic is in `supabase/functions/_shared/decision.ts` (runtime-agnostic, Jest-tested).
- Path alias `@/*` → `src/*`.
- DB schema changes: migration SQL + matching update to `src/lib/database.types.ts` in the same commit.
- Small focused commits, prefixed by milestone (e.g. `M2: groups CRUD + RLS`).

## Folder structure

```
src/app/            Expo Router routes: (auth)/ sign-in|sign-up|magic-link, (app)/(tabs)/ groups|profile, detail screens
src/components/     Reusable themed UI (screen, button, text-field, card, themed-text, themed-view)
src/features/       Per-feature hooks + queries (auth, groups, events, votes, calendar, notifications)
src/lib/            supabase client, query client + query keys, database.types.ts, small utils
src/i18n/           es.ts (active), en.ts (stub), typed t()
src/constants/      theme.ts — palette (light/dark), spacing, radius, fonts
supabase/           config.toml, migrations/, functions/ (Edge Functions + _shared/), tests/
__tests__/          Jest tests (decision logic, ics builder, utils)
```

## Running

```bash
npm install
cp .env.example .env          # fill with `npx supabase start` output or dashboard values
npx supabase start            # local stack (requires Docker)
npx supabase db reset         # apply all migrations
npm start                     # Expo dev server (press i / a, or scan QR)
```

Quality gates (run before considering any milestone done):

```bash
npm run typecheck   # tsc --noEmit
npm run lint        # eslint
npm test            # jest
```

RLS tests (Docker required): `npx supabase test db`. Manual fallback cases: `docs/manual-rls-tests.md` (M5).

To regenerate DB types from a running local stack:
`npx supabase gen types typescript --local > src/lib/database.types.ts`

## Data model

`profiles` (1:1 auth.users, auto-created by trigger) · `groups` (invite_code) · `group_members` (role creator|member) · `events` (status proposed|confirmed|cancelled|**undecided**, optional voting_deadline, decided_option_id) · `event_date_options` (2–5 per event, start/end date, single day = same date) · `votes` (unique member+option, boolean value) · `push_tokens`.

Decision rules: decide when **all members voted** on every option OR deadline passed. Winner = most yes; tie → earliest start_date; zero yes anywhere → status `undecided` (members re-propose). No deadline + missing votes = stays open (by design).

RLS: membership in `group_members` gates all reads/writes, via `security definer` helper `is_group_member()`. Votes only writable by their owner while the event is still `proposed` and within deadline.

## Phase status

**Phase 1 (MVP) — in progress**

- [x] M1 Scaffold + Supabase local setup + Auth (email+password, magic link, profile with avatar)
- [x] M2 Groups (create, invite link/code join, members, creator remove/delete)
- [ ] M3 Event proposals + voting (realtime counts)
- [ ] M4 Decision logic (Edge Function + pg_cron) + push notifications + WhatsApp share
- [ ] M5 Group calendar + .ics/Google Calendar export + RLS tests + polish

Phase 2 (later): English locale, OAuth Google Calendar sync, more.

Explicit non-goals for Phase 1: WhatsApp API of any kind, bidirectional calendar sync, in-app chat, payments, public groups.
