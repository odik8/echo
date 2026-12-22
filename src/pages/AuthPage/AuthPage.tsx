import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { Eye, EyeOff } from 'lucide-react'
import { email, password } from '@/features/auth/validation'
import { db, explain } from '@/shared/api'
import ErrorText from './ErrorText'
import AuthLayout from './AuthLayout'
import styles from './AuthPage.module.scss'

const copy = {
  login: ['С возвращением', 'Войдите, чтобы продолжить общение.', 'Войти'],
  register: ['Создать аккаунт', 'Укажите почту и придумайте пароль.', 'Зарегистрироваться'],
  forgot: ['Забыли пароль?', 'Отправим ссылку для восстановления на почту.', 'Отправить ссылку'],
  reset: ['Новый пароль', 'Введите новый пароль для входа в Echo.', 'Сохранить пароль'],
}
type Mode = keyof typeof copy
const AuthPage = (props: { mode: Mode }) => {
  const { mode } = props

  const navigate = useNavigate()
  const [visible, toggle] = useState(false)
  const [notice, setNotice] = useState('')
  const [title, subtitle, action] = copy[mode]
  const schema = z.object({
    email: mode === 'reset' ? z.string() : email,
    password: mode === 'forgot' ? z.string() : password,
  })
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setError,
  } = useForm({ resolver: zodResolver(schema), defaultValues: { email: '', password: '' } })
  const submit = handleSubmit(async (values) => {
    try {
      if (mode === 'login') {
        const { error } = await db.auth.signInWithPassword(values)
        if (error) throw error
      } else if (mode === 'register') {
        const { data, error } = await db.auth.signUp({
          ...values,
          options: { emailRedirectTo: location.origin + '/chats' },
        })
        if (error) throw error
        if (!data.session) setNotice('Проверьте почту и подтвердите регистрацию.')
      } else if (mode === 'forgot') {
        const { error } = await db.auth.resetPasswordForEmail(values.email, {
          redirectTo: location.origin + '/reset-password',
        })
        if (error) throw error
        setNotice('Если аккаунт существует, ссылка для восстановления придёт на почту.')
      } else {
        const { error } = await db.auth.updateUser({ password: values.password })
        if (error) throw error
        navigate('/chats', { replace: true })
      }
    } catch (error) {
      setError('root', { message: explain(error) })
    }
  })
  return (
    <AuthLayout>
      <header>
        <h1>{title}</h1>
        <p className="muted">{subtitle}</p>
      </header>
      {notice ? (
        <p role="status">{notice}</p>
      ) : (
        <form className="stack" style={{ gap: 20 }} onSubmit={submit} noValidate>
          {mode !== 'reset' && (
            <label className="field">
              Электронная почта
              <input
                type="email"
                placeholder="name@example.com"
                autoComplete="email"
                {...register('email')}
              />
              <ErrorText text={errors.email?.message} />
            </label>
          )}
          {mode !== 'forgot' && (
            <div className="field">
              <label htmlFor="password">Пароль</label>
              <div className={styles.secret}>
                <input
                  id="password"
                  placeholder={mode === 'login' ? 'Введите пароль' : 'Минимум 8 символов'}
                  type={visible ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  {...register('password')}
                />
                <button
                  type="button"
                  className={'icon ' + styles.eye}
                  aria-label={visible ? 'Скрыть пароль' : 'Показать пароль'}
                  onClick={() => toggle(!visible)}
                >
                  {visible ? <EyeOff size={19} /> : <Eye size={19} />}
                </button>
              </div>
              <ErrorText text={errors.password?.message} />
            </div>
          )}
          {mode === 'login' && (
            <Link className={styles.forgot} to="/forgot-password">
              Забыли пароль?
            </Link>
          )}
          <ErrorText text={errors.root?.message} />
          <button className="primary" type="submit" disabled={isSubmitting}>
            {isSubmitting ? 'Подождите…' : action}
          </button>
        </form>
      )}
      <footer className="muted">
        {mode === 'login' ? (
          <>
            Нет аккаунта? <Link to="/register">Зарегистрироваться</Link>
          </>
        ) : (
          <Link to="/login">Вернуться ко входу</Link>
        )}
      </footer>
    </AuthLayout>
  )
}

export default AuthPage
