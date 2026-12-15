import { api } from './api.js';
import { renderDashboard } from './views/dashboard.js';
import { renderCustomers } from './views/customers.js';
import { renderCustomerDetail } from './views/customer-detail.js';
import { renderOrders } from './views/orders.js';
import { renderLive } from './views/live.js';
import { renderQr } from './views/qr.js';
import { renderChat } from './views/chat.js';
import { renderLeads } from './views/leads.js';
import { renderActivity, getSeen } from './views/activity.js';
import { renderProfit } from './views/profit.js';
import { renderX } from './views/x.js';
import { toast } from './ui.js';
import { initPush } from './push.js';

const view = document.getElementById('view');
const sidebar = document.getElementById('sidebar');
const backdrop = document.getElementById('backdrop');
const menuBtn = document.getElementById('menu');

// Rutas por hash: #/dashboard, #/clientes, #/clientes/12, #/pedidos (con ?filtros opcionales).
const routes = [
  { re: /^\/dashboard$/, nav: 'dashboard', render: renderDashboard },
  { re: /^\/clientes$/, nav: 'clientes', render: renderCustomers },
  { re: /^\/clientes\/(\d+)$/, nav: 'clientes', render: renderCustomerDetail },
  { re: /^\/pedidos$/, nav: 'pedidos', render: renderOrders },
  { re: /^\/directo$/, nav: 'directo', render: renderLive },
  { re: /^\/clubs$/, nav: 'clubs', render: renderQr },
  { re: /^\/asistente$/, nav: 'asistente', render: renderChat },
  { re: /^\/leads$/, nav: 'leads', render: renderLeads },
  { re: /^\/actividad$/, nav: 'actividad', render: renderActivity },
  { re: /^\/rendibilitat$/, nav: 'rendibilitat', render: renderProfit },
  { re: /^\/x$/, nav: 'x', render: renderX },
];

export function parseHash() {
  const [path, query = ''] = location.hash.replace(/^#/, '').split('?');
  return { path: path || '/dashboard', params: Object.fromEntries(new URLSearchParams(query)) };
}

/** Actualiza los filtros en la URL sin volver a pintar la vista (para poder compartir/recargar). */
export function setQuery(params) {
  const { path } = parseHash();
  const q = new URLSearchParams(Object.entries(params).filter(([, v]) => v !== '' && v != null)).toString();
  history.replaceState(null, '', `#${path}${q ? `?${q}` : ''}`);
}

let renderId = 0;
async function route() {
  const { path, params } = parseHash();
  const match = routes.map((r) => ({ r, m: path.match(r.re) })).find((x) => x.m);
  if (!match) { location.hash = '#/dashboard'; return; }
  document.querySelectorAll('[data-nav]').forEach((a) => {
    if (a.dataset.nav === match.r.nav) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  closeMenu();
  const id = ++renderId;
  await match.r.render(view, { params, args: match.m.slice(1), isStale: () => id !== renderId });
  if (id === renderId) view.focus({ preventScroll: true });
}

function openMenu() { sidebar.classList.remove('-translate-x-full'); backdrop.hidden = false; menuBtn.setAttribute('aria-expanded', 'true'); }
function closeMenu() { sidebar.classList.add('-translate-x-full'); backdrop.hidden = true; menuBtn.setAttribute('aria-expanded', 'false'); }
menuBtn.addEventListener('click', openMenu);
backdrop.addEventListener('click', closeMenu);
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') closeMenu(); });

document.getElementById('logout').addEventListener('click', async () => {
  try { await api.logout(); } catch { /* da igual: se redirige */ }
  location.replace('/admin/login');
});

api.me().then(({ user }) => { document.getElementById('me').textContent = user.email; }).catch(() => toast('No se ha podido cargar tu usuario.', true));

// App instalable (PWA): registra el service worker y muestra "Instalar app" cuando el navegador lo permite.
if ('serviceWorker' in navigator) navigator.serviceWorker.register('/admin/sw.js', { scope: '/admin/' }).catch(() => {});
const installBtn = document.getElementById('install');
let installPrompt = null;
addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); installPrompt = e; installBtn.hidden = false; });
addEventListener('appinstalled', () => { installBtn.hidden = true; toast('App instalada. Ya la tienes en tu pantalla de inicio.'); });
installBtn.addEventListener('click', async () => {
  if (!installPrompt) return;
  installPrompt.prompt();
  await installPrompt.userChoice;
  installPrompt = null;
  installBtn.hidden = true;
});

// ---- Datos siempre al día ----
// Recarga la pantalla actual sin molestar: si estás escribiendo (p. ej. un nº de seguimiento), espera.
let lastRefresh = Date.now();
function softRefresh(reason = '') {
  const el = document.activeElement;
  const editing = el && view.contains(el) && /^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName) && el.type !== 'search';
  if (editing) { if (reason) toast(`${reason}. Guarda o sal del campo y se actualizará.`); return; }
  lastRefresh = Date.now();
  route();
}
if ('serviceWorker' in navigator) {
  navigator.serviceWorker.addEventListener('message', (e) => {
    if (e.data?.type === 'pd-push') { toast(`${e.data.title}`); softRefresh(e.data.title); }
    if (e.data?.type === 'pd-open' && e.data.url) location.href = e.data.url;
  });
}
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && Date.now() - lastRefresh > 30_000) softRefresh();
});
// Cada 2 minutos, solo si estás arriba del todo (no te mueve la pantalla mientras lees)
setInterval(() => { if (document.visibilityState === 'visible' && window.scrollY < 80) softRefresh(); }, 120_000);

initPush();
const liveBadge = document.getElementById('live-badge');
async function updateLiveBadge() {
  if (document.visibilityState !== 'visible') return;
  try { const { count } = await api.liveSummary(); liveBadge.textContent = count; liveBadge.hidden = !count; } catch { /* sin conexión: se reintenta */ }
}
updateLiveBadge();
setInterval(updateLiveBadge, 15_000);
// Actividad: cuántas cosas importantes (suscripciones, pagos iniciados, formularios, WhatsApp) desde tu última visita
const actBadge = document.getElementById('activity-badge');
async function updateActivityBadge() {
  if (document.visibilityState !== 'visible') return;
  try {
    const { count } = await api.activityCount(getSeen());
    actBadge.textContent = count > 99 ? '99+' : count;
    actBadge.hidden = !count || location.hash.startsWith('#/actividad');
  } catch { /* sin conexión: se reintenta */ }
}
updateActivityBadge();
setInterval(updateActivityBadge, 30_000);
document.addEventListener('activity-seen', () => { actBadge.hidden = true; });
addEventListener('hashchange', () => {
  // Al salir de Material para clubs se quita lo preparado para imprimir (allí se deja por si la impresora lo vuelve a pedir)
  if (!location.hash.startsWith('#/clubs')) { document.getElementById('print-root')?.remove(); document.getElementById('print-a3')?.remove(); }
  lastRefresh = Date.now(); route();
});
route();
