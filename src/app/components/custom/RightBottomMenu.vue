<!-- eslint-disable @typescript-eslint/no-explicit-any -->
<script setup lang="ts">
import { useI18n } from 'vue-i18n'
import * as locales from '@nuxt/ui/locale'
import { useWindowScroll, useWindowSize } from '@vueuse/core'
import type { DropdownMenuItem } from '@nuxt/ui'
import { computed, nextTick } from '#imports'

const toast = useToast()

/*
const allNotes = useLocalStorage<any[]>('global-church-notes', [])
const { copyRichNotesToGmail } = useExport()
*/
const { allNotes } = useNotes()
const { sendToGmail } = useExport()
const { copyNotesToClipboard } = useClipboard()

// The grouping logic (Keep this here or in useNotes)
const groupedNotes = computed(() => {
  const groups: Record<string, any> = {}
  allNotes.value.forEach((note: any) => {
    const key = `${note.path}-${note.title}`
    if (!groups[key]) groups[key] = { path: note.path, title: note.title, items: [] }
    groups[key].items.push(note)
  })
  return Object.values(groups)
})

const handleCopyToGmaiAsDraft = () => {
  sendToGmail(groupedNotes.value, allNotes.value.length)
}
const handleCopyAndGmail = (toGmail) => {
  if (toGmail)
    copyNotesToClipboard(groupedNotes.value, true)
  else
    copyNotesToClipboard(groupedNotes.value, false)
}

const mdNotes = () => {
  const cleanNotes = groupedNotes.value.filter(g => g.items.some(i => i.text.length > 0))
  toast.add({ title: 'Print Notes:', description: 'Print from browsers menu or Right Click' })
  setTimeout(() => {
    $openPrintableMdNotes(cleanNotes)
  }, 3000)
}
const styledNotes = () => {
  // Filter before passing to the function
  const cleanNotes = groupedNotes.value.filter(g => g.items.some(i => i.text.length > 0))
  $openStyledNotes(cleanNotes)
}
const downloadNotes = () => {
  // Filter before passing to the function
  const cleanNotes = groupedNotes.value.filter(g => g.items.some(i => i.text.length > 0))
  $exportNotesAsFile(cleanNotes)
}

/* Above is only the gmail send code */

const isMobile = ref(navigator.maxTouchPoints === 1 || navigator.maxTouchPoints === 1)

const viewportWidth = useViewportWidth()
const viewportHeight = useViewportHeight()

const pos = computed(() => {
  // Desktop Default (Bottom Right)
  const btnSize = 36 // We use 36 as an estimate for the button size
  const margin = 4 // Align to bottom-right with a 6px padding
  const btnSum = btnSize + margin
  let x = window.innerWidth - btnSum - 8
  let y = window.innerHeight - btnSum

  if (isMobile.value) { // 'ontouchstart' in window
    // On Mobile, use visualViewport if available for better accuracy
    const viewportWidth = window.visualViewport
      ? window.visualViewport.width
      : window.innerWidth

    const viewportHeight = window.visualViewport
      ? window.visualViewport.height
      : window.innerHeight

    x = viewportWidth - btnSum
    y = viewportHeight - btnSum
  }
  return { x, y }
})

viewportWidth.value = pos.value.x
viewportHeight.value = pos.value.y

const showMovableToggle = ref(true)

// 1. Monitor scroll with idle detection
const { isScrolling } = useWindowScroll({ idle: 200 })

// 2. Single watcher to handle showing/hiding AND mobile detection
watch(isScrolling, (scrolling) => {
  // We only care when scrolling STOPS
  if (!scrolling) {
    // Perform mobile check only when needed (saves resources)
    // Wait with detect navigator to we are sure it exist (on scroll)
    isMobile.value = (navigator.maxTouchPoints === 1)

    // Show menu only if we are past 200px
    showMovableToggle.value = true // y.value > 200
  } else {
    // Hide menu immediately when scrolling starts
    showMovableToggle.value = false
    // movableMenuOpen.value = false // Re-setting the state of all the menu buttons (closing them)
  }
})

