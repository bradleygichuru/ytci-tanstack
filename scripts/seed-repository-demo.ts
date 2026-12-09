import { sql } from 'drizzle-orm'
import { db } from '../src/db'
import {
  countyProfiles,
  repositoryEntries,
  repositoryEntryMetadata,
} from '../src/db/schema/repository'
import { kenyaCounties } from '../src/db/schema/business'

// Production demonstration seed (map #52, ticket #68).
//
// Loads labelled demo records so every collection in the institutional
// repository IA has something to render while the client tests on production.
// Every row is flagged is_demo = true and published, so the public site shows a
// "Demonstration record" badge and the demo_records_visible switch can hide all
// of it again before public promotion. Idempotent: re-running upserts by slug /
// county_gid and never duplicates.
//
// Run:  bun --env-file=.env.local run scripts/seed-repository-demo.ts

const COUNTY_PROFILES: Record<
  string,
  { summary: string; body: string; highlights: string[]; tourism: string; conservation: string }
> = {
  Narok: {
    summary: 'Home of the Maasai Mara and community conservancies across the southern rangelands.',
    body: 'Narok holds the Mara and a long chain of community conservancies. Tourism here is mostly community-led.',
    highlights: ['Maasai Mara National Reserve', 'Community conservancies', 'Great Migration crossings'],
    tourism: 'Best visited June to October for the migration; choose conservancy-led stays.',
    conservation: 'Conservation works through land-use agreements with Maasai landowners.',
  },
  Kajiado: {
    summary: 'Amboseli elephants, Kilimanjaro views, and conservancy conservation on the southern frontier.',
    body: 'Kajiado combines heavy wildlife numbers with rapid urban growth.',
    highlights: ['Amboseli National Park', 'Wildlife corridors'],
    tourism: 'Amboseli is a first safari; mornings are clearest.',
    conservation: 'Corridor protection depends on pastoral land use.',
  },
  Kwale: {
    summary: 'Diani’s reef coast, Shimba Hills forest, and a growing youth enterprise scene.',
    body: 'Kwale’s coast mixes reef tourism with kaya forest and community lodges.',
    highlights: ['Diani Beach', 'Shimba Hills'],
    tourism: 'Reef-safe operators and local guides matter most.',
    conservation: 'Mangrove and reef protection are the live fights.',
  },
  Mombasa: {
    summary: 'Fort Jesus, Old Town heritage, and the historic coast trade routes.',
    body: 'Mombasa is Kenya’s oldest city and its Swahili coast heritage centre.',
    highlights: ['Fort Jesus', 'Mombasa Old Town'],
    tourism: 'Old Town walking tours and door carving are the anchors.',
    conservation: 'Coastal development pressure on heritage sites.',
  },
  Nakuru: {
    summary: 'Lake Nakuru’s flamingos, rhino sanctuaries, and the rift valley highlands.',
    body: 'Nakuru carries both a flagship park and fast-growing town infrastructure.',
    highlights: ['Lake Nakuru National Park', 'Rhino sanctuary'],
    tourism: 'The park is best at first light.',
    conservation: 'Water quality in the lake drives the flamingo cycle.',
  },
  Nairobi: {
    summary: 'Karura Forest, Giraffe Centre, and the only capital with a national park.',
    body: 'Nairobi’s green infrastructure is central to youth engagement.',
    highlights: ['Karura Forest', 'Nairobi National Park'],
    tourism: 'Urban nature is the story.',
    conservation: 'Community forests and river restoration carry the work.',
  },
  'Homa Bay': {
    summary: 'Lake Victoria fisheries, fish traders, and solar livelihood projects.',
    body: 'Homa Bay’s economy runs on the lake.',
    highlights: ['Lake Victoria fisheries', 'Solar cold storage pilot'],
    tourism: 'Fisheries culture, not beach tourism.',
    conservation: 'Lake Victoria resource pressure.',
  },
}

