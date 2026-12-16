import express, { Router } from 'express';
import rateLimit from 'express-rate-limit';
import { config } from '../config.js';
import { PARTNER_CLUBS, clubRef } from '../services/clubs.js';
import { validateLead, saveLead, listLeads, setLeadStatus, countEvent, eventSummary, EVENTS, SERVER_EVENTS, eventDetail, listActivity, activityCountAfter, validateProposal, saveProposal, listProposals } from '../services/leads.js';
import { notifyAdmins } from '../services/push.js';

// Solo se aceptan peticiones enviadas desde la propia web (mismo criterio que el contador de visitas)
function fromOwnSite(req) {
  const origin = req.headers.origin;
  return origin === `${req.protocol}://${req.get('host')}` || origin === config.publicUrl;
}

// ---- Público: formulario de colaboración de clubs ----
export const clubLeadRouter = Router();
// Máximo 5 envíos por IP y hora: suficiente para un club real, inútil para un robot.
const leadLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, limit: 5, standardHeaders: 'draft-7', legacyHeaders: false,
  message: { error: 'Has enviado varias solicitudes seguidas. Espera un rato o escríbenos por correo o WhatsApp.' },
});
clubLeadRouter.post('/', leadLimiter, express.json({ limit: '8kb' }), async (req, res, next) => {
  try {
    if (!fromOwnSite(req)) return res.status(403).json({ error: 'Origen no permitido.' });
    const body = req.body || {};
    // Antispam sin servicios externos: campo trampa invisible y tiempo mínimo para rellenar el formulario.
    // A un robot se le responde "ok" para que no aprenda a esquivarlo, pero no se guarda nada.
    const elapsed = Date.now() - Number(body.t || 0);
    if (body.website || !(elapsed > 3000 && elapsed < 6 * 3600 * 1000)) return res.json({ ok: true });
    const { data, errors } = validateLead(body);
    if (errors) return res.status(422).json({ error: 'Revisa los campos marcados.', fields: errors });
    const row = await saveLead(data);
    const HOW = { call: 'llamada', whatsapp: 'WhatsApp', visit: 'presentación en el club', email: 'correo' };
    countEvent('club_form_submit', data.source, `${data.club_name}${data.city ? ` (${data.city})` : ''} · ${data.contact}`, `#/leads`).catch(() => {});
    notifyAdmins({
      title: 'Nuevo club interesado',
      body: `${data.club_name}${data.city ? ` (${data.city})` : ''} · ${data.contact} · ${data.phone} · prefiere ${HOW[data.preferred]}`,
      url: '/admin/#/leads', tag: 'lead',
    }).catch(() => {});
    res.status(201).json({ ok: true, id: row.id });
  } catch (err) { next(err); }
});

// ---- Público: propuestas de jugadores («¿Quieres RALLYBOX en tu club?») ----
export const proposalRouter = Router();
const proposalLimiter = rateLimit({
  windowMs: 60 * 60 * 1000, limit: 5, standardHeaders: 'draft-7', legacyHeaders: false,
  message: { error: 'Has enviado varias propuestas seguidas. Espera un rato o escríbenos por WhatsApp.' },
});
proposalRouter.post('/', proposalLimiter, express.json({ limit: '4kb' }), async (req, res, next) => {
  try {
    if (!fromOwnSite(req)) return res.status(403).json({ error: 'Origen no permitido.' });
    const body = req.body || {};
    const elapsed = Date.now() - Number(body.t || 0);
    if (body.website || !(elapsed > 2500 && elapsed < 6 * 3600 * 1000)) return res.json({ ok: true, count: 1 });
    const { data, errors } = validateProposal(body);
    if (errors) return res.status(422).json({ error: 'Revisa los campos marcados.', fields: errors });
    const { count } = await saveProposal(data);
    const who = data.relation === 'staff' ? 'alguien del club' : 'un jugador';
    countEvent('club_proposal', data.source, `${data.club_name} (${data.city}) · lo propone ${who} · ${count} en total`, '#/leads').catch(() => {});
    notifyAdmins({
      title: count > 1 ? `${count} propuestas para ${data.club_name}` : 'Un jugador propone su club',
      body: `${data.club_name} (${data.city}) · lo propone ${who}${data.email ? ' · quiere que le avisemos' : ''}`,
      url: '/admin/#/leads', tag: 'proposal',
    }).catch(() => {});
    res.status(201).json({ ok: true, count });
  } catch (err) { next(err); }
});

// ---- Público: recuento anónimo de eventos de la web ----
export const eventRouter = Router();
const eventLimiter = rateLimit({ windowMs: 60_000, limit: 60, standardHeaders: 'draft-7', legacyHeaders: false });
eventRouter.post('/', eventLimiter, express.json({ limit: '1kb' }), (req, res) => {
  const hasAdminCookie = (req.headers.cookie || '').includes(`${config.cookieName}=`);
  const { name, ref } = req.body || {};
  if (fromOwnSite(req) && !hasAdminCookie && EVENTS.has(name) && !SERVER_EVENTS.has(name)) {
    countEvent(name, ref, eventDetail(name, req.body || {})).catch(() => {});
  }
  res.status(204).end();
});

// ---- Página: URL de cada club (la que lleva su QR) ----
// rallybox.es/clubes/guissona -> portada con el origen del club (se mide la visita y viaja hasta el pago).
export function clubLanding(req, res) {
  const slug = String(req.params.slug || '').toLowerCase();
  if (!PARTNER_CLUBS[slug]) return res.redirect(302, '/clubes');
  countEvent('club_qr_visit', clubRef(slug), PARTNER_CLUBS[slug].name).catch(() => {});
  res.redirect(302, `/?ref=${clubRef(slug)}#planes`);
}

// ---- Panel (solo administradores) ----
export const leadsAdminRouter = Router();
leadsAdminRouter.get('/', async (req, res, next) => {
  try {
    const [leads, stats, proposals] = await Promise.all([listLeads(), eventSummary(Number(req.query.days) || 30), listProposals()]);
    res.json({ leads, stats, proposals, clubs: Object.entries(PARTNER_CLUBS).map(([slug, c]) => ({ slug, ...c, ref: clubRef(slug), url: `${config.publicUrl}/clubes/${slug}` })) });
  } catch (err) { next(err); }
});
leadsAdminRouter.patch('/:id', async (req, res, next) => {
  try {
    const row = await setLeadStatus(Number(req.params.id), String(req.body?.status || ''));
    if (!row) return res.status(400).json({ error: 'Estado no válido.' });
    res.json(row);
  } catch (err) { next(err); }
});

// ---- Panel: registro de actividad de la web ----
const GROUPS = {
  ventas: ['purchase', 'begin_checkout', 'select_pack', 'club_code_used'],
  clubs: ['club_form_submit', 'club_proposal', 'club_qr_visit', 'clubs_page_view', 'players_page_view', 'club_calc_use', 'club_code_used'],
  contacto: ['whatsapp_click', 'share_click', 'proposal_share'],
  navegacion: ['view_packs', 'recommender_result', 'clubs_page_view', 'players_page_view', 'club_calc_use'],
};
export const activityAdminRouter = Router();
activityAdminRouter.get('/', async (req, res, next) => {
  try {
    const names = GROUPS[req.query.tipo] || null;
    res.json(await listActivity({ names, before: Number(req.query.before) || null, limit: 150 }));
  } catch (err) { next(err); }
});
activityAdminRouter.get('/count', async (req, res, next) => {
  try { res.json(await activityCountAfter(req.query.after)); } catch (err) { next(err); }
});
