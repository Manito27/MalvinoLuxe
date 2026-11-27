import { useMemo, useState } from 'react'
import AccountModal from '../../components/auth/AccountModal.jsx'
import heroImage from '../../assets/img/Fundo1.png'
import { formatMzn } from '../../utils/currency.js'
import './MainHome.css'

const products = [
  { name: 'Blazer de linho', category: 'Alfaiataria', price: 89, label: 'Mais vendido', image: 'https://images.unsplash.com/photo-1594938298603-c8148c4dae35?auto=format&fit=crop&w=900&q=85', alt: 'Blazer masculino em tom neutro', tone: 'stone' },
  { name: 'Calças de corte clássico', category: 'Essenciais', price: 64, label: '', image: 'https://images.unsplash.com/photo-1624378439575-d8705ad7ae80?auto=format&fit=crop&w=900&q=85', alt: 'Calças clássicas de corte moderno', tone: 'navy' },
  { name: 'Colete de lã texturada', category: 'Alfaiataria', price: 72, label: 'Novo', image: 'https://images.unsplash.com/photo-1593032465175-481ac7f401a0?auto=format&fit=crop&w=900&q=85', alt: 'Visual masculino elegante em tons terrosos', tone: 'brown' },
  { name: 'Camisa Oxford', category: 'Essenciais', price: 48, label: '', image: 'https://images.unsplash.com/photo-1603252109303-2751441dd157?auto=format&fit=crop&w=900&q=85', alt: 'Camisa masculina de algodão', tone: 'white' },
]

function Icon({ name, size = 20 }) {
  const props = { width: size, height: size, viewBox: '0 0 24 24', fill: 'none', stroke: 'currentColor', strokeWidth: 1.6, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true }
  if (name === 'search') return <svg {...props}><circle cx="10.8" cy="10.8" r="6.8" /><path d="m16 16 4.2 4.2" /></svg>
  if (name === 'user') return <svg {...props}><circle cx="12" cy="8" r="3.3" /><path d="M5.2 20c.7-3.1 3.1-4.8 6.8-4.8s6.1 1.7 6.8 4.8" /></svg>
  if (name === 'bag') return <svg {...props}><path d="M5 8.5h14l1 12H4l1-12Z" /><path d="M9 9V6a3 3 0 0 1 6 0v3" /></svg>
  if (name === 'menu') return <svg {...props}><path d="M4 7h16M4 12h16M4 17h16" /></svg>
  if (name === 'close') return <svg {...props}><path d="m6 6 12 12M18 6 6 18" /></svg>
  return <svg {...props}><path d="M5 12h14M13 6l6 6-6 6" /></svg>
}

