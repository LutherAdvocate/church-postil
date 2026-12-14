<!-- eslint-disable @typescript-eslint/no-explicit-any -->
<script setup lang="ts">
// source loading and saving json with id and files: https://gemini.google.com/share/1f70050d441f
import type { ContentNavigationItem } from '@nuxt/content'
import { findPageHeadline } from '@nuxt/content/utils'
import LZString from 'lz-string'
import { useSlugInitializer } from '@/composables/useSlugInitializer'

const { toc } = useAppConfig()
const navigation = inject<Ref<ContentNavigationItem[]>>('navigation')

definePageMeta({
  layout: 'docs',
  scrollToTop: false
})

const route = useRoute()

// Replace lines 18–25 in src/app/pages/[locale]/[...slug].vue:
const { data: page } = await useAsyncData(
  `page-${route.path.replace(/\/$/, '')}`,
  () => $fetch<any>('/api/page', {
    query: { path: route.path.replace(/\/$/, '') }
  })
)

const { imageData, headlineT } = useImageState()

// 2. Sync the Global State with the URL and Page Data
// Sync page data to global (image-editor) state automatically
watchEffect(() => {
  if (page.value) {
    imageData.value.pageContext = {
      title: page.value.title,
      description: page.value.description,
      path: page.value.path
    }
  }
})

const locale = useAppLocale()

const detectedLocale = computed(() => {
  if (route.path.startsWith('/da')) return 'da'
  if (route.path.startsWith('/en')) return 'en'
  return locale.value
})

if (!page.value) {
  throw createError({
    statusCode: 404,
    statusMessage: `Page not found in ${detectedLocale.value} at ${route.fullPath}`,
    fatal: true
  })
}

// REMOVED THIS:
// const { data: surround } = await useAsyncData(`${routePath.value}-surround`, () => {
//   return queryCollectionItemSurroundings('docs', routePath.value, {
//     fields: ['description']
//   })
// })

// REPLACED WITH THIS (computes prev/next from the already-loaded `navigation` tree):
const surround = computed(() => {
  const flatten = (items: ContentNavigationItem[] = []): ContentNavigationItem[] =>
    items.flatMap(item => [
      ...(item.path && !item.children?.length ? [item] : []),
      ...(item.children ? flatten(item.children) : [])
    ])

  const flat = flatten(navigation?.value)
  const currentPath = route.path.replace(/\/$/, '')
  const idx = flat.findIndex(item => item.path?.replace(/\/$/, '') === currentPath)
  if (idx === -1) return []

  return [flat[idx - 1], flat[idx + 1]]
  if (idx === -1) return []

  return [flat[idx - 1], flat[idx + 1]]
})

let zData = null as any

// UPDATED TO REPLACE TOROS SHORT URL WITH LAYOUT, HEIGHT AND WIDTH (THAT WAS REMOVED FROM ADDNOTETOMDPAGE COMPONENT)
const sParam = route.query.s as string | undefined
const iParam = route.query.i as string | undefined
const tParam = sParam ? sParam : iParam ? iParam : null

console.log('tParam is: ', tParam)

const resolvedZip = useState<string | null>(`slug-zip-${tParam}`, () => null)
// let ogWidth = 1200
// let ogHeight = 630

if (tParam) {
  if (tParam.length === 6) {
    const { data } = await useFetch<{ zip: string | null; w?: number; h?: number }>('/api/db/slug', {
      query: { id: tParam }
    })
    resolvedZip.value = data.value?.zip || null
    // if (data.value?.w) ogWidth = data.value.w
    // if (data.value?.h) ogHeight = data.value.h
  } else {
    resolvedZip.value = tParam
  }

  if (resolvedZip.value) {
    try {
      zData = JSON.parse(LZString.decompressFromEncodedURIComponent(resolvedZip.value))
    } catch (e) { console.error('Unzip of s-query failed', e) }
  }
}

const headline = computed(() => findPageHeadline(navigation?.value, page.value?.path)) as any

const {layout, headerMeta, ogUrl } = useOgRouteState(page.value?.body)

// const config = useRuntimeConfig() // siteUrl or apiBase
// const site = useSiteConfig() // required for og-image

