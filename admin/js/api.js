// Cliente de la API del panel. Si la sesión caduca, vuelve al login.
export class ApiError extends Error {}

async function request(method, url, body) {
  const res = await fetch(url, {
    method,
    credentials: 'same-origin',
    headers: body ? { 'Content-Type': 'application/json' } : {},
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 401) {
    location.replace('/admin/login');
    throw new ApiError('Sesión caducada.');
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new ApiError(data.error || `Error ${res.status}`);
  return data;
}

const qs = (params) => {
  const p = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null));
  return p.toString() ? `?${p}` : '';
};

export const api = {
  me: () => request('GET', '/api/auth/me'),
  logout: () => request('POST', '/api/auth/logout'),
  metrics: (month) => request('GET', `/api/admin/metrics${qs({ month })}`),
  customers: (params) => request('GET', `/api/admin/customers${qs(params)}`),
  customer: (id) => request('GET', `/api/admin/customers/${encodeURIComponent(id)}`),
  createCustomer: (data) => request('POST', '/api/admin/customers', data),
  customerFormOptions: () => request('GET', '/api/admin/customers/form/options'),
  setManualSubscription: (id, subId, status) => request('PATCH', `/api/admin/customers/${encodeURIComponent(id)}/subscriptions/${encodeURIComponent(subId)}`, { status }),
  createOrder: (data) => request('POST', '/api/admin/orders', data),
  generateOrders: (month, payment_method) => request('POST', '/api/admin/orders/generate', { month, payment_method }),
  orders: (params) => request('GET', `/api/admin/orders${qs(params)}`),
  updateOrder: (id, patch) => request('PATCH', `/api/admin/orders/${encodeURIComponent(id)}`, patch),
  checkPacklink: () => request('GET', '/api/admin/orders/packlink/check'),
  sendPacklink: (id) => request('POST', `/api/admin/orders/${encodeURIComponent(id)}/packlink`),
  exportUrl: (params) => `/api/admin/orders/export.csv${qs(params)}`,
  packlinkUrl: (params) => `/api/admin/orders/packlink.csv${qs(params)}`,
  pushInfo: () => request('GET', '/api/admin/push'),
  pushSubscribe: (subscription) => request('POST', '/api/admin/push/subscribe', { subscription }),
  pushUnsubscribe: (endpoint) => request('POST', '/api/admin/push/unsubscribe', { endpoint }),
  pushTest: () => request('POST', '/api/admin/push/test'),
  live: () => request('GET', '/api/admin/live'),
  chat: (days) => request('GET', `/api/admin/chat${qs({ days })}`),
  leads: (days) => request('GET', `/api/admin/leads${qs({ days })}`),
  setLead: (id, status) => request('PATCH', `/api/admin/leads/${encodeURIComponent(id)}`, { status }),
  activity: (params) => request('GET', `/api/admin/activity${qs(params)}`),
  activityCount: (after) => request('GET', `/api/admin/activity/count${qs({ after })}`),
  liveSummary: () => request('GET', '/api/admin/live?summary=1'),
  sourceStats: (source) => request('GET', `/api/admin/live/source/${encodeURIComponent(source)}`),
  profit: () => request('GET', '/api/admin/profit'),
  saveProfitCosts: (costs) => request('PUT', '/api/admin/profit/costs', { costs }),
  resetProfitCosts: () => request('DELETE', '/api/admin/profit/costs'),
  x: () => request('GET', '/api/admin/x'),
  xSettings: (s) => request('PUT', '/api/admin/x/settings', s),
  xPlan: (days) => request('POST', '/api/admin/x/plan', { days }),
  xImport: (text) => request('POST', '/api/admin/x/import', { text }),
  xCreatePost: (p) => request('POST', '/api/admin/x/posts', p),
  xSavePost: (id, p) => request('PATCH', `/api/admin/x/posts/${encodeURIComponent(id)}`, p),
  xRewrite: (id, hint = '') => request('POST', `/api/admin/x/posts/${encodeURIComponent(id)}/rewrite`, { hint }),
  xCreateReply: (r) => request('POST', '/api/admin/x/replies', r),
  xSaveReply: (id, r) => request('PATCH', `/api/admin/x/replies/${encodeURIComponent(id)}`, r),
  xAddAccounts: (text) => request('POST', '/api/admin/x/accounts', { text }),
  xSaveAccount: (id, a) => request('PATCH', `/api/admin/x/accounts/${encodeURIComponent(id)}`, a),
  xFollowers: (followers) => request('POST', '/api/admin/x/followers', { followers }),
  qrUrl: (text) => `/api/admin/live/qr.svg${qs({ text })}`,
};
