import { test, expect } from 'vitest'
import { dateLabel, time } from './dates'
test('дни и время в локальной зоне, включая смену года', () => {
  const now = new Date('2026-01-01T10:00:00')
  expect(dateLabel('2025-12-31T23:59:00', now)).toBe('Вчера')
  expect(dateLabel('2026-01-01T00:01:00', now)).toBe('Сегодня')
  expect(dateLabel('2025-04-04T11:00:00', now)).toBe('4 апреля 2025')
  expect(time('2025-04-04T11:07:00')).toBe('11:07')
})
