import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowLeft, LogOut } from 'lucide-react'
import EditProfileForm from '@/features/profile/EditProfileForm'
import { usePreferences } from '@/shared/model/preferences'
import { db, explain } from '@/shared/api'
import { useMe } from '@/entities/profile'
import styles from './SettingsPage.module.scss'

const SettingsPage = () => {
  const { theme, setTheme, sound, setSound } = usePreferences()
  const { id } = useMe()
  const [error, setError] = useState('')

  const signOut = async () => {
    await db.rpc('touch_profile')
    const { error } = await db.auth.signOut({ scope: 'local' })
    if (error) setError(explain(error))
  }
  return (
    <main className={'sheet stack ' + styles.settings}>
      <div className="row">
        <Link to="/chats" className="icon" aria-label="К чатам">
          <ArrowLeft />
        </Link>
        <h1>Настройки</h1>
      </div>
      <Link to={'/profile/' + id}>Мой профиль</Link>
      <EditProfileForm />
      <hr />
      <label className="field">
        Тема
        <select value={theme} onChange={(event) => setTheme(event.target.value as typeof theme)}>
          <option value="system">Системная</option>
          <option value="light">Светлая</option>
          <option value="dark">Тёмная</option>
        </select>
      </label>
      <label className="row">
        <input
          type="checkbox"
          checked={sound}
          onChange={(event) => setSound(event.target.checked)}
        />
        Звуковые уведомления
      </label>
      <hr />
      <button className="row error" onClick={signOut}>
        <LogOut size={18} />
        Выйти
      </button>
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
    </main>
  )
}
export default SettingsPage
