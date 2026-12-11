import { api } from '../api.js';
import { esc, eur, int, pageHeader, currentMonth, toast, debounce } from '../ui.js';

// Textos del cartel en castellano y catalán
const T = {
  es: {
    kicker: 'Suscripción mensual de pádel', title: 'Pelotas y grips nuevos cada mes, en tu casa',
    scan: 'Escanea y suscríbete', members: (n) => `Socios de ${n}`, code: (c) => `Código ${c}: se aplica solo al escanear`,
    foot: (sh, club) => ['Precios con IVA', 'Sin permanencia', sh && `Envío: domicilio ${sh.home} · Correos o CityPaq ${sh.office}`, club && 'Recogida gratis en el club'].filter(Boolean).join(' · '), per: '/mes', content: (c, g) => `${c === 1 ? '1 bote' : `${c} botes`} de pelotas + ${g} overgrips`,
    packs: { start: 'Pack Básico', player: 'Pack Intermedio', pro: 'Pack Premium' }, short: 'Pelotas y grips cada mes, en casa',
  },
  ca: {
    kicker: 'Subscripció mensual de pàdel', title: 'Pilotes i grips nous cada mes, a casa teva',
    scan: 'Escaneja i subscriu-te', members: (n) => `Socis de ${n}`, code: (c) => `Codi ${c}: s'aplica sol en escanejar`,
    foot: (sh, club) => ['Preus amb IVA', 'Sense permanència', sh && `Enviament: domicili ${sh.home} · Correus o CityPaq ${sh.office}`, club && 'Recollida gratis al club'].filter(Boolean).join(' · '), per: '/mes', content: (c, g) => `${c === 1 ? '1 pot' : `${c} pots`} de pilotes + ${g} overgrips`,
    packs: { start: 'Pack Bàsic', player: 'Pack Intermedi', pro: 'Pack Prèmium' }, short: 'Pilotes i grips cada mes, a casa',
  },
};

// Textos de la lista de inscripción (para dejar en la recepción del club)
const L = {
  es: {
    kicker: 'Lista de inscripción', club: 'Club', title: 'Apúntate y recoge tus pelotas HEAD y grips en el club',
    sub: (pick) => ['Escribe tus datos y marca el pack y cada cuánto lo quieres', 'Te contactaremos para confirmar tu pedido', pick && 'Recogida gratis en el club', 'Sin permanencia'].filter(Boolean).join(' · '),
    per: '/caja', iva: 'IVA incluido',
    deal: 'Precio especial solo para inscripciones en esta lista del club',
    dealSub: (web) => `Si compras desde la web (${web}) se aplican los precios de la web.`, web: 'En la web', content: (c, g) => `${c === 1 ? '1 bote' : `${c} botes`} de pelotas HEAD + ${g} overgrips`,
    cols: ['Nombre y apellidos', 'Teléfono', 'Correo electrónico', 'Pack', 'Cada'], months: 'meses',
    scan: '¿Prefieres apuntarte desde el móvil?', scan2: 'Escanea el código y elige tu pack en la web, con los precios de la web.',
    privacy: (mail) => `Responsable: RALLYBOX. Usamos estos datos solo para gestionar tu pedido y contactarte sobre él. Al apuntarte aceptas que te contactemos con ese fin. Más información y ejercicio de tus derechos en rallybox.es/#/privacidad o en ${mail}.`,
  },
  ca: {
    kicker: "Llista d'inscripció", club: 'Club', title: 'Apunta-t\'hi i recull les teves pilotes HEAD i grips al club',
    sub: (pick) => ['Escriu les teves dades i marca el pack i cada quant el vols', 'Et contactarem per confirmar la comanda', pick && 'Recollida gratis al club', 'Sense permanència'].filter(Boolean).join(' · '),
    per: '/caixa', iva: 'IVA inclòs',
    deal: 'Preu especial només per a inscripcions en aquesta llista del club',
    dealSub: (web) => `Si compres des del web (${web}) s'apliquen els preus del web.`, web: 'Al web', content: (c, g) => `${c === 1 ? '1 pot' : `${c} pots`} de pilotes HEAD + ${g} overgrips`,
    cols: ['Nom i cognoms', 'Telèfon', 'Correu electrònic', 'Pack', 'Cada'], months: 'mesos',
    scan: "Prefereixes apuntar-t'hi des del mòbil?", scan2: 'Escaneja el codi i tria el teu pack al web, amb els preus del web.',
    privacy: (mail) => `Responsable: RALLYBOX. Fem servir aquestes dades només per gestionar la teva comanda i contactar-te sobre ella. En apuntar-t'hi acceptes que et contactem amb aquesta finalitat. Més informació i exercici dels teus drets a rallybox.es/#/privacidad o a ${mail}.`,
  },
};
const MAIL = 'rallyboox@gmail.com';
const ROWS = 12;
// Descompte de la llista d'inscripció dels clubs col·laboradors: 1 € menys per caixa que al web (només a la llista impresa).
const SHEET_DISCOUNT_CENTS = 100;

