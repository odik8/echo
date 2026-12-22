import { db } from '@/shared/api'
import type { Message } from '@/entities/types'
export const pageSize = 30

export const loadPage = async (chatId: string, cursor: Message | null, signal: AbortSignal) => {
  let request = db
    .from('messages')
    .select('*')
    .eq('chat_id', chatId)
    .order('created_at', { ascending: false })
    .order('id', { ascending: false })
    .limit(pageSize)
  if (cursor) {
    const { created_at: date, id } = cursor
    request = request.or(`created_at.lt.${date},and(created_at.eq.${date},id.lt.${id})`)
  }
  const { data, error } = await request.abortSignal(signal)
  if (error) throw error
  return data
}

export const sendMessage = async (message: Message & { file?: File }) => {
  const { file, attachment } = message
  if (file && attachment) {
    const upload = await db.storage
      .from('attachments')
      .upload(attachment, file, { contentType: file.type })
    if (
      upload.error &&
      upload.error.statusCode !== '409' &&
      upload.error.status !== 409 &&
      upload.error.name !== 'Duplicate'
    )
      throw upload.error
  }
  const { client_id, chat_id, reply_to_id, content, sender_id } = message
  const { data, error } = await db
    .from('messages')
    .insert({ client_id, chat_id, reply_to_id, content, attachment })
    .select()
    .single()
  if (!error) return data
  if (error.code !== '23505') throw error

  // A request can reach the database even when its response is lost.
  const retry = await db
    .from('messages')
    .select()
    .eq('client_id', client_id)
    .eq('sender_id', sender_id)
    .eq('chat_id', chat_id)
    .single()
  if (retry.error) throw retry.error
  return retry.data
}

export const changeMessage = async ({ target, body }: { target: string; body: string | null }) => {
  const { data, error } = await db.rpc('change_message', { target, body })
  if (error) throw error
  return data
}
