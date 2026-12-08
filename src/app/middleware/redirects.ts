// src/app/middleware/redirects.ts
export default defineNuxtRouteMiddleware((to) => {
  const redirectMap: Record<string, string> = {
    '/da/advent': '/da/advent-postil',
    '/da/christmas': '/da/christmas-postil',
    '/da/lent': '/da/lent-postil',
    '/da/easter': '/da/easter-postil',
    '/da/trinity1': '/da/trinity1-postil',
    '/da/trinity2': '/da/trinity2-postil'
    // '/': '/en', // If the user hits the absolute root "/"
  }

  const target = redirectMap[to.path]
  if (target) {
    return navigateTo(
      { path: target, query: to.query, hash: to.hash },
      { redirectCode: 301 }
    )
  }
})
