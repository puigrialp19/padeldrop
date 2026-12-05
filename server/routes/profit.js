import { Router } from 'express';
import { audit } from '../db/db.js';
import { getProfit, saveCosts, resetCosts } from '../services/profit.js';

// Rendibilitat dels packs (només administradors): consulta i edició dels costos.
export const profitRouter = Router();

profitRouter.get('/', async (req, res, next) => {
  try { res.json(await getProfit()); } catch (err) { next(err); }
});

profitRouter.put('/costs', async (req, res, next) => {
  try {
    let costs;
    try { costs = await saveCosts(req.body?.costs); } catch (err) {
      if (err.message === 'invalid') return res.status(400).json({ error: 'Hi ha algun import que no és vàlid (han de ser números positius).' });
      throw err;
    }
    await audit(req, 'update_profit_costs', 'settings', 'profit_costs', costs);
    res.json(await getProfit());
  } catch (err) { next(err); }
});

profitRouter.delete('/costs', async (req, res, next) => {
  try {
    await resetCosts();
    await audit(req, 'reset_profit_costs', 'settings', 'profit_costs');
    res.json(await getProfit());
  } catch (err) { next(err); }
});
