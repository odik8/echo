import { useState } from 'react'
import { useInfiniteQuery } from '@tanstack/react-query'
import { db } from '@/shared/api'
import useDebounce from '@/shared/hooks/useDebounce'
import { dateLabel, time } from '@/shared/utils/dates'
import { Feedback } from '@/shared/ui'
import type { Dialog } from '@/entities/types'
import styles from './SearchHistory.module.scss'

const SearchHistory = (props: { dialog: Dialog }) => {
  const { dialog } = props
  const [search, setSearch] = useState('')
  const term = useDebounce(search.trim())
  const results = useInfiniteQuery({
    queryKey: ['matches', dialog.id, term],
    enabled: !!term,
    initialPageParam: 0,
    queryFn: async ({ pageParam, signal }) => {
      const escaped = term.replace(/[\\%_]/g, '\\$&')
      const { data, error } = await db
        .from('messages')
        .select('id,content,sender_id,created_at')
        .eq('chat_id', dialog.id)
        .is('deleted_at', null)
        .ilike('content', '%' + escaped + '%')
        .order('created_at', { ascending: false })
        .order('id', { ascending: false })
        .range(pageParam, pageParam + 19)
        .abortSignal(signal)
      if (error) throw error
      return data
    },
    getNextPageParam: (page, pages) => (page.length === 20 ? pages.length * 20 : undefined),
  })

  return (
    <div className={styles.search}>
      <label className="field">
        Поиск по истории
        <input
          type="search"
          value={search}
          maxLength={100}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Текст сообщения"
        />
      </label>
      {search.trim() && results.isPending && <p role="status">Поиск…</p>}
      {results.isError && <Feedback retry={results.refetch} />}
      {results.data?.pages[0]?.length === 0 && <p>Ничего не найдено</p>}
      {results.data?.pages.flat().map((message) => (
        <article key={message.id}>
          <small>
            {dialog.participants.find((p) => p.id === message.sender_id)?.display_name ?? 'Вы'} ·{' '}
            {dateLabel(message.created_at)}, {time(message.created_at)}
          </small>
          <p>{message.content}</p>
        </article>
      ))}
      {results.hasNextPage && (
        <button
          className="secondary"
          disabled={results.isFetching}
          onClick={() => results.fetchNextPage()}
        >
          Ещё результаты
        </button>
      )}
    </div>
  )
}

export default SearchHistory
