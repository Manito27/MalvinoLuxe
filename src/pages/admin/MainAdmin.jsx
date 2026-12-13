import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { adminApi, listResults, normalizeImageUrl } from '../../services/api.js'
import { formatCurrency } from '../../utils/currency.js'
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
  const [dataRevision, setDataRevision] = useState(0)
  const [dataError, setDataError] = useState('')
  const [articleError, setArticleError] = useState('')
  const [orderActionError, setOrderActionError] = useState('')
  const [savingOrderId, setSavingOrderId] = useState(null)
  const [approvingPaymentId, setApprovingPaymentId] = useState(null)
  const [previewingPaymentId, setPreviewingPaymentId] = useState(null)
  const [printingPaymentId, setPrintingPaymentId] = useState(null)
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
  }, [token, dataRevision])

  const refreshData = () => {
    setIsLoading(true)
    setDataError('')
    setDataRevision((revision) => revision + 1)
  }

  const activeItem = menuItems.find((item) => item.id === activeView) || menuItems[0]
  const closeArticleForm = () => {
    setShowArticleForm(false)
    setEditingArticle(null)
    setArticleImage('')
    setArticleImageError('')
    setArticleError('')
  }

  const saveArticle = async (event) => {
    event.preventDefault()
    if (isSavingArticle) return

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
      if (editingArticle) {
        if (Number(formData.get('stock')) === editingArticle.stock) formData.delete('stock')
        else formData.set('expected_stock', String(editingArticle.stock))
      }
      const savedProduct = editingArticle
        ? await adminApi.updateProduct(token, editingArticle.id, formData)
        : await adminApi.createProduct(token, formData)
      const savedArticle = toAdminArticle(savedProduct)
      setArticles((items) => editingArticle
        ? items.map((item) => item.id === editingArticle.id ? savedArticle : item)
        : [savedArticle, ...items])
      closeArticleForm()
    } catch (error) {
      setArticleError(error.message)
    } finally {
      setIsSavingArticle(false)
    }
  }

  const toggleArticleForm = () => {
    if (showArticleForm) {
      closeArticleForm()
      return
    }
    setArticleError('')
    setShowArticleForm(true)
  }

  const editArticle = (article) => {
    setShowArticleForm(false)
    setEditingArticle(article)
    setArticleImage(article.image || '')
    setArticleImageError('')
    setArticleError('')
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
      const affectedPayments = new Map((updated.payments || []).map((payment) => [payment.id, payment]))
      setPayments((items) => items.map((payment) => affectedPayments.has(payment.id)
        ? { ...payment, ...affectedPayments.get(payment.id) }
        : payment))
      return updated
    } catch (error) {
      setOrderActionError(error.message)
      throw error
    } finally {
      setSavingOrderId(null)
    }
  }

  const approveManualPayment = async (payment) => {
    setOrderActionError('')
    setApprovingPaymentId(payment.id)
    try {
      const updated = await adminApi.approveManualPayment(token, payment.id)
      setPayments((items) => items.map((item) => item.id === payment.id ? updated : item))
      setOrders((items) => items.map((order) => order.id === payment.order
        ? { ...order, status: order.status === 'pending' ? 'processing' : order.status, payments: (order.payments || []).map((item) => item.id === payment.id ? { ...item, ...updated, status: updated.status, status_label: updated.status_label, paid_at: updated.paid_at, invoice_available: true } : item) }
        : order))
    } catch (error) {
      setOrderActionError(error.message)
    } finally {
      setApprovingPaymentId(null)
    }
  }

  const openPaymentInvoice = async (payment, shouldPrint = false) => {
    const invoiceWindow = window.open('about:blank', '_blank')
    if (!invoiceWindow) {
      setOrderActionError('Permite a abertura de uma nova janela para abrir a factura.')
      return
    }
    invoiceWindow.opener = null
    setOrderActionError('')
    const setAction = shouldPrint ? setPrintingPaymentId : setPreviewingPaymentId
    setAction(payment.id)
    try {
      const pdf = await adminApi.invoice(token, payment.order)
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
      setOrderActionError(error.message)
    } finally {
      setAction(null)
    }
  }

  const previewPaymentInvoice = (payment) => openPaymentInvoice(payment, false)
  const printPaymentInvoice = (payment) => openPaymentInvoice(payment, true)

  const handleArticleImageChange = (event) => {
    const input = event.currentTarget
    const file = input.files?.[0]
    const currentImage = editingArticle?.image || ''
    setArticleImageError('')

    if (!file) {
      setArticleImage(currentImage)
      return
    }

    if (!file.type.startsWith('image/')) {
      setArticleImage(currentImage)
      setArticleImageError('Escolhe um ficheiro de imagem válido.')
      input.value = ''
      return
    }

    if (file.size > 5 * 1024 * 1024) {
      setArticleImage(currentImage)
      setArticleImageError('A imagem não pode ultrapassar 5 MB.')
      input.value = ''
      return
    }

    const reader = new FileReader()
    reader.onload = () => {
      if (input.isConnected && input.files?.[0] === file) setArticleImage(String(reader.result))
    }
    reader.onerror = () => {
      if (input.isConnected && input.files?.[0] === file) setArticleImageError('Não foi possível carregar esta imagem.')
    }
    reader.readAsDataURL(file)
  }

  return (
    <div className="admin-app">
      <aside className="admin-sidebar">
        <a className="admin-brand" href="#admin-home" onClick={() => setActiveView('overview')}>Malvino <span>Luxe</span><small>ADMINISTRAÇÃO</small></a>
        <p className="admin-menu-label">GESTÃO DA LOJA</p>
        <nav className="admin-nav" aria-label="Menu de administração">
          {menuItems.map((item) => (
            <button className={activeView === item.id ? 'is-active' : ''} type="button" key={item.id} aria-current={activeView === item.id ? 'page' : undefined} onClick={() => setActiveView(item.id)}>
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
          <div className="admin-top-actions"><button type="button" className="admin-action-button" onClick={refreshData} disabled={isLoading || Boolean(savingOrderId || approvingPaymentId) || isSavingArticle}>Atualizar dados</button><a href="/?view=store" className="admin-store-link">Ver loja ↗</a><span className="admin-avatar" aria-hidden="true">{(admin?.email || 'A').slice(0, 1).toUpperCase()}</span><div className="admin-identity"><strong>Administrador</strong><span>{admin?.email || 'admin@malvinoluxe.com'}</span></div><button type="button" className="admin-logout" onClick={onLogout}>Sair</button></div>
        </header>

        <main className="admin-main">
          <div className="admin-page-heading"><div><p className="admin-overline">Malvino Luxe · Painel de controlo</p><h1>{activeItem.label}</h1><p className="admin-subtitle">{getDescription(activeView)}</p></div>{activeView === 'articles' && <button className="admin-primary-button" type="button" disabled={isSavingArticle} onClick={toggleArticleForm}>{showArticleForm ? 'Cancelar' : '+ Adicionar artigo'}</button>}</div>
          {isLoading && <p className="admin-data-message" role="status">A carregar dados do backend…</p>}
          {dataError && <p className="admin-data-message is-error" role="alert">{dataError}</p>}

          {activeView === 'overview' && <Overview onNavigate={setActiveView} orders={orders} articles={articles} customers={customers} payments={payments} />}
          {activeView === 'articles' && <Articles articles={articles} showForm={showArticleForm} editingArticle={editingArticle} onSave={saveArticle} isSaving={isSavingArticle} imagePreview={articleImage} imageError={articleImageError} error={articleError} onImageChange={handleArticleImageChange} onEdit={editArticle} onCloseEdit={closeArticleForm} onTogglePublication={toggleArticlePublication} onDelete={removeArticle} selectedArticle={selectedArticle} onViewDetails={setSelectedArticle} onCloseDetails={() => setSelectedArticle(null)} />}
          {activeView === 'customers' && <Customers customers={customers} />}
          {activeView === 'payments' && <Payments payments={payments} orders={orders} onApproveManual={approveManualPayment} approvingPaymentId={approvingPaymentId} onPreviewInvoice={previewPaymentInvoice} previewingPaymentId={previewingPaymentId} onPrintInvoice={printPaymentInvoice} printingPaymentId={printingPaymentId} error={orderActionError} />}
          {activeView === 'orders' && <Orders orders={orders} onUpdateOrder={updateOrder} savingOrderId={savingOrderId} error={orderActionError} />}
          {activeView === 'reports' && <Reports payments={payments} />}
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

function Overview({ onNavigate, orders, articles, customers, payments }) {
  const confirmedPayments = payments.filter((payment) => payment.status === 'confirmed')
  const sales = new Map()
  for (const payment of confirmedPayments) {
    const currency = payment.currency || 'EUR'
    sales.set(currency, (sales.get(currency) || 0) + Number(payment.amount))
  }
  const salesTotal = [...sales].map(([currency, total]) => formatCurrency(total, currency)).join(' · ') || formatCurrency(0)
  return (
    <>
      <section className="admin-stat-grid" aria-label="Indicadores da loja">
        <Stat label="Vendas pagas" value={salesTotal} detail={`${confirmedPayments.length} pagamentos confirmados`} />
        <Stat label="Encomendas" value={orders.length} />
        <Stat label="Clientes" value={customers.length} />
        <Stat label="Artigos activos" value={articles.filter((article) => article.status === 'Publicado').length} detail={`${articles.length} artigos no catálogo`} />
      </section>
      <section className="admin-panel">
        <div className="admin-panel-heading"><h2>Encomendas recentes</h2><button type="button" onClick={() => onNavigate('orders')}>Ver todas <span aria-hidden="true">→</span></button></div>
        {orders.length > 0 ? <OrderTable orders={orders.slice(0, 5)} /> : <p className="admin-data-message admin-empty-panel">As novas encomendas aparecem aqui.</p>}
      </section>
    </>
  )
}

function Stat({ label, value, detail }) {
  return <article className="admin-stat"><span className="admin-stat-label">{label}</span><strong>{value}</strong>{detail && <p>{detail}</p>}</article>
}

const tableActionIcons = {
  edit: <path d="m14 6 4 4M4 20l1-5L16 4a1.4 1.4 0 0 1 2 0l2 2a1.4 1.4 0 0 1 0 2L9 19l-5 1Z" />,
  details: <><path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6-10-6-10-6Z" /><circle cx="12" cy="12" r="2.5" /></>,
  delete: <path d="M3 6h18M5 6l1 14h12l1-14M9 6V3h6v3M10 10v6m4-6v6" />,
  approveCash: <><rect x="3" y="6" width="18" height="12" rx="2" /><path d="m8 12 2.5 2.5 5-5" /></>,
  confirmTransfer: <path d="M3 8h17m-4-4 4 4-4 4m5 4H4m4-4-4 4 4 4" />,
  previewInvoice: <><path d="M12 22H6a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h7l5 5v4M13 2v5h5m1.5 11.5 2.5 2.5" /><circle cx="17" cy="16" r="3.5" /></>,
  print: <path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4" />,
}

function TableActionButton({ action, label, onClick, disabled }) {
  const variant = action === 'delete' ? ' is-danger' : action === 'print' ? ' admin-action-button-primary' : ''
  return (
    <button className={`admin-action-button admin-icon-action${variant}`} type="button" aria-label={label} title={label} onClick={onClick} disabled={disabled}>
      <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        {tableActionIcons[action]}
      </svg>
    </button>
  )
}

function ArticleForm({ article, currency = 'EUR', onSave, onCancel, isSaving, imagePreview, imageError, error, onImageChange }) {
  const submitButton = <button className="admin-primary-button" type="submit" disabled={isSaving}>{isSaving ? 'A guardar…' : article ? 'Guardar alterações' : 'Guardar artigo'}</button>
  return (
    <form className="admin-article-form" onSubmit={onSave}>
      <label>Nome do artigo<input name="name" required defaultValue={article?.name || ''} placeholder="Ex.: Blazer de linho" /></label>
      <label>Categoria<input name="category" defaultValue={article?.category || ''} placeholder="Ex.: Alfaiataria" /></label>
      <label>Preço ({currency})<input name="price" type="number" min="0" step="0.01" required defaultValue={article?.price ?? ''} placeholder="0,00" /></label>
      <label>Stock<input name="stock" type="number" min="0" defaultValue={article?.stock ?? 0} /></label>
      <label className="admin-image-upload">
        Fotografia do artigo
        <input name="image" type="file" accept="image/*" onChange={onImageChange} />
        <span className="admin-image-help">JPG, PNG ou WebP · até 5 MB</span>
        {imagePreview && <span className="admin-image-preview"><img src={imagePreview} alt="Pré-visualização do artigo" /><span>{imagePreview === article?.image ? 'Imagem atual' : 'Imagem selecionada'}</span></span>}
        {imageError && <span className="admin-image-error" role="alert">{imageError}</span>}
      </label>
      {error && <p className="admin-data-message is-error admin-article-form-error" role="alert">{error}</p>}
      {onCancel ? (
        <div className="admin-article-form-actions">
          <button className="admin-secondary-button" type="button" disabled={isSaving} onClick={onCancel}>Cancelar</button>
          {submitButton}
        </div>
      ) : submitButton}
    </form>
  )
}

function ArticleEditDialog({ article, onClose, ...formProps }) {
  const dialogRef = useRef(null)

  useLayoutEffect(() => {
    const dialog = dialogRef.current
    dialog.showModal()
    return () => dialog.close()
  }, [])

  return (
    <dialog
      ref={dialogRef}
      className="admin-detail-modal admin-article-edit-modal"
      aria-labelledby="article-edit-title"
      aria-busy={formProps.isSaving}
      onCancel={(event) => {
        event.preventDefault()
        if (!formProps.isSaving) onClose()
      }}
    >
      <h2 id="article-edit-title">Editar artigo</h2>
      <ArticleForm {...formProps} article={article} currency={article.price_currency} onCancel={onClose} />
      <button className="admin-detail-close" type="button" aria-label="Fechar edição" disabled={formProps.isSaving} onClick={onClose}>×</button>
    </dialog>
  )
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
  onCloseEdit,
  onTogglePublication,
  onDelete,
  selectedArticle,
  onViewDetails,
  onCloseDetails,
}) {
  const [categoryFilter, setCategoryFilter] = useState('all')
  const categories = [...new Set(articles.map((article) => article.category).filter(Boolean))].sort((left, right) => left.localeCompare(right, 'pt'))
  const filteredArticles = categoryFilter === 'all' ? articles : articles.filter((article) => article.category === categoryFilter)
  const formProps = { onSave, isSaving, imagePreview, imageError, onImageChange }

  return (
    <section className="admin-panel">
      {showForm && <ArticleForm {...formProps} currency={articles[0]?.price_currency} />}
      {error && !editingArticle && <p className="admin-data-message is-error" role="alert">{error}</p>}
      <div className="admin-panel-heading"><div><h2>Catalogo de artigos</h2><p>{filteredArticles.length} de {articles.length} artigos</p></div><label className="admin-category-filter">Categoria<select value={categoryFilter} onChange={(event) => setCategoryFilter(event.target.value)}><option value="all">Todas as categorias</option>{categories.map((category) => <option key={category} value={category}>{category}</option>)}</select></label></div>
      <div className="admin-table-scroll" tabIndex={0} role="region" aria-label="Tabela de artigos">
        <table className="admin-table admin-articles-table">
          <thead><tr><th>Artigo</th><th>Categoria</th><th>Preco</th><th>Stock</th><th>Estado</th><th>Accoes</th></tr></thead>
          <tbody>{filteredArticles.map((article) => (
            <tr key={article.id}>
              <td><div className="admin-article-cell"><span className="admin-product-thumb">{article.image ? <img src={article.image} alt={article.alt || article.name} /> : article.name.slice(0, 1)}</span><strong>{article.name}</strong></div></td>
              <td>{article.category}</td>
              <td>{formatCurrency(article.price, article.price_currency)}</td>
              <td>{article.stock}</td>
              <td><span className={'admin-status-pill ' + (article.status === 'Sem stock' ? 'is-muted' : article.is_active ? '' : 'is-pending')}>{article.status}</span></td>
              <td><div className="admin-row-actions">
                <button className="admin-action-button" type="button" onClick={() => onTogglePublication(article)}>{article.is_active ? 'Despublicar' : 'Publicar'}</button>
                <TableActionButton action="edit" label={`Editar ${article.name}`} onClick={() => onEdit(article)} />
                <TableActionButton action="details" label={`Ver detalhes de ${article.name}`} onClick={() => onViewDetails(article)} />
                <TableActionButton action="delete" label={`Eliminar ${article.name}`} onClick={() => onDelete(article)} />
              </div></td>
            </tr>
          ))}</tbody>
        </table>
      </div>
      {articles.length === 0 ? <p className="admin-data-message">Ainda nao existem artigos. Adiciona o primeiro artigo ao catalogo.</p> : filteredArticles.length === 0 && <p className="admin-data-message">Nao ha artigos nesta categoria.</p>}
      {editingArticle && <ArticleEditDialog key={editingArticle.id} {...formProps} article={editingArticle} error={error} onClose={onCloseEdit} />}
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
                <div><dt>Preco</dt><dd>{formatCurrency(selectedArticle.price, selectedArticle.price_currency)}</dd></div>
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
  return <section className="admin-panel"><div className="admin-panel-heading"><div><h2>Clientes registados</h2><p>{customers.length} contas devolvidas pelo backend</p></div></div><div className="admin-table-scroll" tabIndex={0} role="region" aria-label="Tabela de clientes"><table className="admin-table"><thead><tr><th>Cliente</th><th>Contacto</th><th>Registo</th></tr></thead><tbody>{customers.map((customer) => <tr key={customer.id}><td><span className="admin-customer-avatar">{customer.name.slice(0, 1)}</span><span className="admin-customer-copy"><strong>{customer.name}</strong><small>{customer.email}</small></span></td><td>{customer.contact}</td><td>{customer.created_at ? new Date(customer.created_at).toLocaleDateString('pt-MZ') : '-'}</td></tr>)}</tbody></table></div>{customers.length === 0 && <p className="admin-data-message">Ainda nao existem clientes registados.</p>}</section>
}

const orderStatusOptions = [
  { value: 'pending', label: 'Pendente' },
  { value: 'processing', label: 'A processar' },
  { value: 'shipped', label: 'Enviada' },
  { value: 'delivered', label: 'Entregue' },
  { value: 'cancelled', label: 'Cancelada' },
]

function OrderStatusOptions({ order }) {
  const payments = order.payments || []
  const paid = payments.some((payment) => payment.status === 'confirmed')
  const onlinePending = payments.some((payment) => payment.status === 'pending' && payment.provider !== 'manual')
  return orderStatusOptions.map(({ value, label }) => (
    <option key={value} value={value} disabled={value !== order.status && (
      order.status === 'cancelled'
      || (value === 'cancelled' ? paid || onlinePending : value !== 'pending' && !paid)
    )}>{label}</option>
  ))
}

function Payments({ payments, orders, onApproveManual, approvingPaymentId, onPreviewInvoice, previewingPaymentId, onPrintInvoice, printingPaymentId, error }) {
  const [selectedPaymentId, setSelectedPaymentId] = useState(null)
  const selectedPayment = payments.find((payment) => payment.id === selectedPaymentId)
  const selectedOrder = selectedPayment ? orders.find((order) => order.id === selectedPayment.order) : null

  return (
    <section className="admin-panel">
      <div className="admin-panel-heading"><div><h2>Pagamentos</h2><p>Acompanha pagamentos Stripe e PaySuite e aprova transferências bancárias ou dinheiro recebido.</p></div></div>
      {error && <p className="admin-data-message is-error" role="alert">{error}</p>}
      <div className="admin-table-scroll" tabIndex={0} role="region" aria-label="Tabela de pagamentos">
        <table className="admin-table">
          <thead><tr><th>Referência</th><th>Encomenda</th><th>Método</th><th>Valor</th><th>Estado</th><th>Ações</th></tr></thead>
          <tbody>{payments.map((payment) => {
            const isTransfer = payment.method === 'bank_transfer'
            const canApprove = payment.status === 'pending' && (isTransfer || payment.method === 'cash')
            const hasInvoice = payment.invoice_available || payment.status === 'confirmed'
            const isApproving = approvingPaymentId === payment.id
            const isPreviewing = previewingPaymentId === payment.id
            const isPrinting = printingPaymentId === payment.id
            const isInvoiceBusy = isPreviewing || isPrinting
            const approvalLabel = isTransfer ? 'Confirmar transferência' : 'Aprovar dinheiro'

            return (
              <tr key={payment.id}>
                <td><strong>{payment.reference}</strong></td>
                <td>{payment.order_number}</td>
                <td>{payment.method_label || payment.method}</td>
                <td>{formatCurrency(payment.amount, payment.currency)}</td>
                <td>{payment.status_label || payment.status}</td>
                <td><div className="admin-payment-actions">
                  <TableActionButton action="details" label={`Ver detalhes do pagamento ${payment.reference}`} onClick={() => setSelectedPaymentId(payment.id)} />
                  {canApprove ? (
                    <TableActionButton
                      action={isTransfer ? 'confirmTransfer' : 'approveCash'}
                      label={`${isApproving ? 'A confirmar pagamento' : approvalLabel} ${payment.reference}`}
                      disabled={isApproving}
                      onClick={() => onApproveManual(payment)}
                    />
                  ) : hasInvoice && (
                    <>
                      <TableActionButton
                        action="previewInvoice"
                        label={`${isPreviewing ? 'A abrir factura' : 'Visualizar factura'} ${payment.reference}`}
                        disabled={isInvoiceBusy}
                        onClick={() => onPreviewInvoice(payment)}
                      />
                      <TableActionButton
                        action="print"
                        label={`${isPrinting ? 'A preparar impressão' : 'Imprimir factura'} ${payment.reference}`}
                        disabled={isInvoiceBusy}
                        onClick={() => onPrintInvoice(payment)}
                      />
                    </>
                  )}
                </div></td>
              </tr>
            )
          })}</tbody>
        </table>
      </div>
      {payments.length === 0 && <p className="admin-data-message">Ainda não existem pagamentos registados.</p>}
      {selectedPayment && <PaymentDetails payment={selectedPayment} order={selectedOrder} onClose={() => setSelectedPaymentId(null)} />}
    </section>
  )
}

function PaymentDetails({ payment, order, onClose }) {
  const statusClass = payment.status === 'failed' ? 'is-failed' : payment.status === 'pending' ? 'is-pending' : payment.status === 'confirmed' ? 'is-confirmed' : 'is-muted'
  return (
    <div className="admin-modal-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="admin-detail-modal admin-payment-detail-modal" role="dialog" aria-modal="true" aria-labelledby="payment-detail-title">
        <button className="admin-detail-close" type="button" aria-label="Fechar detalhes do pagamento" onClick={onClose}>×</button>
        <p className="admin-overline">Detalhes do pagamento</p>
        <h2 id="payment-detail-title">{payment.reference}</h2>
        <div className="admin-payment-detail-summary">
          <div><span>Estado</span><strong className={'admin-status-pill ' + statusClass}>{payment.status_label || payment.status}</strong></div>
          <div><span>Método</span><strong>{payment.method_label || payment.method}</strong></div>
          <div><span>Valor</span><strong>{formatCurrency(payment.amount, payment.currency)}</strong></div>
          <div><span>Encomenda</span><strong>{payment.order_number || order?.order_number || '—'}</strong></div>
        </div>
        <dl className="admin-payment-detail-list">
          <div><dt>Provedor</dt><dd>{payment.provider || 'manual'}</dd></div>
          <div><dt>ID no provedor</dt><dd>{payment.provider_payment_id || '—'}</dd></div>
          {payment.status === 'failed' && <div className="admin-payment-failure"><dt>Motivo da falha</dt><dd>{payment.failure_reason || 'O provedor não forneceu um motivo.'}</dd></div>}
          <div><dt>Criado em</dt><dd>{payment.created_at ? new Date(payment.created_at).toLocaleString('pt-MZ') : '—'}</dd></div>
          <div><dt>Pago em</dt><dd>{payment.paid_at ? new Date(payment.paid_at).toLocaleString('pt-MZ') : '—'}</dd></div>
        </dl>
        <h3 className="admin-order-section-title">Artigos da compra</h3>
        {order?.items?.length ? <div className="admin-order-items">{order.items.map((item) => <div className="admin-order-item" key={item.id}><span><strong>{item.product_name}</strong><small>{item.quantity} × {formatCurrency(item.unit_price, order.currency)}</small></span><strong>{formatCurrency(item.line_total ?? Number(item.unit_price) * Number(item.quantity), order.currency)}</strong></div>)}</div> : <p className="admin-order-empty">Os artigos da encomenda não estão disponíveis.</p>}
        {order && <div className="admin-order-totals"><p><span>Subtotal</span><strong>{formatCurrency(order.subtotal, order.currency)}</strong></p><p><span>Entrega</span><strong>{formatCurrency(order.delivery_fee, order.currency)}</strong></p><p><span>Total</span><strong>{formatCurrency(order.total, order.currency)}</strong></p></div>}
        <div className="admin-detail-actions"><button className="admin-secondary-button" type="button" onClick={onClose}>Fechar</button></div>
      </section>
    </div>
  )
}

function Orders({ orders, onUpdateOrder, savingOrderId, error }) {
  const [statusFilter, setStatusFilter] = useState('all')
  const [search, setSearch] = useState('')
  const [selectedOrderId, setSelectedOrderId] = useState(null)
  const selectedOrder = orders.find((order) => order.id === selectedOrderId)
  const query = search.trim().toLocaleLowerCase('pt')
  const filteredOrders = orders.filter((order) => {
    const matchesStatus = statusFilter === 'all' || order.status === statusFilter
    const matchesSearch = !query || `${order.order_number} ${order.customer_name} ${order.customer_email}`.toLocaleLowerCase('pt').includes(query)
    return matchesStatus && matchesSearch
  })

  return (
    <section className="admin-panel">
      <div className="admin-panel-heading admin-order-heading"><div><h2>Todas as encomendas</h2><p>{filteredOrders.length} de {orders.length} encomendas</p></div><div className="admin-order-filters"><input type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Pesquisar encomenda ou cliente" aria-label="Pesquisar encomendas" /><select value={statusFilter} onChange={(event) => setStatusFilter(event.target.value)} aria-label="Filtrar encomendas por estado"><option value="all">Todos os estados</option>{orderStatusOptions.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}</select></div></div>
      {error && <p className="admin-data-message is-error" role="alert">{error}</p>}
      <OrderTable orders={filteredOrders} editable onStatusChange={(order, status) => onUpdateOrder(order, { status }).catch(() => {})} onViewDetails={(order) => setSelectedOrderId(order.id)} savingOrderId={savingOrderId} />
      {orders.length === 0 && <p className="admin-data-message">Ainda nao existem encomendas.</p>}
      {orders.length > 0 && filteredOrders.length === 0 && <p className="admin-data-message">Nao foram encontradas encomendas com estes filtros.</p>}
      {selectedOrder && <OrderDetails key={selectedOrder.id} order={selectedOrder} saving={savingOrderId === selectedOrder.id} onClose={() => setSelectedOrderId(null)} onUpdate={(changes) => onUpdateOrder(selectedOrder, changes)} />}
    </section>
  )
}

function OrderTable({ orders, editable = false, onStatusChange, onViewDetails, savingOrderId }) {
  return <div className="admin-table-scroll" tabIndex={0} role="region" aria-label="Tabela de encomendas"><table className="admin-table"><thead><tr><th>Encomenda</th><th>Cliente</th><th>Data</th><th>Total</th><th>Estado</th>{editable && <th>Gestao</th>}</tr></thead><tbody>{orders.map((order) => {
    const status = order.status_label || order.status || '-'
    const date = order.created_at ? new Date(order.created_at).toLocaleDateString('pt-MZ') : order.date || '-'
    return <tr key={order.id || order.order_number}><td><strong>{order.order_number || order.id}</strong></td><td><span className="admin-order-customer">{order.customer_name || order.customer || '-'}</span><small className="admin-order-email">{order.customer_email}</small></td><td>{date}</td><td>{formatCurrency(order.total || 0, order.currency)}</td><td>{editable ? <select className="admin-inline-select" aria-label={'Estado da encomenda ' + order.order_number} value={order.status} disabled={savingOrderId === order.id} onChange={(event) => onStatusChange(order, event.target.value)}><OrderStatusOptions order={order} /></select> : <span className={'admin-status-pill ' + (order.status === 'pending' || order.status === 'processing' ? 'is-pending' : order.status === 'cancelled' ? 'is-muted' : '')}>{status}</span>}</td>{editable && <td><TableActionButton action="details" label={`Ver detalhes da encomenda ${order.order_number || order.id}`} onClick={() => onViewDetails(order)} /></td>}</tr>
  })}</tbody></table></div>
}

function OrderDetails({ order, saving, onClose, onUpdate }) {
  const [notesDraft, setNotesDraft] = useState(null)
  const notes = notesDraft ?? (order.notes || '')
  const [isSavingNotes, setIsSavingNotes] = useState(false)
  const [localError, setLocalError] = useState('')

  const saveNotes = async (event) => {
    event.preventDefault()
    setLocalError('')
    setIsSavingNotes(true)
    try { await onUpdate({ notes }); setNotesDraft(null) } catch (saveError) { setLocalError(saveError.message) } finally { setIsSavingNotes(false) }
  }

  return (
    <div className="admin-modal-overlay" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose() }}>
      <section className="admin-detail-modal admin-order-detail-modal" role="dialog" aria-modal="true" aria-labelledby="order-detail-title">
        <button className="admin-detail-close" type="button" aria-label="Fechar detalhes da encomenda" onClick={onClose}>x</button>
        <p className="admin-overline">Gestao de encomenda</p><h2 id="order-detail-title">{order.order_number}</h2>
        <div className="admin-order-detail-grid"><div><span>Cliente</span><strong>{order.customer_name || '-'}</strong><small>{order.customer_email || '-'}</small><small>{order.customer_contact || '-'}</small></div><div><span>Data</span><strong>{order.created_at ? new Date(order.created_at).toLocaleString('pt-MZ') : '-'}</strong></div><div><span>Total</span><strong>{formatCurrency(order.total, order.currency)}</strong></div></div>
        <label className="admin-order-status-control">Estado da encomenda<select value={order.status} disabled={saving} onChange={async (event) => { setLocalError(''); try { await onUpdate({ status: event.target.value }) } catch (updateError) { setLocalError(updateError.message) } }}><OrderStatusOptions order={order} /></select></label>
        <h3 className="admin-order-section-title">Artigos</h3>
        <div className="admin-order-items">{(order.items || []).map((item) => <div className="admin-order-item" key={item.id}><span><strong>{item.product_name}</strong><small>{item.quantity} x {formatCurrency(item.unit_price, order.currency)}</small></span><strong>{formatCurrency(item.line_total ?? Number(item.unit_price) * Number(item.quantity), order.currency)}</strong></div>)}</div>
        <div className="admin-order-totals"><p><span>Subtotal</span><strong>{formatCurrency(order.subtotal, order.currency)}</strong></p><p><span>Entrega</span><strong>{formatCurrency(order.delivery_fee, order.currency)}</strong></p><p><span>Total</span><strong>{formatCurrency(order.total, order.currency)}</strong></p></div>
        <h3 className="admin-order-section-title">Pagamentos</h3>
        {order.payments?.length ? <div className="admin-order-payments">{order.payments.map((payment) => <div key={payment.id}><span><strong>{payment.reference}</strong><small>{payment.method_label || payment.method} / {payment.status_label || payment.status}</small></span><strong>{formatCurrency(payment.amount, payment.currency)}</strong></div>)}</div> : <p className="admin-order-empty">Aguardando o pagamento e a confirmação automática do provedor.</p>}
        <form className="admin-order-notes" onSubmit={saveNotes}><label>Nota visivel ao cliente<textarea rows="3" value={notes} onChange={(event) => setNotesDraft(event.target.value)} placeholder="Escreve uma atualizacao para o cliente" /></label>{(localError) && <p className="admin-data-message is-error" role="alert">{localError}</p>}<button className="admin-primary-button" type="submit" disabled={saving || isSavingNotes}>{isSavingNotes ? 'A guardar...' : 'Guardar nota'}</button></form>
        <div className="admin-detail-actions"><button className="admin-secondary-button" type="button" onClick={onClose}>Fechar</button></div>
      </section>
    </div>
  )
}

const reportDateKey = new Intl.DateTimeFormat('sv-SE', { timeZone: 'Africa/Maputo' })
const reportDayLabel = new Intl.DateTimeFormat('pt-MZ', { weekday: 'short', day: 'numeric', timeZone: 'Africa/Maputo' })

function Reports({ payments }) {
  const [now] = useState(() => Date.now())
  const [currency, setCurrency] = useState('EUR')
  const confirmedPayments = payments.filter((payment) => payment.status === 'confirmed' && payment.paid_at)
  const currencies = [...new Set(['EUR', ...confirmedPayments.map((payment) => payment.currency || 'EUR')])]
  const days = new Map(Array.from({ length: 7 }, (_, index) => {
    const date = new Date(now - (6 - index) * 86_400_000)
    return [reportDateKey.format(date), { label: reportDayLabel.format(date), total: 0 }]
  }))
  for (const payment of confirmedPayments) {
    if ((payment.currency || 'EUR') !== currency) continue
    const date = new Date(payment.paid_at)
    if (!Number.isFinite(date.getTime())) continue
    const day = days.get(reportDateKey.format(date))
    if (day) day.total += Number(payment.amount)
  }
  const values = [...days.values()]
  const max = Math.max(1, ...values.map((day) => day.total))
  const total = values.reduce((sum, day) => sum + day.total, 0)
  return (
    <section className="admin-panel admin-report-panel">
      <div className="admin-panel-heading">
        <div>
          <h2>Vendas dos últimos 7 dias</h2>
          {currencies.length > 1 && <label>Moeda <select value={currency} onChange={(event) => setCurrency(event.target.value)}>{currencies.map((code) => <option key={code}>{code}</option>)}</select></label>}
        </div>
        <strong>{formatCurrency(total, currency)}</strong>
      </div>
      {total > 0 ? (
        <div className="admin-bars" aria-label="Pagamentos confirmados por dia">
          {[...days].map(([key, day]) => (
            <div key={key} style={{ height: Math.max(1, (day.total / max) * 100) + '%' }} title={`${day.label} · ${formatCurrency(day.total, currency)}`} aria-label={`${day.label} · ${formatCurrency(day.total, currency)}`}><span>{day.label}</span></div>
          ))}
        </div>
      ) : <p className="admin-data-message">Ainda não há pagamentos confirmados neste período.</p>}
    </section>
  )
}

function Settings({ admin }) {
  return <section className="admin-panel admin-settings"><div className="admin-panel-heading"><div><h2>Preferencias do painel</h2><p>Informacoes da sessao administrativa</p></div></div><div className="admin-setting-row"><div><strong>Email do administrador</strong><p>Conta autenticada no backend</p></div><span>{admin?.email || '-'}</span></div><div className="admin-setting-row"><div><strong>Estado da loja</strong><p>Disponibilidade da loja para clientes</p></div><span className="admin-status-pill">Activa</span></div><div className="admin-setting-row"><div><strong>Autenticacao</strong><p>A sessao usa um token emitido pela API Django.</p></div><span className="admin-status-pill">Backend</span></div></section>
}

export default MainAdmin
