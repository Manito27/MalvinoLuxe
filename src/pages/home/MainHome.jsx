import { useEffect, useMemo, useRef, useState } from 'react'
import AccountModal from '../../components/auth/AccountModal.jsx'
import heroImage from '../../assets/img/Fundo1.png'
import { cartApi, catalogApi, listResults, normalizeImageUrl, ordersApi, paymentsApi } from '../../services/api.js'
import { formatCurrency } from '../../utils/currency.js'
import './MainHome.css'

const copyrightYear = new Date().getFullYear()
const productTones = { stone: 'Pedra', navy: 'Azul-marinho', brown: 'Castanho', white: 'Branco' }

function normalizeProduct(product) {
  const labels = { best_seller: 'Mais vendido', new: 'Novo' }
  return {
    ...product,
    category: product.category_name || product.category?.name || product.category || 'Coleção',
    price: Number(product.price) || 0,
    image: normalizeImageUrl(product.image || product.image_url),
    alt: product.alt || product.name,
    label: labels[product.label] || product.label || '',
  }
}

function Icon({ name, size = 20 }) {
  const props = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }
  if (name === 'search') return <svg {...props}><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.2 4.2" /></svg>
  if (name === 'user') return <svg {...props}><circle cx="12" cy="8" r="3.3" /><path d="M5.2 20c.7-3.1 3.1-4.8 6.8-4.8s6.1 1.7 6.8 4.8" /></svg>
  if (name === 'bag') return <svg {...props}><path d="M5 8.5h14l1 12H4l1-12Z" /><path d="M9 9V6a3 3 0 0 1 6 0v3" /></svg>
  if (name === 'menu') return <svg {...props}><path d="M4 7h16M4 12h16M4 17h16" /></svg>
  if (name === 'close') return <svg {...props}><path d="m6 6 12 12M18 6 6 18" /></svg>
  return <svg {...props}><path d="M5 12h14M13 6l6 6-6 6" /></svg>
}

const socialProfiles = [
  { name: 'Instagram', url: 'https://www.instagram.com/malvinoluxe/' },
  { name: 'Facebook', url: 'https://www.facebook.com/malvinoluxe' },
  { name: 'TikTok', url: 'https://www.tiktok.com/@malvinoluxe' },
]

const paymentMethods = [
  { value: 'bank_transfer', label: 'Transferência bancária', detail: 'Confirmação manual após a transferência' },
  { value: 'mpesa', label: 'M-Pesa', detail: 'Checkout seguro PaySuite' },
  { value: 'emola', label: 'e-Mola', detail: 'Checkout seguro PaySuite' },
  { value: 'credit_card', label: 'Cartão bancário', detail: 'Visa ou Mastercard via PaySuite' },
  { value: 'visa', label: 'Cartão Visa', detail: 'Checkout seguro Stripe', icon: '/payment-methods/visa.svg' },
  { value: 'stripe', label: 'Pagamento internacional', detail: 'Métodos compatíveis em EUR pela Stripe' },
  { value: 'mbway', label: 'MB WAY', detail: 'Teste · nenhuma cobrança real', icon: '/payment-methods/mb-way.svg', testOnly: true },
  { value: 'paypal', label: 'PayPal', detail: 'Teste · nenhuma cobrança real', icon: '/payment-methods/paypal.svg', testOnly: true },
  { value: 'apple_pay', label: 'Apple Pay', detail: 'Teste · nenhuma cobrança real', icon: '/payment-methods/apple-pay.svg', testOnly: true },
  { value: 'cash', label: 'Dinheiro físico', detail: 'Aprovação manual pelo administrador' },
]

const stripePaymentMethods = ['visa', 'stripe']
const paymentActionLabels = {
  cash: 'Registar pagamento em dinheiro',
  bank_transfer: 'Criar encomenda e ver dados bancários',
  stripe: 'Continuar para a Stripe',
}

function readStripeReturn() {
  const { searchParams } = new URL(window.location.href)
  const result = searchParams.get('stripe_checkout')
  const orderId = searchParams.get('order_id')
  return ['success', 'cancel'].includes(result) && /^[1-9]\d{0,18}$/.test(orderId || '') ? { result, orderId } : null
}