const movableMenuOpen = ref(false)

const { height } = useWindowSize()

watch(height, (/* newVal, oldVal */) => {
  viewportWidth.value = window.visualViewport
    ? window.visualViewport.width - 36
    : window.innerWidth - 36
  viewportHeight.value = window.visualViewport
    ? window.visualViewport.height - 36
    : window.innerHeight - 36

  /*
  if (newVal > oldVal) {
    alert('viewport changed1')
    console.log('Height changed from ', oldVal, ' to ', newVal)
  }
  // The movable menu will follow the scroll (when url field is open) until the url field is gone
  // https://share.google/aimode/UCrm8q2yXk3WR74tf
  */
})

/* Creating popup menu and insert it on the right side */
// const inActive = ref(true) // required when switch is used

/* On click outside movable menu the button stays inActive = false */

const scrollToTop = () => {
  movableMenuOpen.value = !movableMenuOpen.value
  toast.add({ title: 'Scrolling to Top!', description: '- and closing bottom menu' })
  window.scrollTo({
    top: 0,
    behavior: 'smooth' // Smooth scroll behavior
  })
}

const cpOpen = ref(false)

defineShortcuts({
  o: () => {
    movableMenuOpen.value = !movableMenuOpen.value
    if (!movableMenuOpen.value) cpOpen.value = false
  },
  m: () => {
    movableMenuOpen.value = cpOpen.value ? false : true
    cpOpen.value = !cpOpen.value
  }
})

/* ------------- TOGGLE LANGUAGE BUTTON ------------- */

const {
  $toggleLanguageOnMainPages,
  $keyboardClickK,
  $keyboardClickM,
  $localeDate, // for notes
  $openPrintableMdNotes,
  $openStyledNotes,
  $exportNotesAsFile
  // $created
} = useNuxtApp() as any

const { locale } = useI18n()
const uiLocale = computed(() => locales[locale.value as keyof typeof locales])
const { getPagePath } = useOppositeLanguage()

const isLang = ref(false)
const pageId = usePageId() as any
const urlHash = useUrlHash()
const route = useRoute()

const toggleLang = () => {
  isLang.value = isLang.value === true ? false : true
  locale.value = locale.value === 'en' ? 'da' : 'en'

  if (pageId !== null && pageId.value?.length === 4) {
    // Grab your data from JSON
    const targetPath = getPagePath(pageId.value, locale.value)

    const [path, hash] = targetPath.split('#') as any
    const isHash = hash !== undefined

    if (isHash) {
      urlHash.value = hash
      navigateTo({
        path: path,
        hash: `#${hash || undefined}`, // `#${hash}`
        // This is your "message" to the router
        state: { skipHistoryScroll: true }
      })
    } else { // no hash
      if (isMobile.value)
        navigateTo(`${path}`, {
          external: true
        })
      else {
        router.push(`${path}`)
      }
    }
  } else { // not pageId
    $toggleLanguageOnMainPages(locale.value)
    console.log('No pageId found for this path; ', route.path)
  }
  // Print Message about translation only when necessary
  if (!(route.path.endsWith('/notes') || route.path.endsWith('/intro'))) {
    toast.add({ title: `${uiLocale.value.name}`, description: locale.value === 'da' ? 'Oversettelse' : 'Translation' })
  } else console.log('No translation for /notes and /intro')
}

// https://share.google/aimode/SQerCGjVs75LHYtJV

/* START PREVENT THE MENU FROM POPPING UP WHEN DRAGGED */

const isHold = ref(false)
let pressTimer: NodeJS.Timeout | null = null
const holdTime = 350 // milliseconds for a "hold"

const startHoldTimer = () => { // event: MouseEvent | TouchEvent
  isHold.value = false
  // Clear any existing timer to prevent issues
  if (pressTimer) {
    clearTimeout(pressTimer)
  }
  // Start a timer for the hold action
  pressTimer = setTimeout(() => {
    isHold.value = true
  }, holdTime)
}

const endHoldTimer = () => {
  if (pressTimer) {
    // doIfHoldCondition(event, condition)
    clearTimeout(pressTimer)
  }
}

