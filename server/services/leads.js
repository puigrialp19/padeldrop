// Captación B2B y medición de la web pública.
// - club_leads: solicitudes del formulario de /clubes (datos que el propio club nos envía para que le contactemos).
// - club_proposals: clubes que proponen los jugadores en /rallybox-en-mi-club (correo solo si lo dejan para que les avisemos).
// - site_events: recuento ANÓNIMO de acciones por día, evento y origen (sin IP, sin cookies, sin identificadores).
// - site_activity: el mismo evento, uno a uno y con hora, para el registro «Actividad» del panel (90 días).
//   Tampoco guarda IP ni identificadores del visitante: solo qué pasó, cuándo, desde qué origen y un detalle corto.
import { sql } from '../db/db.js';
import { TZ } from './metrics.js';

// Únicos eventos que se aceptan desde la web (el resto se ignora).
export const EVENTS = new Set([
  'view_packs', 'select_pack', 'begin_checkout', 'purchase', 'whatsapp_click', 'clubs_page_view',
  'club_form_submit', 'club_qr_visit', 'club_code_used', 'recommender_result', 'share_click',
  'club_calc_use', 'players_page_view', 'club_proposal', 'proposal_share',
]);
// Eventos que solo cuenta el servidor (cuando ha guardado algo): la web no puede enviarlos por /api/event.
export const SERVER_EVENTS = new Set(['purchase', 'club_form_submit', 'club_proposal']);

const dayFmt = new Intl.DateTimeFormat('en-CA', { timeZone: TZ, year: 'numeric', month: '2-digit', day: '2-digit' });
const today = () => dayFmt.format(new Date());
const clean = (v, n) => String(v ?? '').replace(/[\u0000-\u001f\u007f]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, n);
export const cleanRef = (v) => String(v || '').toLowerCase().replace(/[^a-z0-9_.-]/g, '').slice(0, 40);

export async function initLeads() {
  await sql.unsafe(`
    CREATE TABLE IF NOT EXISTS club_leads (
      id          bigserial PRIMARY KEY,
      club_name   text NOT NULL,
      city        text NOT NULL,
      contact     text NOT NULL,
      phone       text NOT NULL,
      email       text NOT NULL,
      courts      integer,
      message     text NOT NULL DEFAULT '',
      source      text NOT NULL DEFAULT '',
      status      text NOT NULL DEFAULT 'new',
      created_at  timestamptz NOT NULL DEFAULT now()
    );
    ALTER TABLE club_leads ENABLE ROW LEVEL SECURITY;
    ALTER TABLE club_leads ADD COLUMN IF NOT EXISTS preferred text NOT NULL DEFAULT '';
    CREATE TABLE IF NOT EXISTS club_proposals (
      id          bigserial PRIMARY KEY,
      club_name   text NOT NULL,
      club_key    text NOT NULL,
      city        text NOT NULL,
      name        text NOT NULL DEFAULT '',
      email       text NOT NULL DEFAULT '',
      relation    text NOT NULL DEFAULT 'player',
      source      text NOT NULL DEFAULT '',
      created_at  timestamptz NOT NULL DEFAULT now()
    );
    CREATE INDEX IF NOT EXISTS club_proposals_key ON club_proposals (club_key);
    ALTER TABLE club_proposals ENABLE ROW LEVEL SECURITY;
    CREATE TABLE IF NOT EXISTS site_events (
      day     date    NOT NULL,
      name    text    NOT NULL,
      ref     text    NOT NULL DEFAULT '',
      n       integer NOT NULL DEFAULT 0,
      PRIMARY KEY (day, name, ref)
    );
    ALTER TABLE site_events ENABLE ROW LEVEL SECURITY;
    CREATE TABLE IF NOT EXISTS site_activity (
      id      bigserial PRIMARY KEY,
      at      timestamptz NOT NULL DEFAULT now(),
      name    text NOT NULL,
      ref     text NOT NULL DEFAULT '',
      detail  text NOT NULL DEFAULT '',
      link    text NOT NULL DEFAULT ''
    );
    CREATE INDEX IF NOT EXISTS site_activity_at ON site_activity (at DESC);
    ALTER TABLE site_activity ENABLE ROW LEVEL SECURITY;`);
  await sql`DELETE FROM site_activity WHERE at < now() - interval '90 days'`;
}

/** Cuenta el evento del día y lo apunta en el registro de actividad (detail: texto corto; link: ruta del panel). */
export async function countEvent(name, ref = '', detail = '', link = '') {
  if (!EVENTS.has(name)) return;
  const r = cleanRef(ref);
  await sql`INSERT INTO site_events (day, name, ref, n) VALUES (${today()}, ${name}, ${r}, 1)
    ON CONFLICT (day, name, ref) DO UPDATE SET n = site_events.n + 1`;
  await sql`INSERT INTO site_activity (name, ref, detail, link) VALUES (${name}, ${r}, ${clean(detail, 160)}, ${clean(link, 80)})`;
  // Limpieza ocasional (1 de cada 200 eventos) para no depender de reinicios
  if (Math.random() < 0.005) sql`DELETE FROM site_activity WHERE at < now() - interval '90 days'`.catch(() => {});
}

