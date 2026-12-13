// Clientes, suscripciones y pedidos entrados a mano desde el panel (p. ej. los de la lista de inscripción impresa
// de los clubs colaboradores, que no pasan por la web ni por Stripe). Todo lo que crea queda sin IDs de Stripe.
import { sql } from '../db/db.js';
import { PRICING } from '../pricing.js';
import { MONTH_RE, monthOf, shiftMonth, TZ } from './metrics.js';

export const SOURCES = ['web', 'club_list'];
export const DELIVERIES = ['home', 'office', 'club'];
export const PAYMENT_METHODS = ['efectivo', 'bizum', 'transferencia', 'tarjeta', 'stripe', 'otro'];
export const CLUB_LIST_DISCOUNT = Number.isInteger(PRICING.clubListDiscountCents) ? PRICING.clubListDiscountCents : 100;

export class InputError extends Error {}
const bad = (msg) => { throw new InputError(msg); };

const str = (v, max) => String(v ?? '').trim().slice(0, max);
const cents = (v, label) => {
  const n = Math.round(Number(String(v ?? '').replace(',', '.')) * 100);
  if (!Number.isFinite(n) || n < 0 || n > 100000) bad(`${label}: importe no válido.`);
  return n;
};
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
// Sin email no se puede guardar (es único y obligatorio en la tabla): se crea uno interno que nunca coincide con Stripe.
const NO_EMAIL_DOMAIN = 'sin-email.rallybox.invalid';
export const isPlaceholderEmail = (e) => String(e || '').endsWith(`@${NO_EMAIL_DOMAIN}`);

async function packBySlug(slug) {
  const [p] = await sql`SELECT id, slug, name, price_cents, cans, grips FROM packs WHERE slug = ${String(slug || '')}`;
  return p || bad('Elige un pack.');
}

/** Precio por defecto de un pack según el origen: el de la web, o 1 € menos si viene de la lista del club. */
export const defaultPrice = (pack, source) => Math.max(0, pack.price_cents - (source === 'club_list' ? CLUB_LIST_DISCOUNT : 0));

function cleanDelivery(b) {
  const delivery = DELIVERIES.includes(b.delivery) ? b.delivery : 'club';
  const pickup_club = delivery === 'club' ? str(b.pickup_club, 80) : '';
  const pickup_office = delivery === 'office' ? str(b.pickup_office, 120) : '';
  return { delivery, pickup_club, pickup_office };
}

/** Crea un cliente (y, si se elige pack, su suscripción). Devuelve { id }. */
export async function createCustomer(body = {}) {
  const first_name = str(body.first_name, 60);
  const last_name = str(body.last_name, 80);
  const phone = str(body.phone, 30);
  let email = str(body.email, 120).toLowerCase();
  if (!first_name) bad('Falta el nombre.');
  if (email && !EMAIL_RE.test(email)) bad('El email no es válido.');
  if (!email && !phone) bad('Pon al menos un email o un teléfono para poder contactarle.');
  if (email) {
    const [dup] = await sql`SELECT id FROM users WHERE lower(email) = ${email}`;
    if (dup) { const e = new InputError('Ya hay un cliente con este email.'); e.existingId = dup.id; throw e; }
  } else {
    email = `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 6)}@${NO_EMAIL_DOMAIN}`;
  }
  const user = {
    email, role: 'CUSTOMER', first_name, last_name, phone,
    street: str(body.street, 120), street_number: str(body.street_number, 20), floor_door: str(body.floor_door, 30),
    postal_code: str(body.postal_code, 10), city: str(body.city, 60), province: str(body.province, 60), country: 'ES',
  };

  let sub = null;
  if (body.pack) {
    const pack = await packBySlug(body.pack);
    const source = SOURCES.includes(body.source) ? body.source : 'club_list';
    const interval = [1, 2, 3].includes(Number(body.interval_months)) ? Number(body.interval_months) : 1;
    const price = body.price === '' || body.price == null ? defaultPrice(pack, source) : cents(body.price, 'Cuota');
    const start = /^\d{4}-\d{2}-\d{2}$/.test(body.started_at || '') ? new Date(`${body.started_at}T12:00:00Z`) : new Date();
    const next = new Date(start); next.setUTCMonth(next.getUTCMonth() + interval);
    const d = cleanDelivery(body);
    sub = { manual: true, pack_id: pack.id, status: 'active', price_cents: price, started_at: start, current_period_end: next, interval_months: interval,
      pickup_club: d.pickup_club, pickup_office: d.pickup_office, source, ref_source: source === 'club_list' && d.pickup_club ? `lista-${d.pickup_club}`.slice(0, 80) : 'manual' };
  }

  return sql.begin(async (tx) => {
    const [u] = await tx`INSERT INTO users ${tx(user)} RETURNING id`;
    if (sub) await tx`INSERT INTO subscriptions ${tx({ ...sub, user_id: u.id })}`;
    return { id: u.id };
  });
}

