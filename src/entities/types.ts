import type { Tables } from '@/shared/api/database'

export type Profile = Tables<'profiles'>
export type Message = Tables<'messages'>
export interface Dialog {
  id: string
  participants: [Profile, ...Profile[]]
  title: string | null
  pinned: boolean
  latest: Message | null
  unread: number
  peer_read_at: string | null
  last_read_at: string | null
}