type DemoEntry = {
  kind: (typeof repositoryEntries.$inferInsert)['kind']
  slug: string
  title: string
  summary: string
  body: string
  county: string | null
  category: string
  tags: string[]
  authorName: string
  authorOrg: string | null
  publishedAt: string
  metadata?: Record<string, string>
}

const DEMO_ENTRIES: DemoEntry[] = [
  {
    kind: 'publication',
    slug: 'ytci-programme-overview-2026',
    title: 'YTCI Programme Overview 2026',
    summary: 'An introduction to the initiative, objectives, thematic areas and implementation approach.',
    body: 'The programme overview describes what YTCI does, who it works with, and how its work is organised.',
    county: null,
    category: 'Programme document',
    tags: ['programme', 'overview'],
    authorName: 'YTCI Programme Team',
    authorOrg: 'YTCI',
    publishedAt: '2026-11-01T09:00:00Z',
    metadata: { publisher: 'YTCI', publication_year: '2026', license: 'CC BY 4.0', language: 'en' },
  },
  {
    kind: 'publication',
    slug: 'youth-digital-storytelling-guide',
    title: 'Youth Digital Storytelling Guide',
    summary: 'A practical guide to ethical storytelling, photography, video and destination content creation.',
    body: 'The guide covers consent, credit, framing and platform choices for young creators.',
    county: null,
    category: 'Guideline',
    tags: ['storytelling', 'guideline'],
    authorName: 'YTCI Programme Team',
    authorOrg: 'YTCI',
    publishedAt: '2026-10-20T09:00:00Z',
    metadata: { publisher: 'YTCI', publication_year: '2026', license: 'CC BY 4.0', language: 'en' },
  },
  {
    kind: 'dataset',
    slug: 'youth-participation-dataset',
    title: 'Youth participation dataset',
    summary: 'Aggregated youth engagement by county and programme, with definitions and reporting period.',
    body: 'This dataset aggregates participation counts by county and programme area.',
    county: null,
    category: 'Programme dataset',
    tags: ['dataset', 'participation'],
    authorName: 'YTCI Data Administrator',
    authorOrg: 'YTCI',
    publishedAt: '2026-11-05T09:00:00Z',
    metadata: {
      dataset_format: 'CSV',
      spatial_coverage: 'Kenya, 47 counties',
      rights_holder: 'YTCI Programme Team',
      license: 'CC BY 4.0',
      usage_notes: 'Aggregated counts only; no personal information.',
    },
  },
  {
    kind: 'youth_story',
    slug: 'from-community-volunteer-to-conservation-champion',
    title: 'From community volunteer to conservation champion',
    summary: 'A youth perspective on community-led conservation and protecting natural heritage.',
    body: 'It started with a beach clean-up and turned into three years of ranger support.',
    county: 'Narok',
    category: 'Conservation',
    tags: ['story', 'conservation'],
    authorName: 'Demo contributor',
    authorOrg: null,
    publishedAt: '2026-11-08T09:00:00Z',
  },
  {
    kind: 'competition_entry',
    slug: 'lake-naivasha-a-fishers-morning',
    title: 'Lake Naivasha: a fisher’s morning',
    summary: 'A photo essay on the families who fish the lake before sunrise.',
    body: 'The boats leave the shore at 05:30. This essay follows three generations of fishers.',
    county: 'Nakuru',
    category: 'Photography',
    tags: ['photography', 'lake naivasha'],
    authorName: 'Amina W.',
    authorOrg: 'Naivasha Youth Lens',
    publishedAt: '2026-11-20T09:00:00Z',
  },
  {
    kind: 'innovation',
    slug: 'solar-cold-storage-for-fish-traders',
    title: 'Solar cold storage for fish traders',
    summary: 'A pay-per-crate cooling service for lake-side traders, cutting post-harvest loss.',
    body: 'This project installs solar-powered cold rooms and charges per crate.',
    county: 'Homa Bay',
    category: 'Tourism Tech',
    tags: ['solar', 'cold chain'],
    authorName: 'Kevin O.',
    authorOrg: 'Lake Enterprise Co-op',
    publishedAt: '2026-11-15T09:00:00Z',
  },
]

