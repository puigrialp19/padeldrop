import { api } from '../api.js';
import { esc, int, date, pageHeader, loading, errorBox, toast } from '../ui.js';

// Clubs interesados (formulario de /clubes) y medición por origen: qué clubs y QR traen visitas y suscripciones.
const STATUS = { new: 'Nuevo', contacted: 'Contactado', won: 'Colabora', lost: 'Descartado' };
const PREF = { call: 'Llamada', whatsapp: 'WhatsApp', visit: 'Presentación en el club', email: 'Correo' };
const pct = (a, b) => (b ? `${Math.round((a / b) * 1000) / 10} %` : '—');
const EVENT = {
  view_packs: 'Ven los packs', select_pack: 'Eligen un pack', begin_checkout: 'Van a pagar', purchase: 'Suscripciones pagadas',
  whatsapp_click: 'Clics en WhatsApp', clubs_page_view: 'Visitas a /clubes', club_form_submit: 'Formularios de clubs',
  club_qr_visit: 'Visitas por QR de club', club_code_used: 'Códigos de club usados', recommender_result: 'Usan el recomendador',
  share_click: 'Comparten la web', players_page_view: 'Visitas a «RALLYBOX en mi club»', club_proposal: 'Propuestas de jugadores',
  proposal_share: 'Pasan el mensaje del club', club_calc_use: 'Usan la calculadora de clubes',
};