const handleMovableState = (/* ev */) => {
  if (!movableMenuOpen.value) {
    // OPENING: Set the conditions you identified
    movableMenuOpen.value = false
  } else { // closed
    // CLOSING: Reset them so the button can work again
    movableMenuOpen.value = true
  }

  if (!isMobile.value && isHold.value) {
    movableMenuOpen.value = !movableMenuOpen.value
  }
}

/*
// Fixing that click outside movable button(s) the menu close, but the inActive staying FALSE
watch(movableMenuOpen, (newVal, oldVal) => {
  console.log('movableMenuOpen; oldVal= ', oldVal, ' newVal= ', newVal)
})
*/

// I could done the same with a mousedown handle and vueUse onLongPress(buttonRef, () => {

/* END PREVENT THE MENU FROM POPPING UP WHEN DRAGGED */

/* -- START HANDLING THE BLUR ON INPUT ON STARTUP AND ON TYPING  -- */

const searchTermRef = ref('')
// Scoped persistent variables to prevent timer racing
let clickTimer: any = null
let hasBlurredOnMount = false

const handleInputRef = (el: any) => {
  if (!el) return

  let domNode = el.$el ?? el
  if (domNode.nodeType === 3 && domNode.nextElementSibling) {
    domNode = domNode.nextElementSibling
  }

  if (domNode instanceof HTMLElement || domNode instanceof Element) {
    const input = domNode.children[0]!.children[0] as HTMLInputElement
    
    // Stop duplicate template updates from resetting our listeners
    if (hasBlurredOnMount) return

    // --- STEP 1: Handle Initial Blur on Mount ---
    // console.log('[DEBUG] handleInputRef: Blurring input on mount...')
    input.blur()
    searchTermRef.value = ''
    hasBlurredOnMount = true // Lock it down

    // --- STEP 2: The Core Dual-Timer Pipeline ---
    input.addEventListener('click', () => {
      // console.log('[DEBUG] handleInputRef: Click detected. Starting immediate 3s countdown...')
      
      // Function to handle the actual evaluation and closure rules
      const startTimer = () => {
        if (clickTimer) clearTimeout(clickTimer)
        
        clickTimer = setTimeout(() => {
          // console.log('[DEBUG] handleInputRef: 3s timer expired. Closing keyboard to save screen space.')
          input.blur()
        }, 3000)
      }

      // Start the timer immediately on click (protects against accidental taps)
      startTimer()

      // Force mobile keyboard focus
      input.focus()

      // --- STEP 3: Keyup Listener with Input Verification Logs ---
      input.addEventListener('keyup', () => {
        const rawComp = toRaw(input)
        const inputValue = rawComp.value as any

        // 🔍 NEW: Verification logs to trace input handling in real-time
        /*
        console.log('[DEBUG] handleInputRef -> KEYUP event triggered.')
        console.log(`[DEBUG] Current Input String: "${inputValue}"`)
        console.log(`[DEBUG] Trimmed Length: ${inputValue.trim().length}`)
        */

        if (inputValue.trim().length === 0) {
          // console.log('[DEBUG] handleInputRef: Input field cleared or only spaces. Closing immediately.')
          if (clickTimer) clearTimeout(clickTimer)
          input.blur() 
        } else {
          // console.log(`[DEBUG] handleInputRef: Valid content. Syncing search state -> searchTermRef.value = "${inputValue}"`)
          searchTermRef.value = inputValue
          
          // Restart the 3-second timer from the moment they lifted their finger!
          startTimer()
        }
      }, { once: false })

    })
  } else {
    console.warn('[DEBUG] handleInputRef: Input element structure mismatch.');
  }
} /* END OF INPUT HANDLELER INSIDE THE NOTE MENU */

