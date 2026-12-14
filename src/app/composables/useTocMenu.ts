// src/app/composables/useTocMenu.ts
import type { Ref } from 'vue'

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function useTocMenu(page: Ref<any>) {
  const route = useRoute()
  
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const { $tocHashArr, $collapsibleToc } = useNuxtApp() as any

  const links = computed(() => {
    if (!page.value) return []

    const toc = page.value?.body?.toc
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const result: any[] = []

    if (toc?.bottom?.edit) {
      result.push({
        icon: 'i-lucide:external-link',
        label: 'Edit this page',
        to: `${toc.bottom.edit}/${page.value.stem}.${page.value.extension}`,
        target: '_blank'
      })
    }

    return result
  })

  /* -------- SAVING NAV MENU REF & 3-SECOND POST-SCROLL TIMER ---------- */
  const tocMenuRef = ref<HTMLElement | null>(null)
  const isTocOpen = useIsTocOpen()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const hashArrayRef = ref<any[]>([])

  let autoCloseTimer: ReturnType<typeof setTimeout> | null = null

  const clearAutoCloseTimer = () => {
    if (autoCloseTimer) {
      clearTimeout(autoCloseTimer)
      autoCloseTimer = null
    }
  }

  const startAutoCloseTimer = () => {
    clearAutoCloseTimer()
    autoCloseTimer = setTimeout(() => {
      isTocOpen.value = false
    }, 3000)
  }

  let clickCount = 0
  function clickOnContentToc(event: MouseEvent) {
    const target = event.target as HTMLElement | null
    if (!target) return

    // Cancel any active 3s countdown when the user interacts with the TOC again
    clearAutoCloseTimer()

    clickCount++
    if (clickCount === 1 && !tocMenuRef.value) {
      tocMenuRef.value = target
    } else if (
      target.matches('span[data-slot="linkText"]') ||
      target.matches('a[data-slot="link"]')
    ) {
      // Leaf link clicked -> close immediately
      isTocOpen.value = false
    }
  }

  watch(isTocOpen, (open) => {
    if (!open) {
      clearAutoCloseTimer()
    }
  })

  watch(tocMenuRef, (newValue, oldValue) => {
    if (oldValue === null && newValue) {
      tocMenuRef.value = newValue.closest('nav[data-state]') as HTMLElement | null
    }
  })

  const handleOutsideClick = (event: MouseEvent) => {
    if (isTocOpen.value && tocMenuRef.value !== null) {
      const containsElement = event.composedPath().includes(tocMenuRef.value)
      if (!containsElement) {
        isTocOpen.value = false
      }
    }
  }

  onMounted(() => {
    document.addEventListener('click', handleOutsideClick)
  })

  onUnmounted(() => {
    clearAutoCloseTimer()
    document.removeEventListener('click', handleOutsideClick)
  })

  /* -------- COLLAPSIBLE HANDLER ---------- */
  const handleUpdate = (isOpen: boolean) => {
    isTocOpen.value = Boolean(isOpen)
    if (isOpen) {
      $collapsibleToc([...hashArrayRef.value])
    }
  }

  /* -------- TOC MENU HASH WATCHER ---------- */
  const pageId = usePageId()
  const { getIdByPath } = useOppositeLanguage()
  // Important! The following pageId is set here and used all over the app.
  pageId.value = getIdByPath(route.path + route.hash) as string

  watch(() => route.hash, (newHash) => {
    if (newHash) {
      const pattern = /-\d+-\d+$/
      if (pattern.test(newHash) && newHash.length > 25) {
        const headerId = getIdByPath(route.path + route.hash)
        if (headerId?.length === 4) {
          pageId.value = headerId
        }
      }
      hashArrayRef.value = $tocHashArr(newHash)

      // Start the 3-second auto-close timer AFTER scrolling to the new header
      if (isTocOpen.value) {
        startAutoCloseTimer()
      }
    }
  })

  return {
    links,
    isTocOpen,
    clickOnContentToc,
    handleUpdate
  }
}
