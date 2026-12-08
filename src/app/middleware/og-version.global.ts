// src/app/middleware/og-version.global.ts
export default defineNuxtRouteMiddleware((to) => {
  // Paths handled by redirects.ts — let them redirect first before adding ?v=
  const redirectPaths = new Set([
    '/da/advent',
    '/da/christmas',
    '/da/lent',
    '/da/easter',
    '/da/trinity1',
    '/da/trinity2',
    // '/' // redirects to /en in redirects.ts
  ])

  // Normalize trailing slash just in case (e.g., '/da/advent/' -> '/da/advent')
  const normalizedPath = to.path.length > 1 ? to.path.replace(/\/$/, '') : to.path

  if (redirectPaths.has(normalizedPath)) {
    return
  }

  // Only add ?v= when no query parameters exist yet
  if (Object.keys(to.query).length === 0) {
    const { seo } = useAppConfig()

    return navigateTo(
      {
        path: to.path,
        query: { v: String(seo.OG_VERSION) },
        hash: to.hash,
      },
      { replace: true }
    )
  }
})
