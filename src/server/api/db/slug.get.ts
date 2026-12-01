// server/api/db/slug.get.ts
import { createClient } from '@libsql/client'

export default defineEventHandler(async (event) => {
  const { id } = getQuery(event)
  if (!id) return { zip: null }

  const client = createClient({
    url: process.env.TURSO_DATABASE_URL!,
    authToken: process.env.TURSO_AUTH_TOKEN!
  })

  const result = await client.execute({
    sql: 'SELECT zip FROM shared_quotes WHERE nanoid = ?',
    args: [String(id)]
  })

  const zip = (result.rows?.[0]?.zip as string) || null
  if (!zip) return { zip: null }

  return {
    zip,
    c: 'QuoteLink',
    w: 1200,
    h: 630
  }
})