export async function renderLeads(view, { params, isStale }) {
  const days = ['7', '30', '90'].includes(params.days) ? Number(params.days) : 30;
  view.innerHTML = pageHeader('Clubs interesados', 'Solicitudes del formulario de rallybox.es/clubes y qué clubs traen clientes.') + `<div id="leads">${loading()}</div>`;
  const box = view.querySelector('#leads');
  let d;
  try { d = await api.leads(days); } catch (err) { if (!isStale()) box.innerHTML = errorBox(err.message); return; }
  if (isStale()) return;

  const totals = {};
  d.stats.events.forEach((e) => { totals[e.name] = (totals[e.name] || 0) + e.n; });
  const byRef = {};
  d.stats.events.filter((e) => e.ref.startsWith('club-')).forEach((e) => { (byRef[e.ref] ||= {})[e.name] = e.n; });
  const subsByRef = Object.fromEntries(d.stats.subs.map((s) => [s.ref, s.n]));
  // Campañas y enlaces etiquetados (?ref=meta-…, ?ref=compartir…): todo origen que no sea un club
  const isCampaign = (r) => r && !r.startsWith('club-') && !r.startsWith('qr-') && !r.startsWith('lista-') && r !== 'manual';
  const byCampaign = {};
  d.stats.events.filter((e) => isCampaign(e.ref)).forEach((e) => { (byCampaign[e.ref] ||= {})[e.name] = e.n; });
  d.stats.subs.filter((s) => isCampaign(s.ref)).forEach((s) => { byCampaign[s.ref] ||= {}; });
  const campaigns = Object.keys(byCampaign).sort((a, b) => (subsByRef[b] || 0) - (subsByRef[a] || 0) || (byCampaign[b].view_packs || 0) - (byCampaign[a].view_packs || 0));

  // Origen (?ref=) de las visitas y envíos de /clubes y /rallybox-en-mi-club
  const ORIG = ['clubs_page_view', 'club_form_submit', 'players_page_view', 'club_proposal'];
  const byOrigin = {};
  d.stats.events.filter((e) => ORIG.includes(e.name)).forEach((e) => { (byOrigin[e.ref] ||= {})[e.name] = (byOrigin[e.ref]?.[e.name] || 0) + e.n; });
  const origins = Object.entries(byOrigin).sort((x, y) => (y[1].club_form_submit || 0) + (y[1].club_proposal || 0) - (x[1].club_form_submit || 0) - (x[1].club_proposal || 0)
    || (y[1].clubs_page_view || 0) + (y[1].players_page_view || 0) - (x[1].clubs_page_view || 0) - (x[1].players_page_view || 0));

  box.innerHTML = `
    <div class="mb-4 flex flex-wrap gap-2" role="group" aria-label="Periodo">
      ${[7, 30, 90].map((n) => `<button type="button" class="btn ${n === days ? 'btn-primary' : 'btn-ghost'}" data-days="${n}">${n} días</button>`).join('')}
    </div>
    <section class="card mb-6 p-5">
      <h2 class="mb-4 font-display text-xl font-extrabold uppercase">Solicitudes de clubs (${int(d.leads.length)})</h2>
      ${d.leads.length ? `<div class="overflow-x-auto"><table class="w-full text-left text-sm">
        <thead class="text-xs uppercase text-muted"><tr><th class="py-2 pr-3">Fecha</th><th class="py-2 pr-3">Club</th><th class="py-2 pr-3">Contacto</th><th class="py-2 pr-3">Prefiere</th><th class="py-2 pr-3">Pistas</th><th class="py-2 pr-3">Mensaje</th><th class="py-2">Estado</th></tr></thead>
        <tbody>${d.leads.map((l) => `<tr class="border-t border-line align-top">
          <td class="py-3 pr-3 whitespace-nowrap">${esc(date(l.created_at))}</td>
          <td class="py-3 pr-3"><b>${esc(l.club_name)}</b><br><span class="text-muted">${esc(l.city) || '—'}</span></td>
          <td class="py-3 pr-3">${esc(l.contact)}<br><a class="underline" href="tel:${esc(l.phone.replace(/[^+\d]/g, ''))}">${esc(l.phone)}</a><br>${l.email ? `<a class="underline" href="mailto:${esc(l.email)}">${esc(l.email)}</a>` : ''}</td>
          <td class="py-3 pr-3">${esc(PREF[l.preferred] || '—')}</td>
          <td class="py-3 pr-3 num">${l.courts ?? '—'}</td>
          <td class="py-3 pr-3 max-w-xs">${esc(l.message) || '<span class="text-muted">—</span>'}</td>
          <td class="py-3"><label class="sr-only" for="ls-${l.id}">Estado</label><select class="input w-auto" id="ls-${l.id}" data-lead="${l.id}">
            ${Object.entries(STATUS).map(([k, v]) => `<option value="${k}"${k === l.status ? ' selected' : ''}>${v}</option>`).join('')}</select></td>
        </tr>`).join('')}</tbody></table></div>` : '<p class="text-sm text-muted">Todavía no ha llegado ninguna solicitud.</p>'}
    </section>
    <section class="card mb-6 p-5">
      <h2 class="mb-1 font-display text-xl font-extrabold uppercase">Embudos de captación (${days} días)</h2>
      <p class="mb-4 text-sm text-muted">Clubs: de cada 100 visitas a /clubes, cuántas acaban en formulario. Jugadores: de cada 100 visitas a «RALLYBOX en mi club», cuántas proponen su club.</p>
      <div class="grid gap-3 sm:grid-cols-2">
        <div class="rounded-xl bg-soft p-4"><p class="text-xs uppercase text-muted">Clubs</p>
          <p class="mt-1 text-sm">${int(totals.clubs_page_view)} visitas → ${int(totals.club_calc_use)} usan la calculadora → <b>${int(totals.club_form_submit)} formularios</b></p>
          <p class="num mt-2 font-display text-3xl font-extrabold">${pct(totals.club_form_submit || 0, totals.clubs_page_view || 0)}</p>
          <p class="text-xs text-muted">Formularios ÷ visitas. Clubs ganados (estado «Colabora»): ${int(d.leads.filter((l) => l.status === 'won').length)} de ${int(d.leads.length)} solicitudes (${pct(d.leads.filter((l) => l.status === 'won').length, d.leads.length)}).</p></div>
        <div class="rounded-xl bg-soft p-4"><p class="text-xs uppercase text-muted">Jugadores</p>
          <p class="mt-1 text-sm">${int(totals.players_page_view)} visitas → <b>${int(totals.club_proposal)} propuestas</b> → ${int(totals.proposal_share)} mensajes compartidos</p>
          <p class="num mt-2 font-display text-3xl font-extrabold">${pct(totals.club_proposal || 0, totals.players_page_view || 0)}</p>
          <p class="text-xs text-muted">Propuestas ÷ visitas.</p></div>
      </div>
    </section>
    <section class="card mb-6 p-5">
      <h2 class="mb-1 font-display text-xl font-extrabold uppercase">De dónde llegan (${days} días)</h2>
      <p class="mb-4 text-sm text-muted">Origen de las visitas y de los envíos de las dos páginas de captación: el <code>?ref=</code> del enlace (por ejemplo <code>propon-club</code>, el mensaje que pasan los jugadores al encargado) o «directo» si no lleva ninguno.</p>
      ${origins.length ? `<div class="overflow-x-auto"><table class="w-full text-left text-sm">
        <thead class="text-xs uppercase text-muted"><tr><th class="py-2 pr-3">Origen</th><th class="py-2 pr-3">Visitas /clubes</th><th class="py-2 pr-3">Formularios de clubs</th><th class="py-2 pr-3">Visitas «en mi club»</th><th class="py-2">Propuestas</th></tr></thead>
        <tbody>${origins.map(([r, o]) => `<tr class="border-t border-line">
          <td class="py-3 pr-3 font-semibold">${esc(r || 'directo')}</td><td class="py-3 pr-3 num">${int(o.clubs_page_view)}</td><td class="py-3 pr-3 num">${int(o.club_form_submit)}</td>
          <td class="py-3 pr-3 num">${int(o.players_page_view)}</td><td class="py-3 num">${int(o.club_proposal)}</td></tr>`).join('')}</tbody></table></div>`
        : '<p class="text-sm text-muted">Todavía no hay visitas a estas páginas en este periodo.</p>'}
    </section>
    <section class="card mb-6 p-5">
      <h2 class="mb-1 font-display text-xl font-extrabold uppercase">Clubs que piden los jugadores (${int(d.proposals.clubs.length)})</h2>
      <p class="mb-4 text-sm text-muted">Propuestas de rallybox.es/rallybox-en-mi-club, agrupadas por club (todas las fechas). Al club solo se le dice cuántos jugadores lo piden, nunca quién.</p>
      ${d.proposals.clubs.length ? `<div class="overflow-x-auto"><table class="w-full text-left text-sm">
        <thead class="text-xs uppercase text-muted"><tr><th class="py-2 pr-3">Club</th><th class="py-2 pr-3">Propuestas</th><th class="py-2 pr-3">De gente del club</th><th class="py-2 pr-3">Quieren aviso</th><th class="py-2">Última</th></tr></thead>
        <tbody>${d.proposals.clubs.map((c) => `<tr class="border-t border-line">
          <td class="py-3 pr-3"><b>${esc(c.club_name)}</b><br><span class="text-muted">${esc(c.city)}</span></td>
          <td class="py-3 pr-3 num font-semibold">${int(c.total)}</td><td class="py-3 pr-3 num">${int(c.staff)}</td>
          <td class="py-3 pr-3 num">${int(c.emails)}</td><td class="py-3 whitespace-nowrap">${esc(date(c.last))}</td></tr>`).join('')}</tbody></table></div>
        <details class="mt-4"><summary class="cursor-pointer text-sm font-semibold">Ver las últimas propuestas una a una</summary>
          <div class="overflow-x-auto"><table class="mt-3 w-full text-left text-sm">
          <thead class="text-xs uppercase text-muted"><tr><th class="py-2 pr-3">Fecha</th><th class="py-2 pr-3">Club escrito</th><th class="py-2 pr-3">Quién</th><th class="py-2 pr-3">Aviso a</th><th class="py-2">Origen</th></tr></thead>
          <tbody>${d.proposals.recent.map((p) => `<tr class="border-t border-line">
            <td class="py-2 pr-3 whitespace-nowrap">${esc(date(p.created_at))}</td><td class="py-2 pr-3">${esc(p.club_name)} <span class="text-muted">(${esc(p.city)})</span></td>
            <td class="py-2 pr-3">${esc(p.name) || '<span class="text-muted">—</span>'} · ${p.relation === 'staff' ? 'del club' : 'jugador'}</td>
            <td class="py-2 pr-3">${p.email ? `<a class="underline" href="mailto:${esc(p.email)}">${esc(p.email)}</a>` : '<span class="text-muted">—</span>'}</td>
            <td class="py-2">${esc(p.source) || '<span class="text-muted">directo</span>'}</td></tr>`).join('')}</tbody></table></div></details>`
        : '<p class="text-sm text-muted">Todavía no ha propuesto ningún club ningún jugador.</p>'}
    </section>
    <section class="card mb-6 p-5">
      <h2 class="mb-1 font-display text-xl font-extrabold uppercase">Clubs colaboradores</h2>
      <p class="mb-4 text-sm text-muted">URL del QR de cada club y lo que ha generado en ${days} días. Las suscripciones cuentan desde que se activó la medición.</p>
      <div class="overflow-x-auto"><table class="w-full text-left text-sm">
        <thead class="text-xs uppercase text-muted"><tr><th class="py-2 pr-3">Club</th><th class="py-2 pr-3">Código</th><th class="py-2 pr-3">URL del QR</th><th class="py-2 pr-3">Visitas QR</th><th class="py-2 pr-3">Código usado</th><th class="py-2">Suscripciones</th></tr></thead>
        <tbody>${d.clubs.map((c) => `<tr class="border-t border-line">
          <td class="py-3 pr-3 font-semibold">${esc(c.name)}</td><td class="py-3 pr-3 num">${esc(c.code)}</td>
          <td class="py-3 pr-3"><a class="underline" href="${esc(c.url)}" target="_blank" rel="noopener">${esc(c.url)}</a></td>
          <td class="py-3 pr-3 num">${int(byRef[c.ref]?.club_qr_visit)}</td><td class="py-3 pr-3 num">${int(byRef[c.ref]?.club_code_used)}</td>
          <td class="py-3 num">${int(subsByRef[c.ref])}</td></tr>`).join('')}</tbody></table></div>
      <p class="mt-3 text-xs text-muted">Para imprimir el cartel con QR de un club, ve a «Material para clubs» y usa su URL.</p>
    </section>
    <section class="card mb-6 p-5">
      <h2 class="mb-1 font-display text-xl font-extrabold uppercase">Campañas y anuncios</h2>
      <p class="mb-4 text-sm text-muted">Enlaces con <code>?ref=</code> que no son de un club (por ejemplo, los anuncios de Meta: <code>meta-…</code>). Recuento anónimo de ${days} días; las suscripciones son todas las que han llegado por ese enlace.</p>
      ${campaigns.length ? `<div class="overflow-x-auto"><table class="w-full text-left text-sm">
        <thead class="text-xs uppercase text-muted"><tr><th class="py-2 pr-3">Origen</th><th class="py-2 pr-3">Ven los packs</th><th class="py-2 pr-3">Eligen un pack</th><th class="py-2 pr-3">Van a pagar</th><th class="py-2">Suscripciones</th></tr></thead>
        <tbody>${campaigns.map((r) => `<tr class="border-t border-line">
          <td class="py-3 pr-3 font-semibold">${esc(r)}</td><td class="py-3 pr-3 num">${int(byCampaign[r].view_packs)}</td><td class="py-3 pr-3 num">${int(byCampaign[r].select_pack)}</td>
          <td class="py-3 pr-3 num">${int(byCampaign[r].begin_checkout)}</td><td class="py-3 num font-semibold">${int(subsByRef[r])}</td></tr>`).join('')}</tbody></table></div>`
        : '<p class="text-sm text-muted">Todavía no hay visitas desde enlaces de campaña.</p>'}
    </section>
    <section class="card p-5">
      <h2 class="mb-4 font-display text-xl font-extrabold uppercase">Embudo de la web (${days} días)</h2>
      <dl class="grid grid-cols-2 gap-3 sm:grid-cols-4">${Object.entries(EVENT).map(([k, v]) => `
        <div class="rounded-xl bg-soft p-3"><dt class="text-xs text-muted">${esc(v)}</dt><dd class="num font-display text-2xl font-extrabold">${int(totals[k])}</dd></div>`).join('')}</dl>
      <p class="mt-3 text-xs text-muted">Recuento anónimo, sin cookies. Las suscripciones pagadas se cuentan desde el aviso de Stripe.</p>
    </section>`;

  box.querySelectorAll('[data-days]').forEach((b) => b.addEventListener('click', () => { location.hash = `#/leads?days=${b.dataset.days}`; }));
  box.querySelectorAll('[data-lead]').forEach((s) => s.addEventListener('change', async () => {
    try { await api.setLead(s.dataset.lead, s.value); toast('Estado guardado.'); } catch (err) { toast(err.message, true); }
  }));
}
