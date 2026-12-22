import { useDrafts } from '@/shared/model/preferences'
import LiveProvider from '../providers/LiveProvider'
import { lazy, Suspense, useEffect, useState } from 'react'
import { Navigate, Routes, Route, Outlet, useLocation } from 'react-router-dom'
import { useQueryClient } from '@tanstack/react-query'
import { Missing, Loading, Feedback } from '@/shared/ui'
import { configured, db } from '@/shared/api'
import { Me, useProfile } from '@/entities/profile'
import Auth, { Onboard } from '@/pages/AuthPage'
const SettingsPage = lazy(() => import('@/pages/SettingsPage'))
const ChatsPage = lazy(() => import('@/pages/ChatsPage'))
const ProfilePage = lazy(() => import('@/pages/ProfilePage'))

const Gate = (props: { id: string }) => {
  const { id } = props

  const profile = useProfile(id)
  const location = useLocation()
  if (!id) return <Navigate replace to="/login" state={{ from: location.pathname }} />
  if (profile.isPending) return <Loading />
  if (profile.isError && !profile.data) return <Feedback retry={profile.refetch} />
  if (!profile.data) return <Onboard />
  return (
    <Me.Provider value={profile.data}>
      <LiveProvider>
        <Suspense fallback={<Loading />}>
          <Outlet />
        </Suspense>
      </LiveProvider>
    </Me.Provider>
  )
}
const Router = () => {
  const [id, setId] = useState<string>()
  const cache = useQueryClient()
  const location = useLocation()
  useEffect(() => {
    if (!configured) return
    const { data } = db.auth.onAuthStateChange((event, session) => {
      if (event === 'SIGNED_OUT') {
        cache.clear()
        useDrafts.setState({ drafts: {} })
      }
      setId(session?.user.id ?? '')
    })
    return () => data.subscription.unsubscribe()
  }, [cache])
  if (!configured)
    return (
      <div className="screen">
        <div className="stack">
          <h1>Настройте подключение к Echo</h1>
          <p>Укажите адрес и публичный ключ Supabase в .env.local по инструкции из README.</p>
        </div>
      </div>
    )
  if (id === undefined) return <Loading />
  const from = location.state?.from
  const home =
    typeof from === 'string' && /^\/(chats|profile|settings)(\/|$)/.test(from) ? from : '/chats'
  const redirect = <Navigate to={home} replace />
  return (
    <Routes>
      <Route path="/" element={redirect} />
      <Route path="/login" element={id ? redirect : <Auth key="login" mode="login" />} />
      <Route path="/register" element={id ? redirect : <Auth key="register" mode="register" />} />
      <Route
        path="/forgot-password"
        element={id ? redirect : <Auth key="forgot" mode="forgot" />}
      />
      <Route
        path="/reset-password"
        element={
          id ? <Auth key="reset" mode="reset" /> : <Navigate replace to="/forgot-password" />
        }
      />
      <Route element={<Gate key={id} id={id} />}>
        <Route path="/chats/:chatId?" element={<ChatsPage />} />
        <Route path="/settings" element={<SettingsPage />} />
        <Route path="/profile/:userId" element={<ProfilePage />} />
      </Route>
      <Route path="*" element={<Missing />} />
    </Routes>
  )
}

export default Router
