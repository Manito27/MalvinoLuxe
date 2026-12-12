import { useEffect, useState } from 'react'
import MainHome from './pages/home/MainHome.jsx'
import MainAdmin from './pages/admin/MainAdmin.jsx'
import { authApi } from './services/api.js'

const SESSION_KEY = 'malvino-luxe-session'

function readSession() {
  try {
    const stored = JSON.parse(localStorage.getItem(SESSION_KEY) || 'null')
    return typeof stored?.token === 'string' && ['admin', 'customer'].includes(stored.account?.role) ? stored : null
  } catch {
    return null
  }
}

function App() {
  const [session, setSession] = useState(readSession)
  const token = session?.token
  const viewingStore = new URLSearchParams(window.location.search).get('view') === 'store'

  useEffect(() => {
    if (!token) return undefined
    const controller = new AbortController()
    authApi.current(token, controller.signal).then((account) => {
      if (controller.signal.aborted) return
      if (!['admin', 'customer'].includes(account.role)) {
        if (readSession()?.token === token) localStorage.removeItem(SESSION_KEY)
        setSession((current) => current?.token === token ? null : current)
        return
      }
      if (readSession()?.token === token) localStorage.setItem(SESSION_KEY, JSON.stringify({ token, account }))
      setSession((current) => current?.token === token ? { ...current, account } : current)
    }).catch((error) => {
      if (!controller.signal.aborted && error.status === 401) {
        if (readSession()?.token === token) localStorage.removeItem(SESSION_KEY)
        setSession((current) => current?.token === token ? null : current)
      }
    })
    return () => controller.abort()
  }, [token])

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

  if (session?.account?.role === 'admin' && !viewingStore) {
    return <MainAdmin admin={session.account} token={session.token} onLogout={logout} />
  }
  return <MainHome session={session} onSession={saveSession} onLogout={logout} />
}

export default App
