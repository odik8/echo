import { Link, useParams } from 'react-router-dom'
import { MessageSquareText, Settings, MessagesSquare } from 'lucide-react'
import { useMe, Avatar } from '@/entities/profile'
import { useDialogs } from '@/entities/chat'
import ChatList from '@/widgets/ChatList'
import { Feedback, Loading } from '@/shared/ui'
import Conversation from '@/widgets/Conversation'
import styles from './ChatsPage.module.scss'

const ChatArea = () => {
  const { chatId } = useParams()
  const dialogs = useDialogs()
  const dialog = dialogs.data?.find((chat) => chat.id === chatId)

  if (!chatId)
    return (
      <div className={styles.empty}>
        <div className={styles.symbol}>
          <MessagesSquare size={40} strokeWidth={1.6} />
        </div>
        <h2>Выберите чат</h2>
        <p className="muted">Или найдите собеседника по имени или username</p>
      </div>
    )
  if (dialogs.isPending) return <Loading />
  if (dialogs.isError && !dialogs.data) return <Feedback retry={dialogs.refetch} />
  if (!dialog)
    return (
      <div className={styles.empty}>
        <h2>Чат недоступен</h2>
        <Link to="/chats">К списку чатов</Link>
      </div>
    )
  return <Conversation key={dialog.id} dialog={dialog} />
}

const ChatsPage = () => {
  const { chatId } = useParams()
  const me = useMe()

  return (
    <main className={styles.layout + ' ' + (chatId ? styles.hasChat : '')}>
      <nav className={styles.rail} aria-label="Навигация">
        <img src="/echo.svg" alt="Echo" width={42} />
        <Link className="icon" aria-label="Чаты" to="/chats">
          <MessageSquareText size={22} />
        </Link>
        <Link className="icon" aria-label="Настройки" to="/settings">
          <Settings size={22} />
        </Link>
        <Link aria-label="Мой профиль" to={'/profile/' + me.id}>
          <Avatar size={38} profile={me} />
        </Link>
      </nav>
      <ChatList />
      <section className={styles.content} aria-label="Переписка">
        <ChatArea />
      </section>
    </main>
  )
}
export default ChatsPage
