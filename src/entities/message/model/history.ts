import type { InfiniteData, QueryClient } from '@tanstack/react-query'
import type { Message } from '@/entities/types'

export type Outgoing = Message & { file?: File; state: 'pending' | 'failed' }
export type ChatMessage = Message & { file?: File; state?: Outgoing['state'] }
export type History = InfiniteData<Message[]>
export const messageKey = (message: Message) => message.sender_id + ':' + message.client_id

export const mergeMessages = (history: Message[], outgoing: Outgoing[]): ChatMessage[] => {
  const unique = new Map<string, ChatMessage>()
  for (const message of [...history, ...outgoing]) {
    const key = messageKey(message)
    if (!unique.has(key)) unique.set(key, message)
  }
  return Array.from(unique.values())
}

export const countUnread = (messages: Message[], userId: string, readAt: string | null) => {
  return messages.filter(
    (message) =>
      message.sender_id !== userId &&
      !message.deleted_at &&
      (!readAt || message.created_at > readAt),
  ).length
}

export const reconcile = (cache: QueryClient, message: Message, isNew: boolean) => {
  const { chat_id: chatId, id } = message
  cache.setQueryData<History>(['history', chatId], (previous) => {
    if (!previous) return
    const exists = previous.pages.some((page) => page.some((item) => item.id === id))
    if (!exists && !isNew) return previous

    const pages = previous.pages.map((page, index) => {
      if (!exists && index === 0)
        return [message, ...page].sort(
          (a, b) => b.created_at.localeCompare(a.created_at) || b.id.localeCompare(a.id),
        )
      return page.map((item) => (item.id === id ? message : item))
    })
    return { ...previous, pages }
  })
  cache.setQueryData<Outgoing[]>(['outbox', chatId], (items) =>
    items?.filter((item) => messageKey(item) !== messageKey(message)),
  )
  cache.setQueryData(['quote', id], message)
  void cache.invalidateQueries({ queryKey: ['dialogs'] })
  void cache.invalidateQueries({ queryKey: ['matches', chatId] })
}
