const defaultApiUrl = import.meta.env.DEV
  ? '/api/v1'
  : 'https://malvinolux.onrender.com/api/v1'
export const API_BASE_URL = (import.meta.env.VITE_API_BASE_URL || defaultApiUrl).replace(/\/+$/, '')

function readableError(data, fallback) {
  if (typeof data === 'string') return data
  if (data?.detail) return String(data.detail)
  if (data && typeof data === 'object') {
    return Object.entries(data)
      .map(([field, value]) => `${field === 'non_field_errors' ? '' : `${field}: `}${Array.isArray(value) ? value.join(' ') : String(value)}`)
      .join(' ')
  }
  return fallback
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
  } catch {
    throw new Error(`Não foi possível contactar o backend em ${API_BASE_URL}. Confirma se o Django está activo.`)
  }

  if (response.status === 204) return null
  const contentType = response.headers.get('content-type') || ''
  const data = contentType.includes('application/json') ? await response.json() : await response.text()
  if (!response.ok) throw new Error(readableError(data, `Erro ${response.status} ao comunicar com o backend.`))
  return data
}

export function listResults(data) {
  if (Array.isArray(data)) return data
  return Array.isArray(data?.results) ? data.results : []
}

export const authApi = {
  register: (details) => apiRequest('auth/register/', { method: 'POST', body: details }),
  login: (credentials) => apiRequest('auth/login/', { method: 'POST', body: credentials }),
  logout: (token) => apiRequest('auth/logout/', { method: 'POST', token }),
  current: (token) => apiRequest('auth/me/', { token }),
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
  invoice: async (token, orderId) => {
    let response
    try {
      response = await fetch(`${API_BASE_URL}/orders/${orderId}/invoice/`, {
        headers: { Accept: '*/*', Authorization: `Token ${token}` },
      })
    } catch {
      throw new Error('Nao foi possivel contactar o backend para abrir a factura.')
    }

    if (!response.ok) {
      const contentType = response.headers.get('content-type') || ''
      const data = contentType.includes('application/json') ? await response.json() : await response.text()
      throw new Error(readableError(data, `Erro ${response.status} ao abrir a factura.`))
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
  approveCashPayment: (token, paymentId) => apiRequest(`admin/payments/${paymentId}/approve-cash/`, { method: 'POST', token }),
  invoice: (token, orderId) => ordersApi.invoice(token, orderId),
}

export function normalizeImageUrl(value) {
  if (!value) return ''
  if (/^(data:|blob:)/i.test(value)) return value
  if (/^https?:/i.test(value)) {
    if (import.meta.env.DEV) {
      try {
        const imageUrl = new URL(value)
        if (imageUrl.pathname.startsWith('/media/')) return `${imageUrl.pathname}${imageUrl.search}${imageUrl.hash}`
      } catch { /* Keep external image URLs as provided. */ }
    }
    return value
  }
  return `${API_BASE_URL.replace(/\/api\/v1$/, '')}${value.startsWith('/') ? '' : '/'}${value}`
}