// Clubs con recogida gratis (los mismos que en public/js/config.js y server/services/clubs.js)
const PICKUP = /interp[aà]del (guissona|t[aà]rrega|golm[eé]s)|si[oó] p[aà]del|la noguera p[aà]del/i;

// Clubs que se ofrecen en el campo «Club o lugar»: los de recogida más los que se hayan escrito en este dispositivo
const BASE_CLUBS = ['Interpàdel Guissona', 'Interpàdel Tàrrega', 'Interpàdel Golmés', 'Sió Pàdel Indoor', 'La Noguera Pàdel Indoor'];
const CLUBS_KEY = 'rb-qr-clubs';
function savedClubs() {
  let mine = [];
  try { mine = JSON.parse(localStorage.getItem(CLUBS_KEY)) || []; } catch { /* sin almacenamiento */ }
  return [...new Set([...BASE_CLUBS, ...mine])];
}
function rememberClub(name) {
  if (!name || name.length < 3 || savedClubs().some((c) => c.toLowerCase() === name.toLowerCase())) return;
  try {
    const mine = JSON.parse(localStorage.getItem(CLUBS_KEY) || '[]');
    localStorage.setItem(CLUBS_KEY, JSON.stringify([name, ...mine].slice(0, 20)));
  } catch { /* sin almacenamiento */ }
}

const slugify =(s) => String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 34);

