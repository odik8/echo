import { Link } from 'react-router-dom'
import { Avatar, useOnline } from '@/entities/profile'
import type { Profile } from '@/entities/types'
import styles from './ChatList.module.scss'

const Person = (props: { profile: Profile; onOpen: () => void; disabled: boolean }) => {
  const { profile, onOpen, disabled } = props

  const online = useOnline(profile.id)
  return (
    <div className={styles.card}>
      <Link aria-label={'Профиль ' + profile.display_name} to={'/profile/' + profile.id}>
        <Avatar profile={profile} online={online} />
      </Link>
      <button className={styles.details} disabled={disabled} onClick={onOpen}>
        <strong className="cut">{profile.display_name}</strong>
        <span>@{profile.username}</span>
      </button>
    </div>
  )
}

export default Person
