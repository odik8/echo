import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { db } from '@/shared/api'
import { useMe } from '@/entities/profile'
import type { Dialog, Profile } from '@/entities/types'
export const useDialogs = () => {
  const me = useMe()
  return useQuery({
    queryKey: ['dialogs', me.id],
    queryFn: async ({ signal }) => {
      const { data, error } = await db.rpc('dialogs').abortSignal(signal)
      if (error) throw error
      return data as unknown as Dialog[]
    },
  })
}
export const useOpenDialog = () => {
  const navigate = useNavigate()
  const cache = useQueryClient()
  return useMutation({
    mutationFn: async (peer: string) => {
      const { data, error } = await db.rpc('open_dialog', { peer })
      if (error) throw error
      return data
    },
    onSuccess: async (id) => {
      await cache.invalidateQueries({ queryKey: ['dialogs'] })
      navigate('/chats/' + id)
    },
  })
}
export const usePeople = (term: string) => {
  return useQuery({
    queryKey: ['people', term],
    enabled: term.length > 0,
    queryFn: async ({ signal }) => {
      const { data, error } = await db.rpc('find_people', { term }).abortSignal(signal)
      if (error) throw error
      return data
    },
  })
}
export const matchPeer = (peer: Pick<Profile, 'display_name' | 'username'>, term: string) => {
  return [peer.display_name, peer.username].some((value) =>
    value.toLowerCase().includes(term.toLowerCase()),
  )
}
