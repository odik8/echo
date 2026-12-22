import { expect, test, type Page } from '@playwright/test'
import { createClient } from '@supabase/supabase-js'
import { loadEnv } from 'vite'

const env = loadEnv('test', process.cwd(), 'VITE_')
const account = async (page: Page, name: string) => {
  const username = 'u' + crypto.randomUUID().slice(0, 8)
  const email = username + '@example.com'
  const password = crypto.randomUUID()
  await page.goto('/register')
  await page.getByLabel('Электронная почта').fill(email)
  await page.getByLabel('Пароль', { exact: true }).fill(password)
  await page.getByRole('button', { name: 'Зарегистрироваться' }).click()
  await page.getByLabel('Имя', { exact: true }).fill(name)
  await page.getByLabel('Username', { exact: true }).fill(username)
  await page.getByRole('button', { name: 'Продолжить' }).click()
  await expect(page.getByRole('heading', { name: 'Чаты', exact: true })).toBeVisible()
  return { username, email, password }
}
const open = async (page: Page, username: string) => {
  await page.getByLabel('Поиск', { exact: true }).fill(username)
  await page.getByRole('button', { name: new RegExp(username) }).click()
  await expect(page.getByRole('textbox', { name: 'Сообщение' })).toBeVisible()
}
const input = (page: Page) => page.getByRole('textbox', { name: 'Сообщение' })
const log = (page: Page) => page.getByRole('log')

test('отдельные сессии, Realtime, права, сохранение, редактирование и удаление', async ({
  browser,
  page,
}) => {
  const second = await browser.newPage()
  const third = await browser.newPage()
  const [a, b, c] = await Promise.all([
    account(page, 'Анна'),
    account(second, 'Борис'),
    account(third, 'Вера'),
  ])
  await open(page, b.username)
  const url = page.url()
  const chatId = url.split('/').at(-1)
  await expect(second.getByRole('link', { name: /Анна/ })).toBeVisible()
  await second.getByRole('link', { name: /Анна/ }).click()
  await expect(second).toHaveURL(url)
  await expect(input(second)).toBeVisible()
  await expect(async () => {
    await input(page).fill('')
    await input(page).fill('Привет, Борис!')
    await expect(second.getByText('Печатает…')).toBeVisible({ timeout: 800 })
  }).toPass({ timeout: 8000 })
  await input(page).press('Enter')
  await expect(log(second)).toContainText('Привет, Борис!')
  await expect(log(page).getByLabel('Прочитано')).toBeVisible()
  const messageId = await log(page).locator('[data-message]').first().getAttribute('data-message')
  await third.goto(url)
  await expect(third.getByText('Чат недоступен')).toBeVisible()
  const client = createClient(env.VITE_SUPABASE_URL!, env.VITE_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false },
  })
  const login = await client.auth.signInWithPassword({ email: c.email, password: c.password })
  expect(login.error).toBeNull()
  expect((await client.from('messages').select('*').eq('chat_id', chatId)).data).toEqual([])
  expect(
    (
      await client
        .from('messages')
        .insert({ chat_id: chatId, client_id: crypto.randomUUID(), content: 'нет' })
    ).error,
  ).toBeTruthy()
  expect((await client.rpc('change_message', { target: messageId, body: null })).error).toBeTruthy()
  await page.reload()
  await expect(log(page)).toContainText('Привет, Борис!')
  await log(page).getByRole('button', { name: 'Действия с сообщением' }).click()
  await page.getByRole('button', { name: 'Изменить' }).click()
  await input(page).fill('Новый текст')
  await input(page).press('Enter')
  await expect(log(second)).toContainText('Новый текст')
  await log(second).getByRole('button', { name: 'Действия с сообщением' }).click()
  await second.getByRole('button', { name: 'Ответить' }).click()
  await input(second).fill('Привет, Анна!')
  await input(second).press('Enter')
  await expect(log(page).locator('blockquote')).toHaveText('Новый текст')
  await log(page).getByRole('button', { name: 'Действия с сообщением' }).first().click()
  page.once('dialog', (dialog) => dialog.accept())
  await page.getByRole('button', { name: 'Удалить' }).click()
  await expect(log(second).locator('em')).toHaveText('Сообщение удалено')
  await expect(log(second).locator('blockquote')).toHaveText('Сообщение удалено')
  await page.context().setOffline(true)
  await expect(page.getByText(/Нет связи/)).toBeVisible()
  await input(second).fill('Сообщение после обрыва')
  await input(second).press('Enter')
  await expect(log(second).getByLabel('Отправлено', { exact: true })).toBeVisible()
  await page.context().setOffline(false)
  await expect(log(page).getByText('Сообщение после обрыва')).toHaveCount(1)
  await page.goto('/settings')
  await page.getByRole('button', { name: 'Выйти' }).click()
  await page.goto(url)
  await expect(page).toHaveURL(/login/)
  await page.getByLabel('Электронная почта').fill(a.email)
  await page.getByLabel('Пароль', { exact: true }).fill(a.password)
  await page.getByRole('button', { name: 'Войти' }).click()
  await expect(page).toHaveURL(url)
  await second.close()
  await third.close()
})