// Al imprimir, el cartel mide exactamente un A4 (210 × 297 mm). En A3, print-a3.css lo amplía (zoom) a toda la hoja.
// No se usa vh: en la impresión real de Chrome depende del alto de la ventana y en A3 dejaba media hoja vacía.
function poster(s, packs, qr, link, ship) {
  const t = T[s.lang];
  // La web pública (sin /admin ni ?ref) para que se pueda teclear a mano.
  const web = link ? new URL(link).host : location.host;
  return `
  <article class="poster mx-auto flex aspect-[210/297] w-full max-w-[210mm] flex-col overflow-hidden bg-white text-black print:aspect-auto print:h-[297mm] print:max-w-none print:w-[210mm]">
    <header class="flex items-center justify-center bg-black px-[8%] py-[3%]"><img src="/assets/img/logo-rallybox.png" alt="RALLYBOX" class="w-[48%]"></header>
    <div class="flex flex-1 flex-col items-center px-[8%] pt-[4%] text-center">
      <p class="text-[clamp(11px,2.5vw,17pt)] font-semibold uppercase tracking-[0.18em] text-neutral-600 print:text-[5.29mm]">${esc(t.kicker)}</p>
      <h1 class="mt-[2%] font-display text-[clamp(30px,7.6vw,54pt)] font-extrabold uppercase leading-[0.93] print:text-[16.22mm]">${esc(t.title)}</h1>
      <ul class="mt-[3.5%] w-full space-y-[1.4%] text-left text-[clamp(13px,3vw,20pt)] print:text-[7.07mm]">
        ${packs.map((p) => `<li class="flex items-center justify-between gap-3 border-b border-neutral-300 pb-[1.2%]"><span class="min-w-0 leading-tight"><b class="block font-display text-[1.25em] font-extrabold uppercase leading-none">${esc(t.packs[p.slug] || p.name)}</b><span class="block text-[0.75em] text-neutral-600">${esc(t.content(p.cans, p.grips))}</span></span><b class="whitespace-nowrap font-display text-[1.35em] font-extrabold">${eur(p.priceCents)}<small class="text-[0.6em] font-semibold">${t.per}</small></b></li>`).join('')}
      </ul>
      ${s.code || s.offer ? `<div class="mt-[3.5%] w-full rounded-[14px] border-[3px] border-black bg-lime px-[4%] py-[2%] print:[print-color-adjust:exact]">
        <p class="font-display text-[clamp(18px,4.2vw,30pt)] font-extrabold uppercase leading-none print:text-[7.4mm]">${esc(s.name && s.code ? t.members(s.name) : '')}${s.name && s.code && s.offer ? ': ' : ''}${esc(s.offer)}</p>
        ${s.code ? `<p class="mt-[1.5%] text-[clamp(10px,2vw,13pt)] font-semibold print:text-[4.25mm]">${esc(t.code(s.code))}</p>` : ''}
      </div>` : ''}
      <div class="mt-[3%] flex flex-1 flex-col items-center justify-center pb-[1%]">
        <img src="${esc(qr)}" alt="" class="aspect-square min-w-[90px] print:min-w-0 ${s.code ? 'w-[20%] print:w-[35.05mm]' : 'w-[26%] print:w-[48.11mm]'}">
        <p class="mt-[2%] font-display text-[clamp(18px,4vw,28pt)] font-extrabold uppercase print:text-[9.18mm]">${esc(t.scan)}</p>
      </div>
    </div>
    <footer class="bg-black px-[6%] py-[2.5%] text-center text-[clamp(9px,1.8vw,12pt)] font-semibold text-white print:text-[4.25mm] print:[print-color-adjust:exact]"><span class="block font-display text-[1.45em] font-extrabold tracking-wide">${esc(web)}</span>${esc(t.foot(ship, PICKUP.test(s.name)))}</footer>
  </article>`;
}

