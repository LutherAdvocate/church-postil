// /composables/useHeaderBreadcrumb.ts
export const useHeaderBreadcrumb = () => {
  const getHeaderInfoFromElement = (startEl: Element | null) => {
    if (!startEl || typeof document === 'undefined') {
      return { breadcrumb: '', hNumber: '', headerEl: null as HTMLElement | null }
    }

    // 1. Collect all content headings in document order
    const allHeadings = Array.from(
      document.querySelectorAll<HTMLElement>('h2, h3, h4')
    )

    // 2. Find the nearest heading at or before startEl
    let closestIndex = -1
    for (let i = 0; i < allHeadings.length; i++) {
      const h = allHeadings[i]!
      if (h === startEl || h.contains(startEl) || (h.compareDocumentPosition(startEl) & Node.DOCUMENT_POSITION_FOLLOWING)) {
        closestIndex = i
      } else {
        break
      }
    }

    if (closestIndex === -1) {
      return { breadcrumb: '', hNumber: '', headerEl: null }
    }

    // 3. Walk backward to collect the hierarchy (e.g., h2 -> h3 -> h4)
    const chain: HTMLElement[] = []
    let minLevel = 7
    for (let i = closestIndex; i >= 0; i--) {
      const h = allHeadings[i]!
      const level = Number(h.tagName.substring(1))
      if (level < minLevel) {
        chain.unshift(h)
        minLevel = level
      }
      if (level === 2) break
    }

    const closestHeader = allHeadings[closestIndex]!
    const spanId = closestHeader.querySelector('span[id^="h"]')?.id || ''
    const hNumber = spanId.replace(/^h/, '')
    const parentChain = chain.length > 1 ? chain.slice(0, -1) : chain
    const breadcrumb = parentChain
      .map(el => el.textContent?.trim() || '')
      .filter(Boolean)
      .join('\n') // .join(' > ')

    return { breadcrumb, hNumber, headerEl: closestHeader }
  }

  return { getHeaderInfoFromElement }
}