function MainHome({ onAdminLogin }) {
  const [cartItems, setCartItems] = useState([])
  const [cartOpen, setCartOpen] = useState(false)
  const [accountOpen, setAccountOpen] = useState(false)
  const [user, setUser] = useState(null)
  const [searchOpen, setSearchOpen] = useState(false)
  const [searchTerm, setSearchTerm] = useState('')
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const visibleProducts = useMemo(() => {
    const term = searchTerm.trim().toLocaleLowerCase('pt')
    if (!term) return products
    return products.filter((product) => `${product.name} ${product.category}`.toLocaleLowerCase('pt').includes(term))
  }, [searchTerm])
  const cartCount = cartItems.reduce((total, item) => total + item.quantity, 0)
  const cartTotal = cartItems.reduce((total, item) => total + item.price * item.quantity, 0)
  const addToCart = (product) => {
    setCartItems((items) => {
      const existingItem = items.find((item) => item.name === product.name)
      if (existingItem) return items.map((item) => item.name === product.name ? { ...item, quantity: item.quantity + 1 } : item)
      return [...items, { ...product, quantity: 1 }]
    })
  }

  return (
    <div className="storefront">
      <div className="announcement-bar">
        <p>Elegância para todos os dias</p>
        <a href="#colecao">Descobre a nova coleção <span aria-hidden="true">↗</span></a>
      </div>

      <header className="site-header">
        <button className="icon-button menu-toggle" type="button" aria-label={mobileMenuOpen ? 'Fechar menu' : 'Abrir menu'} aria-expanded={mobileMenuOpen} onClick={() => setMobileMenuOpen((open) => !open)}>
          <Icon name={mobileMenuOpen ? 'close' : 'menu'} />
        </button>
        <nav className={`primary-nav${mobileMenuOpen ? ' is-open' : ''}`} aria-label="Navegação principal">
          <a href="#inicio" onClick={() => setMobileMenuOpen(false)}>Início</a>
          <a href="#colecao" onClick={() => setMobileMenuOpen(false)}>Coleção</a>
          <a href="#sobre" onClick={() => setMobileMenuOpen(false)}>A marca</a>
          <a href="#contacto" onClick={() => setMobileMenuOpen(false)}>Contacto</a>
        </nav>
        <a className="wordmark" href="#inicio" aria-label="Malvino Luxe — página inicial">Malvino <span>Luxe</span></a>
        <div className="header-actions">
          <button className={`icon-button search-toggle${searchOpen ? ' is-active' : ''}`} type="button" aria-label={searchOpen ? 'Fechar pesquisa' : 'Pesquisar produtos'} aria-expanded={searchOpen} onClick={() => setSearchOpen((open) => !open)}><Icon name="search" /></button>
          <button className="icon-button account-link" type="button" aria-label={user ? `Conta de ${user.name}` : 'Iniciar sessão ou registar'} onClick={() => setAccountOpen(true)}><Icon name="user" /></button>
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
            <p className="eyebrow"><span className="eyebrow-line" /> Coleção Primavera · 2026</p>
            <h1 id="hero-title">O essencial<br />bem vestido.</h1>
            <p className="hero-description">Peças intemporais, pensadas para acompanhar o teu ritmo e marcar presença em qualquer ocasião.</p>
            <a className="button button-dark" href="#colecao">Explorar coleção <Icon name="arrow" size={16} /></a>
            <div className="hero-note"><span>01</span><span className="note-rule" /><span>Estilo que permanece</span></div>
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
          {visibleProducts.length > 0 ? (
            <div className="product-grid">
              {visibleProducts.map((product, index) => (
                <article className="product-card" key={product.name}>
                  <div className="product-image-wrap">
                    <img src={product.image} alt={product.alt} loading="lazy" />
                    {product.label && <span className="product-label">{product.label}</span>}
                    <button className="quick-add" type="button" onClick={() => addToCart(product)} aria-label={`Adicionar ${product.name} ao saco`}><span>Adicionar</span><span aria-hidden="true">+</span></button>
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
          ) : <p className="empty-search">Não encontrámos produtos para “{searchTerm}”. Experimenta outra pesquisa.</p>}
        </section>

        <section className="brand-note" id="sobre">
          <p className="eyebrow">Menos, melhor</p>
          <p>Uma seleção cuidada de essenciais contemporâneos. <span>Feitos para usar, feitos para durar.</span></p>
          <a className="text-link" href="#colecao">Conhece a Malvino Luxe <Icon name="arrow" size={15} /></a>
        </section>
      </main>

      <footer className="site-footer" id="contacto">
        <a className="wordmark footer-wordmark" href="#inicio">Malvino <span>Luxe</span></a>
        <p>Veste o que fica.</p>
        <a href="mailto:ola@malvinoluxe.com">Fala connosco <Icon name="arrow" size={14} /></a>
        <span className="copyright">© {new Date().getFullYear()} Malvino Luxe</span>
      </footer>

      {cartOpen && (
        <div className="cart-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) setCartOpen(false) }}>
          <aside className="cart-drawer" role="dialog" aria-modal="true" aria-labelledby="cart-title">
            <div className="cart-heading"><div><p className="eyebrow">A tua seleção</p><h2 id="cart-title">Saco de compras <span>({cartCount})</span></h2></div><button type="button" onClick={() => setCartOpen(false)} aria-label="Fechar saco">×</button></div>
            {cartItems.length === 0 ? (
              <div className="cart-empty"><Icon name="bag" size={28} /><p>O teu saco está vazio.</p><button className="cart-continue" type="button" onClick={() => setCartOpen(false)}>Descobrir a coleção</button></div>
            ) : (
              <>
                <div className="cart-item-list">
                  {cartItems.map((item) => (
                    <article className="cart-item" key={item.name}>
                      <img src={item.image} alt={item.alt} />
                      <div className="cart-item-copy"><p className="product-category">{item.category}</p><h3>{item.name}</h3><p>{formatMzn(item.price)}</p>
                        <div className="cart-quantity"><button type="button" aria-label={`Diminuir quantidade de ${item.name}`} onClick={() => setCartItems((items) => items.flatMap((entry) => entry.name !== item.name ? [entry] : entry.quantity > 1 ? [{ ...entry, quantity: entry.quantity - 1 }] : []))}>−</button><span>{item.quantity}</span><button type="button" aria-label={`Aumentar quantidade de ${item.name}`} onClick={() => addToCart(item)}>+</button><button className="cart-remove" type="button" onClick={() => setCartItems((items) => items.filter((entry) => entry.name !== item.name))}>Remover</button></div>
                      </div>
                    </article>
                  ))}
                </div>
                <div className="cart-summary"><div><span>Subtotal</span><strong>{formatMzn(cartTotal)}</strong></div><p>Os custos de envio são calculados na finalização.</p><button type="button" onClick={() => setCartOpen(false)}>Continuar a comprar</button></div>
              </>
            )}
          </aside>
        </div>
      )}

      <AccountModal
        isOpen={accountOpen}
        onClose={() => setAccountOpen(false)}
        user={user}
        onAuthSuccess={setUser}
        onAdminLogin={(admin) => { setAccountOpen(false); onAdminLogin(admin) }}
        onLogout={() => { setUser(null); setAccountOpen(false) }}
      />
    </div>
  )
}

export default MainHome
