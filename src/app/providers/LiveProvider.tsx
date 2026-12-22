import { useEffect, useState, type ReactNode } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { Online, useMe } from '@/entities/profile'
import { reconcile } from '@/entities/message'
import type { Dialog, Message, Profile } from '@/entities/types'
import { db } from '@/shared/api'
import { usePreferences } from '@/shared/model/preferences'
import { enableAudio, playNotification } from '@/shared/utils/sound'

const LiveProvider = (props: { children: ReactNode }) => {
  const { children } = props
  const { id } = useMe()
  const cache = useQueryClient()
  const [online, setOnline] = useState(new Set<string>())
  const [offline, setOffline] = useState(!navigator.onLine)

  useEffect(() => {
    let active = true
    const sync = () => {
      void cache.invalidateQueries({ queryKey: ['history'] })
      void cache.invalidateQueries({ queryKey: ['dialogs'] })
      void cache.invalidateQueries({ queryKey: ['quote'] })
      void cache.invalidateQueries({ queryKey: ['matches'] })
      void cache.invalidateQueries({ queryKey: ['profile'] })
    }
    const touch = async () => {
      await db.rpc('touch_profile')
    }
    let catchUp: ReturnType<typeof setTimeout> | undefined
    const disconnected = () => {
      clearTimeout(catchUp)
      setOffline(true)
    }
    const reconnect = () => {
      setOffline(false)
      sync()
    }
    const channel = db
      .channel('online', { config: { private: true, presence: { key: id } } })
      .on('presence', { event: 'sync' }, () =>
        setOnline(new Set(Object.keys(channel.presenceState()))),
      )
      .on('postgres_changes', { event: '*', schema: 'public', table: 'messages' }, (payload) => {
        if (!active || payload.eventType === 'DELETE') return
        const message = payload.new as Message
        reconcile(cache, message, payload.eventType === 'INSERT')
        if (
          payload.eventType === 'INSERT' &&
          message.sender_id !== id &&
          usePreferences.getState().sound
        )
          playNotification()
      })
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'chat_members' },
        () => void cache.invalidateQueries({ queryKey: ['dialogs'] }),
      )
      .on(
        'postgres_changes',
        { event: 'UPDATE', schema: 'public', table: 'profiles' },
        (payload) => {
          if (!active) return
          const profile = payload.new as Profile
          cache.setQueriesData({ queryKey: ['profile', profile.id] }, profile)
          cache.setQueriesData<Dialog[]>({ queryKey: ['dialogs', id] }, (dialogs) =>
            dialogs?.map((dialog) => {
              if (!dialog.participants.some((person) => person.id === profile.id)) return dialog
              const participants = dialog.participants.map((person) =>
                person.id === profile.id ? profile : person,
              ) as Dialog['participants']
              return { ...dialog, participants }
            }),
          )
        },
      )
      // The WebSocket may join before Postgres has installed the replication filters.
      .on('system', {}, (event) => {
        if (!active || event.extension !== 'postgres_changes') return
        if (event.status === 'ok') {
          clearTimeout(catchUp)
          reconnect()
        } else if (event.status === 'error') disconnected()
      })
      .subscribe((status) => {
        if (!active) return
        if (status === 'SUBSCRIBED') {
          void channel.track({ id })
          setOffline(false)
          clearTimeout(catchUp)
          catchUp = setTimeout(sync, 3000)
          void touch()
        } else if (status === 'CHANNEL_ERROR' || status === 'TIMED_OUT' || status === 'CLOSED')
          disconnected()
      })

    const heartbeat = setInterval(touch, 60000)
    window.addEventListener('pointerdown', enableAudio, { once: true })
    window.addEventListener('keydown', enableAudio, { once: true })
    window.addEventListener('offline', disconnected)
    window.addEventListener('online', reconnect)
    return () => {
      active = false
      clearInterval(heartbeat)
      clearTimeout(catchUp)
      window.removeEventListener('pointerdown', enableAudio)
      window.removeEventListener('keydown', enableAudio)
      window.removeEventListener('offline', disconnected)
      window.removeEventListener('online', reconnect)
      void db.removeChannel(channel)
    }
  }, [cache, id])

  return (
    <Online.Provider value={online}>
      {offline && (
        <div role="status" className="offline">
          Нет связи · Восстанавливаем соединение…
        </div>
      )}
      {children}
    </Online.Provider>
  )
}
export default LiveProvider
