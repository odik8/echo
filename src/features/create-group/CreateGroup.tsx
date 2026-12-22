import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { X } from 'lucide-react'
import { usePeople } from '@/entities/chat'
import { Avatar } from '@/entities/profile'
import type { Profile } from '@/entities/types'
import { db } from '@/shared/api'
import { Feedback } from '@/shared/ui'
import useDebounce from '@/shared/hooks/useDebounce'
import styles from './CreateGroup.module.scss'

const CreateGroup = (props: { onClose: () => void }) => {
  const { onClose } = props
  const [title, setTitle] = useState('')
  const [search, setSearch] = useState('')
  const [members, setMembers] = useState<Profile[]>([])
  const people = usePeople(useDebounce(search.trim().replace(/^@/, '')))
  const cache = useQueryClient()
  const navigate = useNavigate()
  const create = useMutation({
    mutationFn: async () => {
      const { data, error } = await db.rpc('create_group', {
        group_name: title.trim(),
        participants: members.map((member) => member.id),
      })
      if (error) throw error
      return data
    },
    onSuccess: async (id) => {
      await cache.invalidateQueries({ queryKey: ['dialogs'] })
      onClose()
      navigate('/chats/' + id)
    },
  })
  const available = people.data?.filter(
    (person) => !members.some((member) => member.id === person.id),
  )

  return (
    <section className={styles.group}>
      <header>
        <h1>Новая группа</h1>
        <button className="icon" aria-label="Закрыть" onClick={onClose}>
          <X />
        </button>
      </header>
      <label className="field">
        Название группы
        <input value={title} maxLength={60} onChange={(event) => setTitle(event.target.value)} />
      </label>
      <label className="field">
        Участники · {members.length} из 49
        <input
          placeholder="Имя или @username"
          value={search}
          maxLength={60}
          onChange={(event) => setSearch(event.target.value)}
        />
      </label>
      <div className={styles.members}>
        {members.map((member) => (
          <button
            key={member.id}
            onClick={() => setMembers(members.filter((item) => item.id !== member.id))}
          >
            @{member.username} <X size={14} />
          </button>
        ))}
      </div>
      <div className={styles.results}>
        {search.trim() && people.isPending && <p role="status">Поиск…</p>}
        {people.isError && <Feedback retry={people.refetch} />}
        {available?.map((person) => (
          <button
            className="row"
            key={person.id}
            disabled={members.length >= 49}
            onClick={() => {
              setMembers([...members, person])
              setSearch('')
            }}
          >
            <Avatar profile={person} size={34} />
            <span className="cut">
              {person.display_name} @{person.username}
            </span>
          </button>
        ))}
        {available?.length === 0 && <p>Никого не найдено</p>}
      </div>
      {members.length < 2 && <small>Выберите хотя бы двух собеседников</small>}
      {create.isError && <p className="error">Не удалось создать группу. Повторите попытку.</p>}
      <button
        className="primary"
        disabled={!title.trim() || members.length < 2 || create.isPending}
        onClick={() => create.mutate()}
      >
        Создать группу
      </button>
    </section>
  )
}

export default CreateGroup
