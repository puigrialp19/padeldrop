import { api } from '../api.js';
import { esc, int, pct, PACK_CLASS, pageHeader, loading, errorBox, toast } from '../ui.js';

// Rendibilitat dels packs: preu actual, costos, benefici i marge per caixa (segons l'entrega) i xifres mensuals estimades.
// Els preus surten de config/pricing.json; els costos es canvien aquí (es guarden a la base de dades, sense tocar el codi).
const fmt = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR', minimumFractionDigits: 2, useGrouping: 'always' });
const e = (n) => fmt.format(n || 0);
const DLV = [['home', 'Domicili'], ['office', 'Correos / CityPaq'], ['club', 'Recollida al club (web)'], ['list', 'Llista del club (−1 €)']];
const ROWS = [
  ['gross', 'Cobrat al client (amb IVA)', ''],
  ['shipCharged', '· d\'això, enviament cobrat', 'text-muted'],
  ['vatOut', 'IVA repercutit (a Hisenda)', 'text-muted', -1],
  ['net', 'Ingrés sense IVA', 'font-semibold'],
  ['product', 'Productes (pots + grips + caixa)', '', -1],
  ['shipCost', 'Transport (cost real)', '', -1],
  ['stripe', 'Comissió Stripe', '', -1],
  ['extras', 'Costos addicionals', '', -1],
];
const tone = (x) => (x < 0 ? 'text-critical' : 'text-[#006300] dark:text-good');

function packCard(p) {
  const cls = PACK_CLASS[p.slug] || {};
  const m = p.month;
  const td = (v, sign, extra = '') => `<td class="px-3 py-2 text-right num whitespace-nowrap ${extra}">${sign === -1 && v ? '−' : ''}${e(v)}</td>`;
  return `
  <section class="card overflow-hidden" aria-labelledby="pk-${p.slug}">
    <div class="flex flex-wrap items-end justify-between gap-3 border-b border-line p-4 sm:p-5">
      <div>
        <h2 id="pk-${p.slug}" class="flex items-center gap-2 font-display text-2xl font-extrabold uppercase"><span class="size-3 rounded-full ${cls.bg || 'bg-muted'}" aria-hidden="true"></span>${esc(p.commercialName || p.name)}</h2>
        <p class="text-sm text-muted">${p.cans} ${p.cans === 1 ? 'pot' : 'pots'} de pilotes + ${p.grips} grips per caixa</p>
      </div>
      <p class="text-right"><span class="block text-xs font-semibold uppercase tracking-wide text-muted">Preu actual</span><span class="font-display text-3xl font-extrabold num">${e(p.priceCents / 100)}</span><span class="block text-xs text-muted">per caixa, IVA inclòs</span></p>
    </div>
    <div class="overflow-x-auto">
      <table class="w-full min-w-[680px] text-sm">
        <caption class="sr-only">Benefici d'una caixa ${esc(p.name)} segons l'entrega</caption>
        <thead><tr class="text-xs uppercase tracking-wide text-muted"><th scope="col" class="px-3 py-2 text-left font-semibold">Per caixa</th>${DLV.map(([d, l]) => `<th scope="col" class="px-3 py-2 text-right font-semibold ${d === 'list' ? 'bg-lime/15' : ''}">${l}${d === 'list' ? `<span class="block text-[11px] font-normal normal-case tracking-normal">${e(p.byDelivery.list.price)} la caixa</span>` : ''}</th>`).join('')}</tr></thead>
        <tbody class="divide-y divide-line">
          ${ROWS.map(([k, l, c, sign]) => `<tr><th scope="row" class="px-3 py-2 text-left font-normal ${c}">${l}</th>${DLV.map(([d]) => td(p.byDelivery[d][k], sign, `${c} ${d === 'list' ? 'bg-lime/15' : ''}`)).join('')}</tr>`).join('')}
          <tr class="bg-soft"><th scope="row" class="px-3 py-2 text-left font-semibold">Benefici estimat</th>${DLV.map(([d]) => `<td class="px-3 py-2 text-right text-base font-bold num ${d === 'list' ? 'bg-lime/25' : ''} ${tone(p.byDelivery[d].profit)}">${e(p.byDelivery[d].profit)}</td>`).join('')}</tr>
          <tr><th scope="row" class="px-3 py-2 text-left font-normal">Marge sobre l'ingrés sense IVA</th>${DLV.map(([d]) => `<td class="px-3 py-2 text-right font-semibold num ${d === 'list' ? 'bg-lime/15' : ''} ${tone(p.byDelivery[d].profit)}">${pct(p.byDelivery[d].margin)}</td>`).join('')}</tr>
          ${DLV.some(([d]) => p.byDelivery[d].vatRecovered) ? `<tr><th scope="row" class="px-3 py-2 text-left font-normal text-muted">IVA suportat deduït dels costos</th>${DLV.map(([d]) => `<td class="px-3 py-2 text-right text-muted num">${e(p.byDelivery[d].vatRecovered)}</td>`).join('')}</tr>` : ''}
        </tbody>
      </table>
    </div>
    <div class="grid grid-cols-2 gap-3 border-t border-line p-4 sm:grid-cols-4 sm:p-5">
      <div><p class="text-xs font-semibold uppercase tracking-wide text-muted">Subscripcions actives</p><p class="mt-1 text-xl font-semibold num">${int(p.activeSubs)}</p>
        <p class="text-xs text-muted">${DLV.map(([d, l]) => `${d === 'list' ? 'Llista' : l.split(' ')[0]} ${int(m.byDelivery[d] || 0)}`).join(' · ')}</p></div>
      <div><p class="text-xs font-semibold uppercase tracking-wide text-muted">Facturació / mes</p><p class="mt-1 text-xl font-semibold num">${e(m.billing)}</p><p class="text-xs text-muted">amb IVA i enviament</p></div>
      <div><p class="text-xs font-semibold uppercase tracking-wide text-muted">Sense IVA / mes</p><p class="mt-1 text-xl font-semibold num">${e(m.net)}</p></div>
      <div><p class="text-xs font-semibold uppercase tracking-wide text-muted">Benefici estimat / mes</p><p class="mt-1 text-xl font-semibold num ${tone(m.profit)}">${e(m.profit)}</p>
        ${m.oldPrice ? `<p class="text-xs text-muted">${int(m.oldPrice)} amb el preu anterior</p>` : ''}</div>
    </div>
  </section>`;
}

