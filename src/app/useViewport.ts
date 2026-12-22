import { useEffect } from 'react'

const useViewport = () => {
  useEffect(() => {
    const viewport = window.visualViewport
    if (!viewport) return

    const update = () => {
      if (viewport.scale === 1)
        document.documentElement.style.setProperty('--viewport-height', viewport.height + 'px')
    }
    update()
    viewport.addEventListener('resize', update)
    return () => viewport.removeEventListener('resize', update)
  }, [])
}
export default useViewport
