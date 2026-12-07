import { useEffect, useMemo, useState } from 'react'
import AccountModal from '../../components/auth/AccountModal.jsx'
import heroImage from '../../assets/img/Fundo1.png'
import { cartApi, catalogApi, listResults, normalizeImageUrl, ordersApi, paymentsApi } from '../../services/api.js'
import { formatMzn } from '../../utils/currency.js'
import './MainHome.css'

const fallbackProducts = [
  { name: 'Blazer de linho', category: 'Alfaiataria', price: 89, label: 'Mais vendido', image: 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=900&q=85', alt: 'Blazer masculino em tom neutro', tone: 'stone' },
  { name: 'Calças de corte clássico', category: 'Essenciais', price: 64, label: '', image: 'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=900&q=85', alt: 'Calças clássicas de corte moderno', tone: 'navy' },
  { name: 'Colete de lã texturada', category: 'Alfaiataria', price: 72, label: 'Novo', image: 'https://images.unsplash.com/photo-1593032465175-481ac7f401a0?auto=format&fit=crop&w=900&q=85', alt: 'Visual masculino elegante em tons terrosos', tone: 'brown' },
  { name: 'Camisa Oxford', category: 'Essenciais', price: 48, label: '', image: 'https://images.unsplash.com/photo-1603252109303-2751441dd157?auto=format&fit=crop&w=900&q=85', alt: 'Camisa masculina de algodão', tone: 'white' },
]

function normalizeProduct(product) {
  const labels = { best_seller: 'Mais vendido', new: 'Novo' }
  return {
    ...product,
    category: product.category_name || product.category?.name || product.category || 'Coleção',
    price: Number(product.price) || 0,
    image: normalizeImageUrl(product.image || product.image_url),
    alt: product.alt || product.name,
    label: labels[product.label] || product.label || '',
    tone: product.tone || 'stone',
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
  { value: 'visa', label: 'Cartão Visa', detail: 'Teste · nenhuma cobrança real', icon: '/payment-methods/visa.svg', testOnly: true },
  { value: 'mbway', label: 'MB WAY', detail: 'Teste · nenhuma cobrança real', icon: '/payment-methods/mb-way.svg', testOnly: true },
  { value: 'paypal', label: 'PayPal', detail: 'Teste · nenhuma cobrança real', icon: '/payment-methods/paypal.svg', testOnly: true },
  { value: 'apple_pay', label: 'Apple Pay', detail: 'Teste · nenhuma cobrança real', icon: '/payment-methods/apple-pay.svg', testOnly: true },
  { value: 'cash', label: 'Dinheiro físico', detail: 'Aprovação manual pelo administrador' },
]

function SocialIcon({ name }) {
  const props = { width: 18, height: 18, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }
  if (name === 'Instagram') return <svg {...props}><rect x="3.5" y="3.5" width="17" height="17" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.7" cy="6.7" r=".8" fill="currentColor" stroke="none" /></svg>
  if (name === 'Facebook') return <svg {...props}><path d="M14.2 21v-8h2.7l.4-3h-3.1V8.1c0-.9.3-1.5 1.6-1.5h1.7V3.9c-.3 0-1.3-.1-2.5-.1-2.5 0-4.2 1.5-4.2 4.3V10H8v3h2.8v8z" /></svg>
  return <svg {...props}><path d="M14.2 4v10.1a3.3 3.3 0 1 1-3-3.3" /><path d="M14.2 4c.5 2.8 2.2 4.5 5 4.7" /></svg>
}

function MainHome({ session, onSession, onLogout }) {
  const [products, setProducts] = useState(fallbackProducts)
  const [catalogError, setCatalogError] = useState('')
  const [guestCart, setGuestCart] = useState([])
  const [serverCart, setServerCart] = useState(null)
  const [cartError, setCartError] = useState('')
  const [cartOpen, setCartOpen] = useState(false)
  const [checkoutStep, setCheckoutStep] = useState('cart')
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState('mpesa')
  const [paymentConfig, setPaymentConfig] = useState({ paysuite_enabled: false, bank_transfer_account: '5354567361084907' })
  const [isPaying, setIsPaying] = useState(false)
  const [orderMessage, setOrderMessage] = useState('')
  const [accountOpen, setAccountOpen] = useState(false)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const [categoryFilter, setCategoryFilter] = useState('Todas')
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false)
  const [selectedProduct, setSelectedProduct] = useState(null)
  const isCustomer = Boolean(session?.token && session.account?.role === 'customer')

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
    return () => { active = false }
  }, [])

  useEffect(() => {
    if (!isCustomer) {
      setServerCart(null)
      return undefined
    }
    let active = true
    cartApi.current(session.token)
      .then((cart) => { if (active) { setServerCart(cart); setCartError('') } })
      .catch((error) => { if (active) setCartError(error.message) })
    return () => { active = false }
  }, [isCustomer, session?.token])

  useEffect(() => {
    if (checkoutStep !== 'payment') return undefined
    let active = true
    paymentsApi.options()
      .then((options) => {
        if (!active) return
        setPaymentConfig(options)
        if (!options.paysuite_enabled) setSelectedPaymentMethod('bank_transfer')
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
  const standardPaymentMethods = paymentConfig.paysuite_enabled
    ? paymentMethods.filter((method) => !method.testOnly)
    : paymentMethods.filter((method) => !method.testOnly && ['bank_transfer', 'cash'].includes(method.value))
  const availablePaymentMethods = paymentConfig.test_methods_enabled
    ? [...standardPaymentMethods, ...paymentMethods.filter((method) => method.testOnly)]
    : standardPaymentMethods

  const refreshCart = async () => {
    const cart = await cartApi.current(session.token)
    setServerCart(cart)
    return cart
  }

  const addToCart = async (product) => {
    setCartError('')
    setCheckoutStep('cart')
    if (isCustomer && product.id) {
      try {
        await cartApi.add(session.token, product.id)
        await refreshCart()
      } catch (error) { setCartError(error.message) }
      return
    }
    if (isCustomer) {
      setCartError('Este artigo de demonstração ainda não está disponível no backend.')
      return
    }
    setGuestCart((items) => {
      const existingItem = items.find((item) => item.name === product.name)
      if (existingItem) return items.map((item) => item.name === product.name ? { ...item, quantity: item.quantity + 1 } : item)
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
      try {
        if (quantity < 1) await cartApi.remove(session.token, item.cartItemId)
        else await cartApi.update(session.token, item.cartItemId, quantity)
        await refreshCart()
      } catch (error) { setCartError(error.message) }
      return
    }
    setGuestCart((items) => items.flatMap((entry) => entry.name !== item.name ? [entry] : quantity > 0 ? [{ ...entry, quantity }] : []))
  }

  const handleCheckout = () => {
    if (!isCustomer) {
      setCartOpen(false)
      setAccountOpen(true)
      return
    }
    setCartError('')
    setCheckoutStep('payment')
  }

  const handlePayment = async () => {
    setCartError('')
    setOrderMessage('')
    setIsPaying(true)
    try {
      const order = await ordersApi.checkout(session.token, selectedPaymentMethod)
      if (selectedPaymentMethod === 'cash') {
        setOrderMessage(`Encomenda ${order.order_number} criada. Entrega o dinheiro físico e aguarda a aprovação do administrador para imprimir a factura.`)
        await refreshCart()
        setCheckoutStep('cart')
        return
      }
      if (selectedPaymentMethod === 'bank_transfer') {
        const account = paymentConfig.bank_transfer_account || '5354567361084907'
        setOrderMessage(`Encomenda ${order.order_number} criada. Transfere ${formatMzn(order.total)} para a conta ${account}, indicando ${order.order_number} como referência. Aguarda a confirmação do administrador para imprimir a factura.`)
        await refreshCart()
        setCheckoutStep('cart')
        return
      }
      const selectedMethod = paymentMethods.find((method) => method.value === selectedPaymentMethod)
      if (selectedMethod?.testOnly) {
        setOrderMessage(`Encomenda ${order.order_number} simulada com ${selectedMethod.label}. Nenhum pagamento real foi processado; a API deste método ainda não está integrada.`)
        await refreshCart()
        setCheckoutStep('cart')
        return
      }
      if (!order.checkout_url) throw new Error('O PaySuite não devolveu um endereço de pagamento válido.')
      window.location.assign(order.checkout_url)
      await refreshCart()
    } catch (error) {
      setCartError(error.message)
    } finally {
      setIsPaying(false)
    }
  }

  const handleAuthSuccess = async (nextSession) => {
    if (nextSession.account.role === 'customer' && guestCart.length > 0) {
      try {
        for (const item of guestCart) {
          if (item.id) await cartApi.add(nextSession.token, item.id, item.quantity)
        }
        setGuestCart([])
      } catch (error) { setCartError(error.message) }
    }
    onSession(nextSession)
  }

  return (
    <div className="storefront">
      <div className="announcement-bar">
        <p>Elegância para todos os dias</p>
        <a href="#colecao">Descobre a nova coleção <span aria-hidden="true">↗</span></a>
      </div>

      <header className="site-header">
        <button className="icon-button menu-toggle" type="button" aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'} aria-expanded={mobileMenuOpen} onClick={() => { setMobileMenuOpen((open) => !open); setCategoryMenuOpen(false) }}>
          <Icon name={mobileMenuOpen ? 'close' : 'menu'} />
        </button>
        <nav className={`primary-nav${mobileMenuOpen ? ' is-open' : ''}`} aria-label="Navegação principal">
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
          <button className="icon-button cart-button" type="button" aria-label={`Saco de compras, ${cartCount} artigos`} aria-expanded={cartOpen} onClick={() => setCartOpen(true)}><Icon name="bag" /><span className="cart-count">{cartCount}</span></button>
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
          <div className="hero-copy">
            <p className="eyebrow">Coleção Primavera · 2026</p>
            <h1 id="hero-title">O essencial<br />bem vestido.</h1>
            <p className="hero-description">Peças intemporais, pensadas para acompanhar o teu ritmo e marcar presença em qualquer ocasião.</p>
            <a className="button button-dark" href="#colecao">Explorar coleção <Icon name="arrow" size={16} /></a>
            <div className="hero-note"><span>01</span><span>Estilo que permanece</span></div>
          </div>
          <div className="hero-image-wrap">
            <img className="hero-image" src={heroImage} alt="Campanha Malvino Atelier com modelos vestidos para uma ocasião elegante" />
            <div className="hero-image-caption"><span>Uma nova forma de vestir</span><span>Editorial · 2026</span></div>
          </div>
        </section>

        <section className="collection-section" id="colecao" aria-labelledby="collection-title">
          <div className="section-heading">
            <div><p className="eyebrow">Escolhas Malvino Luxe</p><h2 id="collection-title">Peças para ficar.</h2></div>
            <a className="text-link" href="#colecao">Ver toda a coleção <Icon name="arrow" size={15} /></a>
          </div>
          {catalogError && <p className="empty-search" role="status">Não foi possível actualizar o catálogo: {catalogError}</p>}
          <div className="collection-filters" role="group" aria-label="Filtrar artigos por categoria">
            <button className={categoryFilter === 'Todas' ? 'is-active' : ''} type="button" aria-pressed={categoryFilter === 'Todas'} onClick={() => setCategoryFilter('Todas')}>Todas</button>
            {productCategories.map((category) => <button className={categoryFilter === category ? 'is-active' : ''} type="button" aria-pressed={categoryFilter === category} key={category} onClick={() => setCategoryFilter(category)}>{category}</button>)}
          </div>
          {visibleProducts.length > 0 ? (
            <div className="product-grid">
              {visibleProducts.map((product, index) => (
                <article
                  className="product-card"
                  key={product.name}
                  role="button"
                  tabIndex="0"
                  aria-label={`Ver detalhes de ${product.name}`}
                  onClick={() => setSelectedProduct(product)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      setSelectedProduct(product)
                    }
                  }}
                >
                  <div className="product-image-wrap">
                    <img src={product.image} alt={product.alt} loading="lazy" />
                    {product.label && <span className="product-label">{product.label}</span>}
                    <button className="quick-add" type="button" onClick={(event) => { event.stopPropagation(); addToCart(product) }} aria-label={`Adicionar ${product.name} ao saco`}><span>Adicionar</span><span aria-hidden="true">+</span></button>
                    <span className="product-index">0{index + 1}</span>
                  </div>
                  <div className="product-info">
                    <div><p className="product-category">{product.category}</p><h3>{product.name}</h3></div>
                    <p className="product-price">{formatMzn(product.price)}</p>
                  </div>
                  <div className="product-tone"><span className={`tone-dot tone-${product.tone}`} /><span>Cor selecionada</span></div>
                </article>
              ))}
            </div>
          ) : <p className="empty-search">{categoryFilter !== 'Todas' ? 'Ainda nao ha artigos na categoria ' + categoryFilter + '.' : searchTerm ? 'Nao encontramos artigos para "' + searchTerm + '". Experimenta outra pesquisa.' : 'Ainda nao ha artigos no catalogo.'}</p>}
        </section>

        <section className="brand-note" id="sobre">
          <p className="eyebrow">Menos, melhor</p>
          <p>Uma seleção cuidada de essenciais contemporâneos. <span>Feitos para usar, feitos para durar.</span></p>
          <a className="text-link" href="#colecao">Conhece a Malvino Luxe <Icon name="arrow" size={15} /></a>
        </section>
      </main>

      <footer className="site-footer" id="contacto">
        <div className="footer-main">
          <div className="footer-brand-column">
            <a className="wordmark footer-wordmark" href="#inicio">Malvino <span>Luxe</span></a>
            <p>Veste o que fica. Essenciais contemporâneos para todos os dias.</p>
            <div className="footer-socials" id="redes-sociais" aria-label="Redes sociais Malvino Luxe">
              {socialProfiles.map((social) => <a key={social.name} href={social.url} target="_blank" rel="noreferrer" aria-label={'Malvino Luxe no ' + social.name} title={social.name}><SocialIcon name={social.name} /></a>)}
            </div>
          </div>
          <div className="footer-column"><h2>Explorar</h2><a href="#colecao">Coleção</a><a href="#sobre">A marca</a><a href="#contacto">Contacto</a></div>
          <div className="footer-column"><h2>Contactos</h2><p>Para apoio, dúvidas sobre artigos e encomendas, fala connosco pelas redes sociais.</p><a href="#redes-sociais">Instagram, Facebook e TikTok</a></div>
          <div className="footer-column"><h2>Informações</h2><p>Moda, calçado e acessórios.</p><p>Preços apresentados em Meticais (MZN).</p><p>Moçambique</p></div>
        </div>
        <div className="footer-bottom"><span>© {new Date().getFullYear()} Malvino Luxe</span><span>Elegância para todos os dias</span></div>
      </footer>

      {selectedProduct && (
        <div className="product-details-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) setSelectedProduct(null) }}>
          <section className="product-details-modal" role="dialog" aria-modal="true" aria-labelledby="product-details-title">
            <button className="product-details-close" type="button" onClick={() => setSelectedProduct(null)} aria-label="Fechar detalhes">×</button>
            <div className="product-details-content">
              <div className="product-details-image-wrap"><img src={selectedProduct.image} alt={selectedProduct.alt} /></div>
              <div className="product-details-copy">
                <p className="eyebrow">{selectedProduct.category}</p>
                <h2 id="product-details-title">{selectedProduct.name}</h2>
                {selectedProduct.label && <span className="product-details-label">{selectedProduct.label}</span>}
                <p className="product-details-price">{formatMzn(selectedProduct.price)}</p>
                {selectedProduct.description && <p className="product-details-description">{selectedProduct.description}</p>}
                <dl className="product-details-meta">
                  <div><dt>Cor</dt><dd><span className={`tone-dot tone-${selectedProduct.tone}`} />Cor selecionada</dd></div>
                  {selectedProduct.stock !== undefined && <div><dt>Disponibilidade</dt><dd>{selectedProduct.stock > 0 ? `${selectedProduct.stock} em stock` : 'Sem stock'}</dd></div>}
                </dl>
                <button className="product-details-add" type="button" onClick={addSelectedProductToCart}>Adicionar ao saco <span aria-hidden="true">+</span></button>
              </div>
            </div>
          </section>
        </div>
      )}

      {cartOpen && (
        <div className="cart-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) setCartOpen(false) }}>
          <aside className="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-title">
            <div className="cart-heading"><div><p className="eyebrow">A tua seleção</p><h2 id="cart-title">Saco de compras <span>({cartCount})</span></h2></div><button type="button" onClick={() => setCartOpen(false)} aria-label="Fechar saco">×</button></div>
            {cartItems.length === 0 ? (
              <div className="cart-empty"><Icon name="bag" size={28} /><p>O teu saco está vazio.</p>{orderMessage && <p className="cart-success" role="status">{orderMessage}</p>}{cartError && <p className="cart-error" role="alert">{cartError}</p>}<button className="cart-continue" type="button" onClick={() => setCartOpen(false)}>Descobrir a coleção</button></div>
            ) : (
              <>
                <div className="cart-item-list">
                  {cartItems.map((item) => (
                    <article className="cart-item" key={item.name}>
                      <img src={item.image} alt={item.alt} />
                      <div className="cart-item-copy"><p className="product-category">{item.category}</p><h3>{item.name}</h3><p>{formatMzn(item.price)}</p>
                      <div className="cart-quantity"><button type="button" aria-label={`Diminuir quantidade de ${item.name}`} onClick={() => changeQuantity(item, item.quantity - 1)}>−</button><span>{item.quantity}</span><button type="button" aria-label={`Aumentar quantidade de ${item.name}`} onClick={() => changeQuantity(item, item.quantity + 1)}>+</button><button className="cart-remove" type="button" onClick={() => changeQuantity(item, 0)}>Remover</button></div>
                      </div>
                    </article>
                  ))}
                </div>
                <div className="cart-summary">
                  {checkoutStep === 'cart' ? (
                    <>
                      <div><span>Subtotal</span><strong>{formatMzn(cartTotal)}</strong></div>
                      <p>Os custos de envio sao calculados na finalizacao.</p>
                      {cartError && <p className="cart-error" role="alert">{cartError}</p>}
                      <button type="button" onClick={handleCheckout}>{isCustomer ? 'Pagar' : 'Entrar para pagar'}</button>
                    </>
                  ) : (
                    <>
                      <button className="cart-payment-back" type="button" onClick={() => { setCheckoutStep('cart'); setCartError('') }}>Voltar ao saco</button>
                      <div className="cart-payment-title"><span>Passo 2 · Pagamento</span><strong>{formatMzn(cartTotal)}</strong></div>
                      <fieldset className="cart-payment-methods">
                        <legend>Escolhe o método de pagamento</legend>
                        {availablePaymentMethods.map((method) => (
                          <label className={selectedPaymentMethod === method.value ? 'is-selected' : ''} key={method.value}>
                            <input type="radio" name="payment-method" value={method.value} checked={selectedPaymentMethod === method.value} onChange={() => { setSelectedPaymentMethod(method.value); setCartError('') }} />
                            {method.icon && <img src={method.icon} alt="" aria-hidden="true" />}
                            <span><strong>{method.label}</strong><small>{method.detail}</small></span>
                          </label>
                        ))}
                      </fieldset>
                      {!paymentConfig.paysuite_enabled && <p className="cart-payment-test">PaySuite ainda não está configurado. Podes pagar por transferência bancária ou em dinheiro.</p>}
                      {selectedPaymentMethod === 'cash' && <p className="cart-payment-test">O administrador confirma a recepção do dinheiro antes de disponibilizar a factura.</p>}
                      {selectedPaymentMethod === 'bank_transfer' && <p className="cart-payment-test">Transfere {formatMzn(cartTotal)} para a conta <strong>{paymentConfig.bank_transfer_account || '5354567361084907'}</strong>. Depois de criar a encomenda, usa o número da encomenda como referência e aguarda a confirmação do administrador.</p>}
                      {cartError && <p className="cart-error" role="alert">{cartError}</p>}
                      <p className="cart-payment-note">Após a confirmação do pagamento, a encomenda é finalizada e a factura fica disponível para imprimir.</p>
                      <button type="button" onClick={handlePayment} disabled={isPaying}>{isPaying ? 'A preparar pagamento...' : selectedPaymentMethod === 'cash' ? 'Registar pagamento em dinheiro' : selectedPaymentMethod === 'bank_transfer' ? 'Criar encomenda e ver dados bancários' : paymentMethods.find((method) => method.value === selectedPaymentMethod)?.testOnly ? 'Simular pagamento de teste' : `Pagar ${formatMzn(cartTotal)}`}</button>
                    </>
                  )}
                </div>
              </>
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
        onLogout={async () => { setAccountOpen(false); await onLogout() }}
      />
    </div>
  )
}

export default MainHome