// ---- Formulari de costos ----
const field = (name, label, value, attrs = '') => `
  <label class="flex flex-col gap-1 text-xs font-semibold text-muted">${label}
    <input class="input num" name="${name}" inputmode="decimal" value="${esc(String(value).replace('.', ','))}" ${attrs}></label>`;
// 2.9 -> "2.90" (el camp el mostra amb coma); si té més decimals (p. ex. 0.375), es respecten
const money = (n) => (Math.abs(Math.round(n * 100) - n * 100) < 1e-6 ? Number(n).toFixed(2) : String(n));
function costRow(prefix, c, { removable = false, labelEditable = false } = {}) {
  return `
  <div class="grid grid-cols-2 items-end gap-3 rounded-xl border border-line p-3 sm:grid-cols-[minmax(0,2fr)_1fr_0.7fr_auto${removable ? '_auto' : ''}]" data-row="${prefix}">
    ${labelEditable
      ? `<label class="col-span-2 flex flex-col gap-1 text-xs font-semibold text-muted sm:col-span-1">Concepte<input class="input" name="${prefix}.label" maxlength="60" value="${esc(c.label)}" required></label>`
      : `<p class="col-span-2 self-center text-sm font-semibold sm:col-span-1">${esc(c.label)}</p>`}
    ${field(`${prefix}.amount`, 'Import pagat (€)', money(c.amount), 'required')}
    ${field(`${prefix}.vatRate`, 'IVA %', c.vatRate)}
    <label class="flex items-center gap-2 pb-2 text-xs font-semibold"><input type="checkbox" class="size-4 accent-lime" name="${prefix}.deductible" ${c.deductible ? 'checked' : ''}>IVA deduïble</label>
    ${removable ? '<button type="button" class="btn-ghost px-3" data-del aria-label="Treure aquest cost">Treure</button>' : ''}
  </div>`;
}

