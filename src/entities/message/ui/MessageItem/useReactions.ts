import { useQueryClient } from '@tanstack/react-query'
import { db } from '@/shared/api'
import type { Message } from '@/entities/types'
import { reconcile } from '../../model/history'

export const emojiList = ['👍', '❤️', '😂', '🔥', '👏']

const useReactions = (message: Message) => {
  const cache = useQueryClient()
  const reactions = Object.values(message.reactions ?? {})
  const counts = emojiList
    .map((emoji) => ({ emoji, count: reactions.filter((value) => value === emoji).length }))
    .filter((item) => item.count > 0)

  const react = async (emoji: string) => {
    const { data, error } = await db.rpc('react_to_message', { target: message.id, emoji })
    if (error) throw error
    reconcile(cache, data, false)
  }

  return { react, counts }
}

export default useReactions