// Lista de inscripción: se maqueta como un A4 vertical (todo en mm) y al imprimir print-a3.css la amplía a toda la hoja A3, sin márgenes.
function sheet(s, packs, qr, link) {
  const t = L[s.lang], pick = PICKUP.test(s.name), web = link ? new URL(link).host : location.host;
  const box = '<span class="inline-block h-[4.2mm] w-[4.2mm] rounded-[1mm] border-[0.4mm] border-black align-middle"></span>';
  const order = ['start', 'player', 'pro'];
  const ps = [...packs].sort((a, b) => order.indexOf(a.slug) - order.indexOf(b.slug));
  const th = 'border-b-[0.5mm] border-black px-[2mm] pb-[1.5mm] text-left text-[2.9mm] font-bold uppercase tracking-[0.06em]';
  return `
  <article class="sheet flex h-[297mm] w-[210mm] flex-col overflow-hidden bg-white font-sans text-black">
    <header class="flex h-[30mm] shrink-0 items-center justify-between bg-black px-[12mm] [print-color-adjust:exact]">
      <img src="/assets/img/logo-rallybox.png" alt="RALLYBOX" class="h-[17mm] w-auto">
      <div class="text-right">
        <p class="font-display text-[8.5mm] font-extrabold uppercase leading-none text-lime">${esc(t.kicker)}</p>
        <p class="mt-[1.5mm] text-[4.2mm] font-semibold text-white">${s.name ? esc(s.name) : `${t.club}: ______________________`}</p>
      </div>
    </header>
    <div class="px-[12mm] pt-[7mm]">
      <h1 class="font-display text-[8.2mm] font-extrabold uppercase leading-[0.95]">${esc(t.title)}</h1>
      <p class="mt-[2.5mm] text-[3.4mm] leading-snug text-neutral-700">${esc(t.sub(pick))}</p>
      ${ps.length ? `<div class="mt-[4mm] rounded-[2mm] bg-black px-[4mm] py-[2mm] text-white [print-color-adjust:exact]"><p class="font-display text-[4.4mm] font-extrabold uppercase leading-tight text-lime">${esc(t.deal)}</p><p class="mt-[0.6mm] text-[2.9mm] leading-snug">${esc(t.dealSub(web))}</p></div>
      <div class="mt-[3mm] grid grid-cols-3 gap-[4mm]">${ps.map((p) => `
        <div class="rounded-[3mm] border-[0.5mm] border-black px-[4mm] py-[3mm] ${p.slug === 'player' ? 'bg-lime [print-color-adjust:exact]' : ''}">
          <p class="flex items-baseline justify-between gap-[2mm]"><b class="font-display text-[6.5mm] font-extrabold uppercase leading-none">${esc(p.slug.toUpperCase())}</b><b class="font-display text-[6mm] font-extrabold leading-none whitespace-nowrap">${eur(p.priceCents - SHEET_DISCOUNT_CENTS)}<small class="text-[3mm] font-semibold">${t.per}</small></b></p>
          <p class="mt-[1.5mm] text-[3mm] leading-tight">${esc(t.content(p.cans, p.grips))}</p>
          <p class="mt-[1mm] text-[2.6mm] leading-tight text-neutral-600">${esc(t.web)}: <s>${eur(p.priceCents)}${t.per}</s></p>
        </div>`).join('')}</div>
      <p class="mt-[1.5mm] text-right text-[2.6mm] text-neutral-600">${t.iva}</p>` : ''}
    </div>
    <div class="flex-1 px-[12mm] pt-[4mm]">
      <table class="w-full table-fixed border-collapse">
        <colgroup><col class="w-[7mm]"><col><col class="w-[30mm]"><col class="w-[44mm]"><col class="w-[30mm]"><col class="w-[25mm]"></colgroup>
        <thead><tr><th class="${th}">#</th>${t.cols.map((c, i) => `<th class="${th}">${esc(c)}${i === 4 ? ` <span class="font-normal normal-case">(${t.months})</span>` : ''}</th>`).join('')}</tr>
          <tr><th></th><th></th><th></th><th></th>
            <th class="px-[1mm] pt-[1.2mm]"><span class="grid grid-cols-3 text-center text-[2.2mm] font-bold"><span>START</span><span>PLAYER</span><span>PRO</span></span></th>
            <th class="px-[1mm] pt-[1.2mm]"><span class="grid grid-cols-3 text-center text-[2.6mm] font-bold"><span>1</span><span>2</span><span>3</span></span></th></tr></thead>
        <tbody>${Array.from({ length: ROWS }, (_, i) => `<tr class="h-[9.4mm] border-b-[0.3mm] border-neutral-400">
          <td class="px-[2mm] text-[3mm] font-bold text-neutral-500">${i + 1}</td><td></td><td></td><td></td>
          <td class="px-[1mm]"><span class="grid grid-cols-3 justify-items-center">${box}${box}${box}</span></td>
          <td class="px-[1mm]"><span class="grid grid-cols-3 justify-items-center">${box}${box}${box}</span></td></tr>`).join('')}</tbody>
      </table>
    </div>
    <div class="flex shrink-0 items-center gap-[5mm] px-[12mm] pb-[5mm] pt-[4mm]">
      <img src="${esc(qr)}" alt="" class="h-[24mm] w-[24mm] shrink-0">
      <div class="w-[46mm] shrink-0"><p class="font-display text-[4.6mm] font-extrabold uppercase leading-tight">${esc(t.scan)}</p><p class="mt-[1mm] text-[2.9mm] leading-snug">${esc(t.scan2)}</p></div>
      <p class="text-[2.35mm] leading-snug text-neutral-600">${esc(t.privacy(MAIL))}</p>
    </div>
    <footer class="shrink-0 bg-black py-[2.6mm] text-center font-display text-[4.6mm] font-extrabold uppercase tracking-wide text-white [print-color-adjust:exact]">${esc(web)}</footer>
  </article>`;
}