function costsForm(d) {
  const c = d.costs;
  return `
  <form id="costs" class="card p-4 sm:p-5" novalidate>
    <h2 class="font-display text-2xl font-extrabold uppercase">Costos</h2>
    <p class="mt-1 text-sm text-muted">Imports que pagues per unitat, <b>amb l'IVA inclòs</b> si en porten. Marca <b>«IVA deduïble»</b> només si tens factura que el justifiqui: llavors només compta la base com a despesa. Si no el marques, es compta l'import sencer (criteri prudent).</p>
    <fieldset class="mt-5"><legend class="mb-2 text-sm font-bold uppercase tracking-wide">Productes (per unitat)</legend>
      <div class="grid gap-2">${Object.entries(c.items).map(([k, v]) => costRow(`items.${k}`, v)).join('')}</div></fieldset>
    <fieldset class="mt-5"><legend class="mb-2 text-sm font-bold uppercase tracking-wide">Transport (cost real per caixa)</legend>
      <div class="grid gap-2">${Object.entries(c.shipping).map(([k, v]) => costRow(`shipping.${k}`, v)).join('')}</div>
      <p class="mt-2 text-xs text-muted">Enviament que cobres al client (no es canvia aquí; surt de config/pricing.json): domicili ${e(d.shippingCharged.home / 100)}, Correos/CityPaq ${e(d.shippingCharged.office / 100)}, club ${d.shippingCharged.club ? e(d.shippingCharged.club / 100) : 'gratis'}.</p></fieldset>
    <fieldset class="mt-5"><legend class="mb-2 text-sm font-bold uppercase tracking-wide">Comissió de Stripe</legend>
      <div class="grid max-w-md grid-cols-2 gap-3">${field('stripe.pct', 'Percentatge (%)', c.stripe.pct, 'required')}${field('stripe.fixed', 'Fix per cobrament (€)', money(c.stripe.fixed), 'required')}</div>
      <p class="mt-2 text-xs text-muted">Referència per al càlcul, sobre el total cobrat amb IVA. La comissió real depèn de la targeta del client (consulta-la a Stripe).</p></fieldset>
    <fieldset class="mt-5"><legend class="mb-2 text-sm font-bold uppercase tracking-wide">Costos addicionals per caixa</legend>
      <div class="grid gap-2" id="extras">${c.extras.map((x, i) => costRow(`extras.${i}`, x, { removable: true, labelEditable: true })).join('') || '<p class="text-sm text-muted" id="no-extras">Cap. Afegeix-ne si en tens (p. ex. etiqueta, farciment, part del club...).</p>'}</div>
      <button type="button" class="btn-ghost mt-2" id="add-extra">+ Afegir cost</button></fieldset>
    <div class="mt-6 flex flex-wrap items-center gap-2 border-t border-line pt-4">
      <button class="btn-primary" type="submit">Desar i recalcular</button>
      <button class="btn-ghost" type="button" id="reset">Tornar als costos inicials</button>
      <p class="text-xs text-muted" role="status" id="costs-msg">${d.saved ? 'Costos desats al panell.' : 'Fent servir els costos inicials (encara no se n\'ha desat cap canvi).'}</p>
    </div>
  </form>`;
}

function readForm(form) {
  const v = (n) => form.elements[n]?.value?.trim().replace(',', '.') ?? '';
  const item = (p) => ({ label: v(`${p}.label`) || undefined, amount: v(`${p}.amount`), vatRate: v(`${p}.vatRate`) || 0, deductible: !!form.elements[`${p}.deductible`]?.checked });
  const rows = [...form.querySelectorAll('[data-row^="extras."]')].map((r) => r.dataset.row);
  return {
    items: Object.fromEntries(['can', 'grip', 'box'].map((k) => [k, item(`items.${k}`)])),
    shipping: Object.fromEntries(['home', 'office', 'club'].map((k) => [k, item(`shipping.${k}`)])),
    stripe: { pct: v('stripe.pct'), fixed: v('stripe.fixed') },
    extras: rows.map((p) => ({ ...item(p), label: v(`${p}.label`) })).filter((x) => x.label),
  };
}

