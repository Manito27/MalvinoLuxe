const defaultApiUrl = import.meta.env.DEV ? '/api/v1' : 'https://malvinolux.onrender.com/api/v1'
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || defaultApiUrl).replace(/\/+$/, '')

function readableError(data, fallback) {
  if (typeof data === 'string' && data.trim()) return data.trim()
  if (data?.detail) return String(data.detail)
  if (data && typeof data === 'object') {
    const message = Object.entries(data)
      .map(([field, value]) => `${field === 'non_field_errors' ? '' : `${field}: `}${Array.isArray(value) ? value.join(' ') : String(value)}`)
      .join(' ')
    return message || fallback
  }
  return fallback
}

class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

async function responseError(response) {
  const contentType = response.headers.get('content-type') || ''
  const data = contentType.includes('application/json')
    ? await response.json().catch(() => null)
    : contentType.includes('text/plain') ? await response.text().catch(() => null) : null
  return new ApiError(readableError(data, `Erro ${response.status} ao comunicar com o backend.`), response.status)
}

export async function apiRequest(path, { token, ...options } = {}) {
  const headers = new Headers(options.headers || {})
  headers.set('Accept', 'application/json')
  if (token) headers.set('Authorization', `Token ${token}`)

  let body = options.body
  if (body && !(body instanceof FormData) && typeof body !== 'string') {
    headers.set('Content-Type', 'application/json')
    body = JSON.stringify(body)
  }

  let response
  try {
    response = await fetch(`${API_BASE_URL}/${path.replace(/^\/+/, '')}`, { ...options, headers, body })
  } catch (error) {
    if (options.signal?.aborted) throw error
    throw new ApiError('Não foi possível contactar a loja. Tenta novamente.', 0)
  }

  if (!response.ok) throw await responseError(response)
  if (response.status === 204) return null
  const contentType = response.headers.get('content-type') || ''
  if (contentType.includes('application/json')) {
    try { return await response.json() } catch { /* Report the invalid API response below. */ }
  }
  throw new ApiError('A loja recebeu uma resposta inválida do servidor. Tenta novamente.', 502)
}

export function listResults(data) {
  if (Array.isArray(data)) return data
  return Array.isArray(data?.results) ? data.results : []
}

export const authApi = {
  register: (details) => apiRequest('auth/register/', { method: 'POST', body: details }),
  login: (credentials) => apiRequest('auth/login/', { method: 'POST', body: credentials }),
  logout: (token) => apiRequest('auth/logout/', { method: 'POST', token }),
  current: (token, signal) => apiRequest('auth/me/', { token, signal }),
}

export const catalogApi = {
  products: (params = {}) => {
    const query = new URLSearchParams(params).toString()
    return apiRequest(`products/${query ? `?${query}` : ''}`)
  },
}

export const cartApi = {
  current: (token) => apiRequest('cart/', { token }),
  add: (token, productId, quantity = 1) => apiRequest('cart/items/', { method: 'POST', token, body: { product_id: productId, quantity } }),
  update: (token, itemId, quantity) => apiRequest(`cart/items/${itemId}/`, { method: 'PATCH', token, body: { quantity } }),
  remove: (token, itemId) => apiRequest(`cart/items/${itemId}/`, { method: 'DELETE', token }),
}

export const ordersApi = {
  list: (token) => apiRequest('orders/', { token }),
  checkout: (token, method, notes = '') => apiRequest('orders/', { method: 'POST', token, body: { method, notes } }),
  stripePayment: (token, orderId, action = 'refresh') => apiRequest(`orders/${orderId}/stripe/`, { method: 'POST', token, body: { action } }),
  invoice: async (token, orderId) => {
    let response
    try {
      response = await fetch(`${API_BASE_URL}/orders/${orderId}/invoice/`, {
        headers: { Accept: 'application/pdf, application/json', Authorization: `Token ${token}` },
      })
    } catch {
      throw new Error('Nao foi possivel contactar o backend para abrir a factura.')
    }

    if (!response.ok) throw await responseError(response)
    if (!response.headers.get('content-type')?.includes('application/pdf')) {
      throw new ApiError('O servidor devolveu uma factura num formato inválido.', 502)
    }
    return response.blob()
  },
}

export const paymentsApi = {
  options: () => apiRequest('payments/options/'),
}

export const adminApi = {
  products: (token) => apiRequest('admin/products/', { token }),
  createProduct: (token, formData) => apiRequest('admin/products/', { method: 'POST', token, body: formData }),
  updateProduct: (token, productId, data) => apiRequest(`admin/products/${productId}/`, { method: 'PATCH', token, body: data }),
  deleteProduct: (token, productId) => apiRequest(`admin/products/${productId}/`, { method: 'DELETE', token }),
  categories: (token) => apiRequest('admin/categories/', { token }),
  createCategory: (token, details) => apiRequest('admin/categories/', { method: 'POST', token, body: details }),
  customers: (token) => apiRequest('admin/customers/', { token }),
  orders: (token) => apiRequest('admin/orders/', { token }),
  updateOrder: (token, orderId, changes) => apiRequest(`admin/orders/${orderId}/`, { method: 'PATCH', token, body: changes }),
  payments: (token) => apiRequest('admin/payments/', { token }),
  approveManualPayment: (token, paymentId) => apiRequest(`admin/payments/${paymentId}/approve-manual/`, { method: 'POST', token }),
  invoice: (token, orderId) => ordersApi.invoice(token, orderId),
}

export function normalizeImageUrl(value) {
  if (!value) return ''
  if (/^(data:|blob:)/i.test(value)) return value
  if (/^https?:/i.test(value)) {
    if (import.meta.env.DEV && API_BASE_URL.startsWith('/')) {
      try {
        const imageUrl = new URL(value)
        if (imageUrl.pathname.startsWith('/media/')) return `${imageUrl.pathname}${imageUrl.search}${imageUrl.hash}`
      } catch { /* Keep external image URLs as provided. */ }
    }
    return value
  }
  return `${API_BASE_URL.replace(/\/api\/v1$/, '')}${value.startsWith('/') ? '' : '/'}${value}`
}
