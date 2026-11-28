import { useEffect, useState } from 'react'
import { adminApi, listResults, normalizeImageUrl } from '../../services/api.js'
import { formatMzn } from '../../utils/currency.js'
import './MainAdmin.css'

const menuItems = [
  { id: 'overview', label: 'Visão geral', icon: '⌂' },
  { id: 'articles', label: 'Artigos', icon: '▦' },
  { id: 'customers', label: 'Clientes', icon: '♙' },
  { id: 'payments', label: 'Pagamentos', icon: '◇' },
  { id: 'orders', label: 'Encomendas', icon: '▤' },
  { id: 'reports', label: 'Relatórios', icon: '◷' },
  { id: 'settings', label: 'Definições', icon: '⚙' },
]

function toAdminArticle(product) {
  return {
    ...product,
    category: product.category_name || product.category?.name || 'Sem categoria',
    categoryId: product.category?.id || product.category,
    price: Number(product.price) || 0,
    image: normalizeImageUrl(product.image || product.image_url),
    status: product.stock === 0 ? 'Sem stock' : product.is_active ? 'Publicado' : 'Rascunho',
  }
}

function MainAdmin({ admin, token, onLogout }) {
  const [activeView, setActiveView] = useState('overview')
  const [articles, setArticles] = useState([])
  const [categories, setCategories] = useState([])
  const [customers, setCustomers] = useState([])
  const [payments, setPayments] = useState([])
  const [orders, setOrders] = useState([])
  const [isLoading, setIsLoading] = useState(true)
  const [dataError, setDataError] = useState('')
  const [articleError, setArticleError] = useState('')
  const [orderActionError, setOrderActionError] = useState('')
  const [savingOrderId, setSavingOrderId] = useState(null)
  const [showArticleForm, setShowArticleForm] = useState(false)
  const [editingArticle, setEditingArticle] = useState(null)
  const [selectedArticle, setSelectedArticle] = useState(null)
  const [isSavingArticle, setIsSavingArticle] = useState(false)
  const [articleImage, setArticleImage] = useState('')
  const [articleImageError, setArticleImageError] = useState('')

  useEffect(() => {
    let active = true
    Promise.all([
      adminApi.products(token),
      adminApi.categories(token),
      adminApi.customers(token),
      adminApi.payments(token),
      adminApi.orders(token),
    ])
      .then(([productData, categoryData, customerData, paymentData, orderData]) => {
        if (!active) return
        setArticles(listResults(productData).map(toAdminArticle))
        setCategories(listResults(categoryData))
        setCustomers(listResults(customerData))
        setPayments(listResults(paymentData))
        setOrders(listResults(orderData))
        setDataError('')
      })
      .catch((error) => { if (active) setDataError(error.message) })
      .finally(() => { if (active) setIsLoading(false) })
    return () => { active = false }
  }, [token])

  const activeItem = menuItems.find((item) => item.id === activeView) || menuItems[0]
  const saveArticle = async (event) => {
    event.preventDefault()
    const form = event.currentTarget
    const formData = new FormData(form)
    const categoryName = String(formData.get('category') || '').trim() || 'Sem categoria'
    setArticleError('')
    setIsSavingArticle(true)
    try {
      let category = categories.find((entry) => entry.name.toLocaleLowerCase('pt') === categoryName.toLocaleLowerCase('pt'))
      if (!category) {
        category = await adminApi.createCategory(token, { name: categoryName })
        setCategories((items) => [...items, category])
      }
      if (!formData.get('image')?.name) formData.delete('image')
      formData.set('category', String(category.id))
      const savedProduct = editingArticle
        ? await adminApi.updateProduct(token, editingArticle.id, formData)
        : await adminApi.createProduct(token, formData)
      const savedArticle = toAdminArticle(savedProduct)
      setArticles((items) => editingArticle
        ? items.map((item) => item.id === editingArticle.id ? savedArticle : item)
        : [savedArticle, ...items])
      setShowArticleForm(false)
      setEditingArticle(null)
      setArticleImage('')
      setArticleImageError('')
      form.reset()
    } catch (error) {
      setArticleError(error.message)
    } finally {
      setIsSavingArticle(false)
    }
  }

  const editArticle = (article) => {
    setEditingArticle(article)
    setArticleImage(article.image || '')
    setArticleImageError('')
    setArticleError('')
    setShowArticleForm(true)
  }

  const toggleArticlePublication = async (article) => {
    setArticleError('')
    try {
      const updated = await adminApi.updateProduct(token, article.id, { is_active: !article.is_active })
      const updatedArticle = toAdminArticle(updated)
      setArticles((items) => items.map((item) => item.id === article.id ? updatedArticle : item))
      if (selectedArticle?.id === article.id) setSelectedArticle(updatedArticle)
    } catch (error) {
      setArticleError(error.message)
    }
  }

  const removeArticle = async (article) => {
    if (!window.confirm(`Eliminar o artigo "${article.name}"? Esta acção não pode ser desfeita.`)) return
    setArticleError('')
    try {
      await adminApi.deleteProduct(token, article.id)
      setArticles((items) => items.filter((item) => item.id !== article.id))
      if (selectedArticle?.id === article.id) setSelectedArticle(null)
      if (editingArticle?.id === article.id) {
        setEditingArticle(null)
        setShowArticleForm(false)
        setArticleImage('')
      }
    } catch (error) {
      setArticleError(error.message)
    }
  }

  const updateOrder = async (order, changes) => {
    setOrderActionError('')
    setSavingOrderId(order.id)
    try {
      const updated = await adminApi.updateOrder(token, order.id, changes)
      setOrders((items) => items.map((item) => item.id === order.id ? updated : item))
      return updated
    } catch (error) {
      setOrderActionError(error.message)
      throw error
    } finally {
      setSavingOrderId(null)
    }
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
              {item.id === 'orders' && <span className="admin-nav-count">{orders.length}</span>}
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
          <div className="admin-page-heading"><div><p className="admin-overline">Malvino Luxe · Painel de controlo</p><h1>{activeItem.label}</h1><p className="admin-subtitle">{getDescription(activeView)}</p></div>{activeView === 'articles' && <button className="admin-primary-button" type="button" onClick={() => { if (showArticleForm) { setArticleImage(''); setArticleImageError(''); setArticleError(''); setEditingArticle(null) } else { setEditingArticle(null); setArticleImage('') } setShowArticleForm(!showArticleForm) }}>{showArticleForm ? 'Cancelar' : '+ Adicionar artigo'}</button>}</div>
          {isLoading && <p className="admin-data-message" role="status">A carregar dados do backend…</p>}
          {dataError && <p className="admin-data-message is-error" role="alert">{dataError}</p>}

          {activeView === 'overview' && <Overview onNavigate={setActiveView} orders={orders} articles={articles} customers={customers} />}
          {activeView === 'articles' && <Articles articles={articles} showForm={showArticleForm} editingArticle={editingArticle} onSave={saveArticle} isSaving={isSavingArticle} imagePreview={articleImage} imageError={articleImageError} error={articleError} onImageChange={handleArticleImageChange} onEdit={editArticle} onTogglePublication={toggleArticlePublication} onDelete={removeArticle} selectedArticle={selectedArticle} onViewDetails={setSelectedArticle} onCloseDetails={() => setSelectedArticle(null)} />}
          {activeView === 'customers' && <Customers customers={customers} />}
          {activeView === 'payments' && <Payments payments={payments} />}
          {activeView === 'orders' && <Orders orders={orders} onUpdateOrder={updateOrder} savingOrderId={savingOrderId} error={orderActionError} />}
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

function Overview({ onNavigate, orders, articles, customers }) {
  const sales = orders.reduce((total, order) => total + Number(order.total || 0), 0)
  return (
    <>
      <section className="admin-stat-grid" aria-label="Indicadores da loja">
        <Stat label="Vendas registadas" value={formatMzn(sales)} change={orders.length} detail="encomendas no backend" />
        <Stat label="Encomendas" value={orders.length} change="Dados reais" detail="registadas na loja" />
        <Stat label="Clientes" value={customers.length} change="Dados reais" detail="contas registadas" />
        <Stat label="Artigos activos" value={articles.filter((article) => article.status === 'Publicado').length} change={articles.length} detail="artigos no catalogo" subdued />
      </section>
      <section className="admin-panel">
        <div className="admin-panel-heading"><div><h2>Encomendas recentes</h2><p>Ultima atividade da loja</p></div><button type="button" onClick={() => onNavigate('orders')}>Ver todas <span aria-hidden="true">→</span></button></div>
        <OrderTable orders={orders.slice(0, 5)} />
      </section>
      <section className="admin-panel admin-welcome-panel"><div className="admin-welcome-icon">✳</div><div><p className="admin-overline">Tudo num so lugar</p><h2>Bem-vindo ao painel Malvino Luxe</h2><p>Os dados apresentados sao carregados do backend.</p></div><span className="admin-welcome-mark">ML</span></section>
    </>
  )
}

function Stat({ label, value, change, detail, subdued = false }) {
  return <article className="admin-stat"><div className="admin-stat-top"><span>{label}</span><span className={subdued ? 'admin-stat-neutral' : 'admin-stat-change'}>{subdued ? '!' : '↗'} {change}</span></div><strong>{value}</strong><p>{detail}</p></article>
}

function Articles({
  articles,
  showForm,
  editingArticle,
  onSave,
  isSaving,
  imagePreview,
  imageError,
  error,
  onImageChange,
  onEdit,
  onTogglePublication,
  onDelete,
  selectedArticle,
  onViewDetails,
  onCloseDetails,
}) {
  const [categoryFilter, setCategoryFilter] = useState('all')
  const categories = [...new Set(articles.map((article) => article.category).filter(Boolean))].sort((left, right) => left.localeCompare(right, 'pt'))
  const filteredArticles = categoryFilter === 'all' ? articles : articles.filter((article) => article.category === categoryFilter)

  return (
    <section className="admin-panel">
      {showForm && (
        <form key={editingArticle?.id || 'new-article'} className="admin-article-form" onSubmit={onSave}>
          <label>Nome do artigo<input name="name" required defaultValue={editingArticle?.name || ''} placeholder="Ex.: Blazer de linho" /></label>
          <label>Categoria<input name="category" defaultValue={editingArticle?.category || ''} placeholder="Ex.: Alfaiataria" /></label>
          <label>Preco (MZN)<input name="price" type="number" min="0" step="0.01" required defaultValue={editingArticle?.price ?? ''} placeholder="0,00" /></label>
          <label>Stock<input name="stock" type="number" min="0" defaultValue={editingArticle?.stock ?? 0} /></label>
          <label className="admin-image-upload">Fotografia do artigo<input name="image" type="file" accept="image/*" onChange={onImageChange} /><span className="admin-image-help">JPG, PNG ou WebP - ate 5 MB</span>{imagePreview && <span className="admin-image-preview"><img src={imagePreview} alt="Pre-visualizacao do artigo" /><span>{editingArticle?.image ? 'Imagem actual; escolhe outra para substituir' : 'Imagem seleccionada'}</span></span>}{imageError && <span className="admin-image-error" role="alert">{imageError}</span>}</label>
          <button className="admin-primary-button" type="submit" disabled={isSaving}>{isSaving ? 'A guardar...' : editingArticle ? 'Actualizar artigo' : 'Guardar artigo'}</button>
        </form>
      )}
      {error && <p className="admin-data-message is-error" role="alert">{error}</p>}
      <div className="admin-panel-heading"><div><h2>Catalogo de artigos</h2><p>{filteredArticles.length} de {articles.length} artigos</p></div><label className="admin-category-filter">Categoria<select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}><option value="all">Todas as categorias</option>{categories.map((category) => <option key={category} value={category}>{category}</option>)}</select></label></div>
      <div className="admin-table-scroll">
        <table className="admin-table">
          <thead><tr><th>Artigo</th><th>Categoria</th><th>Preco</th><th>Stock</th><th>Estado</th><th>Accoes</th></tr></thead>
          <tbody>{filteredArticles.map((article) => (
            <tr key={article.id}>
              <td><span className="admin-product-thumb">{article.image ? <img src={article.image} alt={article.alt || article.name} /> : article.name.slice(0, 1)}</span><strong>{article.name}</strong></td>
              <td>{article.category}</td>
              <td>{formatMzn(article.price)}</td>
              <td>{article.stock}</td>
              <td><span className={'admin-status-pill ' + (article.status === 'Sem stock' ? 'is-muted' : article.is_active ? '' : 'is-pending')}>{article.status}</span></td>
              <td><div className="admin-row-actions">
                <button className="admin-action-button" type="button" onClick={() => onTogglePublication(article)}>{article.is_active ? 'Despublicar' : 'Publicar'}</button>
                <button className="admin-action-button" type="button" onClick={() => onEdit(article)}>Editar</button>
                <button className="admin-action-button" type="button" onClick={() => onViewDetails(article)}>Detalhes</button>
                <button className="admin-action-button is-danger" type="button" onClick={() => onDelete(article)}>Eliminar</button>
              </div></td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      {articles.length === 0 ? <p className="admin-data-message">Ainda nao existem artigos. Adiciona o primeiro artigo ao catalogo.</p> : filteredArticles.length === 0 && <p className="admin-data-message">Nao ha artigos nesta categoria.</p>}
      {selectedArticle && (
        <div className="admin-modal-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) onCloseDetails() }}>
          <section className="admin-detail-modal" role="dialog" aria-modal="true" aria-labelledby="article-detail-title">
            <button className="admin-detail-close" type="button" aria-label="Fechar detalhes" onClick={onCloseDetails}>×</button>
            <p className="admin-overline">Detalhes do artigo</p>
            <h2 id="article-detail-title">{selectedArticle.name}</h2>
            <div className="admin-detail-content">
              {selectedArticle.image ? <img className="admin-detail-image" src={selectedArticle.image} alt={selectedArticle.alt || selectedArticle.name} /> : <div className="admin-detail-image-placeholder">{selectedArticle.name.slice(0, 1)}</div>}
              <dl className="admin-detail-list">
                <div><dt>Categoria</dt><dd>{selectedArticle.category}</dd></div>
                <div><dt>Preco</dt><dd>{formatMzn(selectedArticle.price)}</dd></div>
                <div><dt>Stock</dt><dd>{selectedArticle.stock}</dd></div>
                <div><dt>Estado</dt><dd>{selectedArticle.status}</dd></div>
                <div><dt>Publicacao</dt><dd>{selectedArticle.is_active ? 'Publicado' : 'Rascunho'}</dd></div>
                {selectedArticle.description && <div><dt>Descricao</dt><dd>{selectedArticle.description}</dd></div>}
                {selectedArticle.alt && <div><dt>Texto alternativo da imagem</dt><dd>{selectedArticle.alt}</dd></div>}
                <div><dt>Actualizado</dt><dd>{selectedArticle.updated_at ? new Date(selectedArticle.updated_at).toLocaleString('pt-MZ') : '-'}</dd></div>
              </dl>
            </div>
            <div className="admin-detail-actions">
              <button className="admin-primary-button" type="button" onClick={() => { onCloseDetails(); onEdit(selectedArticle) }}>Editar artigo</button>
              <button className="admin-secondary-button" type="button" onClick={onCloseDetails}>Fechar</button>
            </div>
          </section>
        </div>
      )}
    </section>
  )
}

function Customers({ customers }) {
  return <section className="admin-panel"><div className="admin-panel-heading"><div><h2>Clientes registados</h2><p>{customers.length} contas devolvidas pelo backend</p></div></div><div className="admin-table-scroll"><table className="admin-table"><thead><tr><th>Cliente</th><th>Contacto</th><th>Registo</th></tr></thead><tbody>{customers.map((customer) => <tr key={customer.id}><td><span className="admin-customer-avatar">{customer.name.slice(0, 1)}</span><span className="admin-customer-copy"><strong>{customer.name}</strong><small>{customer.email}</small></span></td><td>{customer.contact}</td><td>{customer.created_at ? new Date(customer.created_at).toLocaleDateString('pt-MZ') : '-'}</td></tr>)}</tbody></table></div>{customers.length === 0 && <p className="admin-data-message">Ainda nao existem clientes registados.</p>}</section>
}

const orderStatusOptions = [
  { value: 'pending', label: 'Pendente' },
  { value: 'processing', label: 'A processar' },
  { value: 'shipped', label: 'Enviada' },
  { value: 'delivered', label: 'Entregue' },
  { value: 'cancelled', label: 'Cancelada' },
]

function Payments({ payments }) {
  return (
    <section className="admin-panel">
      <div className="admin-panel-heading"><div><h2>Pagamentos</h2><p>Consulta os estados confirmados automaticamente pelo provedor.</p></div></div>
      <div className="admin-table-scroll"><table className="admin-table"><thead><tr><th>Referencia</th><th>Encomenda</th><th>Metodo</th><th>Valor</th><th>Estado</th></tr></thead><tbody>{payments.map((payment) => (
        <tr key={payment.id}><td><strong>{payment.reference}</strong></td><td>{payment.order_number}</td><td>{payment.method_label || payment.method}</td><td>{formatMzn(payment.amount)}</td><td>{payment.status_label || payment.status}</td></tr>
      ))}</tbody></table></div>
      {payments.length === 0 && <p className="admin-data-message">Os pagamentos confirmados aparecerao aqui automaticamente.</p>}
    </section>
  )
}

function Orders({ orders, onUpdateOrder, savingOrderId, error }) {
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [selectedOrder, setSelectedOrder] = useState(null)
  const query = search.trim().toLocaleLowerCase('pt')
  const filteredOrders = orders.filter((order) => {
    const matchesStatus = statusFilter === 'all' || order.status === statusFilter
    const matchesSearch = !query || `${order.order_number} ${order.customer_name} ${order.customer_email}`.toLocaleLowerCase('pt').includes(query)
    return matchesStatus && matchesSearch
  })

  const updateSelectedOrder = async (changes) => {
    const updated = await onUpdateOrder(selectedOrder, changes)
    if (updated) setSelectedOrder(updated)
    return updated
  }

  return (
    <section className="admin-panel">
      <div className="admin-panel-heading admin-order-heading"><div><h2>Todas as encomendas</h2><p>{filteredOrders.length} de {orders.length} encomendas</p></div><div className="admin-order-filters"><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Pesquisar encomenda ou cliente" aria-label="Pesquisar encomendas" /><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filtrar encomendas por estado"><option value="all">Todos os estados</option>{orderStatusOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></div></div>
      {error && <p className="admin-data-message is-error" role="alert">{error}</p>}
      <OrderTable orders={filteredOrders} editable onStatusChange={(order, status) => onUpdateOrder(order, { status }).catch(() => {})} onViewDetails={setSelectedOrder} savingOrderId={savingOrderId} />
      {orders.length === 0 && <p className="admin-data-message">Ainda nao existem encomendas.</p>}
      {orders.length > 0 && filteredOrders.length === 0 && <p className="admin-data-message">Nao foram encontradas encomendas com estes filtros.</p>}
      {selectedOrder && <OrderDetails order={selectedOrder} saving={savingOrderId === selectedOrder.id} onClose={() => setSelectedOrder(null)} onUpdate={updateSelectedOrder} />}
    </section>
  )
}

function OrderTable({ orders, editable = false, onStatusChange, onViewDetails, savingOrderId }) {
  return <div className="admin-table-scroll"><table className="admin-table"><thead><tr><th>Encomenda</th><th>Cliente</th><th>Data</th><th>Total</th><th>Estado</th>{editable && <th>Gestao</th>}</tr></thead><tbody>{orders.map((order) => {
    const status = order.status_label || order.status || '-'
    const date = order.created_at ? new Date(order.created_at).toLocaleDateString('pt-MZ') : order.date || '-'
    return <tr key={order.id || order.order_number}><td><strong>{order.order_number || order.id}</strong></td><td><span className="admin-order-customer">{order.customer_name || order.customer || '-'}</span><small className="admin-order-email">{order.customer_email}</small></td><td>{date}</td><td>{formatMzn(order.total || 0)}</td><td>{editable ? <select className="admin-inline-select" aria-label={'Estado da encomenda ' + order.order_number} value={order.status} disabled={savingOrderId === order.id} onChange={(event) => onStatusChange(order, event.target.value)}>{orderStatusOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select> : <span className={'admin-status-pill ' + (order.status === 'pending' || order.status === 'processing' ? 'is-pending' : order.status === 'cancelled' ? 'is-muted' : '')}>{status}</span>}</td>{editable && <td><button className="admin-action-button" type="button" onClick={() => onViewDetails(order)}>Detalhes</button></td>}</tr>
  })}</tbody></table></div>
}

function OrderDetails({ order, saving, onClose, onUpdate }) {
  const [notes, setNotes] = useState(order.notes || '')
  const [isSavingNotes, setIsSavingNotes] = useState(false)
  const [localError, setLocalError] = useState('')

  useEffect(() => { setNotes(order.notes || '') }, [order.id, order.updated_at])

  const saveNotes = async (event) => {
    event.preventDefault()
    setLocalError('')
    setIsSavingNotes(true)
    try { await onUpdate({ notes }) } catch (saveError) { setLocalError(saveError.message) } finally { setIsSavingNotes(false) }
  }

  return (
    <div className="admin-modal-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="admin-detail-modal admin-order-detail-modal" role="dialog" aria-modal="true" aria-labelledby="order-detail-title">
        <button className="admin-detail-close" type="button" aria-label="Fechar detalhes da encomenda" onClick={onClose}>x</button>
        <p className="admin-overline">Gestao de encomenda</p><h2 id="order-detail-title">{order.order_number}</h2>
        <div className="admin-order-detail-grid"><div><span>Cliente</span><strong>{order.customer_name || '-'}</strong><small>{order.customer_email || '-'}</small><small>{order.customer_contact || '-'}</small></div><div><span>Data</span><strong>{order.created_at ? new Date(order.created_at).toLocaleString('pt-MZ') : '-'}</strong></div><div><span>Total</span><strong>{formatMzn(order.total)}</strong></div></div>
        <label className="admin-order-status-control">Estado da encomenda<select value={order.status} disabled={saving} onChange={async (event) => { try { await onUpdate({ status: event.target.value }) } catch (updateError) { setLocalError(updateError.message) } }}>{orderStatusOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></label>
        <h3 className="admin-order-section-title">Artigos</h3>
        <div className="admin-order-items">{(order.items || []).map((item) => <div className="admin-order-item" key={item.id}><span><strong>{item.product_name}</strong><small>{item.quantity} x {formatMzn(item.unit_price)}</small></span><strong>{formatMzn(item.line_total ?? Number(item.unit_price) * Number(item.quantity))}</strong></div>)}</div>
        <div className="admin-order-totals"><p><span>Subtotal</span><strong>{formatMzn(order.subtotal)}</strong></p><p><span>Entrega</span><strong>{formatMzn(order.delivery_fee)}</strong></p><p><span>Total</span><strong>{formatMzn(order.total)}</strong></p></div>
        <h3 className="admin-order-section-title">Pagamentos</h3>
        {order.payments?.length ? <div className="admin-order-payments">{order.payments.map((payment) => <div key={payment.id}><span><strong>{payment.reference}</strong><small>{payment.method_label || payment.method} / {payment.status_label || payment.status}</small></span><strong>{formatMzn(payment.amount)}</strong></div>)}</div> : <p className="admin-order-empty">Aguardando o pagamento e a confirmação automática do provedor.</p>}
        <form className="admin-order-notes" onSubmit={saveNotes}><label>Nota visivel ao cliente<textarea rows="3" value={notes} onChange={(event) => setNotes(event.target.value)} placeholder="Escreve uma atualizacao para o cliente" /></label>{(localError) && <p className="admin-data-message is-error" role="alert">{localError}</p>}<button className="admin-primary-button" type="submit" disabled={isSavingNotes}>{isSavingNotes ? 'A guardar...' : 'Guardar nota'}</button></form>
        <div className="admin-detail-actions"><button className="admin-secondary-button" type="button" onClick={onClose}>Fechar</button></div>
      </section>
    </div>
  )
}

function Reports() {
  return <section className="admin-panel admin-report-panel"><div className="admin-panel-heading"><div><h2>Resumo de vendas</h2><p>Desempenho dos últimos 7 dias</p></div><div className="admin-table-filter">Últimos 7 dias⌄</div></div><div className="admin-bars" aria-label="Gráfico demonstrativo de vendas"><div style={{ height: '43%' }}><span>Seg</span></div><div style={{ height: '68%' }}><span>Ter</span></div><div style={{ height: '52%' }}><span>Qua</span></div><div style={{ height: '82%' }}><span>Qui</span></div><div style={{ height: '61%' }}><span>Sex</span></div><div style={{ height: '100%' }}><span>Sáb</span></div><div style={{ height: '73%' }}><span>Dom</span></div></div><p className="admin-report-caption">Dados ilustrativos para demonstração do painel.</p></section>
}

function Settings({ admin }) {
  return <section className="admin-panel admin-settings"><div className="admin-panel-heading"><div><h2>Preferencias do painel</h2><p>Informacoes da sessao administrativa</p></div></div><div className="admin-setting-row"><div><strong>Email do administrador</strong><p>Conta autenticada no backend</p></div><span>{admin?.email || '-'}</span></div><div className="admin-setting-row"><div><strong>Estado da loja</strong><p>Disponibilidade da loja para clientes</p></div><span className="admin-status-pill">Activa</span></div><div className="admin-setting-row"><div><strong>Autenticacao</strong><p>A sessao usa um token emitido pela API Django.</p></div><span className="admin-status-pill">Backend</span></div></section>
}

export default MainAdmin
