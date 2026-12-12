// src/app/composables/useNotes.ts
import { useLocalStorage } from '@vueuse/core'
import type { TextAnchor } from './useNoteAnchor'

export interface ChurchNote {
  id: number
  path: string
  title?: string
  text: string
  top?: number
  left?: number
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  width?: any
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  height?: any
  zIndex?: number
  isPinned?: boolean
  isOpen?: boolean
  isHighlight?: boolean
  anchor?: TextAnchor | null
  // createdAt: string
  //updatedAt: string
}

export const useNotes = () => {
  const allNotes = useLocalStorage<ChurchNote[]>('global-church-notes', [])

  return {
    allNotes
  }
}
