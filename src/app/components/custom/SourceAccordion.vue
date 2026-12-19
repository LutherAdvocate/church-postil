<script setup lang="ts">
// import type { AccordionItem } from '@nuxt/ui'
// import { useSourceVolume } from '../../composables/states'

const props = defineProps({
  title: { type: String, default: '' },
  source: { type: String, default: '' }
})

const route = useRoute()

const showSourceInfo = computed(() => {
  if (route.path.startsWith('/en')) return true
  else if (route.path.endsWith('-postil')) return false
  else if (route.path.includes('/da/notes')) return false
  else if (route.path.includes('/uddrag')) return false
  else if (props.source !== undefined) return true
  else return true
})

// Using computed ensures it updates if route.path changes
const sourceObj = computed(() => {
  let postilRef = ''
  let volumeRef = ''
  let urlRef = ''
  let differences = ''

  if (route.path.startsWith('/da')) return { postilRef, volumeRef, urlRef, differences } // if (locale.value !== 'en') return
  else {
    let postil = props.title.split(' ')[0]
    if (postil === 'Trinity') {
      const oneOrTwo = props.title.split(' ')[1]
      postil += ' ' + oneOrTwo
    }
    switch (postil) {
      case 'Advent':
        postilRef = '[7 & 10](https://archive.org/details/Wellesley_College_Library?tab=collection&query=precioussacredwr07luth+OR+precioussacredwr10luth&sort=publicdate){:target="_blank" title="Link to this two volumes on archive.org"}'
        volumeRef = '- Epistles (vol 7) & \n- Gospels (vol 10)'
        urlRef = 'https://archive.org/details/Wellesley_College_Library?tab=collection&query=precioussacredwr07luth+OR+precioussacredwr10luth&sort=publicdate'
        differences = ''
        break
      case 'Christmas':
        postilRef = '[7, 8, 10 & 11](https://archive.org/details/Wellesley_College_Library?tab=collection&query=precioussacredwr07luth+OR+precioussacredwr11luth+OR+precioussacredwr10luth+OR+precioussacredwr11luth&sort=publicdate){:target="_blank" title="Link to this four volumes on archive.org"}' // 8 & 11 = Epiphany
        volumeRef = '- Epistles (vol 7 & 8) & \n- Gospels (vol 10 & 11)' // 8 & 11 = Epiphany
        urlRef = 'https://archive.org/details/Wellesley_College_Library?tab=collection&query=precioussacredwr07luth+OR+precioussacredwr11luth+OR+precioussacredwr10luth+OR+precioussacredwr11luth&sort=publicdate'
        differences = '- The original Christmas (& Advent) postil of 1521/1522 was in 1544 part of the Winter Postil'
        break
      case 'Lent':
        postilRef = '[8 & 11](https://archive.org/details/Wellesley_College_Library?tab=collection&query=precioussacredwr08luth+OR+precioussacredwr11luth&sort=publicdate){:target="_blank" title="Link to this two volumes on archive.org"}'
        volumeRef = '- Epistles (vol 8) & \n Gospels (vol 11)'
        urlRef = 'https://archive.org/details/Wellesley_College_Library?tab=collection&query=precioussacredwr08luth+OR+precioussacredwr11luth&sort=publicdate'
        differences = '- In the 1543/44 version of the Church Postil this postil and (the previous two postil\'s) was part of the winter postil.'
        break
      case 'Easter':
        postilRef = '[8, 9, 11 & 12](https://archive.org/details/Wellesley_College_Library?tab=collection&query=precioussacredwr08luth+OR+precioussacredwr09luth+OR+precioussacredwr11luth+OR+precioussacredwr12luth&sort=publicdate){:target="_blank" title="Link to this four volumes on archive.org"}' // 9 & 12 = Trinitatis
        volumeRef = '- Epistles (vol 8 & 9) & \n- Gospels (vol 11 & 12)' // 9 & 12 = Trinitatis
        urlRef = 'https://archive.org/details/Wellesley_College_Library?tab=collection&query=precioussacredwr08luth+OR+precioussacredwr09luth+OR+precioussacredwr11luth+OR+precioussacredwr12luth&sort=publicdate'
        differences = '- Original "easter" postil starts on the first day of easter (1.part of the Summer Postil)'
        break
      case 'Trinity I':
        postilRef = '[9 & 13](https://archive.org/details/Wellesley_College_Library?tab=collection&query=precioussacredwr09luth+OR+precioussacredwr13luth&sort=publicdate){:target="_blank" title="Link to this two volumes on archive.org"}' // 1-12 Sunday after Trinitatis
        volumeRef = '- Epistles (vol 9) & \n- Gospels (vol 13)' // 1-12 Sunday after Trinitatis
        urlRef = 'https://archive.org/details/Wellesley_College_Library?tab=collection&query=precioussacredwr09luth+OR+precioussacredwr13luth&sort=publicdate'
        differences = '- This postil was originally part of the Summer Postil (1526/27)'
        break
      case 'Trinity II':
        postilRef = '[9 & 14](https://archive.org/details/Wellesley_College_Library?tab=collection&query=precioussacredwr09luth+OR+precioussacredwr14luth&sort=publicdate){:target="_blank" title="Link to this two volumes on archive.org"}'
        volumeRef = '- Epistles (vol 9) & \n- Gospels (vol 14)'
        urlRef = 'https://archive.org/details/Wellesley_College_Library?tab=collection&query=precioussacredwr09luth+OR+precioussacredwr14luth&sort=publicdate'
        differences = '- - The sermon on all saint\'s (included here) was originally from the Festival Postil (1526/27)'
        break
      default:
        postilRef = '[Error](http://bad-url-ref.com){:target="_blank" title="Error - No volumes is detected!"} in Title - Unknown Postil!'
        volumeRef = '- Error in Title - Unknown volume of Lenker\'s work!'
        urlRef = 'http://bad-url-ref.com'
        differences = ''
        break
    }
  }
  // https://share.google/aimode/p0aviyRrIPS1Ouwdp
  return { postilRef, volumeRef, urlRef, differences }
})

