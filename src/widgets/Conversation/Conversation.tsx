import { useState, useRef } from 'react'
import { Link } from 'react-router-dom'
import PinChat from '@/features/pin-chat'
import SearchHistory from '@/features/search-history'
import { ArrowLeft, Info, X, Users } from 'lucide-react'
import { Avatar, useOnline } from '@/entities/profile'
import { useMessages } from '@/entities/message'
import type { Dialog } from '@/entities/types'
import { presence } from '@/shared/utils/dates'
import { Feedback } from '@/shared/ui'
import Composer, { type Action } from '@/features/send-message'
import useTyping from '@/features/typing/useTyping'
import ProfilePanel from '@/features/profile/ProfilePanel'
import MessageList from './MessageList'
import styles from './Conversation.module.scss'

const Conversation = (props: { dialog: Dialog }) => {
  const { dialog } = props
  const { title, participants, id } = dialog
  const peer = participants[0]
  const [action, setAction] = useState<Action | null>(null)
  const info = useRef<HTMLDialogElement>(null)
  const model = useMessages(id)
  const { history, change, submit } = model
  const isOnline = useOnline(title ? id : peer.id)
  const { isTyping, notify } = useTyping(id)
  const status = isTyping
    ? 'Печатает…'
    : title
      ? 'Участников: ' + (participants.length + 1)
      : presence(peer.last_seen_at, isOnline)

  const onSubmit = (text: string, file?: File) => {
    if (action?.type === 'edit') {
      change.mutate({ target: action.message.id, body: text }, { onSuccess: () => setAction(null) })
    } else {
      submit(text, action?.message.id ?? null, file)
      setAction(null)
    }
  }

  return (
    <div className={styles.conversation}>
      <header className={styles.header}>
        <Link className={'icon ' + styles.back} to="/chats" aria-label="Назад">
          <ArrowLeft size={22} />
        </Link>
        <button className={styles.person} onClick={() => info.current?.showModal()}>
          {title ? (
            <span className="groupAvatar">
              <Users size={20} />
            </span>
          ) : (
            <Avatar profile={peer} size={42} online={isOnline} />
          )}
          <div className="cut">
            <strong className="cut">{title ?? peer.display_name}</strong>
            <span className={'cut ' + (isTyping || isOnline ? styles.online : '')}>{status}</span>
          </div>
        </button>
        <button
          className="icon"
          aria-label={title ? 'Информация о группе' : 'Информация о собеседнике'}
          onClick={() => info.current?.showModal()}
        >
          <Info size={22} />
        </button>
      </header>
      {history.isPending ? (
        <div className={styles.center} role="status">
          Загрузка сообщений…
        </div>
      ) : history.isError && !history.data ? (
        <Feedback retry={history.refetch} />
      ) : (
        <MessageList
          dialog={dialog}
          model={model}
          onAction={setAction}
          onDelete={(message) => {
            if (window.confirm('Удалить сообщение для всех?')) {
              change.mutate({ target: message.id, body: null })
              if (action?.message.id === message.id) setAction(null)
            }
          }}
        />
      )}
      <div>
        {change.isError && (
          <p className="error" role="alert">
            Не удалось изменить сообщение. Попробуйте ещё раз.
          </p>
        )}
        {history.data && (
          <Composer
            key={action?.type === 'edit' ? action.message.id : 'draft'}
            action={action}
            onCancel={() => {
              setAction(null)
              change.reset()
            }}
            onTyping={notify}
            chatId={id}
            onSubmit={onSubmit}
            isSaving={change.isPending}
          />
        )}
      </div>
      <dialog
        ref={info}
        className={styles.panel}
        aria-label={title ? 'Информация о группе' : 'Информация о собеседнике'}
        onClick={(event) => {
          if (event.target === event.currentTarget) info.current?.close()
        }}
      >
        <div>
          <header className={styles.header}>
            <h3>Информация</h3>
            <button className="icon" aria-label="Закрыть" onClick={() => info.current?.close()}>
              <X />
            </button>
          </header>
          <div className={styles.tools}>
            <PinChat dialog={dialog} />
            <SearchHistory dialog={dialog} />
          </div>
          {title ? (
            <div className={styles.tools}>
              <h2>{title}</h2>
              <p>Вы и ещё {participants.length}</p>
              {participants.map((member) => (
                <Link className="row" key={member.id} to={'/profile/' + member.id}>
                  <Avatar size={34} profile={member} />
                  <span className="cut">{member.display_name}</span>
                </Link>
              ))}
            </div>
          ) : (
            <>
              <ProfilePanel profile={peer} inChat />
              <Link to={'/profile/' + peer.id}>Открыть профиль</Link>
            </>
          )}
        </div>
      </dialog>
    </div>
  )
}
export default Conversation
