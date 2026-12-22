import { expect, test } from 'vitest'
import { validateFile } from './media'

test('вложения проверяются по MIME и размеру', () => {
  expect(validateFile(new File(['ok'], 'a.txt', { type: 'text/plain' }))).toBeUndefined()
  expect(validateFile(new File(['bad'], 'a.jpg', { type: 'text/html' }))).toBeTruthy()
  expect(validateFile(new File([], 'empty.pdf', { type: 'application/pdf' }))).toBeTruthy()
  const large = new File([new Uint8Array(5 * 1024 * 1024 + 1)], 'image.png', { type: 'image/png' })
  expect(validateFile(large)).toContain('5 МБ')
})
