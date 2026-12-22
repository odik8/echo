import { useRef, useState } from 'react'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { useQueryClient } from '@tanstack/react-query'
import { Camera, Trash2 } from 'lucide-react'
import { Avatar, useMe } from '@/entities/profile'
import { explain } from '@/shared/api'
import { editProfile } from '../auth/validation'
import { saveProfile } from './avatar'

const EditProfileForm = () => {
  const me = useMe()
  const cache = useQueryClient()
  const input = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File | null>()
  const [notice, setNotice] = useState('')
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors, isSubmitting, isDirty },
    setError,
  } = useForm({
    resolver: zodResolver(editProfile),
    defaultValues: { display_name: me.display_name, bio: me.bio },
  })

  const onSubmit = handleSubmit(async (values) => {
    try {
      const profile = await saveProfile(me, values, file)
      cache.setQueryData(['profile', me.id], profile)
      setFile(undefined)
      setNotice('Изменения сохранены')
      reset(values)
    } catch (error) {
      const message =
        error instanceof Error && error.message.startsWith('Выберите')
          ? error.message
          : explain(error)
      setError('root', { message })
    }
  })

  return (
    <form className="stack" onSubmit={onSubmit}>
      <div className="row">
        <Avatar profile={me} size={66} />
        <div className="stack">
          <strong className="cut">@{me.username}</strong>
          <div className="row">
            <input
              hidden
              ref={input}
              type="file"
              accept="image/png,image/jpeg,image/webp"
              aria-label="Аватар"
              onChange={(event) => {
                const selected = event.target.files?.[0]
                if (selected) setFile(selected)
                event.target.value = ''
              }}
            />
            <button className="row" type="button" onClick={() => input.current?.click()}>
              <Camera size={17} />
              Загрузить фото
            </button>
            {(me.avatar_url || file) && (
              <button
                type="button"
                className="icon"
                aria-label="Удалить фото"
                onClick={() => setFile(me.avatar_url ? null : undefined)}
              >
                <Trash2 size={17} />
              </button>
            )}
          </div>
        </div>
      </div>
      {file !== undefined && (
        <p className="muted">{file?.name ?? 'После сохранения фото будет удалено'}</p>
      )}
      <label className="field">
        Имя
        <input {...register('display_name')} />
        <span className="error">{errors.display_name?.message}</span>
      </label>
      <label className="field">
        О себе
        <textarea rows={3} maxLength={300} {...register('bio')} />
        <span className="error">{errors.bio?.message}</span>
      </label>
      {errors.root && (
        <p role="alert" className="error">
          {errors.root.message}
        </p>
      )}
      <button
        type="submit"
        className="primary"
        disabled={isSubmitting || (!isDirty && file === undefined)}
      >
        Сохранить
      </button>
      {notice && !isDirty && file === undefined && <p role="status">{notice}</p>}
    </form>
  )
}
export default EditProfileForm
