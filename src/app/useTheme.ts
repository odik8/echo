import { useEffect } from 'react'
import { usePreferences } from '@/shared/model/preferences'

const useTheme = () => {
  const theme = usePreferences((state) => state.theme)

  useEffect(() => {
    const system = window.matchMedia('(prefers-color-scheme: dark)')
    const update = () => {
      document.documentElement.dataset.theme =
        theme === 'system' ? (system.matches ? 'dark' : 'light') : theme
    }
    update()
    system.addEventListener('change', update)
    return () => system.removeEventListener('change', update)
  }, [theme])
}
export default useTheme