test('320 px, ошибка сети, история и сохранение настроек', async ({ page, browser }) => {
  const peer = await browser.newPage()
  const [user, other] = await Promise.all([
    account(page, 'Лиза'),
    account(peer, 'Александр Семёнов'),
  ])
  await open(page, other.username)
  const chatId = page.url().split('/').at(-1)
  const client = createClient(env.VITE_SUPABASE_URL!, env.VITE_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false },
  })
  const login = await client.auth.signInWithPassword({ email: user.email, password: user.password })
  expect(login.error).toBeNull()

  const rows = Array.from({ length: 42 }, (_, index) => ({
    chat_id: chatId,
    client_id: crypto.randomUUID(),
    content: 'История №' + (index + 1),
  }))
  expect((await client.from('messages').insert(rows)).error).toBeNull()
  await page.reload()
  await expect(log(page).getByText('История №42', { exact: true })).toBeVisible()
  await expect(log(page).locator('[data-message]')).toHaveCount(30)
  await log(page).evaluate((box) => {
    box.scrollTop = 0
  })
  await expect(log(page).locator('[data-message]')).toHaveCount(42)
  await expect(page.getByLabel('К новым сообщениям')).toBeVisible()
  await page.getByLabel('К новым сообщениям').click()

  await page.route('**/rest/v1/messages*', (route) =>
    route.request().method() === 'POST'
      ? route.fulfill({ status: 503, body: 'offline' })
      : route.continue(),
  )
  await input(page).fill('Проверка повтора')
  await input(page).press('Enter')
  await expect(log(page).getByText(/Не отправлено/)).toBeVisible()
  await page.unroute('**/rest/v1/messages*')
  await log(page)
    .getByText(/Не отправлено/)
    .click()
  await expect(log(page).getByText(/Не отправлено/)).toHaveCount(0)
  await expect(log(page).getByText('Проверка повтора', { exact: true })).toHaveCount(1)
  await page.setViewportSize({ width: 320, height: 640 })
  await expect(input(page)).toBeInViewport()
  await expect(page.getByLabel('Список чатов')).toBeHidden()
  await input(page).fill('Черновик')
  await page.getByLabel('Назад', { exact: true }).click()
  await page.getByRole('link', { name: /Александр Семёнов/ }).click()
  await expect(input(page)).toHaveValue('Черновик')
  await page.getByLabel('Назад', { exact: true }).click()
  await page.getByRole('link', { name: 'Настройки' }).click()
  await page.getByLabel('Тема').selectOption('dark')
  await page.getByRole('checkbox').uncheck()
  await page.getByLabel('О себе').fill('Описание профиля')
  const image = await page.screenshot()
  await page
    .getByLabel('Аватар')
    .setInputFiles({ name: 'avatar.png', mimeType: 'image/png', buffer: image })
  await page.getByRole('button', { name: 'Сохранить' }).click()
  await expect(page.getByText('Изменения сохранены')).toBeVisible()
  await page.reload()
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark')
  await expect(page.getByRole('checkbox')).not.toBeChecked()
  await expect(page.getByLabel('О себе')).toHaveValue('Описание профиля')
  await page.getByLabel('Удалить фото').click()
  await page.getByRole('button', { name: 'Сохранить' }).click()
  await expect(page.getByText('Изменения сохранены')).toBeVisible()
  await peer.close()
})

test('группа, поиск по истории и персональное закрепление', async ({ page, browser }) => {
  const second = await browser.newPage()
  const third = await browser.newPage()
  const [, b, c] = await Promise.all([
    account(page, 'Автор'),
    account(second, 'Соня'),
    account(third, 'Миша'),
  ])

  await page.getByRole('button', { name: 'Новый чат' }).click()
  await page.getByText('Создать группу').click()
  await page.getByLabel('Название группы').fill('Команда Echo')
  for (const user of [b, c]) {
    await page.getByPlaceholder('Имя или @username').fill(user.username)
    await page.getByRole('button', { name: new RegExp(user.username) }).click()
  }
  await page.getByRole('button', { name: 'Создать группу' }).click()
  await input(page).fill('Планы на пятницу')
  await input(page).press('Enter')
  await second.getByRole('link', { name: /Команда Echo/ }).click()
  await expect(log(second)).toContainText('Планы на пятницу')
  await second.getByRole('button', { name: 'Информация о группе' }).click()
  await second.getByRole('button', { name: 'Закрепить чат' }).click()
  await expect(second.getByRole('button', { name: 'Открепить чат' })).toBeVisible()
  await second.getByLabel('Поиск по истории').fill('пятницу')
  await expect(second.getByRole('dialog')).toContainText('Планы на пятницу')
  await third.getByRole('link', { name: /Команда Echo/ }).click()
  await third.getByRole('button', { name: 'Информация о группе' }).click()
  await expect(third.getByRole('button', { name: 'Закрепить чат' })).toBeVisible()
  await second.close()
  await third.close()
})

