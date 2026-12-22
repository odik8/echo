import { Pin, Users } from 'lucide-react'
import { NavLink } from 'react-router-dom'
import { Avatar, useMe, useOnline } from '@/entities/profile'
import type { Dialog } from '@/entities/types'
import { shortDate } from '@/shared/utils/dates'
import styles from './ChatList.module.scss'

const ChatCard = (props: { dialog: Dialog }) => {
  const { dialog } = props

  const { title, latest, unread } = dialog
  const peer = dialog.participants[0]
  const me = useMe()
  const online = useOnline(peer.id)
  return (
    <NavLink
      to={'/chats/' + dialog.id}
      className={({ isActive }) => styles.card + (isActive ? ' ' + styles.active : '')}
    >
      {title ? (
        <span className="groupAvatar">
          <Users size={21} />
        </span>
      ) : (
        <Avatar profile={peer} online={online} />
      )}
      <div className={styles.details}>
        <div>
          <strong className="cut">
            {dialog.pinned && <Pin size={13} />} {title ?? peer.display_name}
          </strong>
          {latest && <time>{shortDate(latest.created_at)}</time>}
        </div>
        <div>
          <span className="cut">
            {!latest
              ? 'Начните диалог'
              : latest.deleted_at
                ? 'Сообщение удалено'
                : (latest.sender_id === me.id ? 'Вы: ' : '') + latest.content}
          </span>
          {unread > 0 && (
            <b aria-label={'Непрочитанных: ' + unread}>{unread > 99 ? '99+' : unread}</b>
          )}
        </div>
      </div>
    </NavLink>
  )
}

export default ChatCard
