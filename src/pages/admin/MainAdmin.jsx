import { useState } from 'react'
import { formatMzn } from '../../utils/currency.js'
import './MainAdmin.css'

const initialArticles = [
  { name: 'Blazer de linho', category: 'Alfaiataria', price: 89, stock: 18, status: 'Publicado' },
  { name: 'Calças de corte clássico', category: 'Essenciais', price: 64, stock: 24, status: 'Publicado' },
  { name: 'Colete de lã texturada', category: 'Alfaiataria', price: 72, stock: 9, status: 'Publicado' },
  { name: 'Camisa Oxford', category: 'Essenciais', price: 48, stock: 0, status: 'Sem stock' },
]

const menuItems = [
  { id: 'overview', label: 'Visão geral', icon: '⌂' },
  { id: 'articles', label: 'Artigos', icon: '▦' },
  { id: 'customers', label: 'Clientes', icon: '♙' },
  { id: 'payments', label: 'Pagamentos', icon: '◇' },
  { id: 'orders', label: 'Encomendas', icon: '▤' },
  { id: 'reports', label: 'Relatórios', icon: '◷' },
  { id: 'settings', label: 'Definições', icon: '⚙' },
]

const sampleOrders = [
  { id: '#CL-1048', customer: 'Marta António', date: '26 Nov 2026', total: 153, status: 'A processar' },
  { id: '#CL-1047', customer: 'João Matola', date: '25 Nov 2026', total: 89, status: 'Enviada' },
  { id: '#CL-1046', customer: 'Inês Mucavele', date: '24 Nov 2026', total: 112, status: 'Entregue' },
]

function MainAdmin({ admin, onLogout }) {
  const [activeView, setActiveView] = useState('overview')
  const [articles, setArticles] = useState(initialArticles)
  const [showArticleForm, setShowArticleForm] = useState(false)
  const [articleImage, setArticleImage] = useState('')
  const [articleImageError, setArticleImageError] = useState('')

  const activeItem = menuItems.find((item) => item.id === activeView) || menuItems[0]
  const addArticle = (event) => {
    event.preventDefault()
    const data = new FormData(event.currentTarget)
    const price = Number(data.get('price'))
    setArticles((items) => [...items, {
      name: String(data.get('name')).trim(),
      category: String(data.get('category')).trim() || 'Sem categoria',
      price,
      stock: Number(data.get('stock')) || 0,
      image: articleImage,
      status: Number(data.get('stock')) > 0 ? 'Publicado' : 'Sem stock',
    }])
    setShowArticleForm(false)
    setArticleImage('')
    setArticleImageError('')
    event.currentTarget.reset()
  }

  const handleArticleImageChange = (event) => {
    const file = event.target.files?.[0]
    setArticleImageError('')

    if (!file) {
      setArticleImage('')
      return
    }

    if (!file.type.startsWith('image/')) {
      setArticleImage('')
      setArticleImageError('Escolhe um ficheiro de imagem válido.')
      event.target.value = ''
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setArticleImage('')
      setArticleImageError('A imagem não pode ultrapassar 5 MB.')
      event.target.value = ''
      return
    }

    const reader = new FileReader()
    reader.onload = () => setArticleImage(String(reader.result))
    reader.onerror = () => setArticleImageError('Não foi possível carregar esta imagem.')
    reader.readAsDataURL(file)
  }

  return (
    <div className="admin-app">
      <aside className="admin-sidebar">
        <a className="admin-brand" href="#admin-home" onClick={() => setActiveView('overview')}>Malvino <span>Luxe</span><small>ADMINISTRAÇÃO</small></a>
        <p className="admin-menu-label">GESTÃO DA LOJA</p>
        <nav className="admin-nav" aria-label="Menu de administração">
          {menuItems.map((item) => (
            <button className={activeView === item.id ? 'is-active' : ''} type="button" key={item.id} onClick={() => setActiveView(item.id)}>
              <span className="admin-nav-icon" aria-hidden="true">{item.icon}</span><span>{item.label}</span>
              {item.id === 'orders' && <span className="admin-nav-count">4</span>}
            </button>
          ))}
        </nav>
        <div className="admin-sidebar-bottom"><span className="admin-status-dot" /> Loja online <span className="admin-status-label">Activa</span></div>
      </aside>

      <div className="admin-workspace">
        <header className="admin-topbar">
          <div className="admin-breadcrumb"><span>Painel</span><span>/</span><strong>{activeItem.label}</strong></div>
          <div className="admin-top-actions"><a href="/" className="admin-store-link">Ver loja ↗</a><span className="admin-avatar" aria-hidden="true">{(admin?.email || 'A').slice(0, 1).toUpperCase()}</span><div className="admin-identity"><strong>Administrador</strong><span>{admin?.email || 'admin@malvinoluxe.com'}</span></div><button type="button" className="admin-logout" onClick={onLogout}>Sair</button></div>
        </header>

        <main className="admin-main">
          <div className="admin-page-heading"><div><p className="admin-overline">Malvino Luxe · Painel de controlo</p><h1>{activeItem.label}</h1><p className="admin-subtitle">{getDescription(activeView)}</p></div>{activeView === 'articles' && <button className="admin-primary-button" type="button" onClick={() => { if (showArticleForm) { setArticleImage(''); setArticleImageError('') } setShowArticleForm(!showArticleForm) }}>{showArticleForm ? 'Cancelar' : '+ Adicionar artigo'}</button>}</div>

          {activeView === 'overview' && <Overview onNavigate={setActiveView} />}
          {activeView === 'articles' && <Articles articles={articles} showForm={showArticleForm} onAdd={addArticle} imagePreview={articleImage} imageError={articleImageError} onImageChange={handleArticleImageChange} />}
          {activeView === 'customers' && <Customers />}
          {activeView === 'payments' && <Payments />}
          {activeView === 'orders' && <Orders />}
          {activeView === 'reports' && <Reports />}
          {activeView === 'settings' && <Settings admin={admin} />}
        </main>
      </div>
    </div>
  )
}

