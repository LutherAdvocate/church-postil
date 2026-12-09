// src/server/api/page.get.ts
import { queryCollection } from '@nuxt/content/nitro'
import type { Collections } from '@nuxt/content'

export default defineEventHandler(async (event) => {
  const { path } = getQuery(event)
  if (!path || typeof path !== 'string') {
    throw createError({ statusCode: 400, statusMessage: 'Missing path' })
  }

  const normalizedPath = path.replace(/\/$/, '') || '/'

  return await queryCollection(event, 'docs' as keyof Collections)
    .path(normalizedPath)
    .first()
})