useHead({
  link: computed(() => {
    if (props.source === undefined) return []

    return [{
      rel: 'canonical',
      href: () => `https://church-postil.vercel.app${route.path}` // href: sourceObj.value?.urlRef === undefined ? props.source : sourceObj.value?.urlRef
    }]
  })
})

/* ------- CREDIT AND SOURCES --------- */
/* const sourceAccordion: AccordionItem[] = [
  {
    label: 'Source & Publication History',
    icon: 'i-lucide-history'
  }
] */

const getPostil = () => {
  const pathArray = route.path.split('/')

  const postil = pathArray[2]
  switch (postil) {
    case 'advent':
      return 'Advent Postil'
    case 'christmas':
      return 'Jule Postil'
    case 'lent':
      return 'Faste Postil'
    case 'easter':
      return 'Påske Postil'
    case 'trinity1':
      return 'Trefoldighed I'
    case 'trinity2':
      return 'Trefoldighed II'
    default:
      return 'Error'
  }
}

const sourceVolume = computed(() => getLenkerVolume(props.title)) // const sourceVolume = useSourceVolume()

const getCriticalEditions = () => {
  const segments = route.path.split('/').filter(Boolean) // e.g. ['en', 'advent'] or ['da', 'advent-postil']
  if (segments.length !== 2) return null

  const postil = segments[1]?.replace('-postil', '')

  switch (postil) {
    case 'advent':
      return {
        wa: 'WA 10/1/2 (_Adventspostille_, 1522)',
        ea: 'EA 7 (Epistles) & EA 10 (Gospels)',
        eaDa: 'EA 7 (Epistler) & EA 10 (Evangelier)',
        noteEn: ''
      }
    case 'christmas':
      return {
        wa: 'WA 10/1/1 (_Weihnachtspostille_, 1522 — through Epiphany / Jan. 6)',
        ea: 'EA 7 (Epistles) & EA 10 (Gospels)',
        eaDa: 'EA 7 (Epistler) & EA 10 (Evangelier)',
        noteEn: '- Ends on Epiphany / Three Kings Day (January 6). Lenker places the Sundays after Epiphany in Vol. 10, whereas the German _Fastenpostille_ moves them to Lent.'
      }
    case 'lent':
      return {
        wa: 'WA 17/2 (_Fastenpostille_, 1525 — from 1st Sun. after Epiphany)',
        ea: 'EA 8 (Epistles) & EA 11 (Gospels)',
        eaDa: 'EA 8 (Epistler) & EA 11 (Evangelier)',
        noteEn: '- Begins with the 1st Sunday after Epiphany (in Lenker\'s edition, the Epiphany Sundays appear in Vol. 10 and Easter Sun.–Tue. close Vol. 11).'
      }
    case 'easter':
      return {
        wa: 'WA 10/1/2 (_Roths Sommerpostille_, 1526) & WA 21 (_Crucigers Sommerpostille_, 1544)',
        ea: 'EA 8–9 (Epistles) & EA 11–12 (Gospels)',
        eaDa: 'EA 8–9 (Epistler) & EA 11–12 (Evangelier)',
        noteEn: '- Lenker\'s Easter Gospel volume (Vol. 12) begins on the 2nd Sunday after Easter (_Misericordias Domini_); Easter Sun.–Tue. appear at the end of Vol. 11.'
      }
    case 'trinity1':
      return {
        wa: 'WA 10/1/2 (_Roths Sommerpostille_, 1526) & WA 22 (_Crucigers Sommerpostille_, 1544)',
        ea: 'EA 9 (Epistles) & EA 13 (Gospels)',
        eaDa: 'EA 9 (Epistler) & EA 13 (Evangelier)',
        noteEn: '- Originally Part 2 of the Summer Postil (Trinity Sunday through 12th Sunday after Trinity).'
      }
    case 'trinity2':
      return {
        wa: 'WA 10/1/2 (1526), WA 22 (1544), & WA 17/2 (_Roths Festpostille_, 1527 — All Saints)',
        ea: 'EA 9 (Epistles), EA 14 (Gospels), & EA 15 (All Saints)',
        eaDa: 'EA 9 (Epistler), EA 14 (Evangelier), & EA 15 (Allehelgen)',
        noteEn: '- The All Saints\' Day sermon (included here) originally belonged to the Festival Postil (1527).'
      }
    default:
      return null
  }
}

