import { useEffect, useRef, useState } from 'react'
import { Mic, Square } from 'lucide-react'

const VoiceRecorder = (props: {
  onFile: (file: File) => void
  onError: (error: string) => void
  onState: (recording: boolean) => void
}) => {
  const { onFile, onError, onState } = props
  const [recording, setRecording] = useState(false)
  const [waiting, setWaiting] = useState(false)
  const current = useRef<MediaRecorder | null>(null)
  const active = useRef(true)

  useEffect(() => {
    active.current = true
    return () => {
      active.current = false
      current.current?.stream.getTracks().forEach((track) => track.stop())
    }
  }, [])

  const start = async () => {
    if (!window.MediaRecorder || !navigator.mediaDevices)
      return onError('Для записи нужен браузер с поддержкой микрофона и HTTPS')
    const mimeType = ['audio/webm', 'audio/mp4', 'audio/ogg'].find((type) =>
      MediaRecorder.isTypeSupported(type),
    )
    if (!mimeType) return onError('Браузер не поддерживает запись аудио')
    setWaiting(true)
    onState(true)
    onError('')
    let stream: MediaStream | undefined

    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true })
      if (!active.current) {
        stream.getTracks().forEach((track) => track.stop())
        return
      }
      const recorder = new MediaRecorder(stream, { mimeType, audioBitsPerSecond: 64000 })
      current.current = recorder
      const parts: Blob[] = []
      recorder.ondataavailable = (event) => parts.push(event.data)
      const timer = setTimeout(() => {
        if (recorder.state === 'recording') recorder.stop()
      }, 120000)
      recorder.onstop = () => {
        clearTimeout(timer)
        recorder.stream.getTracks().forEach((track) => track.stop())
        if (!active.current) return
        current.current = null
        setRecording(false)
        onState(false)
        onFile(new File(parts, 'Голосовое сообщение', { type: mimeType }))
      }
      recorder.start()
      setRecording(true)
    } catch {
      stream?.getTracks().forEach((track) => track.stop())
      if (active.current) {
        onError('Не удалось начать запись. Проверьте доступ к микрофону.')
        onState(false)
      }
    } finally {
      if (active.current) setWaiting(false)
    }
  }

  return (
    <button
      type="button"
      className="icon"
      disabled={waiting}
      aria-label={recording ? 'Остановить запись' : 'Записать голосовое сообщение'}
      onClick={() => (recording ? current.current?.stop() : start())}
    >
      {recording ? <Square size={18} fill="currentColor" className="error" /> : <Mic size={20} />}
    </button>
  )
}

export default VoiceRecorder
