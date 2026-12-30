import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import Stripe from 'stripe';
import { config } from '../config.js';
import { createOfferStatus } from '../services/offers.js';

const offerLeft = createOfferStatus(config.stripe.secretKey ? new Stripe(config.stripe.secretKey) : null);

// Público: GET /api/offer?ref=qr-lanoguera → { left: { start: 4, player: 3, pro: 3 } }. Sin datos personales.
// Si Stripe no responde, left es null y la web se comporta como si quedaran cajas (Stripe decide al pagar).
export const offerRouter = Router();
offerRouter.get('/', rateLimit({ windowMs: 60_000, limit: 60, standardHeaders: 'draft-7', legacyHeaders: false }), async (req, res) => {
  try {
    res.json({ left: await offerLeft(String(req.query.ref || '')) });
  } catch (err) {
    console.error('Oferta de club: no se ha podido consultar Stripe:', err.message);
    res.json({ left: null });
  }
});
