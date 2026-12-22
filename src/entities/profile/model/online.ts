import { createContext, useContext } from 'react'
export const Online = createContext(new Set<string>())
export const useOnline = (id: string) => {
  return useContext(Online).has(id)
}