function getDescription(view) {
  const descriptions = {
    overview: 'Acompanha o desempenho e a atividade recente da tua loja.',
    articles: 'Gere o catálogo, os preços e o stock dos teus artigos.',
    customers: 'Consulta os clientes registados na Malvino Luxe.',
    payments: 'Acompanha os pagamentos e os respetivos estados.',
    orders: 'Gere e acompanha as encomendas da loja.',
    reports: 'Analisa as vendas e o desempenho da loja.',
    settings: 'Configura as preferências do painel administrativo.',
  }
  return descriptions[view] || ''
}

function Overview({ onNavigate }) {
  return (
    <>
      <section className="admin-stat-grid" aria-label="Indicadores da loja">
        <Stat label="Vendas este mês" value={formatMzn(12480)} change="+12,8%" detail="em relação ao mês passado" />
        <Stat label="Encomendas" value="148" change="+8,2%" detail="este mês" />
        <Stat label="Clientes" value="326" change="+18" detail="novos este mês" />
        <Stat label="Artigos activos" value="42" change="4" detail="com stock baixo" subdued />
      </section>
      <section className="admin-panel">
        <div className="admin-panel-heading"><div><h2>Encomendas recentes</h2><p>Última atividade da loja</p></div><button type="button" onClick={() => onNavigate('orders')}>Ver todas <span aria-hidden="true">→</span></button></div>
        <OrderTable orders={sampleOrders} />
      </section>
      <section className="admin-panel admin-welcome-panel"><div className="admin-welcome-icon">✳</div><div><p className="admin-overline">Tudo num só lugar</p><h2>Bem-vindo ao painel Malvino Luxe</h2><p>Usa o menu para gerir artigos, clientes, pagamentos e encomendas da loja.</p></div><span className="admin-welcome-mark">ML</span></section>
    </>
  )
}

function Stat({ label, value, change, detail, subdued = false }) {
  return <article className="admin-stat"><div className="admin-stat-top"><span>{label}</span><span className={subdued ? 'admin-stat-neutral' : 'admin-stat-change'}>{subdued ? '!' : '↗'} {change}</span></div><strong>{value}</strong><p>{detail}</p></article>
}

function Articles({ articles, showForm, onAdd, imagePreview, imageError, onImageChange }) {
  return (
    <section className="admin-panel">
      {showForm && <form className="admin-article-form" onSubmit={onAdd}><label>Nome do artigo<input name="name" required placeholder="Ex.: Blazer de linho" /></label><label>Categoria<input name="category" placeholder="Ex.: Alfaiataria" /></label><label>Preço (MZN)<input name="price" type="number" min="0" step="0.01" required placeholder="0,00" /></label><label>Stock<input name="stock" type="number" min="0" defaultValue="0" /></label><label className="admin-image-upload">Fotografia do artigo<input name="image" type="file" accept="image/*" onChange={onImageChange} /><span className="admin-image-help">JPG, PNG ou WebP · até 5 MB</span>{imagePreview && <span className="admin-image-preview"><img src={imagePreview} alt="Pré-visualização do artigo" /><span>Imagem selecionada</span></span>}{imageError && <span className="admin-image-error" role="alert">{imageError}</span>}</label><button className="admin-primary-button" type="submit">Guardar artigo</button></form>}
      <div className="admin-panel-heading"><div><h2>Catálogo de artigos</h2><p>{articles.length} artigos no catálogo</p></div><div className="admin-table-filter">Todos os artigos⌄</div></div>
      <div className="admin-table-scroll"><table className="admin-table"><thead><tr><th>Artigo</th><th>Categoria</th><th>Preço</th><th>Stock</th><th>Estado</th><th></th></tr></thead><tbody>{articles.map((article, index) => <tr key={`${article.name}-${index}`}><td><span className="admin-product-thumb">{article.image ? <img src={article.image} alt={article.name} /> : article.name.slice(0, 1)}</span><strong>{article.name}</strong></td><td>{article.category}</td><td>{formatMzn(article.price)}</td><td>{article.stock}</td><td><span className={`admin-status-pill ${article.status === 'Sem stock' ? 'is-muted' : ''}`}>{article.status}</span></td><td><button className="admin-row-action" type="button" aria-label={`Mais opções para ${article.name}`}>•••</button></td></tr>)}</tbody></table></div>
    </section>
  )
}