export async function renderProfit(view, { isStale }) {
  view.innerHTML = pageHeader('Rendibilitat dels packs', 'Preu actual, costos, benefici i marge de cada pack segons l\'entrega, i el que suposa cada mes amb les subscripcions actives.')
    + `<div id="pf">${loading('Calculant…')}</div>`;
  const box = view.querySelector('#pf');

  function paint(d) {
    const t = d.totals;
    box.innerHTML = `
      <section class="grid grid-cols-2 gap-3 lg:grid-cols-4" aria-label="Resum mensual">
        <div class="card p-4"><p class="text-xs font-semibold uppercase tracking-wide text-muted">Subscripcions actives</p><p class="mt-1 text-2xl font-semibold num">${int(t.activeSubs)}</p></div>
        <div class="card p-4"><p class="text-xs font-semibold uppercase tracking-wide text-muted">Facturació mensual</p><p class="mt-1 text-2xl font-semibold num">${e(t.billing)}</p><p class="text-xs text-muted">amb IVA i enviament, mitjana per mes</p></div>
        <div class="card p-4"><p class="text-xs font-semibold uppercase tracking-wide text-muted">Ingrés sense IVA / mes</p><p class="mt-1 text-2xl font-semibold num">${e(t.net)}</p></div>
        <div class="card p-4"><p class="text-xs font-semibold uppercase tracking-wide text-muted">Benefici estimat / mes</p><p class="mt-1 text-2xl font-semibold num ${tone(t.profit)}">${e(t.profit)}</p><p class="text-xs text-muted">marge ${pct(t.net ? t.profit / t.net : 0)}</p></div>
      </section>
      <p class="my-4 text-xs text-muted">Les subscripcions cada 2 o 3 mesos compten la part proporcional per mes. Cada subscripció es calcula amb el preu que paga realment (les antigues conserven el seu preu) i amb l'entrega de la seva última comanda.</p>
      <div class="grid gap-4">${d.packs.map(packCard).join('')}</div>
      <div class="mt-6">${costsForm(d)}</div>
      <details class="card mt-4 p-4 text-sm sm:p-5"><summary class="cursor-pointer font-semibold">Com es calcula</summary>
        <ul class="mt-3 list-disc space-y-1 pl-5 text-muted">
          <li><b>Ingrés sense IVA</b> = (preu del pack + enviament cobrat) ÷ ${(1 + d.vatRate / 100).toLocaleString('es-ES')} (IVA de venda del ${d.vatRate} %).</li>
          <li><b>Productes</b> = pots × cost del pot + grips × cost del grip + 1 caixa. <b>Transport</b> = cost real de l'entrega triada.</li>
          <li>Si un cost té marcat «IVA deduïble», només compta la base (import ÷ (1 + IVA)); si no, compta l'import sencer.</li>
          <li><b>Stripe</b> = total cobrat amb IVA × percentatge + fix. És una referència: la comissió real varia segons la targeta.</li>
          <li><b>Benefici</b> = ingrés sense IVA − productes − transport − Stripe − costos addicionals. <b>Marge</b> = benefici ÷ ingrés sense IVA.</li>
          <li><b>Llista del club</b> = alta a la llista d'inscripció impresa d'un club col·laborador: preu del web − ${e(d.clubListDiscount)} per caixa, recollida al club (sense enviament) i cobrament fora de Stripe (efectiu, Bizum...), per això no hi ha comissió de Stripe. Les subscripcions marcades com a «llista del club» compten aquí.</li>
          <li>No inclou descomptes puntuals (com el 10 % del codi Interpàdel al primer cobrament), devolucions ni impostos sobre el benefici. És una estimació de gestió, no comptabilitat oficial.</li>
        </ul></details>`;
    wire(d);
  }

  function wire(d) {
    const form = box.querySelector('#costs');
    const extras = box.querySelector('#extras');
    let n = d.costs.extras.length;
    box.querySelector('#add-extra').addEventListener('click', () => {
      box.querySelector('#no-extras')?.remove();
      extras.insertAdjacentHTML('beforeend', costRow(`extras.${n++}`, { label: '', amount: 0, vatRate: 21, deductible: false }, { removable: true, labelEditable: true }));
      extras.lastElementChild.querySelector('input').focus();
    });
    extras.addEventListener('click', (ev) => { if (ev.target.closest('[data-del]')) ev.target.closest('[data-row]').remove(); });
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const btn = form.querySelector('[type=submit]'); btn.disabled = true;
      try { paint(await api.saveProfitCosts(readForm(form))); toast('Costos desats. Xifres recalculades.'); } catch (err) { toast(err.message, true); btn.disabled = false; }
    });
    box.querySelector('#reset').addEventListener('click', async () => {
      if (!confirm('Vols tornar als costos inicials? Es perdran els canvis que hagis desat.')) return;
      try { paint(await api.resetProfitCosts()); toast('Costos inicials restaurats.'); } catch (err) { toast(err.message, true); }
    });
  }

  try {
    const d = await api.profit();
    if (!isStale()) paint(d);
  } catch (err) { if (!isStale()) box.innerHTML = errorBox(err.message); }
}
