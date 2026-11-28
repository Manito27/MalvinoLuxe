import { useState } from 'react'
import MainHome from './pages/home/MainHome.jsx'
import MainAdmin from './pages/admin/MainAdmin.jsx'
import { authApi } from './services/api.js'

const SESSION_KEY = 'malvino-luxe-session'

function readSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY) || 'null')
  } catch {
    return null
  }
}

function App() {
  const [session, setSession] = useState(readSession)

  const saveSession = (nextSession) => {
    localStorage.setItem(SESSION_KEY, JSON.stringify(nextSession))
    setSession(nextSession)
  }

  const logout = async () => {
    if (session?.token) {
      try { await authApi.logout(session.token) } catch { /* Clear the local session even if the API is offline. */ }
    }
    localStorage.removeItem(SESSION_KEY)
    setSession(null)
  }

  if (session?.account?.role === 'admin') {
    return <MainAdmin admin={session.account} token={session.token} onLogout={logout} />
  }
  return <MainHome session={session} onSession={saveSession} onLogout={logout} />
}

export default App