function Customers() {
  const customers = [{ name: 'Marta António', email: 'marta@email.com', orders: 8, spent: 642 }, { name: 'João Matola', email: 'joao@email.com', orders: 4, spent: 318 }, { name: 'Inês Mucavele', email: 'ines@email.com', orders: 6, spent: 507 }, { name: 'Paulo Nhantumbo', email: 'paulo@email.com', orders: 2, spent: 136 }]
  return <section className="admin-panel"><div className="admin-panel-heading"><div><h2>Clientes registados</h2><p>326 clientes na loja</p></div><div className="admin-table-filter">Pesquisar cliente⌕</div></div><div className="admin-table-scroll"><table className="admin-table"><thead><tr><th>Cliente</th><th>Encomendas</th><th>Total gasto</th><th>Estado</th></tr></thead><tbody>{customers.map((customer) => <tr key={customer.email}><td><span className="admin-customer-avatar">{customer.name.slice(0, 1)}</span><span className="admin-customer-copy"><strong>{customer.name}</strong><small>{customer.email}</small></span></td><td>{customer.orders}</td><td>{formatMzn(customer.spent)}</td><td><span className="admin-status-pill">Activo</span></td></tr>)}</tbody></table></div></section>
}

function Payments() {
  const payments = [{ id: 'PAY-83410', order: '#CL-1048', method: 'Cartão bancário', amount: 153, status: 'Confirmado' }, { id: 'PAY-83409', order: '#CL-1047', method: 'Transferência', amount: 89, status: 'Pendente' }, { id: 'PAY-83408', order: '#CL-1046', method: 'Carteira móvel', amount: 112, status: 'Confirmado' }]
  return <section className="admin-panel"><div className="admin-panel-heading"><div><h2>Movimentos recentes</h2><p>Pagamentos recebidos e pendentes</p></div><div className="admin-table-filter">Últimos 30 dias⌄</div></div><div className="admin-table-scroll"><table className="admin-table"><thead><tr><th>Referência</th><th>Encomenda</th><th>Método</th><th>Valor</th><th>Estado</th></tr></thead><tbody>{payments.map((payment) => <tr key={payment.id}><td><strong>{payment.id}</strong></td><td>{payment.order}</td><td>{payment.method}</td><td>{formatMzn(payment.amount)}</td><td><span className={`admin-status-pill ${payment.status === 'Pendente' ? 'is-pending' : ''}`}>{payment.status}</span></td></tr>)}</tbody></table></div></section>
}

function Orders() {
  return <section className="admin-panel"><div className="admin-panel-heading"><div><h2>Todas as encomendas</h2><p>148 encomendas este mês</p></div><div className="admin-table-filter">Todos os estados⌄</div></div><OrderTable orders={sampleOrders} /></section>
}

function OrderTable({ orders }) {
  return <div className="admin-table-scroll"><table className="admin-table"><thead><tr><th>Encomenda</th><th>Cliente</th><th>Data</th><th>Total</th><th>Estado</th></tr></thead><tbody>{orders.map((order) => <tr key={order.id}><td><strong>{order.id}</strong></td><td>{order.customer}</td><td>{order.date}</td><td>{formatMzn(order.total)}</td><td><span className={`admin-status-pill ${order.status === 'A processar' ? 'is-pending' : ''}`}>{order.status}</span></td></tr>)}</tbody></table></div>
}

function Reports() {
  return <section className="admin-panel admin-report-panel"><div className="admin-panel-heading"><div><h2>Resumo de vendas</h2><p>Desempenho dos últimos 7 dias</p></div><div className="admin-table-filter">Últimos 7 dias⌄</div></div><div className="admin-bars" aria-label="Gráfico demonstrativo de vendas"><div style={{ height: '43%' }}><span>Seg</span></div><div style={{ height: '68%' }}><span>Ter</span></div><div style={{ height: '52%' }}><span>Qua</span></div><div style={{ height: '82%' }}><span>Qui</span></div><div style={{ height: '61%' }}><span>Sex</span></div><div style={{ height: '100%' }}><span>Sáb</span></div><div style={{ height: '73%' }}><span>Dom</span></div></div><p className="admin-report-caption">Dados ilustrativos para demonstração do painel.</p></section>
}

function Settings({ admin }) {
  return <section className="admin-panel admin-settings"><div className="admin-panel-heading"><div><h2>Preferências do painel</h2><p>Informações da sessão administrativa</p></div></div><div className="admin-setting-row"><div><strong>Email do administrador</strong><p>Conta utilizada nesta sessão</p></div><span>{admin?.email || 'admin@malvinoluxe.com'}</span></div><div className="admin-setting-row"><div><strong>Estado da loja</strong><p>Disponibilidade da loja para clientes</p></div><span className="admin-status-pill">Activa</span></div><div className="admin-setting-row"><div><strong>Autenticação</strong><p>O acesso demonstrativo será substituído pela autenticação do servidor.</p></div><span className="admin-status-pill is-pending">Demonstração</span></div></section>
}

export default MainAdmin
