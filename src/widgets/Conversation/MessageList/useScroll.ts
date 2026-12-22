import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { db } from '@/shared/api'
import type { ChatMessage } from '@/entities/message'

const useScroll = (
  messages: ChatMessage[],
  userId: string,
  readAt: string | null,
  loadOlder: () => Promise<unknown>,
) => {
  const viewport = useRef<HTMLDivElement>(null)
  const shouldFollow = useRef(true)
  const anchor = useRef<{ id: string; top: number } | null>(null)
  const [away, setAway] = useState(false)
  const cache = useQueryClient()
  const last = messages.at(-1)
  const lastId = last?.id
  const firstId = messages[0]?.id
  const latestReceived = messages.findLast(
    (message) => message.sender_id !== userId && !message.deleted_at,
  )
  const unreadId =
    latestReceived && (!readAt || latestReceived.created_at > readAt) ? latestReceived.id : null

  const toBottom = () => {
    const box = viewport.current
    if (box) box.scrollTop = box.scrollHeight
    shouldFollow.current = true
    setAway(false)
  }
  useLayoutEffect(() => {
    const box = viewport.current
    if (!box) return
    const saved = anchor.current
    if (saved && saved.id !== firstId) {
      const original = box.querySelector<HTMLElement>('[data-message="' + saved.id + '"]')
      if (original) box.scrollTop += original.getBoundingClientRect().top - saved.top
      anchor.current = null
    }
    if (shouldFollow.current) toBottom()
  }, [firstId, lastId])

  useEffect(() => {
    const box = viewport.current
    if (!box || !box.firstElementChild) return
    const resize = new ResizeObserver(() => {
      if (shouldFollow.current) box.scrollTop = box.scrollHeight
    })
    resize.observe(box)
    resize.observe(box.firstElementChild)
    return () => resize.disconnect()
  }, [])

  useEffect(() => {
    if (!unreadId || away) return
    let active = true
    const markRead = async () => {
      if (document.visibilityState !== 'visible') return
      const { error } = await db.rpc('mark_read', { target: unreadId })
      if (active && !error) void cache.invalidateQueries({ queryKey: ['dialogs'] })
    }
    void markRead()
    window.addEventListener('online', markRead)
    document.addEventListener('visibilitychange', markRead)
    return () => {
      active = false
      window.removeEventListener('online', markRead)
      document.removeEventListener('visibilitychange', markRead)
    }
  }, [unreadId, away, cache])

  const load = async () => {
    const box = viewport.current
    const first = box?.querySelector('[data-message]')
    if (!box || !first || !firstId || anchor.current) return
    anchor.current = { id: firstId, top: first.getBoundingClientRect().top }
    shouldFollow.current = false
    await loadOlder()
    requestAnimationFrame(() => {
      anchor.current = null
    })
  }
  const onScroll = () => {
    const box = viewport.current
    if (!box) return
    shouldFollow.current = box.scrollHeight - box.scrollTop - box.clientHeight < 60
    setAway(!shouldFollow.current)
    if (box.scrollTop < 65) void load()
  }
  return { viewport, toBottom, away, onScroll, load }
}
export default useScroll
