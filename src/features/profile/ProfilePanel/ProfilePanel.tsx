import { Link } from 'react-router-dom'
import { MessageCircle, Settings } from 'lucide-react'
import { Avatar, useOnline, useMe } from '@/entities/profile'
import { useOpenDialog } from '@/entities/chat'
import type { Profile } from '@/entities/types'
import { presence } from '@/shared/utils/dates'
import styles from './ProfilePanel.module.scss'

const ProfilePanel = (props: { profile: Profile; inChat?: boolean }) => {
  const { profile, inChat } = props
  const isOwn = useMe().id === profile.id
  const isOnline = useOnline(profile.id)
  const openDialog = useOpenDialog()

  return (
    <article className={styles.profile}>
      <Avatar profile={profile} size={104} online={isOnline} />
      <div>
        <h2>{profile.display_name}</h2>
        <p className="muted">{presence(profile.last_seen_at, isOnline)}</p>
      </div>
      <dl>
        <dt>Username</dt>
        <dd>@{profile.username}</dd>
        {profile.bio && (
          <>
            <dt>О себе</dt>
            <dd>{profile.bio}</dd>
          </>
        )}
        <dt>В Echo с</dt>
        <dd>
          {new Date(profile.created_at).toLocaleDateString('ru-RU', {
            year: 'numeric',
            month: 'long',
            day: 'numeric',
          })}
        </dd>
      </dl>
      {isOwn ? (
        <Link to="/settings" className="secondary">
          <Settings size={17} />
          Настройки
        </Link>
      ) : (
        !inChat && (
          <button
            className="primary"
            disabled={openDialog.isPending}
            onClick={() => openDialog.mutate(profile.id)}
          >
            <MessageCircle size={18} />
            Написать
          </button>
        )
      )}
      {openDialog.isError && (
        <p role="alert" className="error">
          Не удалось открыть чат. Попробуйте ещё раз.
        </p>
      )}
    </article>
  )
}
export default ProfilePanel
