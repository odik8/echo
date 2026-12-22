import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { db, explain } from '@/shared/api'
import { onboarding } from '@/features/auth/validation'
import AuthLayout from './AuthLayout'
import ErrorText from './ErrorText'

const Onboard = () => {
  const cache = useQueryClient()
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
    setError,
  } = useForm({ resolver: zodResolver(onboarding) })
  const submit = handleSubmit(async (values) => {
    const { error, data } = await db.from('profiles').insert(values).select().single()
    if (error) setError('root', { message: explain(error) })
    else cache.setQueryData(['profile', data.id], data)
  })
  return (
    <AuthLayout>
      <h1>Ваш профиль</h1>
      <form className="stack" onSubmit={submit}>
        <label className="field">
          Имя
          <input autoComplete="name" {...register('display_name')} />
          <ErrorText text={errors.display_name?.message} />
        </label>
        <label className="field">
          Username
          <input
            placeholder="your_name"
            autoCapitalize="none"
            autoComplete="username"
            {...register('username')}
          />
          <ErrorText text={errors.username?.message} />
        </label>
        <ErrorText text={errors.root?.message} />
        <button type="submit" disabled={isSubmitting} className="primary">
          Продолжить
        </button>
      </form>
      <button onClick={() => void db.auth.signOut({ scope: 'local' })}>Выйти</button>
    </AuthLayout>
  )
}

export default Onboard
