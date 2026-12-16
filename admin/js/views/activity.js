import { api } from '../api.js';
import { esc, int, pageHeader, loading, errorBox } from '../ui.js';
import { sourceLabel } from './live.js';

// Actividad: todo lo que pasa en la web, uno a uno y con hora (formularios, pagos, WhatsApp, QR, recomendador...).
// Recuento anónimo: no hay IP ni datos del visitante; solo en compras y formularios aparece lo que la persona nos ha dado.
const I = {
  cart: '<path d="M6 6h15l-1.5 9h-12zM6 6L5 3H2m7 18a1 1 0 1 0 0-2 1 1 0 0 0 0 2zm9 0a1 1 0 1 0 0-2 1 1 0 0 0 0 2z"/>',
  card: '<rect x="2" y="5" width="20" height="14" rx="2"/><path d="M2 10h20"/>',
  check: '<path d="M20 6L9 17l-5-5"/>',
  eye: '<path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  chat: '<path d="M21 12a8 8 0 0 1-11.7 7.1L4 20l1-4.6A8 8 0 1 1 21 12z"/>',
  club: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/>',
  qr: '<path d="M3 3h7v7H3zM14 3h7v7h-7zM3 14h7v7H3zM14 14h3v3h-3zM20 14v.01M14 20h.01M17 17h4v4h-4z"/>',
  tag: '<path d="M20 12l-8 8-9-9V3h8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
  spark: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4M6 6l2.5 2.5M15.5 15.5L18 18M6 18l2.5-2.5M15.5 8.5L18 6"/>',
  share: '<circle cx="18" cy="5" r="3"/><circle cx="6" cy="12" r="3"/><circle cx="18" cy="19" r="3"/><path d="M8.6 13.5l6.8 4M15.4 6.5l-6.8 4"/>',
  page: '<path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9z"/><path d="M14 3v6h6"/>',
};
// Tipo de evento -> texto, icono y color (los importantes, en color)
const EV = {
  purchase: { t: 'Nueva suscripción pagada', i: I.check, c: 'bg-good text-white', big: true },
  club_form_submit: { t: 'Un club ha rellenado el formulario', i: I.club, c: 'bg-lime text-black', big: true },
  club_proposal: { t: 'Un jugador propone su club', i: I.club, c: 'bg-lime text-black', big: true },
  begin_checkout: { t: 'Ha ido a pagar', i: I.card, c: 'bg-warning text-black', big: true },
  whatsapp_click: { t: 'Ha abierto WhatsApp', i: I.chat, c: 'bg-[#25d366] text-white', big: true },
  select_pack: { t: 'Ha elegido un pack', i: I.cart, c: 'bg-ink text-page' },
  club_code_used: { t: 'Ha usado un código de club', i: I.tag, c: 'bg-ink text-page' },
  club_qr_visit: { t: 'Ha entrado por el QR de un club', i: I.qr, c: 'bg-ink text-page' },
  recommender_result: { t: 'Ha usado el recomendador', i: I.spark, c: 'bg-soft text-ink' },
  view_packs: { t: 'Ha visto los packs', i: I.eye, c: 'bg-soft text-ink' },
  clubs_page_view: { t: 'Ha visitado la página para clubs', i: I.page, c: 'bg-soft text-ink' },
  share_click: { t: 'Ha compartido la web', i: I.share, c: 'bg-soft text-ink' },
  proposal_share: { t: 'Ha pasado el mensaje de RALLYBOX para su club', i: I.share, c: 'bg-ink text-page' },
  players_page_view: { t: 'Ha visitado la página «RALLYBOX en mi club»', i: I.page, c: 'bg-soft text-ink' },
  club_calc_use: { t: 'Ha usado la calculadora de clubes', i: I.spark, c: 'bg-soft text-ink' },
};
const KPI = [
  ['view_packs', 'Ven los packs'], ['select_pack', 'Eligen pack'], ['begin_checkout', 'Van a pagar'],
  ['purchase', 'Suscripciones'], ['whatsapp_click', 'WhatsApp'], ['club_form_submit', 'Formularios de clubs'],
];
const FILTERS = [['', 'Todo'], ['ventas', 'Ventas'], ['clubs', 'Clubs'], ['contacto', 'Contacto'], ['navegacion', 'Navegación']];
const svg = (p, cls = 'size-4') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;

const SEEN = 'rb-activity-seen';
export const getSeen = () => { try { return Number(localStorage.getItem(SEEN)) || 0; } catch { return 0; } };
const setSeen = (id) => { try { if (id > getSeen()) localStorage.setItem(SEEN, String(id)); } catch { /* sin almacenamiento: no pasa nada */ } };

function refLabel(ref) {
  if (!ref) return '';
  const CLUBS = { guissona: 'Guissona', tarrega: 'Tàrrega', golmes: 'Golmés', sio: 'Sió Pàdel', noguera: 'La Noguera' };
  if (ref.startsWith('club-')) return `Club ${CLUBS[ref.slice(5)] || ref.slice(5).replace(/-/g, ' ')}`;
  if (ref === 'compartir') return 'Enlace compartido';
  return sourceLabel(ref);
}
const time = (iso) => new Date(iso).toLocaleTimeString('es-ES', { hour: '2-digit', minute: '2-digit' });
function dayLabel(iso) {
  const d = new Date(iso), today = new Date(), y = new Date(Date.now() - 864e5);
  const same = (a, b) => a.toDateString() === b.toDateString();
  if (same(d, today)) return 'Hoy';
  if (same(d, y)) return 'Ayer';
  return d.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
}

