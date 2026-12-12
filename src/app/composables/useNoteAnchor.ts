// src/app/composables/useNoteAnchor.ts
export interface TextAnchor {
  hId: string       // Nearest heading span id above the element (e.g. "h44")
  pIndex: number    // Block offset below that heading
  start: number     // Character start offset inside the block
  end: number       // Character end offset inside the block
  quote: string     // Raw text snippet for fallback matching
  offsetX?: number  // Horizontal offset from the anchored character (keeps open-space drops from clinging)
  offsetY?: number // Preserves vertical drop offset so bubble doesn't snap 10-20px upward
}

// Interface for moving the highlighted area when the screen width change
export interface HighlightBox {
  top: number
  left: number
  width: number
  height: number
}

const BLOCK_SELECTOR = 'p, li, blockquote, h1, h2, h3, h4, h5, h6'

const extractCleanQuote = (raw: string): string => {
  const match = raw.match(/«([^»]+)»/)
  return (match?.[1] ?? raw).trim()
}

const resolveElementFromCoords = (
  container: HTMLElement,
  clientX: number,
  clientY: number,
  rawTarget?: Element | null
): Element | null => {
  const direct = (rawTarget && container.contains(rawTarget) ? rawTarget : document.elementFromPoint(clientX, clientY))
  if (direct?.closest(BLOCK_SELECTOR)) return direct

  const offsets = [10, -10, 20]
  for (const dy of offsets) {
    const el = document.elementFromPoint(clientX, clientY + dy)
    if (el && container.contains(el) && el.closest(BLOCK_SELECTOR)) {
      return el
    }
  }
  return direct
}

/* ----- START Code for moving the highlighted area when the screen width change----- */
const createRangeFromOffsets = (blockEl: HTMLElement, start: number, end: number): Range | null => {
  const walker = document.createTreeWalker(blockEl, NodeFilter.SHOW_TEXT)
  let currentOffset = 0
  let startNode: Text | null = null
  let startNodeOffset = 0
  let endNode: Text | null = null
  let endNodeOffset = 0

  let node = walker.nextNode() as Text | null
  while (node) {
    const len = node.nodeValue?.length ?? 0
    if (!startNode && currentOffset + len >= start) {
      startNode = node
      startNodeOffset = Math.max(0, start - currentOffset)
    }
    if (startNode && currentOffset + len >= end) {
      endNode = node
      endNodeOffset = Math.max(0, end - currentOffset)
      break
    }
    currentOffset += len
    node = walker.nextNode() as Text | null
  }

  if (!startNode || !endNode) return null
  const range = document.createRange()
  range.setStart(startNode, startNodeOffset)
  range.setEnd(endNode, endNodeOffset)
  return range
}

export const resolveAnchorBoxes = (
  container: HTMLElement | null | undefined,
  anchor?: TextAnchor | null
): HighlightBox[] => {
  if (!container || !anchor) return []

  const allBlocks = Array.from(container.querySelectorAll<HTMLElement>(BLOCK_SELECTOR))
  let headingBlockPos = 0

  if (anchor.hId) {
    const span = container.querySelector<HTMLElement>(`#${CSS.escape(anchor.hId)}`)
    const headingBlock = span?.closest(BLOCK_SELECTOR) as HTMLElement | null
    const idx = headingBlock ? allBlocks.indexOf(headingBlock) : -1
    if (idx !== -1) headingBlockPos = idx
  }

  const blockEl = allBlocks[headingBlockPos + anchor.pIndex]
  if (!blockEl) return []

  let range = createRangeFromOffsets(blockEl, anchor.start, anchor.end)

  // Fallback: verify quote matches, or locate quote inside the block if offsets shifted
  if (!range || (anchor.quote && range.toString().trim() !== anchor.quote.trim())) {
    const fullText = blockEl.textContent || ''
    const quoteIdx = anchor.quote ? fullText.indexOf(anchor.quote) : -1
    if (quoteIdx !== -1) {
      range = createRangeFromOffsets(blockEl, quoteIdx, quoteIdx + anchor.quote.length)
    }
  }

  if (!range) return []

  const containerRect = container.getBoundingClientRect()
  return Array.from(range.getClientRects())
    .filter(r => r.width > 0 && r.height > 0)
    .map(r => {
      const hasOffset = anchor.offsetX !== undefined
      const rawLeft = r.left - containerRect.left + (anchor.offsetX ?? 0)
      const left = hasOffset
        ? Math.min(Math.max(0, rawLeft), Math.max(0, containerRect.width - 36))
        : rawLeft
      const clampedLeft = Math.min(Math.max(0, left), Math.max(0, containerRect.width - 36))
      return {
        top: r.top - containerRect.top + (anchor.offsetY ?? 0),
        left: clampedLeft, // r.left - containerRect.left,
        width: r.width,
        height: r.height
      }
    })
}
/* ----- END Code for moving the highlighted area when the screen width change----- */

