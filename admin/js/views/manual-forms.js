import { api } from '../api.js';
import { esc, eur, currentMonth, toast, debounce } from '../ui.js';

// Formularios para entrar a mano clientes y pedidos que no vienen de la web (p. ej. la lista de inscripción de un club).
const CLUBS = ['Interpàdel Guissona', 'Interpàdel Tàrrega', 'Interpàdel Golmés', 'Sió Pàdel Indoor', 'La Noguera Pàdel Indoor'];
const PAYMENTS = [['efectivo', 'Efectivo'], ['bizum', 'Bizum'], ['transferencia', 'Transferencia'], ['tarjeta', 'Tarjeta (TPV)'], ['stripe', 'Stripe (enlace de pago)'], ['otro', 'Otro']];
const today = () => new Date().toLocaleDateString('sv-SE');
const toEuros = (c) => (c / 100).toFixed(2).replace('.', ',');

let options = null;
async function packOptions() {
  if (!options) options = await api.customerFormOptions();
  return options;
}

/** Abre un <dialog> modal con el formulario; resuelve con lo que devuelva onSubmit, o null si se cierra. */
function modal(title, body, onSubmit, submitLabel = 'Guardar', onOpen = () => {}) {
  return new Promise((resolve) => {
    const dlg = document.createElement('dialog');
    dlg.className = 'w-[min(640px,calc(100vw-1.5rem))] max-h-[calc(100dvh-1.5rem)] overflow-y-auto rounded-2xl border border-line bg-card p-0 text-ink shadow-xl backdrop:bg-black/60';
    dlg.innerHTML = `
      <form method="dialog" class="flex flex-col" novalidate>
        <div class="flex items-center justify-between gap-3 border-b border-line p-4 sm:p-5">
          <h2 class="font-display text-2xl font-extrabold uppercase">${esc(title)}</h2>
          <button type="button" class="btn-ghost px-3" data-close aria-label="Cerrar">✕</button>
        </div>
        <div class="grid gap-4 p-4 sm:p-5">${body}</div>
        <p class="px-4 text-sm text-critical sm:px-5" role="alert" data-err></p>
        <div class="flex flex-wrap justify-end gap-2 border-t border-line p-4 sm:p-5">
          <button type="button" class="btn-ghost" data-close>Cancelar</button>
          <button type="submit" class="btn-primary">${esc(submitLabel)}</button>
        </div>
      </form>`;
    document.body.appendChild(dlg);
    const form = dlg.querySelector('form');
    let result = null;
    const close = () => { dlg.close(); };
    dlg.addEventListener('close', () => { dlg.remove(); resolve(result); });
    dlg.querySelectorAll('[data-close]').forEach((b) => b.addEventListener('click', close));
    form.addEventListener('submit', async (ev) => {
      ev.preventDefault();
      const btn = form.querySelector('[type=submit]');
      const err = form.querySelector('[data-err]');
      btn.disabled = true; err.textContent = '';
      try { result = await onSubmit(form); close(); } catch (e) { err.textContent = e.message; btn.disabled = false; }
    });
    dlg.showModal();
    onOpen(form);
    form.querySelector('input:not([type=hidden]), select')?.focus();
  });
}

const input = (name, label, attrs = '', cls = '') => `<label class="flex flex-col gap-1 ${cls}"><span class="label mb-0">${label}</span><input class="input" name="${name}" ${attrs}></label>`;
const select = (name, label, opts, cls = '') => `<label class="flex flex-col gap-1 ${cls}"><span class="label mb-0">${label}</span><select class="input" name="${name}">${opts}</select></label>`;
const clubList = () => `<datalist id="mf-clubs">${CLUBS.map((c) => `<option value="${esc(c)}">`).join('')}</datalist>`;

function deliveryFields() {
  return `
    <fieldset class="grid gap-3 sm:grid-cols-2"><legend class="label">Entrega</legend>
      ${select('delivery', 'Cómo la recibe', '<option value="club">Recoge en el club</option><option value="home">A domicilio</option><option value="office">Oficina de Correos / CityPaq</option>')}
      ${input('pickup_club', 'Club de recogida', `list="mf-clubs" maxlength="80" placeholder="Interpàdel Guissona" data-for="club"`)}
      ${input('pickup_office', 'Oficina o CityPaq (opcional)', 'maxlength="120" data-for="office"')}
    </fieldset>${clubList()}`;
}
function wireDelivery(form) {
  const sel = form.elements.delivery;
  const sync = () => form.querySelectorAll('[data-for]').forEach((i) => { i.closest('label').hidden = i.dataset.for !== sel.value; });
  sel.addEventListener('change', sync); sync();
}

