<script setup lang="ts">
import type { NuxtError } from '#app'

defineProps<{
  error: NuxtError
}>()

useHead({
  htmlAttrs: {
    lang: 'en'
  }
})

useSeoMeta({
  title: 'Page not found',
  description: 'We are sorry but this page could not be found.'
})

const { data: navigation } = await useAsyncData('navigation', () => queryCollectionNavigation('docs'))
provide('navigation', navigation)

const { data: files, execute, status } = useLazyAsyncData('search', () => queryCollectionSearchSections('docs'), {
  server: false,
  immediate: false,
})

const { open } = useContentSearch()
watch(open, (isOpen) => {
  if (isOpen && status.value === 'idle') {
    execute()
  }
})

/* -------- BROKEN NOTE CLEANUP -------- */
const route = useRoute()
const { allNotes } = useNotes()

const brokenNotesForPath = computed(() => {
  // Normalize trailing slash so '/da/easter/gospel01/' and '/da/easter/gospel01' both match
  const currentPath = route.path.replace(/\/$/, '')
  return allNotes.value.filter(note => note.path?.replace(/\/$/, '') === currentPath)
})

const deleteBrokenNotes = () => {
  const currentPath = route.path.replace(/\/$/, '')
  allNotes.value = allNotes.value.filter(note => note.path?.replace(/\/$/, '') !== currentPath)
  clearError({ redirect: '/' })
}
</script>

<template>
  <UApp>
    <AppHeader />

    <UError :error="error">
      <template #links>
        <div class="flex flex-wrap items-center justify-center gap-3">
          <UButton
            label="Back to home"
            color="primary"
            size="lg"
            @click="clearError({ redirect: '/' })"
          />

          <ClientOnly>
            <UButton
              v-if="brokenNotesForPath.length > 0"
              :label="`Delete broken note (${brokenNotesForPath.length})`"
              icon="i-lucide:trash-2"
              color="error"
              variant="soft"
              size="lg"
              @click="deleteBrokenNotes"
            />
          </ClientOnly>
        </div>
      </template>
    </UError>

    <AppFooter />

    <ClientOnly>
      <LazyUContentSearch
        :files="files"
        :navigation="navigation"
      />
    </ClientOnly>
  </UApp>
</template>
