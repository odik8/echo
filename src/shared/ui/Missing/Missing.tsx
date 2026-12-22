import { Link } from 'react-router-dom'

const Missing = () => {
  return (
    <main className="screen">
      <div className="stack">
        <h1>404 · Страница не найдена</h1>
        <Link to="/chats">Перейти к чатам</Link>
      </div>
    </main>
  )
}

export default Missing
