// server/api/db/test.get.ts
import { createClient } from '@libsql/client'

export default defineEventHandler(async () => {
  const url = process.env.TURSO_DATABASE_URL
  const authToken = process.env.TURSO_AUTH_TOKEN

  if (!url || !authToken) {
    return {
      connected: false,
      reason: 'Missing TURSO_DATABASE_URL or TURSO_AUTH_TOKEN in .env'
    }
  }

  try {
    const client = createClient({ url, authToken })
    const result = await client.execute('SELECT 1 AS ok')
    return {
      connected: true,
      urlPrefix: url.slice(0, 25) + '...',
      result: result.rows
    }
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  } catch (err: any) {
    return {
      connected: false,
      reason: err.message
    }
  }
})