const criticalEditions = computed(() => getCriticalEditions())

const enItems = [
  {
    label: 'Primary Source & WA / EA Ed.', // Primary Source & Critical Editions (WA / EA)
    icon: 'i-lucide-church',
    class: '',
    content: '&nbsp;'
      + '**Original Work:** _Martin Luther\'s Church Postil_ (_Kirchenpostille_, 1521–1544)\n'
      + '- **Postil Section:** **' + (props.title ?? '') + '**\n'
      + '- **Weimar Edition (WA):** ' + (criticalEditions.value?.wa ?? '') + '\n'
      + '- **Erlangen Edition (EA):** ' + (criticalEditions.value?.ea ?? '') + '\n'
      + (criticalEditions.value?.noteEn ?? '')
  },
  {
    label: 'English Translation (Lenker)',
    icon: 'i-lucide-book-open-check',
    class: '',
    content: '&nbsp;'
      + 'Translated from the German by **J.N. Lenker D.D.** (1903–1909)\n'
      + '- **Volumes:** Vol. ' + (sourceObj.value?.postilRef ?? '') + ' of _The Precious and Sacred Writings of Martin Luther_\n'
      + sourceVolume.value
  },
  {
    label: 'Digitization & Web Transcript.', // Print Digitization & Web Transcription
    icon: 'i-lucide-library',
    class: '',
    content: '&nbsp;'
      + '- **Print Scan:** Digitized from physical volumes by _Wellesley College Library_ on [Internet Archive]('
      + (sourceObj.value?.urlRef ?? '')
      + '){:target="_blank" title="The volumes of Lenker\'s Church Postil at archive.org"} (part of the [Wellesley College Library Collection](https://archive.org){:target="_blank"} / [Boston Library Consortium](https://archive.org){:target="_blank"})\n'
      + (props.source
        ? '- **Web Transcription:** Transcribed into web format by **Finn B. Andersen** on [www.lutherdansk.dk](' + props.source + '){:target="_blank" title="Source transcription on lutherdansk.dk"}\n'
        : '')
  },
  {
    label: 'Mobile Study Edition (This App)',
    icon: 'i-lucide-smartphone',
    class: '',
    content: '&nbsp;'
      + 'Optimized for mobile devices with bilingual English/Danish switching and study tools.\n'
      + '- Create note / highlight text\n'
      + '- Create image with quote / note\n'
      + '- Share notes/ highlighted quote\n'
      + '- Share quote / og-image'
      + '- [And much more...](../en/notes){:target="_blank" title="Click to read about how to create notes etc."}\n'
  }
]

