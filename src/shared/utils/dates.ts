const day = new Intl.DateTimeFormat('ru-RU', { day: 'numeric', month: 'long' })
const clock = new Intl.DateTimeFormat('ru-RU', { hour: '2-digit', minute: '2-digit' })
export const time = (iso: string) => {
  return clock.format(new Date(iso))
}
export const dateLabel = (iso: string, now = new Date()) => {
  const d = new Date(iso)
  const yesterday = new Date(now)
  yesterday.setDate(now.getDate() - 1)
  if (d.toDateString() === now.toDateString()) return 'Сегодня'
  if (d.toDateString() === yesterday.toDateString()) return 'Вчера'
  return day.format(d) + (d.getFullYear() !== now.getFullYear() ? ' ' + d.getFullYear() : '')
}
export const shortDate = (iso: string) => {
  const label = dateLabel(iso)
  return label === 'Сегодня'
    ? time(iso)
    : label === 'Вчера'
      ? label
      : new Date(iso).toLocaleDateString('ru-RU', { day: '2-digit', month: '2-digit' })
}
export const presence = (iso: string, online: boolean) => {
  return online ? 'В сети' : 'Был(а) ' + dateLabel(iso).toLowerCase() + ' в ' + time(iso)
}
