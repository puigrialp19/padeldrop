// Preus oficials de RALLYBOX: es llegeixen de config/pricing.json (única font). Els fan servir el servidor,
// el build de contingut i l'script de Stripe. Les subscripcions ja existents conserven el seu preu (subscriptions.price_cents).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const FILE = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', 'config', 'pricing.json');
export const PRICING = JSON.parse(readFileSync(FILE, 'utf8'));
export const PACK_PRICES = Object.fromEntries(PRICING.packs.map((p) => [p.slug, p]));
/** 990 -> "9,90" */
export const euros = (cents) => (cents / 100).toFixed(2).replace('.', ',');
