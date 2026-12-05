// Captación B2B y medición de la web pública.
// - club_leads: solicitudes del formulario de /clubes (datos que el propio club nos envía para que le contactemos).
// - site_events: recuento ANÓNIMO de acciones por día, evento y origen (sin IP, sin cookies, sin identificadores).
import { sql } from '../db/db.js';
import { TZ } from './metrics.js';

// Únicos eventos que se aceptan desde la web (el resto se ignora).
export const EVENTS = new Set([
  'view_packs', 'select_pack', 'begin_checkout', 'purchase', 'whatsapp_click', 'clubs_page_view',
  'club_form_submit', 'club_qr_visit', 'club_code_used', 'recommender_result', 'share_click',
]);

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
    CREATE TABLE IF NOT EXISTS site_events (
      day     date    NOT NULL,
      name    text    NOT NULL,
      ref     text    NOT NULL DEFAULT '',
      n       integer NOT NULL DEFAULT 0,
      PRIMARY KEY (day, name, ref)
    );
    ALTER TABLE site_events ENABLE ROW LEVEL SECURITY;`);
}

export async function countEvent(name, ref = '') {
  if (!EVENTS.has(name)) return;
  await sql`INSERT INTO site_events (day, name, ref, n) VALUES (${today()}, ${name}, ${cleanRef(ref)}, 1)
    ON CONFLICT (day, name, ref) DO UPDATE SET n = site_events.n + 1`;
}

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_RE = /^\+?[0-9 ()-]{9,20}$/;

/** Valida el formulario de clubs. Devuelve { data } o { errors: { campo: mensaje } }. */
export function validateLead(body = {}) {
  const d = {
    club_name: clean(body.club_name, 120), city: clean(body.city, 80), contact: clean(body.contact, 120),
    phone: clean(body.phone, 20), email: clean(body.email, 160).toLowerCase(), message: clean(body.message, 1500),
    courts: body.courts === '' || body.courts == null ? null : Number(body.courts), source: cleanRef(body.source),
  };
  const errors = {};
  if (d.club_name.length < 2) errors.club_name = 'Escribe el nombre del club.';
  if (d.city.length < 2) errors.city = 'Escribe la localidad.';
  if (d.contact.length < 2) errors.contact = 'Escribe el nombre de la persona responsable.';
  if (!PHONE_RE.test(d.phone) || d.phone.replace(/\D/g, '').length < 9) errors.phone = 'Escribe un teléfono válido (mínimo 9 cifras).';
  if (!EMAIL_RE.test(d.email)) errors.email = 'Escribe un correo electrónico válido.';
  if (d.courts != null && (!Number.isInteger(d.courts) || d.courts < 1 || d.courts > 200)) errors.courts = 'Indica un número de pistas entre 1 y 200, o déjalo vacío.';
  if (body.privacy !== true) errors.privacy = 'Necesitamos tu consentimiento para contactarte.';
  return Object.keys(errors).length ? { errors } : { data: d };
}

export async function saveLead(d) {
  const [row] = await sql`INSERT INTO club_leads (club_name, city, contact, phone, email, courts, message, source)
    VALUES (${d.club_name}, ${d.city}, ${d.contact}, ${d.phone}, ${d.email}, ${d.courts}, ${d.message}, ${d.source})
    RETURNING id, created_at`;
  return row;
}

export async function listLeads() {
  return sql`SELECT id, club_name, city, contact, phone, email, courts, message, source, status, created_at
    FROM club_leads ORDER BY created_at DESC LIMIT 500`;
}

export async function setLeadStatus(id, status) {
  if (!['new', 'contacted', 'won', 'lost'].includes(status)) return null;
  const [row] = await sql`UPDATE club_leads SET status = ${status} WHERE id = ${id} RETURNING id, status`;
  return row || null;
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
