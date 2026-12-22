import { z } from 'zod'
export const email = z.string().trim().email('Введите корректную почту').max(254)
export const password = z.string().min(8, 'Минимум 8 символов').max(128, 'Максимум 128 символов')
export const basic = z.object({
  display_name: z.string().trim().min(1, 'Введите имя').max(60, 'Максимум 60 символов'),
})
export const onboarding = basic.extend({
  username: z
    .string()
    .trim()
    .toLowerCase()
    .regex(/^[a-z0-9_]{3,30}$/, 'От 3 до 30 символов · латиница, цифры и _'),
})
export const editProfile = basic.extend({
  bio: z.string().trim().max(300, 'Максимум 300 символов'),
})