function item(r, seen) {
  const e = EV[r.name] || { t: r.name, i: I.eye, c: 'bg-soft text-ink' };
  const isNew = r.id > seen;
  const body = `
    <span class="flex size-10 shrink-0 items-center justify-center rounded-full ${e.c}">${svg(e.i, 'size-5')}</span>
    <div class="min-w-0 flex-1">
      <p class="flex flex-wrap items-center gap-2 ${e.big ? 'font-semibold' : ''}">${esc(e.t)}${isNew ? '<span class="rounded-full bg-lime px-2 py-0.5 text-[11px] font-bold uppercase text-black">Nuevo</span>' : ''}</p>
      ${r.detail || r.ref ? `<p class="mt-0.5 truncate text-sm text-muted">${esc(r.detail)}${r.detail && r.ref ? ' · ' : ''}${r.ref ? `desde <b class="text-ink">${esc(refLabel(r.ref))}</b>` : ''}</p>` : ''}
    </div>
    <span class="shrink-0 text-sm text-muted num">${time(r.at)}</span>
    ${r.link ? svg('<path d="M9 6l6 6-6 6"/>', 'size-4 shrink-0 text-muted') : ''}`;
  return r.link
    ? `<li><a href="${esc(r.link)}" class="flex items-center gap-3 rounded-xl px-3 py-3 hover:bg-soft">${body}</a></li>`
    : `<li class="flex items-center gap-3 px-3 py-3">${body}</li>`;
}

function timeline(rows, seen) {
  if (!rows.length) return '<div class="card p-8 text-center text-sm text-muted">Todavía no ha pasado nada de este tipo. En cuanto alguien haga algo en la web, aparecerá aquí.</div>';
  let out = '', cur = '';
  rows.forEach((r) => {
    const d = dayLabel(r.at);
    if (d !== cur) {
      out += `${cur ? '</ul></section>' : ''}<section class="card mb-3 p-2 sm:p-3"><h2 class="px-3 pt-2 pb-1 text-xs font-semibold uppercase tracking-wide text-muted first-letter:uppercase">${esc(d)}</h2><ul class="divide-y divide-line">`;
      cur = d;
    }
    out += item(r, seen);
  });
  return `${out}</ul></section>`;
}

export async function renderActivity(view, { params, isStale }) {
  const type = FILTERS.some(([k]) => k === params.tipo) ? params.tipo : '';
  view.innerHTML = pageHeader('Actividad', 'Todo lo que pasa en la web, al momento: formularios, pagos, WhatsApp, QR de clubs... Se actualiza sola.')
    + `<div id="act">${loading()}</div>`;
  const box = view.querySelector('#act');
  const seen = getSeen(); // lo nuevo se marca respecto a tu última visita a esta pantalla
  let rows = [], more = false;

  function paint(d) {
    box.innerHTML = `
      <section class="grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6" aria-label="Resumen de hoy">
        ${KPI.map(([k, l]) => `<div class="card p-4"><p class="text-xs font-semibold uppercase tracking-wide text-muted">${l}</p>
          <p class="mt-1 text-2xl font-semibold num">${int(d.today[k])}</p><p class="text-xs text-muted">hoy · <span class="num">${int(d.week[k])}</span> en 7 días</p></div>`).join('')}
      </section>
      <div class="my-5 flex flex-wrap gap-2" role="group" aria-label="Filtrar">
        ${FILTERS.map(([k, l]) => `<a href="#/actividad${k ? `?tipo=${k}` : ''}" class="rounded-full border px-4 py-1.5 text-sm font-semibold ${k === type ? 'border-lime bg-lime text-black' : 'border-line bg-card'}" ${k === type ? 'aria-current="true"' : ''}>${l}</a>`).join('')}
      </div>
      <div id="tl">${timeline(rows, seen)}</div>
      ${more ? '<div class="text-center"><button type="button" class="btn-ghost" id="more">Ver más antiguo</button></div>' : ''}
      <p class="mt-4 text-xs text-muted">Registro anónimo y sin cookies de los últimos 90 días: no se guarda la IP ni nada que identifique a quien visita la web. En compras y formularios aparece lo que la persona nos ha dado al pagar o al enviar el formulario. Las preguntas al asistente están en «Asistente» y quién está ahora mismo, en «En directo».</p>`;
    box.querySelector('#more')?.addEventListener('click', loadMore);
  }

  async function load() {
    const d = await api.activity({ tipo: type });
    rows = d.rows; more = d.rows.length >= 150;
    if (rows[0]) setSeen(rows[0].id);
    return d;
  }
  let last;
  try { last = await load(); } catch (err) { if (!isStale()) box.innerHTML = errorBox(err.message); return; }
  if (isStale()) return;
  paint(last);
  document.dispatchEvent(new CustomEvent('activity-seen'));

  async function loadMore() {
    const btn = box.querySelector('#more'); if (btn) { btn.disabled = true; btn.textContent = 'Cargando…'; }
    try {
      const d = await api.activity({ tipo: type, before: rows[rows.length - 1].id });
      rows = rows.concat(d.rows); more = d.rows.length >= 150; paint(last);
    } catch (err) { if (btn) { btn.disabled = false; btn.textContent = err.message; } }
  }

  // Se actualiza cada 15 s mientras estás en esta pantalla (sin perder lo que ya habías cargado de más)
  const timer = setInterval(async () => {
    if (isStale()) { clearInterval(timer); return; }
    if (document.visibilityState !== 'visible') return;
    try {
      const d = await api.activity({ tipo: type });
      if (isStale()) return;
      const top = rows[0]?.id || 0, fresh = d.rows.filter((r) => r.id > top);
      last = d;
      if (fresh.length) { rows = fresh.concat(rows); setSeen(rows[0].id); document.dispatchEvent(new CustomEvent('activity-seen')); }
      paint(d);
    } catch { /* sin conexión: se reintenta en el siguiente ciclo */ }
  }, 15_000);
}