// const templateExpandedHandler = () => { /* */ }
const backupJson = () => {
  const data = JSON.stringify(allNotes.value, null, 2)
  const blob = new Blob([data], { type: 'application/json' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `my-scripture-notes-${new Date().toISOString().slice(0, 10)}.json`
  link.click()
}

const quotesApostrophes = (text) => {
  const match = text.match(/«(.*?)»/)
  if (match) {
    return text = match[1]
  } else return text
}
// quotes apostrophes

/* -- ADDING NEW COMMAND PALETTE GROUP FOR NOTES -- */

// 1. Hook into the same global storage key you used in the slug page
// const allNotes = useLocalStorage<any[]>('global-church-notes', [])
const router = useRouter()
const showDescriptions = ref(false)

// 2. Format the notes for the Command Palette
const noteGroups = computed(() => [
  // GROUP 1: Your Existing Notes
  {
    id: 'notes',
    label: 'NOTES Opens on Click',
    items: allNotes.value.map(note => ({
      id: note.id,
      // Show a snippet of the text + the page title
      label: `${quotesApostrophes(note.text) + ' | ' + note.title}` || 'No note here!', //  + note.text
      description: note.path || '',
      suffix: note.path || note.title,
      title: `..${note.path} \n${note.title} \n${note.text} \n${$localeDate(note.id)}`,
      icon: 'i-lucide:panel-left-close',
      // What happens when you click the note in the palette:
      onSelect: () => {
        goToNote(note) // router.push(note.path) // `${note.path}#note-${note.id}`
      }
    }))
  },

  // GROUP 2: Utility Actions (Formated for VS Code/Linter)
  ...(allNotes.value.length > 0
    ? [
        {
          id: 'actions',
          label: 'Note Actions',
          items: [
            {
              id: 'toggle-desc',
              label: showDescriptions.value ? 'Hide Path to Note' : 'Show Path to Note',
              icon: showDescriptions.value ? 'i-lucide:eye-off' : 'i-lucide:eye',
              onSelect: () => { showDescriptions.value = !showDescriptions.value }
            }
          ]
        }
      ]
    : [] // The alternate (empty array)
  )
])

// https://gemini.google.com/share/9167ca0a6ca8
const goToNote = (note) => {
  // Ensure the ID is attached so the destination page knows where to look
  const pathWithHash = `${note.path}#note-${note.id}`
  router.push(pathWithHash)
  movableMenuOpen.value = false
}

/* ------------------- NOTE ACTIONS MENU ---------------------- */
const fileInput = ref<HTMLInputElement | null>(null)

const noteActions = computed(() => [
  [
    {
      id: 'into-clipboard',
      label: 'Copy to Clipboard',
      icon: 'i-lucide:copy',
      title: 'Copy Notes to Clipboard and manually past them anywhere',
      onSelect(e: Event) {
        e.preventDefault()
        handleCopyAndGmail(false)
      }
    },
    {
      id: 'into-gmail',
      label: 'Copy/Paste to Gmail',
      icon: 'i-lucide:clipboard-copy',
      title: 'Copy Notes to Clipboard and open Gmail - Past it manually into Gmail',
      onSelect(e: Event) {
        e.preventDefault()
        handleCopyAndGmail(true)
      }
    },
    {
      id: 'gmail-notes',
      label: 'Export to Gmail (PC)',
      icon: 'i-lucide:mail-open',
      title: 'Export Notes automatically to Gmail - ONLY ON PC!',
      onSelect(e: Event) {
        e.preventDefault()
        handleCopyToGmaiAsDraft()
      }
    },
    {
      id: 'md-notes',
      label: 'Open Md Notes',
      icon: 'i-lucide:notepad-text',
      title: 'Open notes in md format!',
      onSelect(e: Event) {
        e.preventDefault()
        mdNotes()
      }
    },
    {
      id: 'styled-notes',
      label: 'Print Notes',
      icon: 'i-lucide:newspaper',
      title: 'Print Styled notes!',
      onSelect(e: Event) {
        e.preventDefault()
        styledNotes()
      }
    }
  ],
  [
    {
      id: 'download-notes',
      label: 'Download Notes',
      icon: 'i-lucide:hard-drive-download',
      title: 'Download Md notes!',
      onSelect(e: Event) {
        e.preventDefault()
        downloadNotes()
      }
    },
    {
      id: 'backup-notes',
      label: 'Backup JSON',
      icon: 'i-lucide:archive',
      title: 'Backup JSON data!',
      onSelect(e: Event) {
        e.preventDefault()
        backupJson()
      }
    },
    {
      id: 'import-notes',
      label: 'Import Notes',
      icon: 'i-lucide:import',
      title: 'Import Notes from backup',
      onSelect(e: Event) {
        e.preventDefault()
        nextTick(() => fileInput.value?.click())
      }
    }
  ],
  [
    {
      id: 'toggle-desc',
      label: showDescriptions.value ? 'Hide Path to Note' : 'Show Path to Note',
      icon: showDescriptions.value ? 'i-lucide:list-indent-decrease' : 'i-lucide:list-indent-increase',
      onSelect(e: Event) {
        e.preventDefault()
        showDescriptions.value = !showDescriptions.value
      }
    }
  ]
] satisfies DropdownMenuItem[][])

/* NOTE ACTION IMPORT NOTES */
// The state that controls the "Action Menu"

const handleFileChange = (event: Event) => {
  const target = event.target as HTMLInputElement
  const file = target.files?.[0]
  if (!file) return

  const reader = new FileReader()
  reader.onload = async (e) => {
    try {
      const importedData = JSON.parse(e.target?.result as string)
      if (!Array.isArray(importedData)) throw new Error('Bad Json Format')

      // The Choice Strategy
      const userChoice = window.confirm(
        `Found ${importedData.length} notes.\n\n`
        + `OK: MERGE (Add new notes, keep current)\n`
        + `CANCEL: REPLACE (Wipe current, restore backup)`
      )

      if (userChoice) {
        // MERGE: Filter out IDs we already have
        const currentIds = new Set(allNotes.value.map(n => n.id))
        const newNotes = importedData.filter(n => !currentIds.has(n.id))
        allNotes.value = [...allNotes.value, ...newNotes]
        // alert(`Successfully merged ${newNotes.length} new notes.`)
        toast.add({ title: `Successfully Merged ${newNotes.length} new notes.` /* , description: '' */ })
      } else {
        // REPLACE: Double check before wiping
        const secondaryCheck = window.confirm('Are you 100% sure? \nAll current notes will be deleted.\nMaybe you should take a backup first?\n')
        if (secondaryCheck) {
          allNotes.value = importedData
          toast.add({ title: 'Restore Complete!', description: 'Backup imported and stored to notes.' })
        } else
          toast.add({ title: 'Restore Canceled!', description: 'Backup imported and stored to notes.' })
      }

      // saveToLocalStorage() // Sync to storage
      //  allNotes.value = [...otherNotes, ...newVal]
    } catch (err) {
      toast.add({ title: 'Import failed:', description: `Invalid JSON file: ${err}` })
    } finally {
      // Important: Reset the input so you can import the same file twice if needed
      target.value = ''
    }
  }
  reader.readAsText(file)
}

/* -------- OPEN IMAGE EDITOR ---------- */
const { openEditor } = useImageState()

const openImageEditor = (allNotes) => {
  openEditor({
    h: allNotes.length === 0 ? 'No highlighted text or bobbles to show...' : 'Select a note to edit',
    t: allNotes.length === 0 ? 'Highlight text or create bobbles first!' : 'Open select menu to select',
    d: allNotes.length === 0 ? 'Create note bobbles with double click anywhere and open them here to edit and share Luther quotes and notes.' : 'All notes (note bobbles or highlighted text) can be found in the select menu in the top of this window. Select one to edit and share!'
  })
}

const openHeaderMenu = () => {
  $keyboardClickM()
  cpOpen.value = false
}

const isNoteActionsOpen = ref(false)
</script>

<template>
  <ClientOnly>
    <div
      v-if="showMovableToggle"
      class="fixed -bottom-10 right-2"
    >
      <!-- Extra div with the class-content prevents that content scroll on mobile when trying to drag the menu -->
      <!-- This div move the draggable menu upwards -->
      <!-- <div class="fixed bottom-0 right-0 w-[90px] h-[200px] z-50 touch-none"> -->
      <WrapAndDragEl
        :x-width="viewportWidth"
        :y-height="viewportHeight"
        :mobile="isMobile"
        class=""
        @touchstart.stop
        @touchmove.stop
      >
        <!-- https://ui.nuxt.com/docs/components/popover#with-anchor-slot -->
        <UPopover
          v-model:open="movableMenuOpen"
          arrow
          :content="{ side: 'top', align: 'start' }"
          class="flex flex-col-reverse"
          :ui="{ content: 'w-(--reka-popper-anchor-width)' }"
        >
          <!-- <template #anchor> -->
          <UButton
            :icon="movableMenuOpen ? 'i-lucide:ellipsis' : 'i-lucide:ellipsis-vertical'"
            :color="movableMenuOpen ? 'secondary' : 'secondary'"
            variant="outline"
            :title="movableMenuOpen ? 'Close Menu' : 'Open Menu'"
            @pointerdown="startHoldTimer"
            @touchstart="startHoldTimer"
            @pointerup="endHoldTimer"
            @touchend="endHoldTimer"
            @click="handleMovableState"
          />
          <!-- </template> -->
          <template #content>
            <div>
              <!-- BUTTON MENU WITH TWO MENU BUTTONS -->
              <div class="w-8">
                <UButton
                  title="Back to Top"
                  icon="i-lucide:arrow-up-to-line"
                  square
                  color="secondary"
                  variant="ghost"
                  aria-label="Back to top"
                  class="ghost h-8"
                  @click="scrollToTop"
                />
                <UButton
                  title="Toggle Language"
                  :icon="isLang ? 'i-lucide:whole-word' : 'i-lucide:languages'"
                  color="secondary"
                  square
                  variant="ghost"
                  aria-label="Toggle Language"
                  @click="toggleLang"
                />
                <UChip
                  :text="allNotes.length"
                  size="3xl"
                  color="secondary"
                  position="bottom-left"
                >
                  <UButton
                    title="Image Editor - Edit the og-image that appear on social media on sharing"
                    color="secondary"
                    square
                    variant="subtle"
                    icon="i-lucide:edit"
                    @click="openImageEditor(allNotes)"
                  />
                </UChip>
              </div>
              <UDrawer
                v-model:open="cpOpen"
                handle-only
                :ui="{
                  container: 'p-0',
                  body: 'p-0'
                }"
              >
                <UChip
                  :text="allNotes.length"
                  size="3xl"
                  color="neutral"
                  position="bottom-left"
                >
                  <UButton
                    title="Note Menu with overview of all highlighted text and notes!"
                    color="secondary"
                    square
                    variant="subtle"
                    icon="i-lucide:menu"
                  />
                </UChip>
                <template #body>
                  <div
                    class="max-h-[80vh] flex flex-col u-command-palette-parent overflow-hidden"
                    :class="{ 'hide-note-details': !showDescriptions }"
                  >
                    <!--
                      Source code:
                      https://ui.nuxt.com/docs/components/command-palette#with-children-in-items
                      class="groups text-muted"   min-h-0 flex flex-col
                    -->
                    <UCommandPalette
                      :ref="handleInputRef"
                      :groups="noteGroups"
                      placeholder="Note Filter..."
                      class="groups text-muted"
                      :autofocus="false"
                      :close="{ color: 'neutral', variant: 'ghost' }"
                      :fuse="{ resultLimit: Infinity }"
                      :ui="{
                        input: '[&>input]:[inputmode:none]',
                        root: 'u-command-palette'
                      }"
                      @update:open="cpOpen = false"
                    >
                      <div
                        v-if="showDescriptions"
                        class="text-xs opacity-70 truncate"
                      >
                      <!-- {{ note.text }} -->
                      </div>
                      <template #empty>
                        <div class="flex flex-col items-center justify-center py-12 px-6 text-center">
                          <div
                            v-if="allNotes.length === 0"
                            class="space-y-3"
                          >
                            <UIcon
                              name="i-lucide:folder-pen"
                              class="w-10 h-10 mx-auto text-gray-400 opacity-50"
                            />
                            <p class="text-sm text-gray-500">
                              No Study Notes yet?
                            </p>
                            <p class="text-xs text-gray-400 italic">
                              Start highlighting text <br>
                              or <br>
                              double-click <br>
                              <br>
                              to view them here!
                            </p>
                          </div>

                          <div
                            v-else
                            class="space-y-3"
                          >
                            <UIcon
                              name="i-lucide:search-alert"
                              class="w-10 h-10 mx-auto text-gray-400 opacity-50"
                            />
                            <p class="text-sm text-gray-500">
                              No notes match your search <br>
                              <br>
                              <strong>"{{ searchTermRef }}"</strong>
                            </p>
                            <UButton
                              label="Clear Filter"
                              variant="link"
                              color="primary"
                              disabled
                              @click="searchTermRef = ''"
                            />
                          </div>
                        </div>
                      </template>
                      <template #footer>
                        <!--
                        https://gemini.google.com/share/5719bd6e91d8
                        https://gemini.google.com/share/5df860e7dd9a
                          -->
                        <!-- Blurred overlay covering the CommandPalette when Note Actions is open -->
                        <Transition
                          enter-active-class="transition duration-150 ease-out"
                          enter-from-class="opacity-0"
                          enter-to-class="opacity-100"
                          leave-active-class="transition duration-100 ease-in"
                          leave-from-class="opacity-100"
                          leave-to-class="opacity-0"
                        >
                          <div
                            v-if="isNoteActionsOpen"
                            class="fixed inset-0 z-40 bg-black/45 backdrop-blur-xs"
                            @click="isNoteActionsOpen = false"
                          />
                        </Transition>

                        <div class="sticky bottom-0 flex items-center justify-between gap-2 w-full">
                          <UDropdownMenu
                            v-model:open="isNoteActionsOpen"
                            :items="noteActions"
                            :ui="{
                              content: 'z-50 bg-elevated ring-2 ring-primary/40 shadow-2xl'
                            }"
                          >
                            <UButton
                              icon="i-lucide:ellipsis-vertical"
                              label="Note Actions"
                              size="xs"
                              variant="ghost"
                              color="primary"
                            />
                          </UDropdownMenu>

                          <USeparator
                            orientation="vertical"
                            class="h-4"
                          />

                          <UButton
                            color="warning"
                            icon="i-lucide:square-menu"
                            variant="ghost"
                            label="Search"
                            size="xs"
                            @click="$keyboardClickK"
                          />

                          <USeparator
                            orientation="vertical"
                            class="h-4"
                          />

                          <UButton
                            color="secondary"
                            icon="i-lucide:menu"
                            variant="ghost"
                            label="Menu"
                            size="xs"
                            @click="openHeaderMenu"
                          />

                          <USeparator
                            orientation="vertical"
                            class="h-4"
                          />

                          <UButton
                            color="neutral"
                            icon="i-lucide:circle-x"
                            variant="ghost"
                            label=""
                            size="xs"
                            class="text-dimmed"
                            @click="cpOpen = false"
                          />
                        </div>
                      </template>
                    </UCommandPalette>
                  </div>
                </template>
              </UDrawer>
            </div>
          </template>
        </UPopover>
        <!---->
      </WrapAndDragEl>
      <!-- </div> -->
    </div>
    <input
      ref="fileInput"
      type="file"
      class="hidden"
      accept=".json"
      @change="handleFileChange"
    >
  </ClientOnly>
</template>

<style scoped>
/* TOGGLE THE DESCRIPTION */
/* When the 'hide-note-details' class is active on the parent... */
.hide-note-details :deep([data-slot="itemSuffix"]),
.hide-note-details :deep([data-slot="itemDescription"]) {
  display: none !important;
}

/* This ensures the row height shrinks when the description is gone */
.hide-note-details :deep([data-slot="group"] > button) {
  padding-top: 4px !important;
  padding-bottom: 4px !important;
  min-height: 0 !important;
}

/*  ------------------------  */
</style>
