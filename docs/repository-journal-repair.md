# Repository migration journal repair

Ticket: ytci-repository#79, part of map #52.  
Repo: `ytci-tanstack` (schema owner). Branch: `fix/repository-journal-repair`.

This document records the drift between the Drizzle migration journal, the SQL files on disk, and the Go test-schema mirror, plus the **safe hand-apply sequence** for the new repository migrations that map #52 requires. It does **not** modify production Neon.

---

## 1. Current state

### 1.1 Journal vs files on disk

| | Count |
|---|---|
| SQL files in `src/db/migrations/` | 45 |
| Journal entries in `meta/_journal.json` | 42 |
| Orphan files (on disk, not in journal) | 3 |
| Missing number in sequence | 0033 |
| Duplicate numeric prefixes | 0001, 0017, 0018, 0019 |

**Orphan files** (applied to some database but never journaled):
- `0017_youthful_scrambler.sql`
- `0018_empty_vapor.sql`
- `0019_omniscient_dust.sql`

**Missing:** `0033_*.sql` does not exist on disk or in the journal.

Because of this, a fresh `bun run db:migrate` (drizzle-kit) fails outright: drizzle-kit tries to apply journaled files in lexical order, hits the orphan/duplicate-numbering problem, and stops.

### 1.2 What the live database has

Per `docs/handoff.md:52-59`, `0036_repository.sql` was applied directly to Neon with `psql` after a schema snapshot, and the Drizzle journal was reconstructed rather than applied by `drizzle-kit migrate`. So the journal does **not** reliably reflect what is on live Neon. Any new repository migration must be applied deliberately with a snapshot and a parity check, never assumed safe via `bun run db:migrate`.

### 1.3 Parity report

Ran `bun run db:parity` against a local Postgres 17 (PostGIS available), building two scratch databases:
- `go` — Drizzle baseline through `0027_program_delivery_receipts` + the 5 vendored Go contract migrations
- `drizzle` — all 42 journaled Drizzle migrations through `0041_preserve_votes_and_entry_authors`

Result on the **frozen contract surface**:

| | Count |
|---|---|
| Tables compared | 68 |
| Events columns | 17 |
| Events constraints | 9 |
| Events indexes | 4 |
| Missing in Drizzle | **0** |
| Extra in Drizzle | 8 (all pre-existing drift in `analytics`/`venues`, out of scope) |

**Conclusion:** the contract surface — including `repository_entries`, `repository_entry_media`, `repository_upload_intents`, `repository_settings`, `repository_categories` and `media_assets.entity_type` ('repository_entry') — is consistent between Go and Drizzle. The repository tables are **not** the source of drift. The 8 extras are analytics/venues additions unrelated to repository work and are deliberately out of scope per the parity script.

---

## 2. Safe hand-apply sequence for new repository migrations

Map #52 requires five additive repository migrations (in this exact order), all hand-written in the `0041_preserve_votes_and_entry_authors.sql` style:

1. **Demo flag** — `ALTER TABLE ... ADD COLUMN IF NOT EXISTS is_demo ...` on `repository_entries`, `county_profiles`, and `repository_settings.demo_records_visible`
2. **Metadata store** — `CREATE TABLE IF NOT EXISTS repository_entry_metadata (...)` with typed columns, `extra jsonb`, `search_terms` tsvector, indexes
3. **County directory** — `CREATE TABLE IF NOT EXISTS county_profiles (...)` keyed by `kenya_counties(gid)`, plus `county_profile_media`
4. **County link** — `ALTER TABLE repository_entries ADD COLUMN IF NOT EXISTS county_gid ...` + backfill by `lower(btrim(adm1_name))`
5. **Kind widening** — drop and re-add the `kind` CHECK constraints on `repository_entries` and `repository_categories` with `NOT VALID`, then `VALIDATE CONSTRAINT`; add new `repository_categories` rows

**Rules:**
- Every migration is `IF NOT EXISTS` / `ADD COLUMN IF NOT EXISTS` / `ON CONFLICT DO NOTHING` so it is idempotent and re-runnable.
- Nothing is renamed, dropped, or made `NOT NULL`. Existing rows and URLs are preserved.
- The `entryColumns`/`scanEntry` scan in `ytci-go` and the public-site `kindMeta[kind]` lookup must be updated in the same PR as the kind-widening migration, or new kinds will crash the public site.
- Two schemas, one truth: every new migration is a **two-file change minimum** — the Drizzle migration in `ytci-tanstack/src/db/migrations/` and the Go test-schema mirror in `ytci-go/testdata/migrations/` — plus the Drizzle TypeScript definition in `src/db/schema/repository.ts` for generated columns/indexes.

### 2.1 Journal handling

After applying each migration to a target database, add a matching journal entry to `meta/_journal.json` (next `idx`, current `version`, `when` timestamp, `tag` = migration filename stem, `breakpoints: true`). Do not rely on `drizzle-kit migrate` to discover new repository migrations; the journal is the source of truth for what has been applied.

### 2.2 Apply order (live)

1. Take a snapshot of Neon (`pg_dump` or Neon console backup).
2. Apply migration 1 (demo flag) to local/test Neon, then live. Add journal entry.
3. Apply migration 2 (metadata store). Add journal entry.
4. Apply migration 3 (county directory). Add journal entry.
5. Apply migration 4 (county link + backfill). Add journal entry.
6. Apply migration 5 (kind widening). Add journal entry.
7. After each migration, run `bun run db:parity` against a restored scratch database to confirm no regression on the contract surface.
8. Update the Go test mirror (`ytci-go/testdata/migrations/`) with the same SQL in lexical order; Go integration tests apply every `*.sql` there.

---

## 3. Verification

- Parity script (`bun run db:parity`) passes on the contract surface: 0 missing, only pre-existing analytics/venues extras.
- A fresh local database built from the full journal + the five new migrations applies cleanly and matches the parity reference.
- Each migration is idempotent: re-running it is a no-op.
- The Go test mirror applies every `*.sql` in lexical order without error (`internal/db/testhelper.go`).

---

## 4. Out of scope for this ticket

- Repairing the orphan files or renumbering duplicates (doing so would rewrite history and risk mismatching live Neon; leave them, journal them as-is, and apply new migrations additively).
- The 8 analytics/venues extras (pre-existing drift, unrelated to repository).
- Actually applying to live Neon (requires a snapshot and the client's maintenance window; this ticket documents the sequence only).
