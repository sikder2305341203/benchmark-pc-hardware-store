const API_BASE = '/api';

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: {
      'Content-Type': 'application/json',
      ...(options.headers || {})
    },
    ...options
  });

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(data.error || `Request failed (${res.status})`);
  }
  return data;
}

export function fetchCategories() {
  return request('/categories');
}

export function fetchBrands() {
  return request('/brands');
}

export function fetchProducts(params = {}) {
  const query = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== null && value !== '' && value !== 'All') {
      query.set(key, String(value));
    }
  });
  const qs = query.toString();
  return request(`/products${qs ? `?${qs}` : ''}`);
}

export function fetchProductById(id) {
  return request(`/products/${encodeURIComponent(id)}`);
}

export function submitProductReview(id, payload) {
  return request(`/products/${encodeURIComponent(id)}/reviews`, {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function validatePromoCode(code, subtotal) {
  return request('/promo/validate', {
    method: 'POST',
    body: JSON.stringify({ code, subtotal })
  });
}

export function createOrder(payload) {
  return request('/orders', {
    method: 'POST',
    body: JSON.stringify(payload)
  });
}

export function lookupOrder(orderNumber) {
  return request(`/orders/${encodeURIComponent(orderNumber)}`);
}

// ==================== ADMIN COMMAND CENTER API ====================

export function adminLogin(password) {
  return request('/admin/login', {
    method: 'POST',
    body: JSON.stringify({ password })
  });
}

export function fetchAdminStats(token) {
  return request('/admin/stats', {
    headers: { 'x-admin-token': token }
  });
}

export function createAdminProduct(token, payload) {
  return request('/admin/products', {
    method: 'POST',
    headers: { 'x-admin-token': token },
    body: JSON.stringify(payload)
  });
}

export function updateAdminProduct(token, id, payload) {
  return request(`/admin/products/${encodeURIComponent(id)}`, {
    method: 'PUT',
    headers: { 'x-admin-token': token },
    body: JSON.stringify(payload)
  });
}

export function deleteAdminProduct(token, id) {
  return request(`/admin/products/${encodeURIComponent(id)}`, {
    method: 'DELETE',
    headers: { 'x-admin-token': token }
  });
}

export function fetchAdminOrders(token) {
  return request('/admin/orders', {
    headers: { 'x-admin-token': token }
  });
}

export function updateAdminOrderStatus(token, orderNumber, status) {
  return request(`/admin/orders/${encodeURIComponent(orderNumber)}/status`, {
    method: 'PATCH',
    headers: { 'x-admin-token': token },
    body: JSON.stringify({ status })
  });
}