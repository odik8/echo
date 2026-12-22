import {
  skipToken,
  useInfiniteQuery,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query'
import { formats } from './media'
import type { Message } from '@/entities/types'
import { useMe } from '@/entities/profile'
import { loadPage, pageSize, sendMessage, changeMessage } from '../api'
import { mergeMessages, reconcile, type Outgoing } from './history'

const useMessages = (chatId: string) => {
  const cache = useQueryClient()
  const me = useMe()
  const history = useInfiniteQuery({
    queryKey: ['history', chatId],
    queryFn: ({ signal, pageParam }) => loadPage(chatId, pageParam, signal),
    initialPageParam: null as Message | null,
    getNextPageParam: (page) => (page.length >= pageSize ? page.at(-1) : undefined),
  })
  const outbox = useQuery<Outgoing[]>({
    queryKey: ['outbox', chatId],
    queryFn: skipToken,
    initialData: [],
    gcTime: Infinity,
  })

  const send = useMutation({
    mutationFn: sendMessage,
    networkMode: 'always',
    onMutate: (message) => {
      cache.setQueryData<Outgoing[]>(['outbox', message.chat_id], (previous) => [
        ...(previous ?? []).filter((item) => item.client_id !== message.client_id),
        { ...message, state: 'pending' },
      ])
    },
    onError: (_, message) => {
      cache.setQueryData<Outgoing[]>(['outbox', message.chat_id], (previous) =>
        previous?.map((item) =>
          item.client_id === message.client_id ? { ...item, state: 'failed' } : item,
        ),
      )
    },
    onSuccess: (message) => reconcile(cache, message, true),
  })
  const change = useMutation({
    mutationFn: changeMessage,
    networkMode: 'always',
    onSuccess: (message) => reconcile(cache, message, false),
  })
  const submit = (content: string, replyId: string | null, file?: File) => {
    const clientId = crypto.randomUUID()
    send.mutate({
      file,
      client_id: clientId,
      id: clientId,
      chat_id: chatId,
      content,
      sender_id: me.id,
      reply_to_id: replyId,
      created_at: new Date().toISOString(),
      edited_at: null,
      attachment: file ? [chatId, me.id, clientId + '.' + formats[file.type]].join('/') : null,
      reactions: {},
      deleted_at: null,
    })
  }

  const messages = mergeMessages(history.data?.pages.flat().reverse() ?? [], outbox.data ?? [])
  return { history, messages, submit, retry: send.mutate, change }
}
export default useMessages
