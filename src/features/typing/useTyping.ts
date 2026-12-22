import { useEffect, useRef, useState } from 'react'
import { db } from '@/shared/api'
import type { RealtimeChannel } from '@supabase/supabase-js'

const useTyping = (chatId: string) => {
  const [isTyping, setTyping] = useState(false)
  const channel = useRef<RealtimeChannel | null>(null)
  const lastSent = useRef(0)

  useEffect(() => {
    let timeout: ReturnType<typeof setTimeout>
    const room = db
      .channel('typing:' + chatId, { config: { private: true } })
      .on('broadcast', { event: 'typing' }, ({ payload }) => {
        clearTimeout(timeout)
        setTyping(payload.active === true)
        timeout = setTimeout(() => setTyping(false), 3000)
      })
      .subscribe()
    channel.current = room
    return () => {
      clearTimeout(timeout)
      channel.current = null
      void db.removeChannel(room)
    }
  }, [chatId])

  const notify = (active: boolean) => {
    if (active && Date.now() - lastSent.current < 1200) return
    lastSent.current = active ? Date.now() : 0
    if (channel.current?.state === 'joined')
      void channel.current.send({ type: 'broadcast', event: 'typing', payload: { active } })
  }
  return { isTyping, notify }
}
export default useTyping
