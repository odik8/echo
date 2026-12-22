import type { Database } from './database'
import { createClient } from '@supabase/supabase-js'
const url = import.meta.env.VITE_SUPABASE_URL
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY
export const configured = Boolean(url && key && !key.startsWith('sb_secret_'))
export const db = createClient<Database>(
  configured ? url : 'http://127.0.0.1:54321',
  configured ? key : 'unconfigured',
)
export const explain = (error: unknown) => {
  const code = typeof error === 'object' && error && 'code' in error ? String(error.code) : ''
  const messages: Record<string, string> = {
    '23505': 'Этот username уже занят',
    invalid_credentials: 'Неверная почта или пароль',
    email_not_confirmed: 'Сначала подтвердите почту',
    user_already_exists: 'Аккаунт уже существует',
    weak_password: 'Выберите более сложный пароль',
    same_password: 'Новый пароль совпадает со старым',
    over_email_send_rate_limit: 'Слишком много писем. Подождите минуту.',
    over_request_rate_limit: 'Слишком много запросов. Попробуйте позже.',
    otp_expired: 'Ссылка устарела. Запросите новую.',
  }
  return messages[code] ?? 'Не удалось выполнить запрос. Проверьте соединение и попробуйте ещё раз.'
}
