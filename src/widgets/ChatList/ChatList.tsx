import { useState } from 'react'
import { Link } from 'react-router-dom'
import { Search, SquarePen, X, MessagesSquare, Settings2 } from 'lucide-react'
import { matchPeer, useDialogs, useOpenDialog, usePeople } from '@/entities/chat'
import { Feedback } from '@/shared/ui'
import CreateGroup from '@/features/create-group'
import useDebounce from '@/shared/hooks/useDebounce'
import ChatCard from './ChatCard'
import Person from './Person'
import styles from './ChatList.module.scss'

const Skeleton = () => {
  return (
    <div role="status" aria-label="Загрузка чатов">
      {[1, 2, 3, 4, 5].map((i) => (
        <div key={i} className={styles.skeleton} />
      ))}
    </div>
  )
}
const ChatList = () => {
  const [search, setSearch] = useState('')
  const [creating, setCreating] = useState(false)
  const term = search.trim().replace(/^@/, '').toLowerCase()
  const [group, setGroup] = useState(false)
  const debounced = useDebounce(term)
  const chats = useDialogs()
  const people = usePeople(debounced)
  const open = useOpenDialog()
  const matches =
    chats.data?.filter((d) =>
      d.title ? d.title.toLowerCase().includes(term) : matchPeer(d.participants[0], term),
    ) ?? []
  const others =
    people.data?.filter(
      (p) => creating || !matches.some((d) => !d.title && d.participants[0].id === p.id),
    ) ?? []
  const reset = () => {
    setSearch('')
    setCreating(false)
    setGroup(false)
    open.reset()
  }
  const start = () => {
    setCreating(true)
    setSearch('')
  }
  if (group) return <CreateGroup onClose={reset} />

  return (
    <section className={styles.list} aria-label="Список чатов">
      <header>
        <h1>{creating ? 'Новый чат' : 'Чаты'}</h1>
        <div className="row">
          <Link to="/settings" aria-label="Настройки" className={'icon ' + styles.mobile}>
            <Settings2 size={21} />
          </Link>
          <button
            className="icon"
            aria-label={creating ? 'Закрыть' : 'Новый чат'}
            onClick={creating ? reset : start}
          >
            {creating ? <X /> : <SquarePen size={21} />}
          </button>
        </div>
      </header>
      <label className={styles.search}>
        <Search size={18} />
        <input
          key={String(creating)}
          autoFocus={creating}
          aria-label="Поиск"
          maxLength={60}
          placeholder={creating ? 'Имя или @username' : 'Поиск чатов и людей'}
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
        {search && (
          <button aria-label="Очистить" onClick={() => setSearch('')}>
            <X size={17} />
          </button>
        )}
      </label>
      <div className={styles.scroll}>
        {creating && !term && (
          <button className={styles.create} onClick={() => setGroup(true)}>
            Создать группу
          </button>
        )}
        {!creating &&
          (chats.isPending ? (
            <Skeleton />
          ) : chats.isError ? (
            <Feedback retry={chats.refetch} />
          ) : (
            matches.map((d) => (
              <div key={d.id} onClick={reset}>
                <ChatCard dialog={d} />
              </div>
            ))
          ))}
        {!term &&
          (creating ? (
            <p className={styles.blank}>Введите имя или username собеседника</p>
          ) : chats.isSuccess && !matches.length ? (
            <div className={styles.blank}>
              <MessagesSquare size={34} />
              <h3>Здесь появятся чаты</h3>
              <button className="primary" onClick={start}>
                Начать общение
              </button>
            </div>
          ) : null)}
        {term && (
          <>
            {(creating || !!others.length) && <h3 className={styles.heading}>Пользователи</h3>}
            {people.isPending ? (
              <Skeleton />
            ) : people.isError ? (
              <Feedback retry={people.refetch} />
            ) : others.length ? (
              others.map((p) => (
                <Person
                  key={p.id}
                  profile={p}
                  disabled={open.isPending}
                  onOpen={() => open.mutate(p.id, { onSuccess: reset })}
                />
              ))
            ) : (
              (creating || !matches.length) && <p className={styles.blank}>Ничего не найдено</p>
            )}
          </>
        )}
        {open.isError && (
          <Feedback message="Не удалось открыть чат" retry={() => open.mutate(open.variables)} />
        )}
      </div>
    </section>
  )
}

export default ChatList
