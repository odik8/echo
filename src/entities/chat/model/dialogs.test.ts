import { test, expect } from 'vitest'
import { matchPeer } from './dialogs'
test('поиск в списке по имени и username не зависит от регистра', () => {
  const peer = { display_name: 'София', username: 'sophie' }
  expect(matchPeer(peer, 'СОФ')).toBe(true)
  expect(matchPeer(peer, 'PH')).toBe(true)
  expect(matchPeer(peer, 'анна')).toBe(false)
})
