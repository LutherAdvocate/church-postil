import * as locales from '@nuxt/ui/locale'
import pageMapData from '../assets/json/file-list.json'

export const useAppLocale = () => {
  const route = useRoute()
  const locale = useState<'en' | 'da'>('appLocale', () =>
    route.path.startsWith('/da') ? 'da' : 'en'
  )

  if (import.meta.client)
    watch(
      () => route.path,
      (newPath) => {
        const pathLocale = newPath.startsWith('/da') ? 'da' : 'en'
        if (locale.value !== pathLocale) {
          locale.value = pathLocale
        }
      }
    )

  return locale
}

export const useOppositeLanguage = () => {
  const route = useRoute()
  const locale = useAppLocale()
  const pageId = usePageId()
  const urlHash = useUrlHash()
  const toast = useToast()

  const pageMap = pageMapData

  const getPagePath = (id: string | number, currentLocale: string): string => {
    const entry = pageMap[id.toString()]

    if (!entry) {
      console.warn(`ID ${id} not found in pageMap`)
      return '/'
    }

    return currentLocale === 'en' ? entry.en : entry.da
  }

  const getIdByPath = (fullPath: string): string | null => {
    if (!fullPath) return null

    const entry = Object.entries(pageMap).find(([, paths]) => {
      return paths.da === fullPath || paths.en === fullPath
    })

    return entry ? entry[0] : null
  }

  // Private helper (no longer needs a separate plugin file!)
  const toggleLanguageOnMainPages = (newLocale: string) => { // inside closeMenuAndUpdate
    const oldPath = ref<string>(window.location.pathname)

    if (oldPath.value.endsWith('/notes') || oldPath.value.endsWith('/intro')) {
      console.log('/notes and /intro pages is not translated')
      return
    }

    let restPath = oldPath.value?.slice(3)
    if (restPath.startsWith('/')) restPath = restPath.slice(1)

    let newPath = `../${newLocale}/${restPath}`
    // correction for removing ex. advent/index.md to ex. ../advent-postil
    if (newPath.startsWith('../en') && newPath.endsWith('-postil')) {
      newPath = newPath.slice(0, -7) // prepare for redirect from da to en postil (without the "-postil" ending)
    }

    const endings = ['advent', 'christmas', 'lent', 'easter', 'trinity1', 'trinity2']
    function endingWith(str, suffixes) {
      return suffixes.some(function (suffix) {
        return str.endsWith(suffix)
      })
    }
    const router = useRouter()

    if (endingWith(newPath, endings)) {
      console.log('Toggle language of the six main pages (except the root pages) ', newPath)
      if (newPath.startsWith('../da'))
        router.push(`${newPath}-postil`) // redirecting to an da postil
      else router.push(`${newPath}`)

    } else if (!endings.some(folder => newPath.includes(folder))) { // if path not ends with postil folder
      // This if is necessary when en and then click on danish pages in the header menu
      console.log('Toggle language of root page; oldPath: ', oldPath.value)
      // if (!route.path.endsWith('/note') || !route.path.endsWith('/intro')) return // does not redirect to the other language if the page is a note or intro page, because these pages are not translated yet
      
      // Checking if the old route exists in the new language code - if not note or intro page
      const index2LastSlash = newPath.lastIndexOf('/')
      let resultUrl
      if (!router.hasRoute(newPath)) {
        if (index2LastSlash !== -1) {
          // removing /filename and returning to the folders index-file
          resultUrl = newPath.slice(0, index2LastSlash)
          router.push(`../${resultUrl}`)
          // removing the old locale value with ../
        }
        return
      }
    } else console.log('This page/path: ', oldPath, ' have no code in plugins/toggleLanguageOnMainPages.ts')
  } // End of function toggleLanguageOnMainPages()

  const toggleLang = (/* newTab = false */) => {
    locale.value = locale.value === 'en' ? 'da' : 'en'

    if (pageId.value !== null && pageId.value?.length === 4) {
      const targetPath = getPagePath(pageId.value, locale.value)
      const [path, hash] = targetPath.split('#') as [string, string | undefined]
      const isHash = hash !== undefined

      if (isHash) {
        urlHash.value = hash
        navigateTo(
          {
            path: path,
            hash: hash ? `#${hash}` : undefined,
            state: { skipHistoryScroll: true }
          },
          //  newTab ? { open: { target: '_blank' } } : undefined
          {
            open: {
              target: '_blank'
            }
          }
        )
      } else {
        navigateTo(path, { open: { target: '_blank' } }) // newTab ? navigateTo(path, { open: { target: '_blank' } }) : router.push(path)
      }
    } else {
      toggleLanguageOnMainPages(locale.value)
    }

    if (!(route.path.endsWith('/notes') || route.path.endsWith('/intro'))) {
      const uil = locales[locale.value as keyof typeof locales]
      toast.add({
        title: `${uil.name}`,
        description: locale.value === 'da' ? 'Oversættelse' : 'Translation'
      })
    } else {
      console.log('No translation for /notes and /intro')
    }
  }

  return {
    getPagePath,
    getIdByPath,
    toggleLang,
    toggleLanguageOnMainPages // Only used in OpenHeaderMenu.vue
  }
}

// source: https://gemini.google.com/share/continue/1f70050d441f
