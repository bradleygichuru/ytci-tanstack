import { sql } from 'drizzle-orm'
import { db } from '../src/db'

// Competition demo seed (voting e2e, map follow-up).
//
// Creates a labelled voting edition with categories, entries linked to
// published repository rows, and a handful of votes so the People's Choice
// leaderboard has real, persisted totals the client can test. Idempotent:
// every insert upserts or skips on its unique key.
//
// Run:  bun --env-file=.env.local run scripts/seed-competition-demo.ts

const EDITION_SLUG = 'ytci-youth-tourism-challenge-2026'
const EDITION_NAME = 'YTCI Youth Tourism Challenge 2026'

// repository slug -> category key, and how many seeded votes each earns.
const ENTRIES: Array<{ slug: string; category: string; votes: number }> = [
  { slug: 'maasai-mara-national-reserve', category: 'photography', votes: 5 },
  { slug: 'amboseli-national-park', category: 'photography', votes: 3 },
  { slug: 'diani-beach', category: 'video', votes: 4 },
  { slug: 'lake-naivasha-a-fishers-morning', category: 'storytelling', votes: 2 },
]

const CATEGORIES: Array<{ key: string; label: string; description: string }> = [
  { key: 'photography', label: 'Photography', description: 'Stills and photo essays.' },
  { key: 'video', label: 'Video', description: 'Short film and motion work.' },
  { key: 'storytelling', label: 'Storytelling', description: 'Written and spoken narrative.' },
]

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error('FATAL: DATABASE_URL is not set')
    process.exit(2)
  }

  const editionResult = await db
    .execute(sql`
      INSERT INTO competition_editions
        (slug, name, theme, status, promotion_type, public_vote_mode, rules_version,
         opens_at, closes_at, voting_opens_at, voting_closes_at)
      VALUES
        (${EDITION_SLUG}, ${EDITION_NAME}, 'Tell our stories, shape our future', 'voting',
         'award_programme', 'people_choice_only', '2026-11',
         now() - interval '30 days', now() + interval '60 days',
         now() - interval '14 days', now() + interval '45 days')
      ON CONFLICT (slug) DO UPDATE SET
        status = excluded.status,
        voting_opens_at = excluded.voting_opens_at,
        voting_closes_at = excluded.voting_closes_at,
        updated_at = now()
      RETURNING id`)
  const editionId = (editionResult.rows[0] as { id: string }).id
  console.log(`edition: ${EDITION_SLUG} (${editionId})`)

  const categoryIds = new Map<string, string>()
  for (const [index, category] of CATEGORIES.entries()) {
    const inserted = await db.execute(sql`
      INSERT INTO competition_categories (edition_id, key, label, description, sort_order)
      VALUES (${editionId}, ${category.key}, ${category.label}, ${category.description}, ${index})
      ON CONFLICT (edition_id, key) DO NOTHING
      RETURNING id, key`)
    if (inserted.rows[0]) {
      const row = inserted.rows[0] as { id: string; key: string }
      categoryIds.set(row.key, row.id)
    } else {
      const found = await db.execute(sql`
        SELECT id, key FROM competition_categories WHERE edition_id = ${editionId} AND key = ${category.key}`)
      const row = found.rows[0] as { id: string; key: string } | undefined
      if (row) categoryIds.set(row.key, row.id)
    }
  }
  console.log(`categories: ${categoryIds.size}`)

  let entryCount = 0
  let voteCount = 0
  for (const entry of ENTRIES) {
    const categoryId = categoryIds.get(entry.category)
    if (!categoryId) continue
    const repo = await db.execute(sql`
      SELECT id FROM repository_entries WHERE slug = ${entry.slug} AND status = 'published' LIMIT 1`)
    const repoRow = repo.rows[0] as { id: string } | undefined
    if (!repoRow) {
      console.warn(`skip entry: repository row not published: ${entry.slug}`)
      continue
    }
    const inserted = await db.execute(sql`
      INSERT INTO competition_entries
        (edition_id, category_id, repository_entry_id, eligibility_status)
      VALUES (${editionId}, ${categoryId}, ${repoRow.id}, 'eligible')
      ON CONFLICT DO NOTHING
      RETURNING id`)
    let entryId = (inserted.rows[0] as { id: string } | undefined)?.id
    if (!entryId) {
      const found = await db.execute(sql`
        SELECT id FROM competition_entries
        WHERE edition_id = ${editionId} AND category_id = ${categoryId}
          AND repository_entry_id = ${repoRow.id} AND withdrawn_at IS NULL LIMIT 1`)
      entryId = (found.rows[0] as { id: string } | undefined)?.id
    }
    if (!entryId) continue
    entryCount += 1

    for (let i = 0; i < entry.votes; i++) {
      const key = `seed-competition-${EDITION_SLUG}-${entry.slug}-${i}`
      const voted = await db.execute(sql`
        INSERT INTO competition_votes (edition_id, category_id, entry_id, voter_user_id, idempotency_key)
        VALUES (${editionId}, ${categoryId}, ${entryId}, NULL, ${key})
        ON CONFLICT (idempotency_key) DO NOTHING`)
      if (voted.rowCount && voted.rowCount > 0) voteCount += 1
    }
  }
  console.log(`entries: ${entryCount}, new votes: ${voteCount}`)
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('FAIL:', err)
    process.exit(1)
  })
