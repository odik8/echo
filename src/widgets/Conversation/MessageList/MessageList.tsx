import { ArrowDown, MessagesSquare } from 'lucide-react'
import { useMe } from '@/entities/profile'
import { MessageItem, messageKey, countUnread, type useMessages } from '@/entities/message'
import type { Dialog, Message } from '@/entities/types'
import type { Action } from '@/features/send-message'
import { dateLabel } from '@/shared/utils/dates'
import useScroll from './useScroll'
import styles from './MessageList.module.scss'

interface Props {
  dialog: Dialog
  model: ReturnType<typeof useMessages>
  onAction: (action: Action) => void
  onDelete: (message: Message) => void
}

const MessageList = (props: Props) => {
  const { dialog, model, onAction, onDelete } = props
  const { messages, history, retry } = model
  const me = useMe()
  const loadOlder = async () => {
    if (history.hasNextPage && !history.isFetching) await history.fetchNextPage()
  }
  const { viewport, onScroll, load, away, toBottom } = useScroll(
    messages,
    me.id,
    dialog.last_read_at,
    loadOlder,
  )
  const unread = countUnread(messages, me.id, dialog.last_read_at)
  const byId = new Map(messages.map((message) => [message.id, message]))

  return (
    <div className={styles.container}>
      <div
        className={styles.viewport}
        ref={viewport}
        onScroll={onScroll}
        role="log"
        aria-label="История сообщений"
      >
        <div className={styles.list}>
          {history.hasNextPage && (
            <button className={styles.load} onClick={load} disabled={history.isFetching}>
              {history.isFetchNextPageError
                ? 'Повторить загрузку'
                : history.isFetchingNextPage
                  ? 'Загрузка…'
                  : 'Загрузить предыдущие'}
            </button>
          )}
          {!messages.length && (
            <div className={styles.empty}>
              <MessagesSquare size={32} />
              <h3>Начните переписку</h3>
              <p>Напишите первое сообщение</p>
            </div>
          )}
          {messages.map((message, index) => {
            const previous = messages[index - 1]
            const day = dateLabel(message.created_at)
            const showDate = !previous || day !== dateLabel(previous.created_at)
            const isRead = !!dialog.peer_read_at && dialog.peer_read_at >= message.created_at

            return (
              <div key={messageKey(message)}>
                {showDate && <div className={styles.day}>{day}</div>}
                {dialog.title && message.sender_id !== me.id && (
                  <small>
                    {
                      dialog.participants.find((person) => person.id === message.sender_id)
                        ?.display_name
                    }
                  </small>
                )}
                <MessageItem
                  message={message}
                  isOwn={message.sender_id === me.id}
                  isRead={isRead}
                  quote={byId.get(message.reply_to_id ?? '')}
                  onRetry={() => retry(message)}
                  onEdit={() => onAction({ type: 'edit', message })}
                  onReply={() => onAction({ type: 'reply', message })}
                  onDelete={() => onDelete(message)}
                />
              </div>
            )
          })}
        </div>
      </div>
      {away && (
        <button className={styles.down} onClick={toBottom} aria-label="К новым сообщениям">
          <ArrowDown size={18} />
          {unread || ''}
        </button>
      )}
    </div>
  )
}
export default MessageList