useSeoMeta({
  title: () => headerMeta?.title || zData?.t || page.value?.title, // This title comes below the shared image - I don't want to have the same title in image and below it
  ogTitle: () => headerMeta?.title || zData?.t || page.value?.title, // route.path.startsWith('/en') ? 'Luther\'s Church Postil' : 'Luthers Kirke Postille', // page?.value?.title,
  description: () => headerMeta?.description || zData?.d || page.value?.description,
  ogDescription: () => headerMeta?.description || zData?.d || page.value?.description, // route.query.s ? (locale.value === 'en' ? 'Read this quote from Luther...' : 'Les dette sitatet fra Luther...') : page?.value?.description,
  ogUrl: () => ogUrl // `${site.url}${route.fullPath}` // route.path
})

console.log('🖼️ OG Image Input:', {
  headerMeta,
  layout,
  zData,
  editorContent: imageData.value.content,
  resolved: {
    headline: zData?.h || imageData.value.content.h || headline.value,
    title: zData?.t || imageData.value.content.t || page.value.title,
    description: zData?.d || imageData.value.content.d || page.value.description,
    zip: route.query.zip || route.params.zip,
  },
})

// Shorten the quote ONLY for the Wide OG thumbnail image
const shortDescription = zData?.d
  ? (zData.d.length > 70 ? `${zData.d.slice(0, 70).trim()}…` : zData.d)
  : (imageData.value.content.d || page.value.description)

defineOgImage(layout, {
    headline: headerMeta?.headline || zData?.h || imageData.value.content.h || headline.value,
    title: headerMeta?.title || zData?.t || imageData.value.content.t || page.value.title,
    description: headerMeta?.description || shortDescription, // zData?.d || imageData.value.content.d || page.value.description,
    zip: route.query.zip || route.params.zip as any
  }
)

/**
 * TOC MENU CODE SNIPPET FOR HANDLING THIS IN A CUSTOM COMPOSABLE
 */

const { links, clickOnContentToc, handleUpdate } = useTocMenu(page)
const isTocOpen = useIsTocOpen()

// Keep these in slug.vue if used by your note/highlight template:
const pageContainer = ref(null)
const noteRef = ref<any>(null)
const lastActionTime = useLastActionTime() as any

const handleContextMenu = (e: Event) => {
  const now = Date.now()
  if (now - lastActionTime < 1000) {
    e.preventDefault()
  }
}

/**
 * Handle scroll to note links, hashtags etc.
 * jur.eleison@ https://gemini.google.com/share/f80fafd3413d
 * is moved from onMounted to a composable: useSlugInitializer()
 */
useSlugInitializer()

// exporting headline for use in og-modules etc.
headlineT.value = headline.value

// Toc menu icon or x (close)
const tocIcon = (open) => {
  return open ? '✖' : '☰'
}
</script>

