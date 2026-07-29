---
description: "Workspace-level master checklist for Someday agents. Consolidates hard-won rules that are not negotiable."
name: "Someday Master Checklist"
applyTo:
  - "src/**/*.ts"
  - "src/**/*.tsx"
  - "__tests__/**/*.ts"
  - "supabase/**/*.sql"
  - "supabase/functions/**/*.ts"
---

# Someday — Master Checklist

Use this as a pre-flight for every code change. For detailed rules, see the focused instruction files:

- [someday-auth-rls.instructions.md](.github/instructions/someday-auth-rls.instructions.md)
- [someday-web-guard.instructions.md](.github/instructions/someday-web-guard.instructions.md)

## Non-negotiable rules

1. **UI strings are Spanish only and always typed.** Every user-facing character, including `Alert.alert` bodies/buttons and web fallback copy, must use `t('...')` from `src/i18n`. Do not merge code with literal Spanish text.
2. **Web is a first-class target.** Any code using a native-only Expo module (`expo-sharing`, `expo-notifications`, etc.) must branch on `Platform.OS === 'web'` with a working fallback (clipboard, in-app UI, or skip). Never let a native module throw on web.
3. **Ownership belongs to Postgres, not the client.** Do not send `created_by`, `owner_id`, or similar auth-derived columns from the client. Let the DB default (`auth.uid()`) or a trigger set them. Insert types in `src/lib/database.types.ts` must reflect the client payload, not the server-side default.
4. **RLS policies must not fight PostgREST.** Avoid `auth.uid()` inside `WITH CHECK` of an INSERT policy. Use `with check (true)` plus a column default, and rely on SELECT policies for visibility.
5. **SELECT policies must include the creator.** A membership-based helper alone may not see a row until the membership trigger commits. Add `created_by = auth.uid() or is_group_member(id)` for creator-owned tables.
6. **Schema changes are paired.** Migration SQL + matching update to `src/lib/database.types.ts` in the same commit.
7. **Run gates before finishing.**
   ```bash
   npm run typecheck
   npm run lint
   npm test
   npx supabase test db   # if RLS touched
   ```
