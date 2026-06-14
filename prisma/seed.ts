import { PrismaClient } from '@prisma/client'
import { readFileSync } from 'fs'
import { join } from 'path'

const db = new PrismaClient()

interface StringDef {
  key: string
  language_code: string
  standard_text: string
  colloquial_variant?: string
}

async function main() {
  const raw = readFileSync(join(__dirname, '..', 'data', 'strings.json'), 'utf-8')
  const strings: StringDef[] = JSON.parse(raw)

  console.log(`Syncing ${strings.length} strings from data/strings.json...`)

  for (const s of strings) {
    await db.stringPool.upsert({
      where: { string_key: s.key },
      // current_approved_count and string_state are runtime fields and must
      // not be reset by re-seeding — only text content is synced on update.
      update: {
        standard_text: s.standard_text,
        colloquial_variant: s.colloquial_variant ?? null,
        language_code: s.language_code,
      },
      create: {
        string_key: s.key,
        standard_text: s.standard_text,
        colloquial_variant: s.colloquial_variant ?? null,
        language_code: s.language_code,
      },
    })
  }

  console.log('Done.')
}

main()
  .catch((e) => {
    console.error(e)
    process.exit(1)
  })
  .finally(() => db.$disconnect())
