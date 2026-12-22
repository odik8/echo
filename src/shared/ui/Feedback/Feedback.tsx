import { RefreshCw } from 'lucide-react'

const Feedback = (props: { retry: () => void; message?: string }) => {
  const { retry, message = 'Не удалось загрузить данные' } = props

  return (
    <div role="alert" className="stack" style={{ padding: 20, textAlign: 'center' }}>
      <p>{message}</p>
      <button className="secondary" onClick={retry}>
        <RefreshCw size={16} />
        Повторить
      </button>
    </div>
  )
}

export default Feedback