function stripePaymentMessage(payment, result) {
  if (payment.status === 'confirmed') return `Pagamento da encomenda ${payment.order_number} confirmado. A factura está disponível no histórico da tua conta.`
  if (payment.status === 'test_paid') return `Pagamento de teste da encomenda ${payment.order_number} concluído. Nenhum valor foi cobrado.`
  if (payment.status === 'failed') return `${payment.failure_reason || 'A sessão de pagamento Stripe foi encerrada.'} Podes voltar a pagar ou alterar os artigos no saco.`
  if (result === 'cancel' && payment.checkout_url) return 'Voltaste do checkout Stripe. Podes retomar o pagamento ou cancelar a sessão.'
  return 'A encomenda aguarda a confirmação da Stripe. Podes atualizar o estado ou consultar o histórico da tua conta.'
}

function SocialIcon({ name }) {
  const props = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }
  if (name === 'Instagram') return <svg {...props}><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.7" cy="6.7" r=".8" fill="currentColor" stroke="none" /></svg>
  if (name === 'Facebook') return <svg {...props}><path d="M14.2 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.5 1.6-1.5h1.7V3.9c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3V10H8v3h2.8v8z" /></svg>
  return <svg {...props}><path d="M14.2 4v10.1a3.3 3.3 0 1 1-3-3.3" /><path d="M14.2 4c.5 2.8 2.2 4.5 5 4.7" /></svg>
}

