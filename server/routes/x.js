import { Router } from 'express';
import { audit } from '../db/db.js';
import {
  CATEGORIES, FORMATS, ACCOUNT_CATS, SEARCHES, SITE_LINK, getSettings, saveSettings, generatePlan, rewritePost, listPosts, savePost,
  importPosts, createReply, listReplies, saveReply, addAccounts, listAccounts, saveAccount, saveFollowers, stats,
} from '../services/x-agent.js';

// Agente de X (solo administradores): calendario de posts, respuestas, cuentas y estadísticas.
export const xRouter = Router();
const id = (req) => {
  const n = Number(req.params.id);
  if (!Number.isInteger(n) || n <= 0) throw Object.assign(new Error('Id no válido.'), { status: 400 });
  return n;
};
const wrap = (fn) => async (req, res) => {
  try { res.json(await fn(req)); } catch (err) {
    if (err.status) return res.status(err.status).json({ error: err.message });
    console.error('[x]', err);
    res.status(500).json({ error: 'Error interno del servidor.' });
  }
};

xRouter.get('/', wrap(async () => {
  const [settings, posts, replies, accounts, st] = await Promise.all([getSettings(), listPosts(), listReplies(), listAccounts(), stats()]);
  return { settings, posts, replies, accounts, stats: st, categories: CATEGORIES, formats: FORMATS, accountCategories: ACCOUNT_CATS, searches: SEARCHES, siteLink: SITE_LINK };
}));
xRouter.put('/settings', wrap(async (req) => {
  const s = await saveSettings(req.body || {});
  audit(req, 'x_settings', 'x', '', { enabled: s.enabled, autoPlan: s.autoPlan, postsPerDay: s.postsPerDay });
  return { settings: s };
}));
xRouter.post('/plan', wrap(async (req) => {
  const days = Math.min(14, Math.max(1, Number(req.body?.days) || 7));
  return generatePlan({ days });
}));
xRouter.post('/import', wrap(async (req) => importPosts(String(req.body?.text || ''))));
xRouter.post('/posts', wrap(async (req) => ({ post: await savePost(null, req.body || {}) })));
xRouter.patch('/posts/:id', wrap(async (req) => ({ post: await savePost(id(req), req.body || {}) })));
xRouter.post('/posts/:id/rewrite', wrap(async (req) => ({ post: await rewritePost(id(req), { hint: String(req.body?.hint || '') }) })));
xRouter.post('/replies', wrap(async (req) => ({ reply: await createReply(req.body || {}) })));
xRouter.patch('/replies/:id', wrap(async (req) => ({ reply: await saveReply(id(req), req.body || {}) })));
xRouter.post('/accounts', wrap(async (req) => addAccounts(req.body?.text)));
xRouter.patch('/accounts/:id', wrap(async (req) => ({ account: await saveAccount(id(req), req.body || {}) })));
xRouter.post('/followers', wrap(async (req) => { await saveFollowers(req.body?.followers); return { ok: true }; }));
