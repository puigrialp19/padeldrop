// Datos comerciales que usan las páginas de contenido, el sitemap y llms.txt.
// Los precios salen de config/pricing.json (única fuente). Si cambian, edita ese archivo y ejecuta: npm run build:content
import { readFileSync } from 'node:fs';

const PRICING = JSON.parse(readFileSync(new URL('../config/pricing.json', import.meta.url), 'utf8'));
const eur = (cents) => (cents / 100).toFixed(2).replace('.', ',');
const price = (slug) => eur(PRICING.packs.find((p) => p.slug === slug).cents);
export const SITE = 'https://www.rallybox.es';
export const EMAIL = 'rallyboox@gmail.com';
export const PACKS = [
  { id: 'start', name: 'START', price: price('start'), cans: 1, grips: 2, who: '1 partido a la semana (así lo indica la ficha del pack)' },
  { id: 'player', name: 'PLAYER', price: price('player'), cans: 2, grips: 3, who: 'quien juega con más frecuencia' },
  { id: 'pro', name: 'PRO', price: price('pro'), cans: 3, grips: 3, who: 'jugadores habituales' },
];
export const SHIPPING = [
  ['Envío a domicilio', `${eur(PRICING.shipping.home)} €`],
  ['Oficina de Correos o CityPaq (locker)', `${eur(PRICING.shipping.office)} €`],
  ['Recogida en club (Interpàdel Guissona, Tàrrega o Golmés, Sió Pàdel Indoor en Agramunt o La Noguera Pàdel Indoor en Balaguer)', 'Gratis'],
];
export const CLUBS = [
  ['Interpàdel Guissona', 'Carrer Bonaigua, 14, 25210 Guissona (Lleida)'],
  ['Interpàdel Tàrrega', 'Av. de la Canaleta, 69B, 25300 Tàrrega (Lleida)'],
  ['Interpàdel Golmés', 'Carrer Barcelona, 3, 25241 Golmés (Lleida)'],
  ['Sió Pàdel Indoor', 'Carrer del Treball, 2-4, 25310 Agramunt (Lleida)'],
  ['La Noguera Pàdel Indoor', 'Carrer Xaloc, 7, 25600 Balaguer (Lleida)'],
];
// Envíos (texto "2,75") y precio mínimo, para los textos del blog y de la página de suscripción
export const SHIP = { home: eur(PRICING.shipping.home), office: eur(PRICING.shipping.office) };
export const FROM = PACKS[0].price;
export const TO = PACKS[PACKS.length - 1].price;
export const P = Object.fromEntries(PACKS.map((p) => [p.id, p.price]));