function card(s, qr) {
  const t = T[s.lang];
  return `
  <div class="flex h-full items-center gap-[4mm] border border-dashed border-neutral-400 bg-white p-[4mm] text-black">
    <img src="${esc(qr)}" alt="" class="h-[36mm] w-[36mm] shrink-0">
    <div class="min-w-0">
      <p class="font-display text-[17pt] font-extrabold uppercase leading-none">Rally<span class="rounded bg-lime px-1 [print-color-adjust:exact]">Box</span></p>
      <p class="mt-[2mm] text-[9.5pt] font-semibold leading-tight">${esc(t.short)}</p>
      ${s.offer ? `<p class="mt-[2mm] text-[9pt] leading-tight"><b>${esc(s.name && s.code ? t.members(s.name) + ': ' : '')}${esc(s.offer)}</b></p>` : ''}
      <p class="mt-[2mm] font-display text-[11pt] font-extrabold uppercase">${esc(t.scan)}</p>
    </div>
  </div>`;
}

export async function renderQr(view, { isStale }) {
  const s = { name: 'Interpàdel Guissona', code: '', offer: '', lang: 'es' };
  view.innerHTML = `
    ${pageHeader('Material para clubs', 'Carteles y tarjetas con un QR que lleva a tu web y aplica solo el descuento del club.')}
    <div class="grid gap-4 xl:grid-cols-[minmax(0,380px)_1fr] print:hidden">
      <form class="card space-y-4 p-5" id="qrform" autocomplete="off">
        <div><label class="label" for="q-name">Club o lugar</label>
          <div class="flex gap-2"><input class="input" id="q-name" value="${esc(s.name)}" maxlength="40" list="q-clubs" placeholder="Escribe o elige un club">
            <button type="button" class="btn-ghost shrink-0 px-3 text-xs" id="q-blank" title="El club se escribe a mano en el papel">En blanco</button></div>
          <datalist id="q-clubs">${savedClubs().map((c) => `<option value="${esc(c)}"></option>`).join('')}</datalist>
          <p class="mt-1 text-xs text-muted">Sale en el cartel, las tarjetas y la lista de inscripción. Escribe cualquier club; los que uses se guardan para la próxima vez. «En blanco» deja una línea para escribirlo a mano.</p></div>
        <div><label class="label" for="q-code">Código de descuento (opcional)</label><input class="input uppercase" id="q-code" maxlength="40" placeholder="INTERPADEL-GUISSONA-TARREGA-GOLMES-3">
          <p class="mt-1 text-xs text-muted">Tiene que existir en Stripe (cobros reales). Al escanear, se aplica solo en la página de pago.</p></div>
        <div><label class="label" for="q-offer">Texto de la oferta (opcional)</label><input class="input" id="q-offer" maxlength="60" placeholder="10 % el primer mes"></div>
        <div><span class="label">Idioma del cartel</span>
          <div class="flex gap-2" role="group" aria-label="Idioma">${[['es', 'Castellano'], ['ca', 'Català']].map(([v, l]) => `<button type="button" data-lang="${v}" aria-pressed="${v === s.lang}" class="rounded-full border px-4 py-1.5 text-sm font-semibold ${v === s.lang ? 'border-lime bg-lime text-black' : 'border-line bg-card'}">${l}</button>`).join('')}</div></div>
        <div class="rounded-xl bg-soft p-3 text-sm">
          <p class="label mb-1">Enlace del QR</p>
          <p class="break-all font-mono text-xs" id="q-link"></p>
          <button type="button" class="btn-ghost mt-2 px-3 py-1 text-xs" id="q-copy">Copiar enlace</button>
        </div>
        <div class="rounded-xl bg-soft p-3 text-sm" id="q-stats"></div>
        <div class="flex flex-wrap gap-2">
          <button type="button" class="btn-primary" id="p-poster-a3">Imprimir cartel A3</button>
          <button type="button" class="btn-ghost" id="p-poster">Imprimir cartel A4</button>
          <button type="button" class="btn-ghost" id="p-cards">Imprimir 8 tarjetas</button>
          <button type="button" class="btn-ghost" id="p-sheet">Imprimir lista de inscripción (A3)</button>
          <a class="btn-ghost" id="q-download" download>Descargar QR</a>
        </div>
      </form>
      <div class="card min-w-0 bg-soft p-4 sm:p-6">
        <div class="mb-3 flex flex-wrap gap-2" role="group" aria-label="Vista previa">
          <button type="button" data-prev="poster" aria-pressed="true" class="rounded-full border px-4 py-1.5 text-sm font-semibold">Cartel</button>
          <button type="button" data-prev="sheet" aria-pressed="false" class="rounded-full border px-4 py-1.5 text-sm font-semibold">Lista de inscripción</button>
          <button type="button" data-prev="cards" aria-pressed="false" class="rounded-full border px-4 py-1.5 text-sm font-semibold">Tarjetas</button>
        </div>
        <div id="q-preview"></div>
        <p class="mt-3 text-xs text-muted" id="q-sheet-note" hidden>Lista para dejar en la recepción del club: los jugadores apuntan sus datos, el pack y cada cuánto lo quieren. Se imprime en A3 vertical, a toda la hoja, con el QR del club para quien prefiera hacerlo desde el móvil.</p>
      </div>
    </div>`;

  let packs = [];
  try { packs = (await api.metrics(currentMonth())).byPack; } catch { /* sin precios: el cartel sale sin la lista de packs */ }
  // Gastos de envío actuales de la web (los actualiza el script de Stripe en public/js/config.js)
  let ship = null;
  try {
    const js = await (await fetch('/js/config.js', { cache: 'no-store' })).text();
    const home = js.match(/[{,\s]shipping:([\d.]+)/)?.[1], office = js.match(/officeShipping:([\d.]+)/)?.[1];
    if (home && office) ship = { home: eur(Math.round(home * 100)), office: eur(Math.round(office * 100)) };
  } catch { /* sin importes: el pie del cartel no los muestra */ }
  if (isStale()) return;

  const $ = (id) => view.querySelector(id);
  const link = () => {
    const p = new URLSearchParams({ ref: `qr-${slugify(s.name) || 'club'}` });
    if (s.code) p.set('codigo', s.code);
    return `${location.origin}/?${p}`;
  };
  const qrSrc = () => api.qrUrl(link());

  let prev = 'poster';
  const paintTabs = () => view.querySelectorAll('[data-prev]').forEach((b) => {
    const on = b.dataset.prev === prev;
    b.setAttribute('aria-pressed', on);
    b.classList.toggle('border-lime', on); b.classList.toggle('bg-lime', on); b.classList.toggle('text-black', on);
    b.classList.toggle('border-line', !on); b.classList.toggle('bg-card', !on);
  });
  const loadStats = debounce(async () => {
    try {
      const r = await api.sourceStats(`qr-${slugify(s.name) || 'club'}`);
      if (!isStale()) $('#q-stats').innerHTML = `<p class="label mb-1">Visitas por este QR</p><p>Hoy <b class="num">${int(r.today)}</b> · 7 días <b class="num">${int(r.week)}</b> · Total <b class="num">${int(r.total)}</b></p>`;
    } catch { $('#q-stats').textContent = ''; }
  }, 300);

  const paint = debounce(() => {
    $('#q-link').textContent = link();
    $('#q-download').href = qrSrc();
    $('#q-download').setAttribute('download', `qr-${slugify(s.name) || 'club'}.svg`);
    const small = (html) => `<div class="overflow-hidden"><div class="mx-auto w-fit shadow-sm [zoom:0.42] sm:[zoom:0.6] 2xl:[zoom:0.75]">${html}</div></div>`;
    $('#q-preview').innerHTML = prev === 'sheet' ? small(sheet(s, packs, qrSrc(), link()))
      : prev === 'cards' ? small(cards())
      : poster(s, packs, qrSrc(), link(), ship);
    loadStats();
    preparePrint();
  }, 200);

  $('#q-name').addEventListener('input', (e) => { s.name = e.target.value.trim(); paint(); });
  $('#q-name').addEventListener('change', (e) => rememberClub(e.target.value.trim()));
  $('#q-name').addEventListener('focus', (e) => e.target.select());
  $('#q-blank').addEventListener('click', () => { $('#q-name').value = ''; s.name = ''; paint(); });
  $('#q-code').addEventListener('input', (e) => { s.code = e.target.value.toUpperCase().replace(/[^A-Z0-9-]/g, ''); e.target.value = s.code; paint(); });
  $('#q-offer').addEventListener('input', (e) => { s.offer = e.target.value.trim(); paint(); });
  view.querySelectorAll('[data-lang]').forEach((b) => b.addEventListener('click', () => {
    s.lang = b.dataset.lang;
    view.querySelectorAll('[data-lang]').forEach((x) => {
      const on = x === b;
      x.setAttribute('aria-pressed', on);
      x.className = `rounded-full border px-4 py-1.5 text-sm font-semibold ${on ? 'border-lime bg-lime text-black' : 'border-line bg-card'}`;
    });
    paint();
  }));
  $('#q-copy').addEventListener('click', async () => {
    try { await navigator.clipboard.writeText(link()); toast('Enlace copiado.'); } catch { toast('No se ha podido copiar.', true); }
  });

  // Impresión. El móvil (iPhone y también Chrome en Android) ignora window.print() si no se llama en el mismo
  // toque del botón: no se puede esperar a que carguen el QR, el logo o la hoja A3, o parece que el botón no hace nada.
  // Por eso todo se deja preparado de antemano y el clic solo elige qué se imprime y llama a print() al instante:
  //  - #print-root (oculto en pantalla) contiene ya el cartel, la lista y las tarjetas con sus imágenes cargadas;
  //  - print-a3.css se descarga al abrir la vista desactivado (media="not all") y el clic solo lo activa
  //    (la CSP del panel no permite estilos en línea).
  // #print-root no se quita al terminar: el diálogo del sistema o las preferencias de la impresora vuelven a pedir
  // el contenido después de cerrar el de Chrome y saldría en blanco. En pantalla está oculto.
  let a3css = document.getElementById('print-a3');
  if (!a3css) {
    a3css = Object.assign(document.createElement('link'), { id: 'print-a3', rel: 'stylesheet', href: '/admin/css/print-a3.css', media: 'not all' });
    document.head.appendChild(a3css);
  }
  let printKey = '';
  function preparePrint() {
    const key = JSON.stringify([s, link()]);
    let root = document.getElementById('print-root');
    if (root && key === printKey) return root;
    printKey = key;
    root?.remove();
    root = document.createElement('div');
    root.id = 'print-root';
    root.innerHTML = `<div data-print="poster" hidden>${poster(s, packs, qrSrc(), link(), ship)}</div>`
      + `<div data-print="sheet" hidden>${sheet(s, packs, qrSrc(), link())}</div>`
      + `<div data-print="cards" hidden>${cards()}</div>`;
    document.body.appendChild(root);
    return root;
  }
  function printWith(kind, a3 = false) {
    const root = preparePrint();
    root.querySelectorAll('[data-print]').forEach((el) => { el.hidden = el.dataset.print !== kind; });
    a3css.media = a3 ? 'all' : 'not all';
    // Si la impresora añade encabezado, que muestre la web pública y no la dirección del panel.
    const [url, title] = [location.href, document.title];
    history.replaceState(history.state, '', '/');
    document.title = 'RALLYBOX';
    window.addEventListener('afterprint', () => { history.replaceState(history.state, '', url); document.title = title; }, { once: true });
    window.print();
  }
  const cards = () => `<div class="grid h-[297mm] w-[210mm] grid-cols-2 grid-rows-4 gap-[4mm] bg-white p-[8mm]">${Array.from({ length: 8 }, () => card(s, qrSrc())).join('')}</div>`;
  $('#p-poster').addEventListener('click', () => printWith('poster'));
  $('#p-poster-a3').addEventListener('click', () => printWith('poster', true));
  view.querySelectorAll('[data-prev]').forEach((b) => b.addEventListener('click', () => {
    prev = b.dataset.prev; paintTabs(); $('#q-sheet-note').hidden = prev !== 'sheet'; paint();
  }));
  paintTabs();
  $('#p-sheet').addEventListener('click', () => printWith('sheet', true));
  $('#p-cards').addEventListener('click', () => printWith('cards'));

  paint();
}