test('вложения, реакции, запись и воспроизведение голосового сообщения', async ({
  page,
  browser,
}) => {
  const second = await browser.newPage()
  const third = await browser.newPage()
  const [a, b, c] = await Promise.all([
    account(page, 'Антон'),
    account(second, 'Яна'),
    account(third, 'Юрий'),
  ])
  await open(page, b.username)
  await second.getByRole('link', { name: /Антон/ }).click()
  const image = await page.screenshot()
  await page
    .getByLabel('Вложение', { exact: true })
    .setInputFiles({ name: 'фото.png', mimeType: 'image/png', buffer: image })
  await page.route('**/rest/v1/messages*', (route) =>
    route.request().method() === 'POST'
      ? route.fulfill({ status: 503, body: 'offline' })
      : route.continue(),
  )
  await page.getByRole('button', { name: 'Отправить', exact: true }).click()
  await expect(log(page).getByText(/Не отправлено/)).toBeVisible()
  await page.unroute('**/rest/v1/messages*')
  await log(page)
    .getByText(/Не отправлено/)
    .click()
  await expect(log(second).getByAltText('Изображение')).toBeVisible()
  await log(second).getByRole('button', { name: 'Действия с сообщением' }).click()
  await second.getByRole('button', { name: 'Реакция 👍' }).click()
  await expect(log(page).getByRole('button', { name: '👍 1' })).toBeVisible()

  const asUser = async (user: typeof a) => {
    const db = createClient(env.VITE_SUPABASE_URL!, env.VITE_SUPABASE_PUBLISHABLE_KEY!, {
      auth: { persistSession: false },
    })
    const { error } = await db.auth.signInWithPassword({
      email: user.email,
      password: user.password,
    })
    expect(error).toBeNull()
    return db
  }
  const member = await asUser(a)
  const guest = await asUser(c)
  const { data } = await member.from('messages').select('attachment,id').single()
  expect(data?.attachment).toBeTruthy()
  const forbidden = await guest.storage.from('attachments').download(data!.attachment)
  expect(forbidden.error).toBeTruthy()
  expect(
    (await guest.rpc('react_to_message', { target: data!.id, emoji: '👍' })).error,
  ).toBeTruthy()
  await page.getByRole('button', { name: 'Записать голосовое сообщение' }).click()
  await expect(page.getByRole('button', { name: 'Остановить запись' })).toBeVisible()
  await page.waitForTimeout(700)
  await page.getByRole('button', { name: 'Остановить запись' }).click()
  await page.getByRole('button', { name: 'Отправить', exact: true }).click()
  const audio = log(second).locator('audio')
  await expect(audio).toBeVisible()
  await audio.evaluate(async (element: HTMLAudioElement) => {
    element.muted = true
    await element.play()
  })
  await expect
    .poll(() => audio.evaluate((element: HTMLAudioElement) => element.currentTime))
    .toBeGreaterThan(0)
  await second.close()
  await third.close()
})

test('восстановление пароля через локальную почту', async ({ page, request }) => {
  const user = await account(page, 'Олег')
  await page.goto('/settings')
  await page.getByRole('button', { name: 'Выйти' }).click()
  await page.getByText('Забыли пароль?').click()
  await expect(page.getByRole('heading', { name: 'Забыли пароль?' })).toBeVisible()
  await page.getByLabel('Электронная почта').fill(user.email)
  await page.getByRole('button', { name: 'Отправить ссылку' }).click()
  await expect(page.getByRole('status')).toContainText('ссылка')
  const mail = 'http://127.0.0.1:54324/api/v1'
  let id = ''
  await expect
    .poll(async () => {
      const response = await request.get(mail + '/search', {
        params: { query: 'to:' + user.email },
      })
      const inbox = await response.json()
      id = inbox.messages?.[0]?.ID
      return Boolean(id)
    })
    .toBe(true)
  const message = await (await request.get(mail + '/message/' + id)).json()
  const href = String(message.HTML)
    .match(/href="([^"]+)"/)?.[1]
    ?.replaceAll('&amp;', '&')
  if (!href || new URL(href).origin !== 'http://127.0.0.1:54321')
    throw Error('Unexpected local email')
  await page.goto(href)
  await expect(page.getByRole('heading', { name: 'Новый пароль' })).toBeVisible()
  const newPassword = crypto.randomUUID()
  await page.getByLabel('Пароль', { exact: true }).fill(newPassword)
  await page.getByRole('button', { name: 'Сохранить пароль' }).click()
  await expect(page).toHaveURL(/\/chats$/)
  const db = createClient(env.VITE_SUPABASE_URL!, env.VITE_SUPABASE_PUBLISHABLE_KEY!, {
    auth: { persistSession: false },
  })
  const { error } = await db.auth.signInWithPassword({ email: user.email, password: newPassword })
  expect(error).toBeNull()
})
