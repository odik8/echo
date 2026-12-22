import { useRef, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import {
  CheckCheck,
  Check,
  Clock3,
  RotateCcw,
  Ellipsis,
  Reply,
  Copy,
  Pencil,
  Trash2,
} from 'lucide-react'
import type { Message } from '@/entities/types'
import { db } from '@/shared/api'
import { time } from '@/shared/utils/dates'
import type { ChatMessage } from '../../model/history'
import Attachment from './Attachment'
import useReactions, { emojiList } from './useReactions'
import styles from './MessageItem.module.scss'

interface Props {
  message: ChatMessage
  isOwn: boolean
  isRead: boolean
  quote?: Message
  onRetry: () => void
  onReply: () => void
  onEdit: () => void
  onDelete: () => void
}
const Quote = (props: { id: string; quote?: Message }) => {
  const { id, quote } = props
  const { data } = useQuery({
    queryKey: ['quote', id],
    enabled: !quote,
    queryFn: async ({ signal }) => {
      const { data, error } = await db
        .from('messages')
        .select('*')
        .eq('id', id)
        .abortSignal(signal)
        .single()
      if (error) throw error
      return data
    },
  })
  const original = quote ?? data

  return (
    <blockquote className="cut">
      {original?.deleted_at ? 'Сообщение удалено' : (original?.content ?? 'Ответ на сообщение')}
    </blockquote>
  )
}

const MessageItem = (props: Props) => {
  const { message, isOwn, isRead, quote, onRetry, onReply, onEdit, onDelete } = props
  const [notice, setNotice] = useState('')
  const menu = useRef<HTMLDialogElement>(null)
  const { deleted_at: isDeleted, state, created_at: createdAt, content } = message
  const { counts, react } = useReactions(message)
  const onReaction = (emoji: string) => {
    setNotice('')
    void react(emoji).catch(() => setNotice('Не удалось поставить реакцию'))
  }

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(content)
      setNotice('Скопировано')
    } catch {
      setNotice('Не удалось скопировать')
    }
    setTimeout(() => setNotice(''), 2200)
  }
  const status =
    state === 'pending' ? (
      <Clock3 size={13} aria-label="Отправляется" />
    ) : isRead ? (
      <CheckCheck size={16} aria-label="Прочитано" />
    ) : (
      <Check size={15} aria-label="Отправлено" />
    )

  return (
    <div className={styles.item + ' ' + (isOwn ? styles.own : '')} data-message={message.id}>
      <div className={styles.bubble}>
        {!isDeleted && message.reply_to_id && <Quote id={message.reply_to_id} quote={quote} />}
        {!isDeleted && message.attachment && !state && <Attachment path={message.attachment} />}
        {isDeleted ? <em>Сообщение удалено</em> : <p>{content}</p>}
        {!isDeleted && counts.length > 0 && (
          <div className={styles.reactions}>
            {counts.map(({ emoji, count }) => (
              <button key={emoji} onClick={() => onReaction(emoji)}>
                {emoji} {count}
              </button>
            ))}
          </div>
        )}
        <footer>
          {notice && <span role="status">{notice}</span>}
          {message.edited_at && !isDeleted && 'изм. '}
          <time dateTime={createdAt}>{time(createdAt)}</time>
          {isOwn && state !== 'failed' && status}
        </footer>
        {state === 'failed' && (
          <button className={styles.retry} onClick={onRetry}>
            <RotateCcw size={14} /> Не отправлено · Повторить
          </button>
        )}
      </div>
      {!state && !isDeleted && (
        <>
          <button
            className={'icon ' + styles.actions}
            aria-label="Действия с сообщением"
            onClick={() => menu.current?.showModal()}
          >
            <Ellipsis size={18} />
          </button>
          <dialog
            ref={menu}
            className={styles.menu}
            aria-label="Действия"
            onClick={(event) => {
              if (event.target === event.currentTarget) menu.current?.close()
            }}
          >
            <form method="dialog">
              <div className={styles.picker}>
                {emojiList.map((emoji) => (
                  <button
                    key={emoji}
                    aria-label={'Реакция ' + emoji}
                    onClick={() => onReaction(emoji)}
                  >
                    {emoji}
                  </button>
                ))}
              </div>
              <button onClick={onReply}>
                <Reply />
                Ответить
              </button>
              <button onClick={copy}>
                <Copy />
                Скопировать
              </button>
              {isOwn && (
                <>
                  <button onClick={onEdit}>
                    <Pencil />
                    Изменить
                  </button>
                  <button className="error" onClick={onDelete}>
                    <Trash2 />
                    Удалить
                  </button>
                </>
              )}
              <button>Отмена</button>
            </form>
          </dialog>
        </>
      )}
    </div>
  )
}
export default MessageItem