/** Precio sugerido según pack y origen: el de la web o 1 € menos si viene de la lista del club. */
function wirePrice(form, priceField) {
  const upd = () => {
    const p = options.packs.find((x) => x.slug === form.elements.pack.value);
    if (!p) { form.elements[priceField].placeholder = ''; return; }
    const c = p.price_cents - (form.elements.source.value === 'club_list' ? options.clubListDiscount : 0);
    form.elements[priceField].placeholder = toEuros(c);
    if (!form.elements[priceField].dataset.touched) form.elements[priceField].value = toEuros(c);
  };
  form.elements[priceField].addEventListener('input', (e) => { e.target.dataset.touched = '1'; });
  form.elements.pack.addEventListener('change', upd);
  form.elements.source.addEventListener('change', upd);
  upd();
}

const sourceSelect = () => select('source', 'Origen', `<option value="club_list">Lista de inscripción del club (−${eur(options.clubListDiscount)}/caja)</option><option value="web">Web / precio normal</option>`);
const values = (form) => Object.fromEntries([...new FormData(form)].map(([k, v]) => [k, String(v).trim()]));

async function customerDialog() {
  try { await packOptions(); } catch (err) { toast(err.message, true); return null; }
  const packOpts = `<option value="">Sin suscripción (solo ficha)</option>${options.packs.map((p) => `<option value="${p.slug}">${esc(p.commercial_name)} · web ${eur(p.price_cents)}</option>`).join('')}`;
  const body = `
    <p class="text-sm text-muted">Para los clientes que no pasan por la web (por ejemplo, los de la lista impresa de un club). Pon al menos email o teléfono.</p>
    <div class="grid gap-3 sm:grid-cols-2">
      ${input('first_name', 'Nombre *', 'required maxlength="60" autocomplete="off"')}
      ${input('last_name', 'Apellidos', 'maxlength="80" autocomplete="off"')}
      ${input('phone', 'Teléfono', 'type="tel" maxlength="30" autocomplete="off"')}
      ${input('email', 'Email', 'type="email" maxlength="120" autocomplete="off"')}
    </div>
    <details class="rounded-xl border border-line p-3"><summary class="cursor-pointer text-sm font-semibold">Dirección (solo si se le envía a casa)</summary>
      <div class="mt-3 grid gap-3 sm:grid-cols-6">
        ${input('street', 'Calle', 'maxlength="120"', 'sm:col-span-4')}${input('street_number', 'Número', 'maxlength="20"', 'sm:col-span-2')}
        ${input('floor_door', 'Piso / puerta', 'maxlength="30"', 'sm:col-span-2')}${input('postal_code', 'Código postal', 'maxlength="10" inputmode="numeric"', 'sm:col-span-2')}
        ${input('city', 'Ciudad', 'maxlength="60"', 'sm:col-span-2')}${input('province', 'Provincia', 'maxlength="60"', 'sm:col-span-3')}
      </div></details>
    <fieldset class="grid gap-3 rounded-xl border border-line p-3 sm:grid-cols-2"><legend class="px-1 text-sm font-semibold">Suscripción</legend>
      ${select('pack', 'Pack', packOpts)}
      ${sourceSelect()}
      ${select('interval_months', 'Frecuencia', '<option value="1">Cada mes</option><option value="2">Cada 2 meses</option><option value="3">Cada 3 meses</option>')}
      ${input('price', 'Cuota por caja (€)', 'inputmode="decimal" maxlength="8"')}
      ${input('started_at', 'Fecha de alta', `type="date" value="${today()}"`)}
    </fieldset>
    ${deliveryFields()}
    <div class="grid gap-2 rounded-xl bg-soft p-3" data-first>
      <label class="flex items-start gap-2 text-sm"><input type="checkbox" name="first_order" value="1" class="mt-0.5 size-4 accent-lime" checked><span>Crear ya el pedido de la primera caja (mes de la fecha de alta, pendiente de preparar)</span></label>
      ${select('payment_method', 'Cobrado con', PAYMENTS.map(([v, l]) => `<option value="${v}">${l}</option>`).join(''), 'max-w-xs')}
    </div>`;
  return modal('Nuevo cliente', body, async (form) => {
    const v = values(form);
    if (!v.pack) v.source = '';
    v.price = v.price || '';
    const { id } = await api.createCustomer(v);
    if (v.pack && form.elements.first_order.checked) {
      try {
        await api.createOrder({ user_id: id, pack: v.pack, source: v.source, amount: v.price, period: (v.started_at || today()).slice(0, 7),
          paid_at: v.started_at, delivery: v.delivery, pickup_club: v.pickup_club, pickup_office: v.pickup_office, payment_method: v.payment_method });
      } catch (e) { toast(`Cliente creado, pero el pedido no: ${e.message}`, true); }
    }
    toast('Cliente creado.');
    return id;
  }, 'Crear cliente', (form) => {
    wireDelivery(form); wirePrice(form, 'price');
    const toggle = () => { form.querySelector('[data-first]').hidden = !form.elements.pack.value; };
    form.elements.pack.addEventListener('change', toggle); toggle();
  });
}