<template>
  <UPage v-if="page">
    <UPageHeader
      v-if="page"
      :title="page.title"
      :description="page.description"
      :headline="headline"
    >
      <template #links>
        <UButton
          v-for="(link, index) in page?.links"
          :key="index"
          v-bind="link"
        />

        <PageHeaderLinks />
      </template>
      <SourceAccordion
        :title=" page?.title"
        :source="page?.source"
      />
    </UPageHeader>

    <UPageBody>
      <div
        ref="pageContainer"
        class="relative scripture-wrapper"
        @mouseup="noteRef?.handleTextInteraction"
        @touchend="noteRef?.handleTextInteraction"
        @contextmenu.prevent="handleContextMenu"
      >
        <ContentRenderer
          v-if="page"
          :value="page"
          class="cursor-crosshair scripture-content"
        />

        <SourceReference
          :title="page?.title"
          :source="page?.source"
        />

        <ClientOnly>
          <GithubComments />
          <RightBottomMenu />
          <ImageEditor
            v-if="page"
            :headline="headlineT"
            :url-as-text="$formatUrl2Text(route.fullPath)"
          />
          <AddNoteToMdPage
            v-if="page"
            ref="noteRef"
            :target="pageContainer"
            :headline="headlineT"
            :url-as-text="$formatUrl2Text(route.fullPath)"
          />
        </ClientOnly>

        <USeparator v-if="surround?.length" />

        <UContentSurround :surround="surround" />
      </div>
    </UPageBody>

    <template
      v-if="page?.body?.toc?.links?.length"
      #right
    >
      <!--
      CREATING CUSTOM ACCORDION OF CONTENT TOC - LOOK ON THE FOLLOWING URL FOR TIPS
      https://www.google.com/search?q=nuxt+ui+content+toc+-+enable+collabseble+rows+for+subchapters&oq=nuxt+ui+content+toc+-+enable+collabseble+rows+for+subchapters&gs_lcrp=EgZjaHJvbWUyBggAEEUYOdIBCTY2MDQyajBqN6gCCLACAfEF-8X75usZAAg&sourceid=chrome&ie=UTF-8
      -->
      <UContentToc
        v-model:open="isTocOpen"
        :title="`${tocIcon(isTocOpen)} ${toc?.title} ${page?.title}`"
        :links="page.body?.toc?.links"
        :ui="{
          title: 'text-info',
          trailing: 'text-info',
          link: 'focus:text-secondary active:text-warning hover:text-error visited:text-neutral'
        }"
        @click="clickOnContentToc"
        @update:open="handleUpdate"
      >
      <template #bottom>
        <!-- Zero-height anchor with the X floating right above it -->
        <div
          v-if="isTocOpen"
          class="relative h-0 overflow-visible lg:hidden"
        >
          <button
            type="button"
            aria-label="Close table of contents"
            class="absolute bottom-2 -right-2 z-50 flex h-8 w-8 items-center justify-center rounded-full border border-slate-700/80 bg-slate-900/90 text-info shadow-md backdrop-blur hover:bg-slate-800 hover:text-white"
            @click="isTocOpen = false"
          >
            ✕
          </button>
        </div>

        <!-- Your existing desktop bottom links (unchanged) -->
        <div
          v-if="toc?.bottom"
          class="hidden lg:block space-y-6"
          :class="{ '!mt-6': page.body?.toc?.links?.length }"
        >
          <USeparator
            v-if="page.body?.toc?.links?.length"
            type="dashed"
          />
          <UPageLinks
            :title="toc.bottom.title"
            :links="links"
          />
        </div>
      </template>
      </UContentToc>
    </template>
  </UPage>
</template>

<style scooped>
/* For all elements */
body::-webkit-scrollbar {
    width: 15px; /* For vertical scrollbar */
}
body::-webkit-scrollbar-thumb {
    background: #888; /* Dark gray thumb */
    border-radius: 6px; /* Rounded corners */
    /* height: 35px */
}

body::-webkit-scrollbar-thumb:hover {
    background: #555; /* Darker on hover */
}

/* Remove 'scoped' from your <style> tag for this part */

/*
  Style and solution for content toc accordion.
  Uncomment above (line 126) // ulParent.setAttribute('class', 'tree')
  and change "nav > div div:nth-child(2)" with .tree below
  - if you want to simplify css code below.
*/

nav > div div:nth-child(2) > ul, nav > div div:nth-child(2) > ul ul {
  list-style: none;
  margin: 0;
  padding: 0;
}

nav > div div:nth-child(2) > ul li {
  position: relative;
  padding-left: 25px; /* Space for the arrow */

  line-height: 2;
  cursor: pointer;
  user-select: none; /* Prevents text highlighting on double click */

}

/* 1. The Base Arrow State */

nav > div div:nth-child(2) > ul li.has-children::before {
  content: '\25B7'; /* '▶' */

  position: absolute;
  left: 5px;
  top: 0;
  display: inline-block; /* REQUIRED for rotation to work */

  transition: transform 0.2s ease;
  font-size: 10px;
  color: #666;
}

/* 2. The Rotation Logic (FIXED SELECTOR) */
/* Removed the ">" because ::before belongs to the LI itself */

nav > div div:nth-child(2) > ul li.is-open::before {
  transform: rotate(90deg);
}

/* 3. Visibility Logic */

nav > div div:nth-child(2) > ul li > ul {
  display: none;
}

nav > div div:nth-child(2) > ul li.is-open > ul {
  display: block;
}

/*
Reference
https://gemini.google.com/share/59939ee5a006
*/
</style>