const PACKS = { start: 'START', player: 'PLAYER', pro: 'PRO' };
const AUDIENCE = { cliente: 'botón de clientes', club: 'botón de clubs', encargado: 'mensaje para el encargado del club', grupo: 'compartido con su grupo de pádel' };
const DELIVERY = { home: 'a domicilio', office: 'Correos o CityPaq', club: 'recogida en club' };
/** Detalle seguro a partir de los datos que manda la web (solo valores conocidos, nada libre). */
export function eventDetail(name, d = {}) {
  const parts = [];
  if (PACKS[d.pack]) parts.push(PACKS[d.pack]);
  if (['1', '2', '3'].includes(String(d.freq))) parts.push(d.freq == 1 ? 'cada mes' : `cada ${d.freq} meses`);
  if (DELIVERY[d.delivery]) parts.push(DELIVERY[d.delivery]);
  const t = Number(d.times);
  if (name === 'recommender_result' && [1, 2, 3, 4].includes(t)) parts.push(t === 4 ? 'juega 4 o más veces por semana' : `juega ${t} ${t === 1 ? 'vez' : 'veces'} por semana`);
  if (AUDIENCE[d.audience]) parts.push(AUDIENCE[d.audience]);
  return parts.join(' · ');
}

/** Registro de actividad: los últimos eventos (opcionalmente solo de unos tipos) y el resumen de hoy. */
export async function listActivity({ names = null, limit = 200, before = null } = {}) {
  const rows = await sql`SELECT id, at, name, ref, detail, link FROM site_activity
    WHERE (${names}::text[] IS NULL OR name = ANY(${names}::text[])) AND (${before}::bigint IS NULL OR id < ${before}::bigint)
    ORDER BY id DESC LIMIT ${Math.min(Math.max(limit, 1), 500)}`;
  const todayRows = await sql`SELECT name, sum(n)::int AS n FROM site_events WHERE day = ${today()} GROUP BY name`;
  const weekRows = await sql`SELECT name, sum(n)::int AS n FROM site_events WHERE day >= ${dayFmt.format(new Date(Date.now() - 6 * 864e5))} GROUP BY name`;
  return { rows, today: Object.fromEntries(todayRows.map((r) => [r.name, r.n])), week: Object.fromEntries(weekRows.map((r) => [r.name, r.n])) };
}

/** Cuántos eventos importantes (ventas, pagos iniciados, formularios, WhatsApp) hay después de un id. */
export async function activityCountAfter(id) {
  const [r] = await sql`SELECT count(*)::int AS n, coalesce(max(id), 0)::bigint AS last FROM site_activity
    WHERE id > ${Number(id) || 0} AND name IN ('purchase', 'begin_checkout', 'club_form_submit', 'club_proposal', 'whatsapp_click')`;
  const [m] = await sql`SELECT coalesce(max(id), 0)::bigint AS last FROM site_activity`;
  return { count: r.n, last: Number(m.last) };
}

const PREFERRED = ['call', 'whatsapp', 'visit', 'email'];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\+?[0-9 ()-]{9,20}$/;

/** Valida el formulario de clubs. Devuelve { data } o { errors: { campo: mensaje } }. */
export function validateLead(body = {}) {
  const d = {
    club_name: clean(body.club_name, 120), city: clean(body.city, 80), contact: clean(body.contact, 120),
    phone: clean(body.phone, 20), email: clean(body.email, 160).toLowerCase(), message: clean(body.message, 1500),
    courts: body.courts === '' || body.courts == null ? null : Number(body.courts), source: cleanRef(body.source),
    preferred: PREFERRED.includes(body.preferred) ? body.preferred : 'call',
  };
  const errors = {};
  if (d.club_name.length < 2) errors.club_name = 'Escribe el nombre del club.';
  if (d.city.length === 1) errors.city = 'Escribe la localidad o déjala vacía.';
  if (d.contact.length < 2) errors.contact = 'Escribe tu nombre.';
  if (!PHONE_RE.test(d.phone) || d.phone.replace(/\D/g, '').length < 9) errors.phone = 'Escribe un teléfono válido (mínimo 9 cifras).';
  if (d.email && !EMAIL_RE.test(d.email)) errors.email = 'Escribe un correo electrónico válido o déjalo vacío.';
  if (!d.email && d.preferred === 'email') errors.email = 'Escribe tu correo para que te contactemos por correo.';
  if (d.courts != null && (!Number.isInteger(d.courts) || d.courts < 1 || d.courts > 200)) errors.courts = 'Indica un número de pistas entre 1 y 200, o déjalo vacío.';
  if (body.privacy !== true) errors.privacy = 'Necesitamos tu consentimiento para contactarte.';
  return Object.keys(errors).length ? { errors } : { data: d };
}

