// Rendibilitat dels packs: costos configurables des del panell (app_settings 'profit_costs') i càlcul del benefici
// per caixa i per mes. Preus de venda: config/pricing.json. Tot són estimacions de gestió, no comptabilitat oficial.
import { sql } from '../db/db.js';
import { PRICING } from '../pricing.js';
import { CLUB_LIST_DISCOUNT } from './manual.js';

const KEY = 'profit_costs';
const DELIVERIES = ['home', 'office', 'club'];

// Costos de compra i logística facilitats per RALLYBOX (desembre de 2026). Per defecte, l'IVA d'aquests costos
// NO es considera recuperable: només es descompta quan marques «IVA deduïble» (amb factura que el justifiqui).
export const DEFAULT_COSTS = {
  items: {
    can: { label: 'Pot de pilotes', amount: 2.9, vatRate: 21, deductible: false },
    grip: { label: 'Grip', amount: 0.37, vatRate: 21, deductible: false },
    box: { label: 'Caixa', amount: 0.7, vatRate: 21, deductible: false },
  },
  shipping: {
    home: { label: 'Enviament a domicili (cost real)', amount: 5.35, vatRate: 21, deductible: false },
    office: { label: 'Enviament a Correos/CityPaq (cost real)', amount: 4.76, vatRate: 21, deductible: false },
    club: { label: 'Recollida a Interpàdel', amount: 0, vatRate: 21, deductible: false },
  },
  stripe: { pct: 1.5, fixed: 0.25 },
  extras: [],
};

/** Sincronitza la taula packs amb config/pricing.json (preu actual i contingut). No toca subscripcions ni comandes. */
export async function initProfit() {
  await sql`CREATE TABLE IF NOT EXISTS app_settings (key text PRIMARY KEY, value text NOT NULL)`;
  for (const p of PRICING.packs) {
    await sql`UPDATE packs SET price_cents = ${p.cents}, cans = ${p.cans}, grips = ${p.grips}
      WHERE slug = ${p.slug} AND (price_cents <> ${p.cents} OR cans <> ${p.cans} OR grips <> ${p.grips})`;
  }
}

const num = (v, min, max) => {
  const n = Number(String(v).replace(',', '.'));
  if (!Number.isFinite(n) || n < min || n > max) throw new Error('invalid');
  return Math.round(n * 10000) / 10000;
};
const label = (v, fallback) => String(v ?? fallback).trim().slice(0, 60) || fallback;
function cleanItem(v, base) {
  return {
    label: label(v?.label, base.label),
    amount: num(v?.amount ?? base.amount, 0, 1000),
    vatRate: num(v?.vatRate ?? base.vatRate, 0, 30),
    deductible: v?.deductible === true,
  };
}

/** Valida i normalitza la configuració de costos (llença Error('invalid') si hi ha alguna xifra impossible). */
export function cleanCosts(input = {}) {
  const d = DEFAULT_COSTS;
  return {
    items: Object.fromEntries(Object.entries(d.items).map(([k, b]) => [k, cleanItem(input.items?.[k], b)])),
    shipping: Object.fromEntries(Object.entries(d.shipping).map(([k, b]) => [k, cleanItem(input.shipping?.[k], b)])),
    stripe: { pct: num(input.stripe?.pct ?? d.stripe.pct, 0, 20), fixed: num(input.stripe?.fixed ?? d.stripe.fixed, 0, 10) },
    extras: (Array.isArray(input.extras) ? input.extras : []).slice(0, 10)
      .map((x) => cleanItem(x, { label: 'Cost addicional', amount: 0, vatRate: 21, deductible: false }))
      .filter((x) => x.label),
  };
}

export async function getCosts() {
  const [row] = await sql`SELECT value FROM app_settings WHERE key = ${KEY}`;
  if (!row) return { costs: cleanCosts(DEFAULT_COSTS), saved: false };
  try { return { costs: cleanCosts(JSON.parse(row.value)), saved: true }; } catch { return { costs: cleanCosts(DEFAULT_COSTS), saved: false }; }
}

export async function saveCosts(input) {
  const costs = cleanCosts(input);
  await sql`INSERT INTO app_settings (key, value) VALUES (${KEY}, ${JSON.stringify(costs)})
    ON CONFLICT (key) DO UPDATE SET value = EXCLUDED.value`;
  return costs;
}

export async function resetCosts() {
  await sql`DELETE FROM app_settings WHERE key = ${KEY}`;
}

const r2 = (n) => Math.round(n * 100) / 100;
/** Cost real d'un concepte: si l'IVA és deduïble (amb factura), només compta la base; si no, l'import sencer. */
const real = (c) => (c.deductible ? c.amount / (1 + c.vatRate / 100) : c.amount);
const vatBack = (c) => (c.deductible ? c.amount - real(c) : 0);

/**
 * Benefici d'una caixa: pack de `priceCents` (IVA inclòs) amb `cans` pots i `grips` grips, segons l'entrega.
 * Ingressos sense IVA = (pack + enviament cobrat) / (1 + IVA de venda). Stripe cobra sobre el total amb IVA.
 */