async function seedCountyProfiles() {
  const counties = await db.select({ gid: kenyaCounties.gid, name: kenyaCounties.adm1Name }).from(kenyaCounties)
  const byName = new Map(counties.map((c) => [c.name, c.gid]))
  let count = 0
  for (const [name, profile] of Object.entries(COUNTY_PROFILES)) {
    const gid = byName.get(name)
    if (gid === undefined) continue
    await db
      .insert(countyProfiles)
      .values({
        countyGid: gid,
        slug: name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, ''),
        summary: profile.summary,
        bodyMd: profile.body,
        highlights: profile.highlights,
        tourismNotes: profile.tourism,
        conservationNotes: profile.conservation,
        status: 'published',
        isDemo: true,
        publishedAt: new Date('2026-11-01T09:00:00Z'),
      })
      .onConflictDoUpdate({
        target: countyProfiles.countyGid,
        set: {
          summary: sql`excluded.summary`,
          body_md: sql`excluded.body_md`,
          highlights: sql`excluded.highlights`,
          tourism_notes: sql`excluded.tourism_notes`,
          conservation_notes: sql`excluded.conservation_notes`,
          status: sql`excluded.status`,
          is_demo: sql`excluded.is_demo`,
          updated_at: new Date(),
        },
      })
    count += 1
  }
  console.log(`county profiles upserted: ${count}`)
}

async function seedDemoEntries() {
  let count = 0
  for (const entry of DEMO_ENTRIES) {
    const [row] = await db
      .insert(repositoryEntries)
      .values({
        kind: entry.kind,
        slug: entry.slug,
        title: entry.title,
        summary: entry.summary,
        bodyMd: entry.body,
        county: entry.county,
        category: entry.category,
        tags: entry.tags,
        authorName: entry.authorName,
        authorOrg: entry.authorOrg,
        status: 'published',
        source: 'admin',
        isDemo: true,
        publishedAt: new Date(entry.publishedAt),
      })
      .onConflictDoUpdate({
        target: repositoryEntries.slug,
        set: {
          title: sql`excluded.title`,
          summary: sql`excluded.summary`,
          body_md: sql`excluded.body_md`,
          status: sql`excluded.status`,
          is_demo: sql`excluded.is_demo`,
          updated_at: new Date(),
        },
      })
      .returning({ id: repositoryEntries.id })

    if (entry.metadata && row) {
      await db
        .insert(repositoryEntryMetadata)
        .values({
          entryId: row.id,
          publisher: entry.metadata.publisher ?? null,
          publicationYear: entry.metadata.publication_year
            ? Number(entry.metadata.publication_year)
            : null,
          license: entry.metadata.license ?? null,
          language: entry.metadata.language ?? 'en',
          datasetFormat: entry.metadata.dataset_format ?? null,
          spatialCoverage: entry.metadata.spatial_coverage ?? null,
          rightsHolder: entry.metadata.rights_holder ?? null,
          usageNotes: entry.metadata.usage_notes ?? null,
          extra: entry.metadata,
        })
        .onConflictDoUpdate({
          target: repositoryEntryMetadata.entryId,
          set: {
            publisher: sql`excluded.publisher`,
            publication_year: sql`excluded.publication_year`,
            license: sql`excluded.license`,
            language: sql`excluded.language`,
            dataset_format: sql`excluded.dataset_format`,
            spatial_coverage: sql`excluded.spatial_coverage`,
            rights_holder: sql`excluded.rights_holder`,
            usage_notes: sql`excluded.usage_notes`,
            extra: sql`excluded.extra`,
            updated_at: new Date(),
          },
        })
    }
    count += 1
  }
  console.log(`demo entries upserted: ${count}`)
}

async function main() {
  if (!process.env.DATABASE_URL) {
    console.error('FATAL: DATABASE_URL is not set')
    process.exit(2)
  }
  await seedCountyProfiles()
  await seedDemoEntries()
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error('FAIL:', err)
    process.exit(1)
  })
