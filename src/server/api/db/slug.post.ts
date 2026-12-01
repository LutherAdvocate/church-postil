// server/api/db/slug.post.ts
import { createClient } from '@libsql/client'
import { randomBytes } from 'node:crypto'

const createSlug = () => {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789'
  const bytes = randomBytes(6)
  return Array.from(bytes, (b) => chars[b % chars.length]).join('')
}

export default defineEventHandler(async (event) => {
  // const { zip } = (await readBody(event)) || {}

  const rawBody = await readBody(event).catch(() => null)
  const zip = rawBody?.zip

  if (!zip) {
    throw createError({
      statusCode: 400,
      statusMessage: `No zip received. Headers: ${JSON.stringify(getHeaders(event))}`
    })
  }

  const client = createClient({
    url: process.env.TURSO_DATABASE_URL!,
    authToken: process.env.TURSO_AUTH_TOKEN!
  })

  await client.execute(`
    CREATE TABLE IF NOT EXISTS shared_quotes (
      nanoid TEXT PRIMARY KEY,
      zip TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `)

  const nanoid = createSlug()

  await client.execute({
    sql: 'INSERT INTO shared_quotes (nanoid, zip) VALUES (?, ?)',
    args: [nanoid, zip]
  })

  return { nanoid }
})