function MainHome({ session, onSession, onLogout }) {
  const storefrontRef = useRef(null)
  const customerToken = session?.account?.role === 'customer' ? session.token : null
  const isCustomer = Boolean(customerToken)
  const [products, setProducts] = useState([])
  const [catalogLoading, setCatalogLoading] = useState(true)
  const [catalogRevision, setCatalogRevision] = useState(0)
  const [catalogError, setCatalogError] = useState('')
  const [guestCart, setGuestCart] = useState([])
  const [serverCart, setServerCart] = useState(null)
  const [cartError, setCartError] = useState('')
  const [stripeReturn] = useState(readStripeReturn)
  const [cartOpen, setCartOpen] = useState(Boolean(stripeReturn && isCustomer))
  const [checkoutStep, setCheckoutStep] = useState('cart')
  const [preferredPaymentMethod, setPreferredPaymentMethod] = useState('mpesa')
  const [paymentConfig, setPaymentConfig] = useState(null)
  const [isPaying, setIsPaying] = useState(false)
  const [isUpdatingCart, setIsUpdatingCart] = useState(false)
  const [guestTransferError, setGuestTransferError] = useState('')
  const [orderMessage, setOrderMessage] = useState('')
  const [accountOpen, setAccountOpen] = useState(Boolean(stripeReturn && !isCustomer))
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [categoryFilter, setCategoryFilter] = useState('Todas')
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState(null)

  useEffect(() => {
    let active = true
    catalogApi.products()
      .then((data) => {
        const backendProducts = listResults(data).map(normalizeProduct)
        if (active) {
          setProducts(backendProducts)
          setCatalogError('')
        }
      })
      .catch((error) => { if (active) setCatalogError(error.message) })
      .finally(() => { if (active) setCatalogLoading(false) })
    return () => { active = false }
  }, [catalogRevision])

  useEffect(() => {
    if (!customerToken) return undefined
    let active = true
    const loadCart = async () => {
      let returnError = ''
      if (stripeReturn && readStripeReturn()) {
        try {
          const payment = await ordersApi.stripePayment(customerToken, stripeReturn.orderId)
          if (!active) return
          setOrderMessage(stripePaymentMessage(payment, stripeReturn.result))
          const url = new URL(window.location.href)
          url.searchParams.delete('stripe_checkout')
          url.searchParams.delete('order_id')
          window.history.replaceState(window.history.state, '', url)
        } catch (error) { returnError = error.message }
      }
      try {
        const cart = await cartApi.current(customerToken)
        if (active) {
          setServerCart(cart)
          setCartError(returnError)
        }
      } catch (error) { if (active) setCartError(error.message) }
    }
    loadCart()
    return () => { active = false }
  }, [customerToken, stripeReturn])

  useEffect(() => {
    if (checkoutStep !== 'payment') return undefined
    let active = true
    paymentsApi.options()
      .then((options) => {
        if (!active) return
        setPaymentConfig(options)
      })
      .catch((error) => { if (active) setCartError(error.message) })
    return () => { active = false }
  }, [checkoutStep])

  const productCategories = useMemo(() => [...new Set(products.map((product) => product.category).filter(Boolean))].sort((left, right) => left.localeCompare(right, 'pt')), [products])
  const visibleProducts = useMemo(() => {
    const term = searchTerm.trim().toLocaleLowerCase('pt')
    return products.filter((product) => {
      const matchesCategory = categoryFilter === 'Todas' || product.category === categoryFilter
      const matchesSearch = !term || `${product.name} ${product.category}`.toLocaleLowerCase('pt').includes(term)
      return matchesCategory && matchesSearch
    })
  }, [categoryFilter, products, searchTerm])

  useEffect(() => {
    if (!window.IntersectionObserver) return undefined

    const outsideViewport = new WeakSet()
    const observer = new IntersectionObserver((entries) => {
      for (const entry of entries) {
        const { target, isIntersecting, intersectionRatio, boundingClientRect, rootBounds } = entry
        if (!isIntersecting) {
          outsideViewport.add(target)
          target.dataset.scrollReveal = ''
        } else if (intersectionRatio >= 0.2 && outsideViewport.delete(target)) {
          target.dataset.scrollReveal = boundingClientRect.top < (rootBounds?.top ?? 0) ? 'from-top' : 'from-bottom'
        }
      }
    }, { threshold: [0, 0.2] })

    storefrontRef.current.querySelectorAll('[data-scroll-reveal]').forEach((element) => observer.observe(element))
    return () => observer.disconnect()
  }, [visibleProducts])

  const selectCategory = (category) => {
    setCategoryFilter(category)
    setCategoryMenuOpen(false)
    setMobileMenuOpen(false)
    document.getElementById('colecao')?.scrollIntoView({ behavior: 'smooth' })
  }
  const cartItems = isCustomer
    ? listResults(serverCart?.items).map((item) => ({ ...normalizeProduct(item.product), cartItemId: item.id, quantity: item.quantity }))
    : guestCart
  const cartCount = cartItems.reduce((total, item) => total + item.quantity, 0)
  const cartTotal = isCustomer ? Number(serverCart?.subtotal || 0) : cartItems.reduce((total, item) => total + item.price * item.quantity, 0)
  const cartCurrency = serverCart?.currency || cartItems[0]?.price_currency
  const pendingStripeCheckout = isCustomer ? serverCart?.stripe_checkout : null
  const choosingPayment = checkoutStep === 'payment' && !pendingStripeCheckout
  const hasCartContent = cartItems.length > 0 || Boolean(pendingStripeCheckout)
  const cartLoading = isCustomer && !serverCart && !cartError
  const cartBusy = isPaying || isUpdatingCart || cartLoading
  const availablePaymentMethods = paymentMethods.filter(({ value }) => {
    if (!paymentConfig?.methods?.includes(value)) return false
    if (stripePaymentMethods.includes(value)) return paymentConfig.stripe_enabled
    if (['mpesa', 'emola', 'credit_card'].includes(value)) return paymentConfig.paysuite_enabled
    return true
  })
  const selectedMethod = availablePaymentMethods.find(({ value }) => value === preferredPaymentMethod) || availablePaymentMethods[0]
  const selectedPaymentMethod = selectedMethod?.value
  const isStripePayment = stripePaymentMethods.includes(selectedPaymentMethod)
  const paymentActionLabel = selectedMethod?.testOnly
    ? 'Simular pagamento de teste'
    : paymentActionLabels[selectedPaymentMethod] ?? `Pagar ${formatCurrency(cartTotal, cartCurrency)}`

  const refreshCart = async () => {
    const cart = await cartApi.current(customerToken)
    setServerCart(cart)
    return cart
  }

  const mutateCart = async (operation) => {
    if (cartBusy) return
    setIsUpdatingCart(true)
    setCartError('')
    try {
      await operation?.()
      await refreshCart()
    } catch (error) {
      setCartError(error.message)
    } finally {
      setIsUpdatingCart(false)
    }
  }

  const openCart = async () => {
    setCartOpen(true)
    if (isCustomer && !cartBusy) await mutateCart()
  }

  const addToCart = async (product) => {
    setCartError('')
    setCheckoutStep('cart')
    if (!product.id || !product.stock || pendingStripeCheckout || cartBusy) return
    if (isCustomer) {
      await mutateCart(() => cartApi.add(customerToken, product.id))
      return
    }
    setGuestCart((items) => {
      const existingItem = items.find((item) => item.id === product.id)
      if (existingItem) return items.map((item) => item.id === product.id ? { ...item, quantity: Math.min(item.quantity + 1, product.stock) } : item)
      return [...items, { ...product, quantity: 1 }]
    })
  }

  const addSelectedProductToCart = async () => {
    if (!selectedProduct) return
    await addToCart(selectedProduct)
    setSelectedProduct(null)
    setCartOpen(true)
  }

  const changeQuantity = async (item, quantity) => {
    setCheckoutStep('cart')
    if (isCustomer) {
      await mutateCart(() => quantity < 1
        ? cartApi.remove(customerToken, item.cartItemId)
        : cartApi.update(customerToken, item.cartItemId, quantity))
      return
    }
    setGuestCart((items) => items.flatMap((entry) => entry.id !== item.id ? [entry] : quantity > 0 ? [{ ...entry, quantity }] : []))
  }

  const handleCheckout = () => {
    if (!isCustomer) {
      setCartOpen(false)
      setAccountOpen(true)
      return
    }
    setCartError('')
    setPaymentConfig(null)
    setCheckoutStep('payment')
  }

  const handlePayment = async () => {
    if (!selectedPaymentMethod || cartBusy) return
    setCartError('')
    setOrderMessage('')
    setIsPaying(true)
    try {
      const order = await ordersApi.checkout(session.token, selectedPaymentMethod)
      const stripePayment = order.payments.find((payment) => payment.provider === 'stripe')
      if (stripePayment && !order.checkout_url) {
        setOrderMessage(stripePaymentMessage({ ...stripePayment, order_number: order.order_number }))
        setCheckoutStep('cart')
        await refreshCart()
        return
      }
      if (selectedPaymentMethod === 'cash') {
        setOrderMessage(`Encomenda ${order.order_number} criada. Entrega o dinheiro físico e aguarda a aprovação do administrador para imprimir a factura.`)
        setCheckoutStep('cart')
        await refreshCart()
        return
      }
      if (selectedPaymentMethod === 'bank_transfer') {
        const account = paymentConfig.bank_transfer_account
        setOrderMessage(`Encomenda ${order.order_number} criada. Transfere ${formatCurrency(order.total, order.currency)} para a conta ${account}, indicando ${order.order_number} como referência. Aguarda a confirmação do administrador para imprimir a factura.`)
        setCheckoutStep('cart')
        await refreshCart()
        return
      }
      if (selectedMethod?.testOnly) {
        setOrderMessage(`Encomenda ${order.order_number} simulada com ${selectedMethod.label}. Nenhum pagamento real foi processado; a API deste método ainda não está integrada.`)
        setCheckoutStep('cart')
        await refreshCart()
        return
      }
      if (!order.checkout_url) throw new Error('O provedor não devolveu um endereço de pagamento válido.')
      if (isStripePayment) {
        setServerCart((cart) => cart && {
          ...cart,
          stripe_checkout: {
            order_id: order.id, order_number: order.order_number, amount: order.total, currency: order.currency,
          },
        })
        setCheckoutStep('cart')
      }
      window.location.assign(order.checkout_url)
    } catch (error) {
      setCartError(error.message)
    } finally {
      setIsPaying(false)
    }
  }

  const updateStripePayment = async (action) => {
    if (cartBusy) return
    setIsPaying(true)
    setCartError('')
    try {
      const resume = action === 'resume'
      const payment = await ordersApi.stripePayment(customerToken, pendingStripeCheckout.order_id, resume ? 'refresh' : action)
      if (resume && payment.status === 'pending' && payment.checkout_url) {
        setOrderMessage('')
        window.location.assign(payment.checkout_url)
        return
      }
      setOrderMessage(stripePaymentMessage(payment))
      await refreshCart()
    } catch (error) {
      setCartError(error.message)
    } finally {
      setIsPaying(false)
    }
  }

  const transferGuestCart = async (token) => {
    setGuestTransferError('')
    for (const item of guestCart) {
      try {
        await cartApi.add(token, item.id, item.quantity)
        setGuestCart((items) => items.filter((entry) => entry.id !== item.id))
      } catch (error) {
        setGuestTransferError(`${item.name}: ${error.message}`)
        break
      }
    }
  }

  const handleAuthSuccess = async (nextSession) => {
    if (nextSession.token !== customerToken) setServerCart(null)
    if (guestCart.length > 0) await transferGuestCart(nextSession.token)
    if (guestCart.length > 0 || readStripeReturn()) setCartOpen(true)
    onSession(nextSession)
  }

  const handleLogout = async () => {
    setAccountOpen(false)
    await onLogout()
    setServerCart(null)
    setOrderMessage('')
    setCartError('')
    setGuestTransferError('')
    setCheckoutStep('cart')
  }

  return (
    <div className="storefront" ref={storefrontRef}>
      <div className="announcement-bar">
        <p>Elegância para todos os dias</p>
        <a href="#colecao">Descobre a nova coleção <span aria-hidden="true">↗</span></a>
      </div>

      <header className="site-header">
        <button className="icon-button menu-toggle" type="button" aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'} aria-expanded={mobileMenuOpen} aria-controls="store-navigation" onClick={() => { setMobileMenuOpen((open) => !open); setCategoryMenuOpen(false) }}>
          <Icon name={mobileMenuOpen ? 'close' : 'menu'} />
        </button>
        <nav className={`primary-nav${mobileMenuOpen ? ' is-open' : ''}`} id="store-navigation" aria-label="Navegação principal">
          <a href="#inicio" onClick={() => setMobileMenuOpen(false)}>Início</a>
          <a href="#colecao" onClick={() => setMobileMenuOpen(false)}>Coleção</a>
          <div className="nav-category">
            <button className="nav-category-toggle" type="button" aria-expanded={categoryMenuOpen} aria-controls="nav-category-menu" onClick={() => setCategoryMenuOpen((open) => !open)}>Categoria <span aria-hidden="true" /></button>
            {categoryMenuOpen && <div className="nav-category-menu" id="nav-category-menu" role="group" aria-label="Filtrar por categoria">
              <button className={categoryFilter === 'Todas' ? 'is-active' : ''} type="button" onClick={() => selectCategory('Todas')}>Todas as categorias</button>
              {productCategories.map((category) => <button className={categoryFilter === category ? 'is-active' : ''} type="button" key={category} onClick={() => selectCategory(category)}>{category}</button>)}
            </div>}
          </div>
          <a href="#sobre" onClick={() => setMobileMenuOpen(false)}>A marca</a>
          <a href="#contacto" onClick={() => setMobileMenuOpen(false)}>Contacto</a>
        </nav>
        <a className="wordmark" href="#inicio" aria-label="Malvino Luxe — página inicial">Malvino <span>Luxe</span></a>
        <div className="header-actions">
          <button className={`icon-button search-toggle${searchOpen ? ' is-active' : ''}`} type="button" aria-label={searchOpen ? 'Fechar pesquisa' : 'Pesquisar produtos'} aria-expanded={searchOpen} onClick={() => setSearchOpen((open) => !open)}><Icon name="search" /></button>
          <button className="icon-button account-link" type="button" aria-label={session?.account ? `Conta de ${session.account.name}` : 'Iniciar sessão ou registar'} onClick={() => setAccountOpen(true)}><Icon name="user" /></button>
          <button className="icon-button cart-button" type="button" aria-label={`Saco de compras, ${cartCount} artigos`} aria-expanded={cartOpen} onClick={openCart}><Icon name="bag" />{cartCount > 0 && <span className="cart-count" aria-hidden="true">{cartCount}</span>}</button>
        </div>
      </header>

      {searchOpen && (
        <form className="search-panel" role="search" onSubmit={(event) => event.preventDefault()}>
          <Icon name="search" size={18} />
          <input autoFocus type="search" value={searchTerm} onChange={(event) => setSearchTerm(event.target.value)} placeholder="O que procuras?" aria-label="Pesquisar na coleção" />
          {searchTerm && <button type="button" onClick={() => setSearchTerm('')}>Limpar</button>}
        </form>
      )}

      <main id="inicio">
        <section className="editorial-hero" aria-labelledby="hero-title">
          <div className="hero-copy" data-scroll-reveal="">
            <p className="eyebrow">Coleção Primavera · 2026</p>
            <h1 id="hero-title">O essencial<br />bem vestido.</h1>
            <p className="hero-description">Peças intemporais, pensadas para acompanhar o teu ritmo e marcar presença em qualquer ocasião.</p>
            <a className="button button-dark" href="#colecao">Explorar coleção <Icon name="arrow" size={16} /></a>
          </div>
          <div className="hero-image-wrap">
            <img className="hero-image" src={heroImage} alt="Campanha Malvino Atelier com modelos vestidos para uma ocasião elegante" />
            <div className="hero-image-caption"><span>Uma nova forma de vestir</span><span>Editorial · 2026</span></div>
          </div>
        </section>

        <section className="collection-section" id="colecao" aria-labelledby="collection-title">
          <div className="section-heading" data-scroll-reveal="">
            <div><p className="eyebrow">Escolhas Malvino Luxe</p><h2 id="collection-title">Peças para ficar.</h2></div>
            {(categoryFilter !== 'Todas' || searchTerm.trim()) && <button className="text-link" type="button" onClick={() => { setCategoryFilter('Todas'); setSearchTerm('') }}>Limpar filtros</button>}
          </div>
          {catalogLoading && <p className="empty-search" role="status">A carregar o catálogo…</p>}
          {catalogError && <div className="empty-search"><p role="alert">{catalogError}</p><button className="text-link" type="button" onClick={() => { setCatalogLoading(true); setCatalogError(''); setCatalogRevision((revision) => revision + 1) }}>Tentar novamente</button></div>}
          <div className="collection-filters" role="group" aria-label="Filtrar artigos por categoria">
            <button className={categoryFilter === 'Todas' ? 'is-active' : ''} type="button" aria-pressed={categoryFilter === 'Todas'} onClick={() => setCategoryFilter('Todas')}>Todas</button>
            {productCategories.map((category) => <button className={categoryFilter === category ? 'is-active' : ''} type="button" aria-pressed={categoryFilter === category} key={category} onClick={() => setCategoryFilter(category)}>{category}</button>)}
          </div>
          {visibleProducts.length > 0 ? (
            <div className="product-grid">
              {visibleProducts.map((product) => (
                <article
                  className="product-card"
                  data-scroll-reveal=""
                  key={product.id}
                  role="button"
                  tabIndex="0"
                  aria-label={`Ver detalhes de ${product.name}`}
                  onClick={() => setSelectedProduct(product)}
                  onKeyDown={(event) => {
                    if (event.target === event.currentTarget && (event.key === 'Enter' || event.key === ' ')) {
                      event.preventDefault()
                      setSelectedProduct(product)
                    }
                  }}
                >
                  <div className="product-image-wrap">
                    {product.image && <img src={product.image} alt={product.alt} loading="lazy" />}
                    {product.label && <span className="product-label">{product.label}</span>}
                    <button className="quick-add" type="button" disabled={!product.stock || cartBusy || Boolean(pendingStripeCheckout)} onClick={(event) => { event.stopPropagation(); setCartOpen(true); addToCart(product) }} aria-label={`Adicionar ${product.name} ao saco`}><span>{product.stock ? 'Adicionar' : 'Sem stock'}</span><span aria-hidden="true">+</span></button>
                  </div>
                  <div className="product-info">
                    <div><p className="product-category">{product.category}</p><h3>{product.name}</h3></div>
                    <p className="product-price">{formatCurrency(product.price, product.price_currency)}</p>
                  </div>
                  {productTones[product.tone] && <div className="product-tone"><span className={`tone-dot tone-${product.tone}`} aria-hidden="true" /><span>{productTones[product.tone]}</span></div>}
                </article>
              ))}
            </div>
          ) : !catalogLoading && !catalogError && <p className="empty-search">{categoryFilter !== 'Todas' ? 'Ainda não há artigos na categoria ' + categoryFilter + '.' : searchTerm ? 'Não encontramos artigos para "' + searchTerm + '". Experimenta outra pesquisa.' : 'Ainda não há artigos no catálogo.'}</p>}
        </section>

        <section className="brand-note" id="sobre" data-scroll-reveal="">
          <p className="eyebrow">Menos, melhor</p>
          <p>Uma seleção cuidada de essenciais contemporâneos. <span>Feitos para usar, feitos para durar.</span></p>
          <a className="text-link" href="#colecao">Conhece a Malvino Luxe <Icon name="arrow" size={15} /></a>
        </section>
      </main>

      <footer className="site-footer" id="contacto">
        <div className="footer-main" data-scroll-reveal="">
          <div className="footer-brand-column">
            <a className="wordmark footer-wordmark" href="#inicio">Malvino <span>Luxe</span></a>
            <p>Veste o que fica. Essenciais contemporâneos para todos os dias.</p>
            <div className="footer-socials" id="redes-sociais" aria-label="Redes sociais Malvino Luxe">
              {socialProfiles.map((social) => <a key={social.name} href={social.url} target="_blank" rel="noreferrer" aria-label={'Malvino Luxe no ' + social.name} title={social.name}><SocialIcon name={social.name} /></a>)}
            </div>
          </div>
          <div className="footer-column"><h2>Explorar</h2><a href="#colecao">Coleção</a><a href="#sobre">A marca</a><a href="#contacto">Contacto</a></div>
          <div className="footer-column"><h2>Contactos</h2><p>Para apoio, dúvidas sobre artigos e encomendas, fala connosco pelas redes sociais.</p><a href="#redes-sociais">Instagram, Facebook e TikTok</a></div>
          <div className="footer-column"><h2>Informações</h2><p>Moda, calçado e acessórios.</p><p>Moçambique</p></div>
        </div>
        <div className="footer-bottom"><span>© {copyrightYear} Malvino Luxe</span><span>Elegância para todos os dias</span></div>
      </footer>

      {selectedProduct && (
        <div className="product-details-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedProduct(null) }}>
          <section className="product-details-modal" role="dialog" aria-modal="true" aria-labelledby="product-details-title" onKeyDown={(event) => { if (event.key === 'Escape') setSelectedProduct(null) }}>
            <button className="product-details-close" type="button" autoFocus onClick={() => setSelectedProduct(null)} aria-label="Fechar detalhes">×</button>
            <div className="product-details-content">
              <div className="product-details-image-wrap">{selectedProduct.image && <img src={selectedProduct.image} alt={selectedProduct.alt} />}</div>
              <div className="product-details-copy">
                <p className="eyebrow">{selectedProduct.category}</p>
                <h2 id="product-details-title">{selectedProduct.name}</h2>
                {selectedProduct.label && <span className="product-details-label">{selectedProduct.label}</span>}
                <p className="product-details-price">{formatCurrency(selectedProduct.price, selectedProduct.price_currency)}</p>
                {selectedProduct.description && <p className="product-details-description">{selectedProduct.description}</p>}
                <dl className="product-details-meta">
                  {productTones[selectedProduct.tone] && <div><dt>Cor</dt><dd><span className={`tone-dot tone-${selectedProduct.tone}`} aria-hidden="true" />{productTones[selectedProduct.tone]}</dd></div>}
                  {selectedProduct.stock !== undefined && <div><dt>Disponibilidade</dt><dd>{selectedProduct.stock > 0 ? `${selectedProduct.stock} em stock` : 'Sem stock'}</dd></div>}
                </dl>
                <button className="product-details-add" type="button" disabled={!selectedProduct.stock || cartBusy || Boolean(pendingStripeCheckout)} onClick={addSelectedProductToCart}>{selectedProduct.stock ? 'Adicionar ao saco' : 'Sem stock'} <span aria-hidden="true">+</span></button>
              </div>
            </div>
          </section>
        </div>
      )}

      {cartOpen && (
        <div className="cart-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) setCartOpen(false) }}>
          <aside className="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-title" onKeyDown={(event) => { if (event.key === 'Escape') setCartOpen(false) }}>
            <header className="cart-heading">
              <h2 id="cart-title">Saco de compras {cartCount > 0 && <span>{cartCount}</span>}</h2>
              <button type="button" autoFocus onClick={() => setCartOpen(false)} aria-label="Fechar saco">×</button>
            </header>

            <div className="cart-drawer-body" key={choosingPayment ? 'payment' : 'cart'}>
              {orderMessage && <p className="cart-feedback cart-success" role="status">{orderMessage}</p>}
              {cartError && <p className="cart-feedback cart-error" role="alert">{cartError}</p>}
              {isCustomer && guestCart.length > 0 && (
                <div className="cart-transfer">
                  {guestTransferError && <p className="cart-feedback cart-error" role="alert">{guestTransferError}</p>}
                  <button className="text-link" type="button" disabled={cartBusy || Boolean(pendingStripeCheckout)} onClick={() => mutateCart(() => transferGuestCart(customerToken))}>Transferir artigos do visitante</button>
                </div>
              )}
              {cartLoading ? (
                <p className="cart-payment-note" role="status">A carregar o saco…</p>
              ) : !hasCartContent ? (
                <div className="cart-empty">
                  <Icon name="bag" size={28} />
                  {!cartError && <p>O teu saco está vazio.</p>}
                  <a className="cart-continue" href="#colecao" onClick={() => setCartOpen(false)}>Descobrir a coleção</a>
                </div>
              ) : choosingPayment ? (
                <section className="cart-payment" aria-labelledby="cart-payment-title">
                  <button className="cart-payment-back" type="button" autoFocus onClick={() => { setCheckoutStep('cart'); setCartError('') }}>
                    <Icon name="arrow" size={15} /> Voltar ao saco
                  </button>
                  <h3 id="cart-payment-title">Método de pagamento</h3>
                  {availablePaymentMethods.length > 0 && (
                    <fieldset className="cart-payment-methods" aria-labelledby="cart-payment-title">
                      {availablePaymentMethods.map((method) => (
                        <label className={selectedPaymentMethod === method.value ? 'is-selected' : ''} key={method.value}>
                          <input type="radio" name="payment-method" value={method.value} checked={selectedPaymentMethod === method.value} onChange={() => { setPreferredPaymentMethod(method.value); setCartError('') }} disabled={isPaying} />
                          <span><strong>{method.label}</strong><small>{method.detail}</small></span>
                          {method.icon && <img src={method.icon} alt="" aria-hidden="true" />}
                        </label>
                      ))}
                    </fieldset>
                  )}
                  {!paymentConfig && !cartError && <p className="cart-payment-note" role="status">A carregar métodos de pagamento…</p>}
                  {selectedPaymentMethod === 'visa' && <p className="cart-payment-note">Introduz os dados do cartão na página segura da Stripe.</p>}
                  {isStripePayment && paymentConfig.stripe_test_mode && <p className="cart-payment-note">Modo de teste Stripe. Nenhuma cobrança real.</p>}
                  {selectedPaymentMethod === 'cash' && <p className="cart-payment-note">O administrador confirma a recepção do dinheiro antes de disponibilizar a factura.</p>}
                  {selectedPaymentMethod === 'bank_transfer' && <p className="cart-payment-note">Transfere {formatCurrency(cartTotal, cartCurrency)} para a conta <strong>{paymentConfig.bank_transfer_account}</strong>. Usa o número da encomenda como referência.</p>}
                </section>
              ) : (
                <>
                  {pendingStripeCheckout && <p className="cart-feedback cart-pending" role="status">Pagamento Stripe pendente.</p>}
                  <div className="cart-item-list">
                    {cartItems.map((item) => (
                      <article className="cart-item" key={item.id}>
                        <div className="cart-item-image">{item.image && <img src={item.image} alt={item.alt} />}</div>
                        <div className="cart-item-copy">
                          <p className="product-category">{item.category}</p>
                          <h3>{item.name}</h3>
                          {(!pendingStripeCheckout?.currency || pendingStripeCheckout.currency === item.price_currency) && (
                            <p className="cart-item-price">{formatCurrency(item.price, item.price_currency)}</p>
                          )}
                          <div className="cart-quantity">
                            <button type="button" aria-label={`Diminuir quantidade de ${item.name}`} onClick={() => changeQuantity(item, item.quantity - 1)} disabled={Boolean(pendingStripeCheckout) || cartBusy}>−</button>
                            <span>{item.quantity}</span>
                            <button type="button" aria-label={`Aumentar quantidade de ${item.name}`} onClick={() => changeQuantity(item, item.quantity + 1)} disabled={Boolean(pendingStripeCheckout) || cartBusy || item.quantity >= item.stock}>+</button>
                            <button className="cart-remove" type="button" onClick={() => changeQuantity(item, 0)} disabled={Boolean(pendingStripeCheckout) || cartBusy}>Remover</button>
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                </>
              )}
            </div>

            {!cartLoading && hasCartContent && (
              <footer className="cart-summary">
                <div className="cart-total">
                  <span>{pendingStripeCheckout ? `Encomenda ${pendingStripeCheckout.order_number}` : choosingPayment ? 'Total a pagar' : 'Subtotal'}</span>
                  <strong>{formatCurrency(pendingStripeCheckout?.amount ?? cartTotal, pendingStripeCheckout?.currency || cartCurrency)}</strong>
                </div>
                {pendingStripeCheckout ? (
                  <>
                    <button className="cart-primary" type="button" disabled={isPaying} onClick={() => updateStripePayment('resume')}>Retomar pagamento Stripe</button>
                    <div className="cart-stripe-actions">
                      <button className="text-link" type="button" disabled={isPaying} onClick={() => updateStripePayment('refresh')}>Atualizar estado</button>
                      <button className="text-link" type="button" disabled={isPaying} onClick={() => updateStripePayment('cancel')}>Cancelar sessão</button>
                    </div>
                  </>
                ) : choosingPayment ? (
                  <button className="cart-primary" type="button" onClick={handlePayment} disabled={cartBusy || !selectedMethod}>{isPaying ? 'A preparar pagamento…' : paymentActionLabel}</button>
                ) : (
                  <button className="cart-primary" type="button" onClick={handleCheckout} disabled={cartBusy}>{isCustomer ? 'Pagar' : 'Entrar para pagar'}</button>
                )}
              </footer>
            )}
          </aside>
        </div>
      )}

      <AccountModal
        isOpen={accountOpen}
        onClose={() => setAccountOpen(false)}
        user={session?.account || null}
        token={session?.token}
        onAuthSuccess={handleAuthSuccess}
        onAdminLogin={onSession}
        onLogout={handleLogout}
      />
    </div>
  )
}

export default MainHome
