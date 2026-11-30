import { useEffect, useState } from 'react'
import { authApi, listResults, ordersApi } from '../../services/api.js'
import { formatMzn } from '../../utils/currency.js'
import './AccountModal.css'

function AccountModal({ isOpen, onClose, user, token, onAuthSuccess, onAdminLogin, onLogout }) {
  const [mode, setMode] = useState('login')
  const [accessType, setAccessType] = useState('customer')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [orders, setOrders] = useState([])
  const [ordersError, setOrdersError] = useState('')
  const [isLoadingOrders, setIsLoadingOrders] = useState(false)

  useEffect(() => {
    if (!isOpen || !user || user.role !== 'customer' || !token) {
      setOrders([])
      setOrdersError('')
      setIsLoadingOrders(false)
      return undefined
    }

    let active = true
    setIsLoadingOrders(true)
    setOrdersError('')
    ordersApi.list(token)
      .then((data) => { if (active) setOrders(listResults(data)) })
      .catch((loadError) => { if (active) setOrdersError(loadError.message) })
      .finally(() => { if (active) setIsLoadingOrders(false) })
    return () => { active = false }
  }, [isOpen, user?.id, user?.role, token])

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

  const handleOverlayClick = (event) => {
    if (event.target === event.currentTarget) onClose()
  }

  const handleBackendSubmit = async (event) => {
    event.preventDefault()
    setError('')
    setIsSubmitting(true)
    const formData = new FormData(event.currentTarget)
    const email = String(formData.get('email') || '').trim()
    const password = String(formData.get('password') || '')

    try {
      const session = mode === 'register'
        ? await authApi.register({
          name: String(formData.get('name') || '').trim(),
          contact: String(formData.get('contact') || '').trim(),
          email,
          password,
        })
        : await authApi.login({ email, password, access_type: accessType })

      if (session.account.role === 'admin') onAdminLogin(session)
      else if (session.account.role === 'customer') await onAuthSuccess(session)
      else {
        setError('Esta conta nao tem um tipo de acesso valido.')
        return
      }
      onClose()
    } catch (submitError) {
      setError(submitError.message || 'Não foi possível validar os dados da conta.')
    } finally {
      setIsSubmitting(false)
    }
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
            {user.role === 'customer' && <CustomerOrderHistory orders={orders} error={ordersError} isLoading={isLoadingOrders} token={token} onRefresh={async () => {
              setIsLoadingOrders(true)
              setOrdersError('')
              try { setOrders(listResults(await ordersApi.list(token))) } catch (loadError) { setOrdersError(loadError.message) } finally { setIsLoadingOrders(false) }
            }} />}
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

            <form className="account-form" onSubmit={handleBackendSubmit}>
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
              <button className="account-submit" type="submit" disabled={isSubmitting}>{isSubmitting ? 'A validar...' : mode === 'login' ? 'Entrar' : 'Criar conta'} <span aria-hidden="true">→</span></button>
            </form>
          </>
        )}
      </section>
    </div>
  )
}

const orderProgressSteps = [
  { value: 'pending', label: 'Recebida' },
  { value: 'processing', label: 'Preparacao' },
  { value: 'shipped', label: 'Enviada' },
  { value: 'delivered', label: 'Entregue' },
]

function CustomerOrderHistory({ orders, error, isLoading, token, onRefresh }) {
  return (
    <section className="account-order-history" aria-labelledby="account-orders-title">
      <div className="account-orders-heading"><h3 id="account-orders-title">Historico de compras</h3><span>{orders.length}</span><button type="button" onClick={onRefresh} disabled={isLoading}>Atualizar</button></div>
      {isLoading && <p className="account-orders-message" role="status">A carregar as tuas encomendas...</p>}
      {error && <p className="account-orders-message is-error" role="alert">Nao foi possivel carregar o historico: {error}</p>}
      {!isLoading && !error && orders.length === 0 && <p className="account-orders-message">Ainda nao tens encomendas. Os teus pedidos aparecerao aqui.</p>}
      <div className="account-orders-list">{orders.map((order) => <CustomerOrderCard key={order.id} order={order} token={token} />)}</div>
    </section>
  )
}

