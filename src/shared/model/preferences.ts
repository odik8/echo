import { create } from 'zustand'
import { persist } from 'zustand/middleware'

type Theme = 'light' | 'dark' | 'system'
interface Preferences {
  theme: Theme
  sound: boolean
  setTheme: (theme: Theme) => void
  setSound: (sound: boolean) => void
}
export const usePreferences = create<Preferences>()(
  persist(
    (set) => ({
      theme: 'system',
      sound: true,
      setTheme: (theme) => set({ theme }),
      setSound: (sound) => set({ sound }),
    }),
    { name: 'echo.preferences' },
  ),
)

interface Drafts {
  drafts: Record<string, string>
  setDraft: (chatId: string, text: string) => void
}
export const useDrafts = create<Drafts>((set) => ({
  drafts: {},
  setDraft: (id, text) => set((state) => ({ drafts: { ...state.drafts, [id]: text } })),
}))
