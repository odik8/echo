import { useQuery } from '@tanstack/react-query'
import { createContext, useContext } from 'react'
import { db } from '@/shared/api'
import type { Profile } from '@/entities/types'
export const Me = createContext<Profile | null>(null)
export const useMe = () => {
  const me = useContext(Me)
  if (!me) throw Error('Profile required')
  return me
}
export const useProfile = (id: string) => {
  return useQuery({
    queryKey: ['profile', id],
    enabled: !!id,
    queryFn: async ({ signal }) => {
      const { data, error } = await db
        .from('profiles')
        .select('*')
        .eq('id', id)
        .abortSignal(signal)
        .maybeSingle<Profile>()
      if (error) throw error
      return data
    },
  })
}
