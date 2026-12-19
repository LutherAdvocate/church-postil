<script setup lang="ts">
import { Analytics } from '@vercel/analytics/nuxt'
// OPTION A: Explicit and type-safe (Recommended)
import * as locales from '@nuxt/ui/locale'

const locale = useAppLocale()
const uiLocale = computed(() => locales[locale.value as keyof typeof locales])

const { seo } = useAppConfig()

const { data: navigation } = await useAsyncData('navigation', () => queryCollectionNavigation('docs'))
const { data: files, execute, status } = useLazyAsyncData('search', () => queryCollectionSearchSections('docs'), {
  server: false,
  immediate: false, // Prevents downloading on landing page load
})

const { open } = useContentSearch()
watch(open, (isOpen) => {
  if (isOpen && status.value === 'idle') {
    execute()
  }
}) // https://share.google/aimode/gsfMeha3qRB5lLfS9

useSeoMeta({
  titleTemplate: `%s - ${seo?.siteName}`,
  ogSiteName: seo?.siteName,
  twitterCard: 'summary_large_image',
  googleSiteVerification: 'OBR08WFLQQiJUKuLzi19h9dr7I99cVDn5UzDi9mAjwA'
})

provide('navigation', navigation)

useHead({
  meta: [
    { name: 'viewport', content: 'width=device-width, initial-scale=1' },
    { name: "google-site-verification", content:"MIgb3h5OhKVLjn9R6eisGKboy1Q6lsq5F4BM-xxDHDw" }
  ],
  link: [
    { rel: 'icon', href: '/favicon.ico' }
  ],
  htmlAttrs: {
    lang: uiLocale.value.code || 'en',
    dir: uiLocale.value.dir || 'ltr'
  }
})

// app.vue
onMounted(() => {
  if ('scrollRestoration' in window.history) {
    // window.history.scrollRestoration = 'manual'
  }
})
</script>

<template>
  <UApp>
    <!-- <PrintNotesLayer /> -->

    <NuxtLoadingIndicator />

    <Analytics />

    <AppHeader />

    <UMain class="main-body-content">
      <NuxtLayout>
        <NuxtPage />
      </NuxtLayout>
    </UMain>

    <AppFooter />

    <ClientOnly>
      <LazyUContentSearch
        :files="files"
        :navigation="navigation"
      />
    </ClientOnly>
  </UApp>
</template>
