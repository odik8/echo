import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { act, renderHook, waitFor } from '@testing-library/react'
import { type ReactNode } from 'react'
import { beforeEach, expect, test, vi } from 'vitest'
import type { Message } from '@/entities/types'
import { loadPage, sendMessage, changeMessage } from '../api'
import useMessages from './useMessages'

vi.mock('@/entities/profile', () => ({ useMe: () => ({ id: 'me' }) }))
vi.mock('../api', () => ({
  loadPage: vi.fn(),
  sendMessage: vi.fn(),
  changeMessage: vi.fn(),
  pageSize: 2,
}))

const row: Message = {
  id: '2',
  chat_id: 'room',
  client_id: 'client',
  sender_id: 'me',
  created_at: '2026-01-02',
  content: 'Текст',
  deleted_at: null,
  edited_at: null,
  attachment: null,
  reactions: {},
  reply_to_id: null,
}

beforeEach(() => {
  vi.resetAllMocks()
  vi.mocked(loadPage).mockResolvedValue([])
})

const setup = async () => {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } })
  const wrapper = (props: { children: ReactNode }) => (
    <QueryClientProvider client={client}>{props.children}</QueryClientProvider>
  )
  const { result } = renderHook(() => useMessages('room'), { wrapper })
  await waitFor(() => expect(result.current.history.isSuccess).toBe(true))
  return result
}

test('отправка показывает pending до ответа и заменяет его серверным сообщением', async () => {
  let finish: (message: Message) => void = () => {}
  vi.mocked(sendMessage).mockImplementation(
    () =>
      new Promise((resolve) => {
        finish = resolve
      }),
  )
  const result = await setup()
  act(() => result.current.submit('Текст', null))
  await waitFor(() => expect(result.current.messages[0]?.state).toBe('pending'))
  const pending = result.current.messages[0]!
  act(() => finish({ ...row, client_id: pending.client_id }))
  await waitFor(() => expect(result.current.messages[0]?.id).toBe(row.id))
  expect(result.current.messages).toHaveLength(1)
})

test('ошибка и повторная отправка с тем же client_id', async () => {
  vi.mocked(sendMessage)
    .mockRejectedValueOnce(Error('offline'))
    .mockImplementation(async (message) => ({ ...row, client_id: message.client_id }))
  const result = await setup()
  act(() => result.current.submit('Текст', null))
  await waitFor(() => expect(result.current.messages[0]?.state).toBe('failed'))
  const failed = result.current.messages[0]!
  act(() => result.current.retry(failed))
  await waitFor(() => expect(result.current.messages[0]?.id).toBe(row.id))
  expect(result.current.messages).toHaveLength(1)
  expect(result.current.messages[0]?.client_id).toBe(failed.client_id)
})

test('редактирование сохраняет исходную позицию сообщения', async () => {
  vi.mocked(loadPage).mockResolvedValueOnce([row])
  vi.mocked(changeMessage).mockResolvedValue({ ...row, content: 'Новый текст' })
  const result = await setup()
  await act(async () => {
    await result.current.change.mutateAsync({ target: row.id, body: 'Новый текст' })
  })
  await waitFor(() => expect(result.current.messages[0]?.content).toBe('Новый текст'))
})

test('история запрашивается курсором последней строки предыдущей страницы', async () => {
  const older = { ...row, id: '1', client_id: 'old' }
  vi.mocked(loadPage)
    .mockResolvedValueOnce([row, older])
    .mockResolvedValueOnce([{ ...older, id: '0', client_id: 'first' }])
  const result = await setup()
  await act(async () => {
    await result.current.history.fetchNextPage()
  })
  await waitFor(() =>
    expect(result.current.messages.map((item) => item.id)).toEqual(['0', '1', '2']),
  )
  expect(loadPage).toHaveBeenLastCalledWith('room', older, expect.any(AbortSignal))
  expect(result.current.history.hasNextPage).toBe(false)
})
