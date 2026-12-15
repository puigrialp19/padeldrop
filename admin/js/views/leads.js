import { api } from '../api.js';
import { esc, int, date, pageHeader, loading, errorBox, toast } from '../ui.js';

// Clubs interesados (formulario de /clubes) y medición por origen: qué clubs y QR traen visitas y suscripciones.
const STATUS = { new: 'Nuevo', contacted: 'Contactado', won: 'Colabora', lost: 'Descartado' };
const EVENT = {
  view_packs: 'Ven los packs', select_pack: 'Eligen un pack', begin_checkout: 'Van a pagar', purchase: 'Suscripciones pagadas',
  whatsapp_click: 'Clics en WhatsApp', clubs_page_view: 'Visitas a /clubes', club_form_submit: 'Formularios de clubs',
  club_qr_visit: 'Visitas por QR de club', club_code_used: 'Códigos de club usados', recommender_result: 'Usan el recomendador',
  share_click: 'Comparten la web',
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

  box.innerHTML = `
    <div class="mb-4 flex flex-wrap gap-2" role="group" aria-label="Periodo">
      ${[7, 30, 90].map((n) => `<button type="button" class="btn ${n === days ? 'btn-primary' : 'btn-ghost'}" data-days="${n}">${n} días</button>`).join('')}
    </div>
    <section class="card mb-6 p-5">
      <h2 class="mb-4 font-display text-xl font-extrabold uppercase">Solicitudes de clubs (${int(d.leads.length)})</h2>
      ${d.leads.length ? `<div class="overflow-x-auto"><table class="w-full text-left text-sm">
        <thead class="text-xs uppercase text-muted"><tr><th class="py-2 pr-3">Fecha</th><th class="py-2 pr-3">Club</th><th class="py-2 pr-3">Contacto</th><th class="py-2 pr-3">Pistas</th><th class="py-2 pr-3">Mensaje</th><th class="py-2">Estado</th></tr></thead>
        <tbody>${d.leads.map((l) => `<tr class="border-t border-line align-top">
          <td class="py-3 pr-3 whitespace-nowrap">${esc(date(l.created_at))}</td>
          <td class="py-3 pr-3"><b>${esc(l.club_name)}</b><br><span class="text-muted">${esc(l.city)}</span></td>
          <td class="py-3 pr-3">${esc(l.contact)}<br><a class="underline" href="tel:${esc(l.phone.replace(/[^+\d]/g, ''))}">${esc(l.phone)}</a><br><a class="underline" href="mailto:${esc(l.email)}">${esc(l.email)}</a></td>
          <td class="py-3 pr-3 num">${l.courts ?? '—'}</td>
          <td class="py-3 pr-3 max-w-xs">${esc(l.message) || '<span class="text-muted">—</span>'}</td>
          <td class="py-3"><label class="sr-only" for="ls-${l.id}">Estado</label><select class="input w-auto" id="ls-${l.id}" data-lead="${l.id}">
            ${Object.entries(STATUS).map(([k, v]) => `<option value="${k}"${k === l.status ? ' selected' : ''}>${v}</option>`).join('')}</select></td>
        </tr>`).join('')}</tbody></table></div>` : '<p class="text-sm text-muted">Todavía no ha llegado ninguna solicitud.</p>'}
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
