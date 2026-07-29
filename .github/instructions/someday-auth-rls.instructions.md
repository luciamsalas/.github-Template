---
description: "Use for Someday Supabase RLS, auth context, and ownership-column rules."
name: "Someday Auth + RLS"
applyTo:
  - "supabase/**/*.sql"
  - "src/lib/database.types.ts"
  - "src/features/**/*.ts"
  - "src/app/**/*.tsx"
---

# Someday — Auth & RLS Rules

## Ownership columns

- `created_by` on `public.groups` (and any future owner column) is set by the database default `auth.uid()` via a trigger or column default.
- **Do not send `created_by` from the client.** The client insert payload must be only the user-provided fields (e.g., `{ name, emoji }`). Update `src/lib/database.types.ts` Insert types accordingly so TypeScript enforces this.
- When a row needs an owner, prefer `default auth.uid()` on the column plus a BEFORE trigger; do not trust client-supplied values.

## INSERT policies

- Do **not** use `auth.uid()` inside `WITH CHECK` of an INSERT policy. PostgREST may evaluate it in a context that does not match the JWT `sub`.
- For creator-owned tables, use:
  ```sql
  create policy groups_insert_own on public.groups
    for insert to authenticated with check (true);
  ```
  Combined with a column default/trigger, this lets the row be created; visibility is controlled by SELECT policies.

## SELECT policies

- A membership helper such as `public.is_group_member(group_id)` is necessary but **not sufficient** for tables created by an authenticated user.
- Add an explicit creator clause: `created_by = auth.uid() or public.is_group_member(id)`.
- Remember that `insert ... select` evaluates the SELECT policy within the same transaction before the membership trigger row is visible to RLS. The creator clause is required for the row to be returned immediately after insert.

## Example pattern

```sql
create policy groups_select_own_or_member on public.groups
  for select to authenticated
  using (created_by = auth.uid() or public.is_group_member(id));

create policy groups_insert_own on public.groups
  for insert to authenticated with check (true);
```