const parsedSource = computed(() => {
  if (!props.source) return null
  try {
    const url = new URL(props.source)
    const rawNb = url.searchParams.get('nb')
    const nb = rawNb ? rawNb.replace(/-/g, ' ') : null
    url.searchParams.delete('nb')
    return {
      href: url.toString(),
      hostname: url.hostname.replace(/^www\./, ''),
      nb
    }
  } catch {
    return {
      href: props.source,
      hostname: 'Source',
      nb: null
    }
  }
})

const daItems = [
{
    label: 'Digital kilde referanse',
    icon: 'i-lucide-library',
    class: '',
    content: '&nbsp;'
      + (parsedSource.value?.nb
        ? parsedSource.value.nb + '.\n'
          + '- **Digital kilde:** [' + parsedSource.value.hostname + ']('
          + parsedSource.value.href
          + '){:target="_blank" title="Digital kilde til denne prædiken"}'
        : 'Digitalisert/ oversatt av _Finn B.Andersen_.\n'
          + '- **Digital kilde:** [www.lutherdansk.dk]('
          + (parsedSource.value?.href ?? props.source)
          + '){:target="_blank" title="Den danske kirkepostille er hentet fra Finn B.Andersens site; www.lutherdansk.dk"}')
  },
  {
    label: 'Historisk publikasjon history',
    icon: 'i-lucide-church',
    class: '',
    content: '&nbsp;'
      + '**Original værk:**\n'
      + '- _Luther\'s Kirke Postil_ (1544)\n'
      + '- **Postil?** Denne prædiken er del av '
      + '**' + getPostil() + '**'
  },
  {
    label: 'Optimalisert for mobile studies',
    icon: 'i-lucide-smartphone',
    class: '',
    content: '&nbsp;'
    + 'Optimalisert for mobile, med mulighet for å veksle mellom engelsk og dansk, samt studieverktøy.\n'
    + '- Lag notat / marker tekst\n'
    + '- Lag bilde med sitat / notat\n'
    + '- Del notater / markert sitat\n'
    + '- Del sitat / bilde\n'
    + '- [Med mye mer...](../en/notes){:target="_blank" title="Klikk for å lese om hvordan du lager notater osv."}\n'  }
] // https://share.google/aimode/p0aviyRrIPS1Ouwdp

// https://share.google/aimode/p0aviyRrIPS1Ouwdp

// const activeSourceAccordion = ref()
</script>

<template>
  <details
    v-if="showSourceInfo"
    class="group my-4 rounded-lg bg-elevated/50 overflow-hidden"
  >
    <summary class="flex items-center gap-1.5 px-4 py-3 text-sm font-semibold text-highlighted cursor-pointer list-none hover:bg-elevated/70 group-open:border-b group-open:border-default/60 transition-colors">
      <UIcon name="i-lucide-history" class="size-5 shrink-0 text-primary" />
      <span>Source &amp; Publication History</span>
      <UIcon name="i-lucide-chevron-down" class="size-5 ms-auto text-muted transition-transform group-open:rotate-180" />
    </summary>

    <div class="p-3 space-y-1.5">
      <details
        v-for="(sourceItem, sourceIndex) in (route.path.startsWith('/en') ? enItems : daItems)"
        :key="sourceIndex"
        name="source-history-tabs"
        :open="sourceIndex === 0"
        class="group/inner border-b border-default/60 last:border-b-0"
      >
        <summary class="flex items-center gap-2 py-2.5 px-2.5 text-base font-semibold text-highlighted cursor-pointer list-none hover:bg-elevated/60 rounded-md transition-colors">
          <UIcon v-if="sourceItem.icon" :name="sourceItem.icon" class="size-4 shrink-0 text-primary" />
          <span>{{ sourceItem.label }}</span>
          <UIcon name="i-lucide-chevron-down" class="size-5 ms-auto text-muted transition-transform group-open/inner:rotate-180" />
        </summary>

        <div class="mx-1 mb-2.5 px-3 py-2.5 rounded-md bg-default/60 border border-default/60 text-sm text-muted leading-relaxed [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
          <MDC :key="`${route.path}-${sourceIndex}`" :value="sourceItem.content" />
        </div>
      </details>
    </div>
  </details>
</template>