export const useNoteAnchor = (
  getContainer: () => HTMLElement | null | undefined
) => {
  const { allNotes } = useNotes()
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const lastActionTime = useLastActionTime() as any
  const route = useRoute()
  const { imageData } = useImageState()

    /* ----- START Code for moving the highlighted area when the screen width change----- */
  const layoutVersion = useLayoutVersion()
  let lastWidth = 0
  let observer: ResizeObserver | null = null

  watch(
    getContainer,
    (container) => {
      observer?.disconnect()
      observer = null
      if (!container) return

      lastWidth = container.getBoundingClientRect().width
      console.log('[useNoteAnchor] Observer attached. Initial width:', lastWidth)

      observer = new ResizeObserver((entries) => {
        const currentWidth = entries[0]?.contentRect.width ?? container.getBoundingClientRect().width
        if (Math.abs(currentWidth - lastWidth) > 0.05) {
          console.log(`[useNoteAnchor] Width changed: ${lastWidth.toFixed(2)} -> ${currentWidth.toFixed(2)} | layoutVersion: ${layoutVersion.value + 1}`)
          lastWidth = currentWidth
          layoutVersion.value++ // Update layoutVersion
        }
      })
      observer.observe(container)
    },
    { immediate: true }
  )

  onUnmounted(() => {
    observer?.disconnect()
    observer = null
  })
  // ----- END Code for moving the highlighted area when the screen width change----- */

  // 2. buildTextAnchor, createNoteOnDblClick, createHeaderBobble, and saveHighlightedText functions...
  const buildTextAnchor = (
    container: HTMLElement,
    rangeOrEl: Range | Element | null,
    rawText = ''
  ): TextAnchor | null => {
    if (!rangeOrEl) return null

    const startNode = rangeOrEl instanceof Range ? rangeOrEl.startContainer : rangeOrEl
    const baseEl = startNode.nodeType === Node.TEXT_NODE ? startNode.parentElement : (startNode as Element)
    const blockEl = baseEl?.closest(BLOCK_SELECTOR) as HTMLElement | null
    if (!blockEl || !container.contains(blockEl)) return null

    const allBlocks = Array.from(container.querySelectorAll<HTMLElement>(BLOCK_SELECTOR))
    const blockPos = allBlocks.indexOf(blockEl)
    if (blockPos === -1) return null

    // Find closest heading above (or on) this block using a > span:first-child
    let hId = ''
    let headingBlockPos = -1
    for (let i = blockPos; i >= 0; i--) {
      const firstAnchorSpan = allBlocks[i]?.querySelector('a > span:first-child')
      if (firstAnchorSpan?.id && /^h\d+$/i.test(firstAnchorSpan.id)) {
        hId = firstAnchorSpan.id
        headingBlockPos = i
        break
      }
    }

    const pIndex = blockPos - (headingBlockPos === -1 ? 0 : headingBlockPos)
    const quote = extractCleanQuote(rawText || rangeOrEl.toString())

    let start = 0
    let end = 0
    if (rangeOrEl instanceof Range) {
      const preRange = document.createRange()
      preRange.selectNodeContents(blockEl)
      preRange.setEnd(rangeOrEl.startContainer, rangeOrEl.startOffset)
      start = preRange.toString().length
      end = start + rangeOrEl.toString().length
    } else if (quote) {
      const blockText = blockEl.textContent || ''
      const idx = blockText.indexOf(quote)
      if (idx !== -1) {
        start = idx
        end = idx + quote.length
      }
    }

    return { hId, pIndex, start, end, quote }
  }

  const createNoteOnDblClick = (rect: MouseEvent | Touch | DOMRect, text: string) => {
    // Preventing the creation of more than one note bobble with the same auto inserted quote inside
        const normalizedText = text.trim()
    if (normalizedText) {
      const existing = allNotes.value.find(
        n => n.path === route.path && !n.isHighlight && n.text.trim() === normalizedText
      )
      if (existing) {
        return
      }
    } // End of preventing the creation of more than one note bobble with the same auto inserted quote inside

    const container = getContainer()
    if (!container) return
    lastActionTime.value = Date.now()

    const targetRect = container.getBoundingClientRect()
    const clientY = 'clientY' in rect ? rect.clientY : rect.top
    const clientX = 'clientX' in rect ? rect.clientX : rect.left
    const rawTarget = 'target' in rect ? (rect.target as Element) : null
    const resolvedEl = resolveElementFromCoords(container, clientX, clientY, rawTarget)

    const newNote = {
      id: Date.now(),
      path: route.path,
      title: imageData.value.pageContext?.title || '',
      text,
      top: clientY - targetRect.top,
      left: clientX - targetRect.left,
      anchor: buildTextAnchor(container, resolvedEl, text),
      isOpen: false,
      isHighlight: false
    }

    allNotes.value.push(newNote)

    /* // Commented out to prevent the note bobble and keyboard from popping up on creation
    setTimeout(() => {
      const note = allNotes.value.find(n => n.id === newNote.id)
      if (note) note.isOpen = true
    }, 10) */
  }

  const createHeaderBobble = (rect: MouseEvent | Touch | DOMRect, text: string) => {
    const container = getContainer()
    if (!container) return
    lastActionTime.value = Date.now()

    const targetRect = container.getBoundingClientRect()
    const clientY = 'clientY' in rect ? rect.clientY : rect.top
    const clientX = 'clientX' in rect ? rect.clientX : rect.left
    const rawTarget = 'target' in rect ? (rect.target as Element) : null
    const resolvedEl = resolveElementFromCoords(container, clientX, clientY, rawTarget)

    const newNote = {
      id: Date.now(),
      path: route.path,
      title: imageData.value.pageContext?.title || '',
      text: `«${text}»`,
      top: clientY - targetRect.top,
      left: clientX - targetRect.left,
      anchor: buildTextAnchor(container, resolvedEl, text),
      isOpen: false,
      isHighlight: false
    }

    allNotes.value.push(newNote)
  }

  const saveHighlightedText = (rect: DOMRect, text: string, fallbackRange?: Range | null) => {
    const container = getContainer()
    if (!container) return
    lastActionTime.value = Date.now()

    const targetRect = container.getBoundingClientRect()
    const sel = window.getSelection()
    const activeRange = (sel && sel.rangeCount > 0 && !sel.isCollapsed)
      ? sel.getRangeAt(0)
      : (fallbackRange || null)

    const newNote = {
      id: Date.now(),
      path: route.path,
      title: imageData.value.pageContext?.title || '',
      text: `«${text}»`,
      top: rect.top - targetRect.top,
      left: rect.left - targetRect.left,
      width: rect.width,
      height: rect.height,
      anchor: buildTextAnchor(container, activeRange, text),
      isOpen: false,
      isHighlight: true
    }

    allNotes.value.push(newNote)
  }

  // 3. Making NoteBobble Movable
  const getCaretRangeAtPoint = (x: number, y: number): Range | null => {
    if (document.caretRangeFromPoint) {
      return document.caretRangeFromPoint(x, y)
    }
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const pos = (document as any).caretPositionFromPoint?.(x, y)
    if (pos?.offsetNode) {
      const r = document.createRange()
      r.setStart(pos.offsetNode, pos.offset)
      r.collapse(true)
      return r
    }
    return null
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const startDragging = (ev: PointerEvent, note: any) => {
    const target = ev.currentTarget as HTMLElement
    const wrapper = target.closest('.note-item') as HTMLElement | null
    const initialWrapperRect = wrapper?.getBoundingClientRect()
    const grabOffsetX = initialWrapperRect ? ev.clientX - initialWrapperRect.left : 0
    const grabOffsetY = initialWrapperRect ? ev.clientY - initialWrapperRect.top : 0
    const startTime = Date.now()
    const startX = ev.clientX
    const startY = ev.clientY
    const initialTop = note.top
    const initialLeft = note.left
    let hasMoved = false

    console.log('[Drag] Start:', { id: note.id, startX, startY, oldAnchor: note.anchor })
    target.setPointerCapture(ev.pointerId)

    const onMove = (moveEv: PointerEvent) => {
      const deltaX = moveEv.clientX - startX
      const deltaY = moveEv.clientY - startY

      if (Math.abs(deltaX) > 5 || Math.abs(deltaY) > 5) {
        hasMoved = true
        if (wrapper) {
          wrapper.style.transform = `translate(${deltaX}px, ${deltaY}px)`
        } else {
          note.top = initialTop + deltaY
          note.left = initialLeft + deltaX
        }
      }
    }

    const onEnd = (endEv: PointerEvent) => {
      const duration = Date.now() - startTime
      target.releasePointerCapture(endEv.pointerId)

      window.removeEventListener('pointermove', onMove)
      window.removeEventListener('pointerup', onEnd)

      if (!hasMoved && duration < 300) {
        if (wrapper) wrapper.style.transform = ''
        console.log('[Drag] Tap detected -> toggling note')
        note.isOpen = !note.isOpen
        lastActionTime.value = Date.now()
        return
      }

      if (hasMoved) {
        const container = getContainer()
        // Temporarily hide bubble so elementFromPoint/caretRangeFromPoint hits the text underneath!
        if (wrapper) {
          wrapper.style.visibility = 'hidden'
        }

        const caretRange = getCaretRangeAtPoint(endEv.clientX, endEv.clientY)
        const dropEl = container
          ? resolveElementFromCoords(container, endEv.clientX, endEv.clientY)
          : null

        if (wrapper) {
          wrapper.style.transform = ''
          wrapper.style.visibility = ''
        }

        console.log('[Drag] Drop detected:', {
          endX: endEv.clientX,
          endY: endEv.clientY,
          caretNode: caretRange?.startContainer,
          dropEl
        })

        if (container) {
          const targetRect = container.getBoundingClientRect()
          note.top = endEv.clientY - targetRect.top
          note.left = endEv.clientX - targetRect.left

          // Expand collapsed caretRange by 1 char so getClientRects() returns a non-zero box!
          if (caretRange && caretRange.startContainer.nodeType === Node.TEXT_NODE) {
            const textLen = caretRange.startContainer.nodeValue?.length ?? 0
            if (caretRange.startOffset < textLen) {
              caretRange.setEnd(caretRange.startContainer, caretRange.startOffset + 1)
            } else if (caretRange.startOffset > 0) {
              caretRange.setStart(caretRange.startContainer, caretRange.startOffset - 1)
            }
          }

          const newAnchor = buildTextAnchor(container, caretRange || dropEl, '')
          console.log('[Drag] Built newAnchor:', newAnchor)

          if (newAnchor) {
            if (newAnchor.end <= newAnchor.start) {
              newAnchor.end = newAnchor.start + 1
            }
            const dropBubbleLeft = endEv.clientX - grabOffsetX
            const dropBubbleTop = endEv.clientY - grabOffsetY

            const caretRect = caretRange?.getBoundingClientRect()
            if (caretRect && caretRect.width > 0) {
              newAnchor.offsetX = Math.max(0, dropBubbleLeft - caretRect.left)
              newAnchor.offsetY = dropBubbleTop - caretRect.top
            }
            note.anchor = newAnchor
            layoutVersion.value++
          }

        }
        lastActionTime.value = Date.now()
      }
    }

    window.addEventListener('pointermove', onMove)
    window.addEventListener('pointerup', onEnd)
  }

  // 4. Return resolveAnchorBoxes at the bottom
  return {
    layoutVersion,
    resolveAnchorBoxes,
    buildTextAnchor,
    createNoteOnDblClick,
    createHeaderBobble,
    saveHighlightedText,
    startDragging
  }
}