/** Pausar, cancelar o reactivar una suscripción entrada a mano (las de Stripe se gestionan en Stripe). */
export async function setManualSubscriptionStatus(subId, status) {
  if (!['active', 'paused', 'canceled'].includes(status)) bad('Estado no válido.');
  const [s] = await sql`SELECT id, manual FROM subscriptions WHERE id = ${subId}`;
  if (!s) bad('Suscripción no encontrada.');
  if (!s.manual) bad('Esta suscripción es de Stripe: pausa o cancélala desde Stripe y se actualizará sola.');
  await sql`UPDATE subscriptions SET status = ${status},
    paused_at = ${status === 'paused' ? new Date() : null},
    canceled_at = ${status === 'canceled' ? new Date() : null}, updated_at = now() WHERE id = ${subId}`;
}

function shipFrom(u, d) {
  return {
    ship_name: `${u.first_name} ${u.last_name}`.trim(), ship_phone: u.phone, ship_street: u.street, ship_number: u.street_number,
    ship_floor_door: u.floor_door, ship_postal_code: u.postal_code, ship_city: u.city, ship_province: u.province, ship_country: u.country || 'ES',
    delivery: d.delivery, pickup_club: d.pickup_club, pickup_office: d.pickup_office,
  };
}

/** Pedido entrado a mano para un cliente. Devuelve { id }. */
export async function createOrder(body = {}) {
  const userId = Number.parseInt(body.user_id, 10);
  const [u] = Number.isSafeInteger(userId) ? await sql`SELECT * FROM users WHERE id = ${userId} AND role = 'CUSTOMER'` : [];
  if (!u) bad('Elige un cliente.');
  const pack = await packBySlug(body.pack);
  const period = MONTH_RE.test(body.period || '') ? body.period : monthOf();
  const source = SOURCES.includes(body.source) ? body.source : 'club_list';
  const d = cleanDelivery(body);
  const amount = body.amount === '' || body.amount == null ? defaultPrice(pack, source) : cents(body.amount, 'Importe del pack');
  const shipping = body.shipping === '' || body.shipping == null ? (PRICING.shipping[d.delivery] || 0) : cents(body.shipping, 'Envío');
  const payment = PAYMENT_METHODS.includes(body.payment_method) ? body.payment_method : 'efectivo';
  const paidAt = /^\d{4}-\d{2}-\d{2}$/.test(body.paid_at || '') ? new Date(`${body.paid_at}T12:00:00Z`) : new Date();
  const [sub] = await sql`SELECT id FROM subscriptions WHERE user_id = ${u.id} AND manual AND status <> 'canceled'
    ORDER BY started_at DESC LIMIT 1`;
  const order = {
    user_id: u.id, subscription_id: sub?.id ?? null, pack_id: pack.id, period, amount_cents: amount, shipping_cents: shipping,
    status: 'pending', paid_at: paidAt, source, payment_method: payment, ...shipFrom(u, d),
  };
  const [created] = await sql`INSERT INTO orders ${sql(order)} RETURNING id`;
  return { id: created.id };
}

/**
 * Crea los pedidos del mes de las suscripciones entradas a mano (sin Stripe) que estén activas y toque caja ese mes
 * (según su frecuencia, contando desde el mes de alta). No duplica: se salta las que ya tienen pedido ese mes.
 */
export async function generateManualOrders(month, payment = 'efectivo') {
  if (!MONTH_RE.test(month || '')) bad('Mes no válido.');
  const pm = PAYMENT_METHODS.includes(payment) ? payment : 'efectivo';
  const subs = await sql`
    SELECT s.*, to_char(s.started_at AT TIME ZONE ${TZ}, 'YYYY-MM') AS start_month, u.first_name, u.last_name, u.phone, u.street, u.street_number,
      u.floor_door, u.postal_code, u.city, u.province, u.country
    FROM subscriptions s JOIN users u ON u.id = s.user_id
    WHERE s.manual AND s.stripe_subscription_id IS NULL AND s.status = 'active'
      AND NOT EXISTS (SELECT 1 FROM orders o WHERE o.subscription_id = s.id AND o.period = ${month})`;
  let created = 0, skipped = 0;
  for (const s of subs) {
    const every = Math.max(1, s.interval_months);
    let diff = 0; while (shiftMonth(s.start_month, diff) < month && diff < 600) diff += 1;
    if (s.start_month > month || diff % every !== 0) { skipped += 1; continue; }
    const delivery = s.pickup_club ? 'club' : s.pickup_office ? 'office' : 'home';
    const order = {
      user_id: s.user_id, subscription_id: s.id, pack_id: s.pack_id, period: month, amount_cents: s.price_cents,
      shipping_cents: PRICING.shipping[delivery] || 0, status: 'pending', paid_at: new Date(), source: s.source || 'web', payment_method: pm,
      ...shipFrom(s, { delivery, pickup_club: s.pickup_club, pickup_office: s.pickup_office }),
    };
    await sql`INSERT INTO orders ${sql(order)}`;
    // La próxima caja, a efectos de "próxima renovación" en la ficha
    const next = new Date(`${shiftMonth(month, every)}-01T12:00:00Z`);
    await sql`UPDATE subscriptions SET current_period_end = ${next}, updated_at = now() WHERE id = ${s.id}`;
    created += 1;
  }
  return { created, skipped };
}