export async function saveLead(d) {
  const [row] = await sql`INSERT INTO club_leads (club_name, city, contact, phone, email, courts, message, source, preferred)
    VALUES (${d.club_name}, ${d.city}, ${d.contact}, ${d.phone}, ${d.email}, ${d.courts}, ${d.message}, ${d.source}, ${d.preferred})
    RETURNING id, created_at`;
  return row;
}

export async function listLeads() {
  return sql`SELECT id, club_name, city, contact, phone, email, courts, message, source, status, preferred, created_at
    FROM club_leads ORDER BY created_at DESC LIMIT 500`;
}

export async function setLeadStatus(id, status) {
  if (!['new', 'contacted', 'won', 'lost'].includes(status)) return null;
  const [row] = await sql`UPDATE club_leads SET status = ${status} WHERE id = ${id} RETURNING id, status`;
  return row || null;
}

// ---- Propuestas de jugadores («¿Quieres RALLYBOX en tu club?») ----
/** Clave para agrupar el mismo club escrito de formas distintas: «Club Pàdel Tàrrega» y «padel tarrega» -> «tarrega». */
export function clubKey(name) {
  return String(name || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .replace(/\b(club|clubs|padel|paddle|indoor|de|del|la|el|les|els|l|d|sport|sports|centre|centro)\b/g, ' ')
    .replace(/[^a-z0-9]/g, '').slice(0, 80);
}

/** Valida la propuesta de un jugador. El nombre y el correo son opcionales; si deja alguno, hace falta el consentimiento. */
export function validateProposal(body = {}) {
  const d = {
    club_name: clean(body.club_name, 120), city: clean(body.city, 80), name: clean(body.name, 120),
    email: clean(body.email, 160).toLowerCase(), relation: body.relation === 'staff' ? 'staff' : 'player', source: cleanRef(body.source),
  };
  d.club_key = clubKey(d.club_name) || clean(d.club_name, 80).toLowerCase();
  const errors = {};
  if (d.club_name.length < 2) errors.club_name = 'Escribe el nombre del club.';
  if (d.city.length < 2) errors.city = 'Escribe la localidad del club.';
  if (d.email && !EMAIL_RE.test(d.email)) errors.email = 'Escribe un correo electrónico válido o déjalo vacío.';
  if ((d.name || d.email) && body.privacy !== true) errors.privacy = 'Marca la casilla para que podamos guardar tu nombre o tu correo.';
  return Object.keys(errors).length ? { errors } : { data: d };
}

/** Guarda la propuesta y devuelve cuántos jugadores han propuesto ya ese club (incluida esta). */
export async function saveProposal(d) {
  const [row] = await sql`INSERT INTO club_proposals (club_name, club_key, city, name, email, relation, source)
    VALUES (${d.club_name}, ${d.club_key}, ${d.city}, ${d.name}, ${d.email}, ${d.relation}, ${d.source}) RETURNING id`;
  const [{ n }] = await sql`SELECT count(*)::int AS n FROM club_proposals WHERE club_key = ${d.club_key}`;
  return { id: row.id, count: n };
}

/** Propuestas agrupadas por club (el nombre y la localidad más repetidos de cada grupo) y las últimas, una a una. */
export async function listProposals() {
  const rows = await sql`SELECT id, club_name, club_key, city, name, email, relation, source, created_at
    FROM club_proposals ORDER BY created_at DESC LIMIT 1000`;
  const groups = {};
  for (const r of rows) {
    const g = (groups[r.club_key] ||= { key: r.club_key, names: {}, cities: {}, total: 0, staff: 0, emails: 0, last: r.created_at });
    g.total++; if (r.relation === 'staff') g.staff++; if (r.email) g.emails++;
    g.names[r.club_name] = (g.names[r.club_name] || 0) + 1; g.cities[r.city] = (g.cities[r.city] || 0) + 1;
  }
  const top = (o) => Object.entries(o).sort((a, b) => b[1] - a[1])[0][0];
  const clubs = Object.values(groups).map((g) => ({ key: g.key, club_name: top(g.names), city: top(g.cities), total: g.total, staff: g.staff, emails: g.emails, last: g.last }))
    .sort((a, b) => b.total - a.total || new Date(b.last) - new Date(a.last));
  return { clubs, recent: rows.slice(0, 100) };
}

/** Resumen de los últimos N días: eventos por nombre y por origen, y suscripciones por origen. */
export async function eventSummary(days = 30) {
  const since = new Date(Date.now() - days * 864e5);
  const events = await sql`SELECT name, ref, sum(n)::int AS n FROM site_events WHERE day >= ${dayFmt.format(since)}
    GROUP BY name, ref ORDER BY n DESC`;
  const subs = await sql`SELECT ref_source AS ref, count(*)::int AS n FROM subscriptions WHERE ref_source <> ''
    GROUP BY ref_source ORDER BY n DESC`;
  return { days, events, subs };
}