/** Alta de cliente (con suscripción opcional). Resuelve con el id creado o null. */
export const openNewCustomer = () => customerDialog();

/** Pedido manual. `customer` opcional ({ id, name }) para dejarlo ya elegido. Resuelve con el pedido creado o null. */
export async function openNewOrder(customer = null, month = currentMonth()) {
  try { await packOptions(); } catch (err) { toast(err.message, true); return null; }
  const body = `
    ${customer ? `<input type="hidden" name="user_id" value="${customer.id}"><p class="text-sm">Cliente: <b>${esc(customer.name)}</b></p>`
      : `<div class="relative"><label class="flex flex-col gap-1"><span class="label mb-0">Cliente *</span>
          <input class="input" type="search" data-who placeholder="Busca por nombre, email o teléfono" autocomplete="off"></label>
          <input type="hidden" name="user_id"><ul class="mt-1 grid max-h-48 gap-1 overflow-y-auto" data-hits></ul>
          <p class="mt-1 text-xs text-muted">¿No está? Créalo antes en <a class="underline" href="#/clientes">Clientes → Nuevo cliente</a>.</p></div>`}
    <div class="grid gap-3 sm:grid-cols-2">
      ${select('pack', 'Pack *', options.packs.map((p) => `<option value="${p.slug}">${esc(p.commercial_name)} · web ${eur(p.price_cents)}</option>`).join(''))}
      ${sourceSelect()}
      ${input('amount', 'Importe del pack (€)', 'inputmode="decimal" maxlength="8"')}
      ${input('shipping', 'Envío cobrado (€)', 'inputmode="decimal" maxlength="8" placeholder="según la entrega"')}
      ${input('period', 'Mes de la caja', `type="month" value="${month}"`)}
      ${input('paid_at', 'Fecha de cobro', `type="date" value="${today()}"`)}
      ${select('payment_method', 'Cobrado con', PAYMENTS.map(([v, l]) => `<option value="${v}">${l}</option>`).join(''))}
    </div>
    ${deliveryFields()}`;
  return modal('Nuevo pedido', body, async (form) => {
    const v = values(form);
    if (!v.user_id) throw new Error('Elige un cliente de la lista.');
    const { order } = await api.createOrder(v);
    toast('Pedido creado.');
    return order;
  }, 'Crear pedido', (form) => {
    wireDelivery(form); wirePrice(form, 'amount');
    const who = form.querySelector('[data-who]');
    if (who) {
      const hits = form.querySelector('[data-hits]');
      who.addEventListener('input', debounce(async () => {
        form.elements.user_id.value = '';
        const q = who.value.trim();
        if (q.length < 2) { hits.innerHTML = ''; return; }
        try {
          const r = await api.customers({ q });
          hits.innerHTML = r.customers.slice(0, 8).map((c) => `<li><button type="button" class="w-full rounded-lg border border-line px-3 py-2 text-left text-sm hover:bg-soft" data-uid="${c.id}" data-name="${esc(`${c.first_name} ${c.last_name}`.trim())}">
            <b>${esc(`${c.first_name} ${c.last_name}`.trim() || c.email)}</b> <span class="text-muted">${esc(c.phone || '')} ${esc(c.email.endsWith('.invalid') ? '' : c.email)}</span></button></li>`).join('')
            || '<li class="text-sm text-muted">Ningún cliente con esa búsqueda.</li>';
        } catch (e) { hits.innerHTML = `<li class="text-sm text-critical">${esc(e.message)}</li>`; }
      }));
      hits.addEventListener('click', (e) => {
        const b = e.target.closest('[data-uid]');
        if (!b) return;
        form.elements.user_id.value = b.dataset.uid;
        who.value = b.dataset.name;
        hits.innerHTML = '';
      });
    }
  });
}
