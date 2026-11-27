import { useEffect, useState } from 'react'
import './AccountModal.css'

const adminDemoCredentials = [
  { email: 'admin@malvinoluxe.com', password: 'MalvinoLuxe#2026' },
  { email: 'admin@cleystore.com', password: 'CleyStore#2026' },
]

function AccountModal({ isOpen, onClose, user, onAuthSuccess, onAdminLogin, onLogout }) {
  const [mode, setMode] = useState('login')
  const [accessType, setAccessType] = useState('customer')
  const [error, setError] = useState('')

  useEffect(() => {
    if (!isOpen) return undefined
    const closeOnEscape = (event) => {
      if (event.key === 'Escape') onClose()
    }
    window.addEventListener('keydown', closeOnEscape)
    return () => window.removeEventListener('keydown', closeOnEscape)
  }, [isOpen, onClose])

  useEffect(() => {
    if (isOpen) setError('')
  }, [isOpen, mode, accessType])

  if (!isOpen) return null

  const handleSubmit = (event) => {
    event.preventDefault()
    setError('')
    const formData = new FormData(event.currentTarget)
    const email = String(formData.get('email') || '').trim()
    const password = String(formData.get('password') || '')

    if (mode === 'register') {
      onAuthSuccess({
        name: String(formData.get('name') || '').trim(),
        contact: String(formData.get('contact') || '').trim(),
        email,
      })
      onClose()
      return
    }

    const normalizedEmail = email.toLowerCase()
    const isAdminEmail = adminDemoCredentials.some((credentials) => credentials.email === normalizedEmail)
    const validAdminCredentials = adminDemoCredentials.some((credentials) => credentials.email === normalizedEmail && credentials.password === password)

    if (validAdminCredentials) {
      onAdminLogin({ email })
      onClose()
      return
    }

    if (accessType === 'admin' || isAdminEmail) {
      setError('Email ou palavra-passe de administrador incorretos.')
      return
    }

    onAuthSuccess({ name: email.split('@')[0] || 'Cliente', email })
    onClose()
  }

  const handleOverlayClick = (event) => {
    if (event.target === event.currentTarget) onClose()
  }

  return (
    <div className="account-overlay" onMouseDown={handleOverlayClick}>
      <section className="account-modal" role="dialog" aria-modal="true" aria-labelledby="account-title">
        <button className="account-close" type="button" onClick={onClose} aria-label="Fechar formulário">×</button>
        <a className="account-wordmark" href="#inicio" onClick={onClose}>Malvino <span>Luxe</span></a>

        {user ? (
          <div className="account-profile">
            <p className="account-kicker">A tua conta</p>
            <h2 id="account-title">Olá, {user.name}.</h2>
            <p className="account-email">{user.email}</p>
            {user.contact && <p className="account-contact">Contacto: {user.contact}</p>}
            <p className="account-description">A tua coleção e o teu saco de compras continuam disponíveis na loja.</p>
            <button className="account-submit" type="button" onClick={onClose}>Continuar a comprar</button>
            <button className="account-logout" type="button" onClick={onLogout}>Terminar sessão</button>
          </div>
        ) : (
          <>
            <p className="account-kicker">Bem-vindo à Malvino Luxe</p>
            <h2 id="account-title">{mode === 'login' ? 'Entra na tua conta.' : 'Cria a tua conta.'}</h2>
            <p className="account-description">{mode === 'login' ? 'Acompanha as tuas compras e guarda os teus essenciais.' : 'Regista os teus dados para uma experiência mais simples.'}</p>

            <div className="account-mode-tabs" role="tablist" aria-label="Tipo de formulário">
              <button className={mode === 'login' ? 'is-selected' : ''} type="button" role="tab" aria-selected={mode === 'login'} onClick={() => setMode('login')}>Iniciar sessão</button>
              <button className={mode === 'register' ? 'is-selected' : ''} type="button" role="tab" aria-selected={mode === 'register'} onClick={() => { setMode('register'); setAccessType('customer') }}>Registar</button>
            </div>

            <form className="account-form" onSubmit={handleSubmit}>
              {mode === 'login' && (
                <fieldset className="account-access-type">
                  <legend>Entrar como</legend>
                  <label className={accessType === 'customer' ? 'is-selected' : ''}>
                    <input type="radio" name="accessType" value="customer" checked={accessType === 'customer'} onChange={() => setAccessType('customer')} />
                    Cliente
                  </label>
                  <label className={accessType === 'admin' ? 'is-selected' : ''}>
                    <input type="radio" name="accessType" value="admin" checked={accessType === 'admin'} onChange={() => setAccessType('admin')} />
                    Administrador
                  </label>
                </fieldset>
              )}

              {mode === 'register' && <label className="account-field">Nome completo<input type="text" name="name" placeholder="O teu nome" autoComplete="name" required /></label>}
              {mode === 'register' && <label className="account-field">Contacto<input type="tel" name="contact" placeholder="Telefone" autoComplete="tel" required /></label>}
              <label className="account-field">Email<input type="email" name="email" placeholder="nome@email.com" autoComplete="email" required /></label>
              <label className="account-field">Palavra-passe<input type="password" name="password" placeholder="Mínimo de 8 caracteres" autoComplete={mode === 'login' ? 'current-password' : 'new-password'} minLength="8" required /></label>

              {mode === 'login' && <button className="account-forgot" type="button" onClick={() => setError('A recuperação da palavra-passe será disponibilizada quando a autenticação estiver ligada.')}>Esqueceste-te da palavra-passe?</button>}
              {error && <p className="account-error" role="status">{error}</p>}
              <button className="account-submit" type="submit">{mode === 'login' ? 'Entrar' : 'Criar conta'} <span aria-hidden="true">→</span></button>
              <p className="account-demo-note">Acesso de demonstração. A validação de contas será ligada ao backend.</p>
            </form>
          </>
        )}
      </section>
    </div>
  )
}

export default AccountModal
