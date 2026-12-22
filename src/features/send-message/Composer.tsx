import { useLayoutEffect, useRef, useState } from 'react'
import { formats, validateFile } from '@/entities/message'
import VoiceRecorder from './VoiceRecorder'
import { Paperclip, SendHorizontal, Check, Reply, Pencil, X } from 'lucide-react'
import type { Message } from '@/entities/types'
import { useDrafts } from '@/shared/model/preferences'
import styles from './Composer.module.scss'

export type Action = { type: 'edit' | 'reply'; message: Message }
interface Props {
  chatId: string
  action: Action | null
  onCancel: () => void
  onSubmit: (text: string, file?: File) => void
  onTyping: (active: boolean) => void
  isSaving: boolean
}

const Composer = (props: Props) => {
  const { chatId, action, onCancel, onSubmit, onTyping, isSaving } = props
  const draft = useDrafts((state) => state.drafts[chatId] ?? '')
  const setDraft = useDrafts((state) => state.setDraft)
  const [editText, setEditText] = useState(action?.message.content ?? '')
  const input = useRef<HTMLTextAreaElement>(null)
  const isEditing = action?.type === 'edit'
  const text = isEditing ? editText : draft
  const picker = useRef<HTMLInputElement>(null)
  const [file, setFile] = useState<File>()
  const [error, setError] = useState('')
  const [recording, setRecording] = useState(false)
  const canSubmit = (!!text.trim() || !!file) && !isSaving && !recording

  const selectFile = (selected: File) => {
    const error = validateFile(selected)
    setError(error ?? '')
    setFile(error ? undefined : selected)
  }

  useLayoutEffect(() => {
    const field = input.current
    if (!field) return
    field.style.height = 'auto'
    field.style.height = field.scrollHeight + 'px'
  }, [text])
  useLayoutEffect(() => {
    if (action) input.current?.focus()
  }, [action])

  const submit = () => {
    if (!canSubmit) return
    onSubmit(text.trim() || file?.name || '', file)
    setFile(undefined)
    setError('')
    if (!isEditing) setDraft(chatId, '')
    onTyping(false)
    input.current?.focus()
  }

  return (
    <form
      className={styles.form}
      onSubmit={(event) => {
        event.preventDefault()
        submit()
      }}
    >
      {action && (
        <div className={styles.context}>
          {isEditing ? <Pencil size={17} /> : <Reply size={18} />}
          <div className="cut">
            <strong>{isEditing ? 'Редактирование' : 'Ответ на сообщение'}</strong>
            <p className="cut">{action.message.content}</p>
          </div>
          <button type="button" className="icon" aria-label="Отменить" onClick={onCancel}>
            <X size={18} />
          </button>
        </div>
      )}
      {error && (
        <p role="alert" className="error">
          {error}
        </p>
      )}
      {recording && <p role="status">Запись до 2 минут · Нажмите квадрат для остановки</p>}
      {file && (
        <div className={styles.context}>
          <span className="cut">{file.name}</span>
          <button
            className="icon"
            type="button"
            aria-label="Убрать вложение"
            onClick={() => setFile(undefined)}
          >
            <X size={18} />
          </button>
        </div>
      )}
      <div className={styles.field}>
        {!isEditing && (
          <>
            <input
              hidden
              aria-label="Вложение"
              ref={picker}
              type="file"
              accept={Object.keys(formats).join(',')}
              onChange={(event) => {
                const selected = event.target.files?.[0]
                if (selected) selectFile(selected)
                event.target.value = ''
              }}
            />
            <button
              className="icon"
              type="button"
              aria-label="Прикрепить файл"
              disabled={recording}
              onClick={() => picker.current?.click()}
            >
              <Paperclip size={19} />
            </button>
          </>
        )}
        <textarea
          ref={input}
          rows={1}
          aria-label="Сообщение"
          maxLength={4000}
          placeholder={file ? 'Подпись…' : 'Сообщение…'}
          value={text}
          onChange={(event) => {
            const value = event.target.value
            if (isEditing) setEditText(value)
            else setDraft(chatId, value)
            onTyping(!!value.trim())
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') onCancel()
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault()
              submit()
            }
          }}
        />
        {!isEditing && !file && (
          <VoiceRecorder onFile={selectFile} onError={setError} onState={setRecording} />
        )}
        <button
          className="primary"
          type="submit"
          disabled={!canSubmit}
          aria-label={isEditing ? 'Сохранить изменения' : 'Отправить'}
        >
          {isEditing ? <Check /> : <SendHorizontal size={20} />}
        </button>
      </div>
    </form>
  )
}
export default Composer
