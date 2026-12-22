import { render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { test, expect } from 'vitest'
import { Missing } from './ui'
test('404 предлагает вернуться к чатам', () => {
  render(
    <MemoryRouter>
      <Missing />
    </MemoryRouter>,
  )
  expect(screen.getByRole('link')).toHaveAttribute('href', '/chats')
})
