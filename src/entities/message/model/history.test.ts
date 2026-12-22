import { test, expect } from 'vitest'
import { QueryClient } from '@tanstack/react-query'
import { mergeMessages, countUnread, reconcile, type History } from './history'
import type { Message } from '@/entities/types'
const message: Message = {
  id: '1',
  sender_id: 'peer',
  chat_id: 'chat',
  client_id: 'key',
  content: 'hi',
  created_at: '2026-10-12',
  deleted_at: null,
  edited_at: null,
  attachment: null,
  reactions: {},
  reply_to_id: null,
}

test('серверная версия побеждает оптимистичную без потери чужого сообщения', () => {
  const pending = { ...message, id: 'local', state: 'pending' as const }
  expect(mergeMessages([message], [pending])).toEqual([message])
  expect(mergeMessages([message], [{ ...pending, sender_id: 'other' }])).toHaveLength(2)
})
test('повтор Realtime не создаёт дубликат, редактирование заменяет текст', () => {
  const cache = new QueryClient()
  cache.setQueryData<History>(['history', 'chat'], { pages: [[]], pageParams: [null] })
  reconcile(cache, message, true)
  reconcile(cache, message, true)
  reconcile(cache, { ...message, content: 'edited' }, false)
  expect(cache.getQueryData<History>(['history', 'chat'])?.pages).toEqual([
    [{ ...message, content: 'edited' }],
  ])
})
test('непрочитанные не включают собственные, удалённые и уже прочитанные', () => {
  const messages = [
    message,
    { ...message, sender_id: 'me' },
    { ...message, deleted_at: '2026-10-13' },
    { ...message, created_at: '2026-10-10' },
  ]
  expect(countUnread(messages, 'me', '2026-10-10')).toBe(1)
  expect(countUnread(messages, 'me', null)).toBe(2)
})