function CustomerOrderCard({ order, token }) {
  const [isOpeningInvoice, setIsOpeningInvoice] = useState(false)
  const [invoiceError, setInvoiceError] = useState('')
  const status = order.status || 'pending'
  const currentStep = orderProgressSteps.findIndex((step) => step.value === status)
  const statusText = order.status_label || ({ pending: 'Pendente', processing: 'A processar', shipped: 'Enviada', delivered: 'Entregue', cancelled: 'Cancelada' }[status] || status)
  const payment = order.payments?.[0]
  const orderDate = order.created_at ? new Date(order.created_at).toLocaleDateString('pt-MZ', { day: '2-digit', month: 'short', year: 'numeric' }) : '-'

  const openInvoice = async (shouldPrint = false) => {
    setInvoiceError('')
    setIsOpeningInvoice(true)
    const invoiceWindow = window.open('about:blank', '_blank')
    if (!invoiceWindow) {
      setInvoiceError('Permite a abertura da pré-visualização da factura no navegador.')
      setIsOpeningInvoice(false)
      return
    }
    invoiceWindow.opener = null
    try {
      const pdf = await ordersApi.invoice(token, order.id)
      const url = URL.createObjectURL(pdf)
      invoiceWindow.location.href = url
      if (shouldPrint) {
        window.setTimeout(() => {
          invoiceWindow.focus()
          invoiceWindow.print()
        }, 1200)
      }
      window.setTimeout(() => URL.revokeObjectURL(url), 60000)
    } catch (error) {
      invoiceWindow.close()
      setInvoiceError(error.message)
    } finally {
      setIsOpeningInvoice(false)
    }
  }

  return (
    <article className="account-order-card">
      <div className="account-order-top"><div><strong>{order.order_number}</strong><span>{orderDate}</span></div><span className={'account-order-status ' + (status === 'cancelled' ? 'is-cancelled' : status === 'delivered' ? 'is-complete' : '')}>{statusText}</span></div>
      {status === 'cancelled' ? <p className="account-order-cancelled">Esta encomenda foi cancelada.</p> : (
        <ol className="account-order-progress" aria-label={'Progresso da encomenda ' + order.order_number}>
          {orderProgressSteps.map((step, index) => <li className={index < currentStep ? 'is-done' : index === currentStep ? 'is-current' : ''} key={step.value}><span aria-hidden="true" />{step.label}</li>)}
        </ol>
      )}
      <details className="account-order-details">
        <summary>Ver detalhes da encomenda</summary>
        <div className="account-order-items">{(order.items || []).map((item) => <div className="account-order-item" key={item.id}><span>{item.product_name} <small>x {item.quantity}</small></span><strong>{formatMzn(item.line_total ?? Number(item.unit_price) * Number(item.quantity))}</strong></div>)}</div>
        <div className="account-order-total"><span>Total da encomenda</span><strong>{formatMzn(order.total)}</strong></div>
        <p className="account-order-payment">Pagamento: {payment ? payment.method === 'cash' && payment.status === 'pending' ? 'Dinheiro físico - aguarda aprovação do administrador' : `${payment.method_label || payment.method} - ${payment.status_label || payment.status}` : 'A aguardar pagamento'}</p>
        {payment?.invoice_available && <div className="account-order-receipt-actions"><button className="account-order-receipt" type="button" onClick={() => openInvoice(false)} disabled={isOpeningInvoice}>{isOpeningInvoice ? 'A preparar factura...' : 'Visualizar factura'}</button><button className="account-order-receipt account-order-receipt-print" type="button" onClick={() => openInvoice(true)} disabled={isOpeningInvoice}>{isOpeningInvoice ? 'A preparar...' : 'Imprimir factura'}</button></div>}
        {invoiceError && <p className="account-order-receipt-error" role="alert">{invoiceError}</p>}
        {order.notes && <p className="account-order-notes">Informacao da loja: {order.notes}</p>}
      </details>
    </article>
  )
}

export default AccountModal
