import { useEffect, useState } from 'react'

const useDebounce = (value: string) => {
  const [debounced, setDebounced] = useState('')

  useEffect(() => {
    const timer = setTimeout(() => setDebounced(value), 300)
    return () => clearTimeout(timer)
  }, [value])

  return value === debounced ? value : ''
}

export default useDebounce
