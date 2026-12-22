import { useEffect, useState, useRef } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Download } from 'lucide-react'
import { db } from '@/shared/api'
import styles from './MessageItem.module.scss'

const Attachment = (props: { path: string }) => {
  const { path } = props
  const [url, setUrl] = useState('')
  const marker = useRef<HTMLSpanElement>(null)
  const [visible, setVisible] = useState(false)

  useEffect(() => {
    const target = marker.current
    if (!target) return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setVisible(true)
          observer.disconnect()
        }
      },
      { rootMargin: '350px' },
    )
    observer.observe(target)
    return () => observer.disconnect()
  }, [])

  const file = useQuery({
    enabled: visible,
    queryKey: ['media', path],
    gcTime: 30000,
    staleTime: Infinity,
    queryFn: async () => {
      const { data, error } = await db.storage.from('attachments').download(path)
      if (error) throw error
      return data
    },
  })

  useEffect(() => {
    if (!file.data) return
    const url = URL.createObjectURL(file.data)
    setUrl(url)
    return () => URL.revokeObjectURL(url)
  }, [file.data])

  if (file.isError) return <button onClick={() => file.refetch()}>Повторить загрузку файла</button>
  if (!url) return <span ref={marker}>Загрузка файла…</span>

  const name = 'echo-' + path.split('/').at(-1)
  return (
    <div className={styles.media}>
      {file.data?.type.startsWith('image/') && <img src={url} alt="Изображение" loading="lazy" />}
      {file.data?.type.startsWith('audio/') && (
        <audio aria-label="Голосовое сообщение" src={url} controls preload="metadata" />
      )}
      <a href={url} download={name}>
        <Download size={15} /> Скачать файл
      </a>
    </div>
  )
}

export default Attachment
