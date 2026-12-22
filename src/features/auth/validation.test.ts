import { test, expect } from 'vitest'
import { email, password, onboarding, editProfile } from './validation'
test('валидация входа', () => {
  expect(email.safeParse('test@').success).toBe(false)
  expect(password.safeParse('short').success).toBe(false)
  expect(email.parse(' user@example.org ')).toBe('user@example.org')
})
test('нормализация username и ограничения профиля', () => {
  expect(onboarding.parse({ display_name: ' Ира ', username: 'Ira_93' })).toEqual({
    display_name: 'Ира',
    username: 'ira_93',
  })
  expect(onboarding.safeParse({ display_name: ' ', username: 'a@b' }).success).toBe(false)
  expect(editProfile.safeParse({ display_name: 'Ира', bio: 'а'.repeat(301) }).success).toBe(false)
})
