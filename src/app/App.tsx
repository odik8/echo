import Router from './routing'
import useTheme from './useTheme'
import useViewport from './useViewport'
import './styles'

const App = () => {
  useTheme()
  useViewport()

  return <Router />
}

export default App
