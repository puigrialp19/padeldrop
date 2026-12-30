// Oferta FUNDADOR de los carteles de club: cuántas cajas con descuento quedan en cada club (se pregunta a Stripe).
// Los clubs y los códigos deben coincidir con CONFIG.offers de public/js/config.js.
export const OFFER_CLUBS = {
  'qr-interpadel-guissona': 'GUISSONA',
  'qr-interpadel-tarrega': 'TARREGA',
  'qr-interpadel-golmes': 'GOLMES',
  'qr-sio-padel-indoor': 'SIO',
  'qr-lanoguera': 'NOGUERA',
};
const PACK_CODES = { start: 'FUNDADOR50', player: 'FUNDADOR40', pro: 'FUNDADOR30' };
const TTL_MS = 15_000;

/** Usos que quedan de un código promocional de Stripe. null = no se sabe (no existe o no tiene límite). */
function remaining(promo) {
  if (!promo) return null;
  if (!promo.active) return 0; // Stripe lo desactiva al llegar al límite; también si se archiva a mano
  if (promo.max_redemptions == null) return null;
  return Math.max(0, promo.max_redemptions - promo.times_redeemed);
}

/** Devuelve offerLeft(ref) → { start, player, pro } con las cajas que quedan, o null si el club no tiene oferta. */
export function createOfferStatus(stripe, { ttl = TTL_MS, now = Date.now } = {}) {
  const cache = new Map(); // ref → { at, value: Promise } (una sola consulta a la vez por club)
  return async function offerLeft(ref) {
    if (!stripe || !Object.hasOwn(OFFER_CLUBS, ref)) return null;
    const hit = cache.get(ref);
    if (hit && now() - hit.at < ttl) return hit.value;
    const value = Promise.all(Object.entries(PACK_CODES).map(async ([pack, code]) => {
      const { data } = await stripe.promotionCodes.list({ code: `${code}-${OFFER_CLUBS[ref]}`, limit: 10 }, { timeout: 5000, maxNetworkRetries: 1 });
      return [pack, remaining(data.find((p) => p.active) || data[0])];
    })).then(Object.fromEntries);
    cache.set(ref, { at: now(), value });
    value.catch(() => cache.delete(ref));
    return value;
  };
}