export function boxProfit({ priceCents, cans, grips }, delivery, costs, { stripe: withStripe = true } = {}) {
  const v = PRICING.vatRate / 100;
  const price = priceCents / 100;
  const shipCharged = (PRICING.shipping[delivery] || 0) / 100;
  const gross = price + shipCharged;
  const net = gross / (1 + v);
  const it = costs.items;
  const productParts = [[it.can, cans], [it.grip, grips], [it.box, 1]];
  const product = productParts.reduce((a, [c, q]) => a + real(c) * q, 0);
  const shipCost = real(costs.shipping[delivery]);
  const stripe = withStripe ? gross * (costs.stripe.pct / 100) + costs.stripe.fixed : 0;
  const extras = costs.extras.reduce((a, x) => a + real(x), 0);
  const vatRecovered = productParts.reduce((a, [c, q]) => a + vatBack(c) * q, 0) + vatBack(costs.shipping[delivery])
    + costs.extras.reduce((a, x) => a + vatBack(x), 0);
  const profit = net - product - shipCost - stripe - extras;
  return {
    gross: r2(gross), price: r2(price), shipCharged: r2(shipCharged), net: r2(net), vatOut: r2(gross - net),
    product: r2(product), shipCost: r2(shipCost), stripe: r2(stripe), extras: r2(extras), vatRecovered: r2(vatRecovered),
    profit: r2(profit), margin: net ? profit / net : 0,
  };
}

/** Taula completa: preus actuals per pack i entrega + subscripcions actives i xifres mensuals estimades. */
export async function getProfit() {
  const { costs, saved } = await getCosts();
  const packs = await sql`SELECT id, slug, name, commercial_name, cans, grips, price_cents FROM packs ORDER BY sort_order`;
  // Entrega de cada subscripció activa: la de la seva última comanda; si no n'hi ha, club/oficina/domicili segons les dades.
  const subs = await sql`
    SELECT s.pack_id, s.price_cents, greatest(s.interval_months, 1) AS months, s.source, (s.stripe_subscription_id IS NOT NULL) AS stripe,
      coalesce((SELECT o.delivery FROM orders o WHERE o.subscription_id = s.id ORDER BY o.paid_at DESC LIMIT 1),
        CASE WHEN s.pickup_club <> '' THEN 'club' WHEN s.pickup_office <> '' THEN 'office' ELSE 'home' END) AS delivery
    FROM subscriptions s WHERE s.status = 'active'`;

  const rows = packs.map((pk) => {
    const byDelivery = Object.fromEntries(DELIVERIES.map((d) => [d, boxProfit({ priceCents: pk.price_cents, cans: pk.cans, grips: pk.grips }, d, costs)]));
    // Lista de inscripción del club: 1 € menos por caja, recogida en el club y cobro fuera de Stripe (efectivo, Bizum...)
    byDelivery.list = boxProfit({ priceCents: Math.max(0, pk.price_cents - CLUB_LIST_DISCOUNT), cans: pk.cans, grips: pk.grips }, 'club', costs, { stripe: false });
    const mine = subs.filter((s) => s.pack_id === pk.id);
    const month = mine.reduce((a, s) => {
      const d = DELIVERIES.includes(s.delivery) ? s.delivery : 'home';
      const b = boxProfit({ priceCents: s.price_cents, cans: pk.cans, grips: pk.grips }, d, costs, { stripe: s.stripe });
      a.billing += b.gross / s.months; a.net += b.net / s.months; a.profit += b.profit / s.months;
      a.byDelivery[s.source === 'club_list' ? 'list' : d] += 1;
      if (s.price_cents !== pk.price_cents && !(s.source === 'club_list' && s.price_cents === pk.price_cents - CLUB_LIST_DISCOUNT)) a.oldPrice += 1;
      return a;
    }, { billing: 0, net: 0, profit: 0, byDelivery: { home: 0, office: 0, club: 0, list: 0 }, oldPrice: 0 });
    return {
      slug: pk.slug, name: pk.name, commercialName: pk.commercial_name, cans: pk.cans, grips: pk.grips, priceCents: pk.price_cents,
      byDelivery,
      activeSubs: mine.length,
      month: { billing: r2(month.billing), net: r2(month.net), profit: r2(month.profit), byDelivery: month.byDelivery, oldPrice: month.oldPrice },
    };
  });
  const sum = (k) => r2(rows.reduce((a, r) => a + r.month[k], 0));
  return {
    vatRate: PRICING.vatRate,
    clubListDiscount: CLUB_LIST_DISCOUNT / 100,
    shippingCharged: PRICING.shipping,
    costs, saved, defaults: cleanCosts(DEFAULT_COSTS),
    packs: rows,
    totals: { activeSubs: rows.reduce((a, r) => a + r.activeSubs, 0), billing: sum('billing'), net: sum('net'), profit: sum('profit') },
  };
}
