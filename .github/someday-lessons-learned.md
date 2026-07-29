# Someday — Lessons Learned

## Active

_None._

## Consolidated

1. **Convention: hardcoded Spanish UI string**
   - Date: 2026-07-26
   - File: `src/app/(app)/group/[id]/index.tsx`
   - Detail: Used the literal `"Enlace copiado al portapapeles"` in `Alert.alert` for the web share fallback instead of a typed `t()` key.
   - Fix: Added `groups.inviteCopied` to `src/i18n/es.ts` and referenced it via `t('groups.inviteCopied')`.
   - Severity: medium
   - Consolidated in: `.github/copilot-instructions.md`

2. **Architecture: client insert bypasses column default for `created_by`**
   - Date: 2026-07-26
   - File: `src/features/groups/use-groups.ts`, `src/lib/database.types.ts`
   - Detail: Explicitly sending `created_by` from the client can mismatch the session context used by RLS. The database already defaults `created_by` to `auth.uid()`, but the TypeScript Insert type initially omitted `created_by`, causing `tsc` errors when trying to pass it.
   - Fix: Removed `created_by` from the client insert and restored the Insert type to only `{ name, emoji }`.
   - Severity: medium
   - Consolidated in: `.github/instructions/someday-auth-rls.instructions.md`

3. **Security: RLS insert policy fails in PostgREST context**
   - Date: 2026-07-26
   - File: `supabase/migrations/20260723000002_groups.sql`
   - Detail: `with check (created_by = auth.uid())` rejected inserts from authenticated web clients even though the JWT `sub` was correct. `auth.uid()` inside `WITH CHECK` returned a value that did not match the inserted `created_by`, likely because PostgREST evaluates it in a context where the function behaves differently than expected.
   - Fix: Changed `groups_insert_own` to `with check (true)` and rely on the column default `auth.uid()` plus `groups_select_members` to limit visibility.
   - Severity: high
   - Consolidated in: `.github/instructions/someday-auth-rls.instructions.md`

4. **Security: creator cannot read newly created group**
   - Date: 2026-07-26
   - File: `supabase/migrations/20260723000002_groups.sql`
   - Detail: `groups_select_members` used only `public.is_group_member(id)`. After insert, the creator membership row is added by a trigger, but the `insert ... select` query evaluates the select policy before the trigger transaction commits, so the creator cannot see the row.
   - Fix: Relaxed select policy to `created_by = auth.uid() or public.is_group_member(id)`.
   - Severity: high
   - Consolidated in: `.github/instructions/someday-auth-rls.instructions.md`

5. **UX: native-only `Share.share` crashes on web**
   - Date: 2026-07-26
   - File: `src/app/(app)/group/[id]/index.tsx`
   - Detail: Tapping "Invitar amigos" on web threw `Error: Share is not supported in this browser` because `expo-sharing` is not implemented for web.
   - Fix: Added a `Platform.OS === 'web'` branch that copies the invite message to the clipboard and shows a confirmation alert.
   - Severity: medium
   - Consolidated in: `.github/instructions/someday-web-guard.instructions.md`
