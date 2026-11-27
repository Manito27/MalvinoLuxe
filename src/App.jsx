import { useState } from 'react'
import MainHome from './pages/home/MainHome.jsx'
import MainAdmin from './pages/admin/MainAdmin.jsx'

function App() {
  const [admin, setAdmin] = useState(null)

  if (admin) return <MainAdmin admin={admin} onLogout={() => setAdmin(null)} />
  return <MainHome onAdminLogin={setAdmin} />
}

export default App
