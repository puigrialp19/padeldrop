import { api } from '../api.js';
import { esc, int, pct, pageHeader, loading, errorBox, toast } from '../ui.js';
import { barChart } from '../charts.js';

// Agente de X, versión de coste cero: la IA prepara y tú publicas con un toque.
const TABS = { calendario: 'Calendario', respuestas: 'Respuestas', cuentas: 'Cuentas', resultados: 'Resultados', ajustes: 'Ajustes' };
const POST_STATUS = {
  idea: ['Por completar', 'bg-soft text-muted'], draft: ['Borrador', 'bg-warning/20 text-ink'],
  approved: ['Aprobado', 'bg-lime text-black'], published: ['Publicado', 'bg-good/15 text-good'],
};
const ORIGIN = { ia: 'IA', banco: 'Banco propio', manual: 'Tú', importado: 'Importado' };
const MAX = 280;
const madrid = (iso) => (iso ? new Date(iso).toLocaleString('sv-SE', { timeZone: 'Europe/Madrid' }).slice(0, 16).replace(' ', 'T') : '');
const dayLabel = (iso) => new Date(iso).toLocaleDateString('es-ES', { timeZone: 'Europe/Madrid', weekday: 'long', day: 'numeric', month: 'long' });
const hourLabel = (iso) => new Date(iso).toLocaleTimeString('es-ES', { timeZone: 'Europe/Madrid', hour: '2-digit', minute: '2-digit' });
const xLen = (t) => String(t || '').replace(/https?:\/\/\S+/g, 'x'.repeat(23)).length;
const statusId = (u) => (String(u || '').match(/(?:x|twitter)\.com\/[^/]+\/status(?:es)?\/(\d{5,25})/i) || [])[1] || '';
const intent = (text, reply = '') => `https://x.com/intent/post?text=${encodeURIComponent(text)}${reply ? `&in_reply_to=${reply}` : ''}`;
const partsOf = (t) => String(t || '').split(/\n\s*-{3,}\s*\n/).map((x) => x.trim()).filter(Boolean);
/** Contador: en un hilo, cuántas partes y la más larga. */
const lenLabel = (t) => {
  const ls = partsOf(t).map(xLen);
  const max = Math.max(0, ...ls);
  return { text: ls.length > 1 ? `Hilo de ${ls.length} partes · la más larga ${max}/${MAX}` : `${ls[0] || 0}/${MAX}`, over: max > MAX };
};
const badge = (txt, cls) => `<span class="badge ${cls}">${esc(txt)}</span>`;

export async function renderX(view, { params, isStale }) {
  const tab = TABS[params.tab] ? params.tab : 'calendario';
  view.innerHTML = pageHeader('Agente de X', 'La IA prepara los posts y las respuestas; tú los apruebas y los publicas con un toque. Coste: 0 €.',
    `<a class="btn-ghost" href="https://x.com/rallyboxpadel" target="_blank" rel="noopener">Ver @rallyboxpadel</a>`) + `<div id="xbox">${loading()}</div>`;
  const box = view.querySelector('#xbox');
  let d;
  try { d = await api.x(); } catch (err) { if (!isStale()) box.innerHTML = errorBox(err.message); return; }
  if (isStale()) return;
  const st = d.stats;
  const tabCount = { calendario: st.counts.toReview + st.counts.overdue, respuestas: st.replies.pending, cuentas: st.accounts.suggested };

  box.innerHTML = `
    ${!d.settings.enabled ? `<div class="card mb-4 border-warning/60 p-4 text-sm"><b>Los avisos están apagados.</b> Prepara y aprueba posts cuando quieras; para recibir el aviso en el móvil a la hora de publicar, enciéndelos en <a class="underline" href="#/x?tab=ajustes">Ajustes</a> y activa los avisos del panel (abajo en el menú).</div>` : ''}
    ${!st.ai.enabled ? `<div class="card mb-4 p-4 text-sm text-muted">La IA gratuita no está configurada en este servidor (faltan <code>CF_ACCOUNT_ID</code> y <code>CF_AI_TOKEN</code>). Los posts saldrán del banco propio y podrás escribirlos tú.</div>` : ''}
    <div class="mb-5 flex flex-wrap gap-2" role="tablist" aria-label="Secciones del agente de X">
      ${Object.entries(TABS).map(([k, v]) => `<a role="tab" aria-selected="${k === tab}" class="${k === tab ? 'btn-primary' : 'btn-ghost'}" href="#/x?tab=${k}">${v}${tabCount[k] ? ` <span class="badge bg-black text-white num">${int(tabCount[k])}</span>` : ''}</a>`).join('')}
    </div>
    <div id="xtab"></div>`;
  const el = box.querySelector('#xtab');
  const rerender = () => renderX(view, { params: { ...params }, isStale });
  ({ calendario: tabCalendar, respuestas: tabReplies, cuentas: tabAccounts, resultados: tabResults, ajustes: tabSettings })[tab](el, d, params, rerender);
}

// ---------------- Calendario ----------------
function postCard(p, d, focus) {
  const cat = d.categories[p.category];
  const [stLabel, stCls] = POST_STATUS[p.status] || [p.status, ''];
  const len = lenLabel(p.text);
  const parts = partsOf(p.text);
  const fmt = d.formats?.[p.format] ? p.format : 'post';
  const warn = p.check.warnings.map((w) => `<li class="${w.level === 'block' ? 'text-critical' : 'text-muted'}">${w.level === 'block' ? '⛔' : '⚠️'} ${esc(w.msg)}</li>`).join('');
  const editable = p.status !== 'published';
  const needsSource = !!cat?.needsSource;
  const overdue = p.status === 'approved' && p.scheduled_at && new Date(p.scheduled_at) <= new Date();
  return `<form class="card p-4 ${focus ? 'ring-4 ring-lime' : ''} ${overdue ? 'border-lime-dark' : ''}" data-post="${p.id}" id="post-${p.id}">
    <div class="mb-3 flex flex-wrap items-center gap-2 text-sm">
      ${p.scheduled_at ? `<b class="num">${esc(hourLabel(p.scheduled_at))}</b>` : '<span class="text-muted">Sin fecha</span>'}
      ${badge(cat?.label || p.category, 'bg-black text-white')} ${fmt !== 'post' ? badge(d.formats[fmt].label, 'bg-soft text-ink') : ''} ${badge(stLabel, stCls)}
      ${overdue ? badge('¡Toca publicar!', 'bg-lime text-black') : ''}
      <span class="ml-auto text-xs text-muted">${esc(ORIGIN[p.origin] || '')}</span>
    </div>
    ${p.status === 'idea' && needsSource ? `<p class="mb-2 text-sm text-muted">Pega la noticia o el torneo (enlace y 2-3 frases de resumen) y pulsa «Escribir con IA», o escríbelo tú. Sin fuente no se puede aprobar: así no se inventa nada.</p>` : ''}
    ${p.status === 'idea' && !needsSource ? `<p class="mb-2 text-sm text-muted">Hueco libre de «${esc(cat?.label || '')}»: escríbelo tú o pulsa «Escribir con IA».</p>` : ''}
    <label class="sr-only" for="t-${p.id}">Texto del post</label>
    <textarea class="input ${fmt === 'hilo' ? 'min-h-72' : 'min-h-36'} font-[inherit]" id="t-${p.id}" name="text" ${editable ? '' : 'readonly'} placeholder="Texto del post">${esc(p.text)}</textarea>
    <div class="mt-1 flex items-center justify-between gap-2 text-xs"><span class="${len.over ? 'text-critical' : 'text-muted'}" data-len>${esc(len.text)}</span>
      ${editable ? `<button type="button" class="underline" data-act="link">Añadir enlace a la web</button>` : ''}</div>
    ${fmt === 'hilo' && editable ? '<p class="mt-1 text-xs text-muted">Cada parte del hilo va separada por una línea con <code>---</code>.</p>' : ''}
    ${p.image ? `<p class="mt-2 rounded-xl bg-soft px-3 py-2 text-xs"><b>📷 Foto o vídeo:</b> ${esc(p.image)}</p>` : ''}
    ${warn ? `<ul class="mt-2 space-y-1 text-xs">${warn}</ul>` : ''}
    <details class="mt-3 text-sm" ${needsSource && !p.source ? 'open' : ''}>
      <summary class="cursor-pointer text-muted">Tema, fuente y fecha</summary>
      <div class="mt-2 grid gap-2 sm:grid-cols-2">
        <label class="text-xs text-muted">Tema<input class="input mt-1" name="topic" value="${esc(p.topic)}" maxlength="80"></label>
        <label class="text-xs text-muted">Fecha y hora (Madrid)<input class="input mt-1" type="datetime-local" name="when" value="${esc(madrid(p.scheduled_at))}"></label>
        <label class="text-xs text-muted sm:col-span-2">Fuente ${needsSource ? '(obligatoria)' : '(opcional)'}<textarea class="input mt-1" name="source" rows="2" placeholder="Enlace y resumen de la noticia o el torneo">${esc(p.source)}</textarea></label>
        <label class="text-xs text-muted">Categoría<select class="input mt-1" name="category">${Object.entries(d.categories).map(([k, c]) => `<option value="${k}"${k === p.category ? ' selected' : ''}>${esc(c.label)}</option>`).join('')}</select></label>
        <label class="text-xs text-muted">Formato<select class="input mt-1" name="format">${Object.entries(d.formats || { post: { label: 'Post' } }).map(([k, c]) => `<option value="${k}"${k === fmt ? ' selected' : ''}>${esc(c.label)}</option>`).join('')}</select></label>
        <label class="text-xs text-muted sm:col-span-2">Idea de foto o vídeo (opcional)<input class="input mt-1" name="image" value="${esc(p.image || '')}" maxlength="300"></label>
      </div>
    </details>
    ${p.status === 'published' ? `
      <div class="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-5">
        ${[['impressions', 'Impresiones'], ['likes', 'Me gusta'], ['replies', 'Respuestas'], ['reposts', 'Reposts']].map(([k, l]) => `<label class="text-xs text-muted">${l}<input class="input mt-1 num" type="number" min="0" name="${k}" value="${p[k] ?? ''}"></label>`).join('')}
        <div class="flex items-end"><button type="button" class="btn-ghost w-full" data-act="metrics">Guardar datos</button></div>
      </div>
      <p class="mt-2 text-xs text-muted">${p.tweet_url ? `<a class="underline" href="${esc(p.tweet_url)}" target="_blank" rel="noopener">Ver el post en X</a> · ` : ''}Los datos los ves en X, en las estadísticas del post. Con ellos el plan aprende qué funciona.</p>` : ''}
    <div class="mt-3 flex flex-wrap gap-2">
      ${p.status === 'approved' ? `
        <a class="btn-primary" data-act="open" href="${esc(intent(parts[0] || ''))}" target="_blank" rel="noopener">${parts.length > 1 ? 'Abrir en X (parte 1)' : 'Abrir en X para publicar'}</a>
        ${parts.length > 1 ? parts.slice(1).map((_, i) => `<button type="button" class="btn-ghost" data-act="copy" data-part="${i + 1}">Copiar parte ${i + 2}</button>`).join('') : '<button type="button" class="btn-ghost" data-act="copy">Copiar texto</button>'}
        <button type="button" class="btn-ghost" data-act="published">Ya está publicado</button>
        <button type="button" class="btn-ghost" data-act="draft">Volver a borrador</button>` : ''}
      ${p.status === 'idea' || p.status === 'draft' ? `
        <button type="button" class="btn-primary" data-act="approve">Aprobar</button>
        <button type="button" class="btn-ghost" data-act="save">Guardar</button>
        ${d.stats.ai.enabled ? `<button type="button" class="btn-ghost" data-act="rewrite">${p.text ? 'Otra versión con IA' : 'Escribir con IA'}</button>` : ''}` : ''}
      ${p.status !== 'published' ? `<button type="button" class="btn-ghost text-critical" data-act="discard">Descartar</button>` : ''}
    </div>
    ${p.status === 'approved' && parts.length > 1 ? '<p class="mt-2 text-xs text-muted">Hilo: abre la parte 1 en X, toca «+» debajo del texto para añadir otra parte y pega la siguiente. Al final, «Publicar todo».</p>' : ''}
    ${p.status === 'approved' ? `<div class="mt-3 hidden gap-2 rounded-xl bg-soft p-3" data-pubbox>
      <label class="text-xs text-muted">Enlace del post publicado (opcional)<input class="input mt-1" name="tweet_url" placeholder="https://x.com/rallyboxpadel/status/…"></label>
      <div><button type="button" class="btn-primary" data-act="confirm-pub">Marcar como publicado</button></div></div>` : ''}
  </form>`;
}

function tabCalendar(el, d, params, rerender) {
  const focus = Number(params.post) || 0;
  const now = Date.now();
  const posts = d.posts;
  const due = posts.filter((p) => p.status === 'approved' && p.scheduled_at && new Date(p.scheduled_at) <= now);
  const upcoming = posts.filter((p) => p.status !== 'published' && !due.includes(p) && p.scheduled_at && new Date(p.scheduled_at) > now - 864e5);
  const undated = posts.filter((p) => p.status !== 'published' && !p.scheduled_at);
  const old = posts.filter((p) => p.status !== 'published' && p.status !== 'approved' && p.scheduled_at && new Date(p.scheduled_at) <= now - 864e5);
  const published = posts.filter((p) => p.status === 'published').sort((a, b) => new Date(b.published_at) - new Date(a.published_at));
  const byDay = {};
  upcoming.forEach((p) => { (byDay[dayLabel(p.scheduled_at)] ||= []).push(p); });

  el.innerHTML = `
    <div class="card mb-5 flex flex-wrap items-center gap-3 p-4">
      <button type="button" class="btn-primary" id="x-plan">Preparar los próximos 7 días</button>
      <button type="button" class="btn-ghost" id="x-new">Escribir un post</button>
      <p class="text-sm text-muted">Rellena solo los huecos vacíos (${d.settings.postsPerDay} al día: ${d.settings.slots.join(', ')}). Noticias y torneos quedan pendientes de que pegues la fuente.</p>
    </div>
    ${due.length ? `<h2 class="mb-3 font-display text-2xl font-extrabold uppercase">Para publicar ahora</h2><div class="mb-6 grid gap-4 lg:grid-cols-2">${due.map((p) => postCard(p, d, p.id === focus)).join('')}</div>` : ''}
    ${Object.keys(byDay).length ? Object.entries(byDay).map(([day, list]) => `
      <h2 class="mb-3 mt-6 font-display text-xl font-extrabold uppercase first-letter:uppercase">${esc(day)}</h2>
      <div class="grid gap-4 lg:grid-cols-2">${list.map((p) => postCard(p, d, p.id === focus)).join('')}</div>`).join('')
      : '<div class="card p-6 text-sm text-muted">No hay posts programados. Pulsa «Preparar los próximos 7 días».</div>'}
    ${undated.length ? `<h2 class="mb-3 mt-8 font-display text-xl font-extrabold uppercase">Sin fecha</h2><div class="grid gap-4 lg:grid-cols-2">${undated.map((p) => postCard(p, d, p.id === focus)).join('')}</div>` : ''}
    ${old.length ? `<details class="mt-8"><summary class="cursor-pointer font-semibold">Borradores de días pasados (${old.length})</summary><div class="mt-3 grid gap-4 lg:grid-cols-2">${old.map((p) => postCard(p, d, p.id === focus)).join('')}</div></details>` : ''}
    ${published.length ? `<details class="mt-8" ${published.some((p) => p.id === focus) ? 'open' : ''}><summary class="cursor-pointer font-semibold">Publicados en los últimos 60 días (${published.length}) · apunta sus datos</summary><div class="mt-3 grid gap-4 lg:grid-cols-2">${published.map((p) => postCard(p, d, p.id === focus)).join('')}</div></details>` : ''}`;

  if (focus) el.querySelector(`#post-${focus}`)?.scrollIntoView({ block: 'center' });
  el.querySelector('#x-plan').addEventListener('click', async (e) => {
    e.target.disabled = true; e.target.textContent = 'Preparando…';
    try {
      const r = await api.xPlan(7);
      toast(r.created ? `${r.created} posts preparados${r.fromAI ? ` (${r.fromAI} con IA)` : ''}${r.ideas ? `, ${r.ideas} por completar` : ''}${r.limit ? '. Cupo de IA de hoy agotado: el resto, del banco o por completar' : ''}.` : (r.message || 'Nada que preparar.'));
      rerender();
    } catch (err) { toast(err.message, true); e.target.disabled = false; e.target.textContent = 'Preparar los próximos 7 días'; }
  });
  el.querySelector('#x-new').addEventListener('click', async () => {
    try { const { post } = await api.xCreatePost({ category: 'consejos', text: '', status: 'idea' }); location.hash = `#/x?tab=calendario&post=${post.id}`; } catch (err) { toast(err.message, true); }
  });

  el.querySelectorAll('form[data-post]').forEach((form) => {
    const id = form.dataset.post;
    const ta = form.querySelector('textarea[name=text]');
    const lenEl = form.querySelector('[data-len]');
    const openA = form.querySelector('[data-act=open]');
    const fields = () => {
      const f = new FormData(form);
      return { text: f.get('text'), topic: f.get('topic'), source: f.get('source'), category: f.get('category'), format: f.get('format'), image: f.get('image'), scheduled_at: f.get('when') || null };
    };
    ta.addEventListener('input', () => {
      const l = lenLabel(ta.value);
      lenEl.textContent = l.text; lenEl.classList.toggle('text-critical', l.over); lenEl.classList.toggle('text-muted', !l.over);
      if (openA) openA.href = intent(partsOf(ta.value)[0] || '');
    });
    form.addEventListener('submit', (e) => e.preventDefault());
    const run = async (patch, msg) => {
      try { await api.xSavePost(id, patch); if (msg) toast(msg); rerender(); } catch (err) { toast(err.message, true); }
    };
    form.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', async (e) => {
      const act = b.dataset.act;
      if (act === 'open') { api.xSavePost(id, { text: ta.value }).catch(() => {}); return; } // deja seguir el enlace
      e.preventDefault();
      if (act === 'link') {
        const url = `${d.siteLink}/?ref=x-${id}`;
        if (!ta.value.includes(url)) { ta.value = `${ta.value.trim()}\n\n${url}`; ta.dispatchEvent(new Event('input')); }
        return;
      }
      if (act === 'copy') { try { const ps = partsOf(ta.value); await navigator.clipboard.writeText(b.dataset.part ? ps[+b.dataset.part] || '' : ta.value); toast(b.dataset.part ? `Parte ${+b.dataset.part + 1} copiada.` : 'Texto copiado.'); } catch { toast('No se ha podido copiar.', true); } return; }
      if (act === 'save') return run(fields(), 'Guardado.');
      if (act === 'approve') return run({ ...fields(), status: 'approved' }, 'Aprobado. Te avisaremos a la hora de publicar.');
      if (act === 'draft') return run({ status: 'draft' });
      if (act === 'discard') {
        // Doble toque para descartar (sin ventanas emergentes, que en el móvil molestan)
        if (b.dataset.sure) return run({ status: 'discarded' }, 'Descartado.');
        b.dataset.sure = '1'; b.textContent = '¿Seguro? Toca otra vez';
        setTimeout(() => { delete b.dataset.sure; b.textContent = 'Descartar'; }, 4000);
        return;
      }
      if (act === 'published') {
        const box = form.querySelector('[data-pubbox]');
        box.classList.remove('hidden'); box.classList.add('grid'); box.querySelector('input').focus();
        return;
      }
      if (act === 'confirm-pub') return run({ status: 'published', tweet_url: String(new FormData(form).get('tweet_url') || '').trim() }, 'Marcado como publicado.');
      if (act === 'metrics') {
        const f = new FormData(form);
        return run(Object.fromEntries(['impressions', 'likes', 'replies', 'reposts'].map((k) => [k, f.get(k)])), 'Datos guardados.');
      }
      if (act === 'rewrite') {
        b.disabled = true; b.textContent = 'Escribiendo…';
        try { await api.xSavePost(id, fields()); await api.xRewrite(id); toast('Nueva versión lista. Revísala antes de aprobar.'); rerender(); }
        catch (err) { toast(err.message, true); b.disabled = false; b.textContent = 'Escribir con IA'; }
      }
    }));
  });
}

// ---------------- Respuestas ----------------
function tabReplies(el, d, params, rerender) {
  const pending = d.replies.filter((r) => r.status === 'pending');
  const done = d.replies.filter((r) => r.status !== 'pending');
  el.innerHTML = `
    <form class="card mb-6 grid gap-3 p-5" id="x-mention">
      <h2 class="font-display text-xl font-extrabold uppercase">Nueva mención</h2>
      <p class="text-sm text-muted">Cuando alguien mencione a @rallyboxpadel o responda a un post vuestro, copia el enlace de su post y su texto. La IA propone una respuesta y X se abre con ella escrita. Solo se responde a quien os ha escrito primero.</p>
      <label class="text-xs text-muted">Enlace de la mención<input class="input mt-1" name="mention_url" required placeholder="https://x.com/usuario/status/123…"></label>
      <label class="text-xs text-muted">Texto de la mención<textarea class="input mt-1" name="mention_text" rows="3" required></textarea></label>
      <div><button class="btn-primary" type="submit">Preparar respuesta</button></div>
    </form>
    <h2 class="mb-3 font-display text-xl font-extrabold uppercase">Pendientes (${pending.length})</h2>
    ${pending.length ? `<div class="grid gap-4 lg:grid-cols-2">${pending.map(replyCard).join('')}</div>` : '<p class="card p-5 text-sm text-muted">No hay respuestas pendientes.</p>'}
    ${done.length ? `<details class="mt-6"><summary class="cursor-pointer font-semibold">Últimos 30 días (${done.length})</summary><ul class="mt-3 space-y-2 text-sm">${done.map((r) => `<li class="card p-3"><b>@${esc(r.author)}</b> · ${r.status === 'sent' ? 'Respondida' : 'Ignorada'}<br><span class="text-muted">${esc(r.mention_text.slice(0, 140))}</span>${r.status === 'sent' ? `<br>↳ ${esc(r.draft)}` : ''}</li>`).join('')}</ul></details>` : ''}`;

  el.querySelector('#x-mention').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button'); btn.disabled = true; btn.textContent = 'Preparando…';
    try { await api.xCreateReply(Object.fromEntries(new FormData(e.target))); toast('Respuesta preparada.'); rerender(); }
    catch (err) { toast(err.message, true); btn.disabled = false; btn.textContent = 'Preparar respuesta'; }
  });
  el.querySelectorAll('[data-reply]').forEach((card) => {
    const id = card.dataset.reply;
    const ta = card.querySelector('textarea');
    const a = card.querySelector('[data-act=open]');
    const tid = statusId(card.dataset.url);
    const sync = () => { a.href = intent(ta.value, tid); card.querySelector('[data-len]').textContent = `${xLen(ta.value)}/${MAX}`; };
    ta.addEventListener('input', sync); sync();
    card.querySelectorAll('[data-act]').forEach((b) => b.addEventListener('click', async (e) => {
      const act = b.dataset.act;
      if (act === 'open') { api.xSaveReply(id, { draft: ta.value }).catch(() => {}); return; }
      e.preventDefault();
      try {
        if (act === 'sent') await api.xSaveReply(id, { draft: ta.value, status: 'sent' });
        if (act === 'ignore') await api.xSaveReply(id, { status: 'ignored' });
        if (act === 'again') { b.disabled = true; b.textContent = 'Escribiendo…'; await api.xSaveReply(id, { regenerate: true }); }
        rerender();
      } catch (err) { toast(err.message, true); }
    }));
  });
}
const replyCard = (r) => `<div class="card p-4" data-reply="${r.id}" data-url="${esc(r.mention_url)}">
  <p class="mb-2 text-sm"><a class="font-semibold underline" href="${esc(r.mention_url)}" target="_blank" rel="noopener">@${esc(r.author || 'usuario')}</a>: ${esc(r.mention_text)}</p>
  <label class="sr-only" for="r-${r.id}">Respuesta</label>
  <textarea class="input min-h-20" id="r-${r.id}" placeholder="Escribe la respuesta">${esc(r.draft)}</textarea>
  <p class="mt-1 text-xs text-muted" data-len></p>
  <div class="mt-3 flex flex-wrap gap-2">
    <a class="btn-primary" data-act="open" href="#" target="_blank" rel="noopener">Responder en X</a>
    <button type="button" class="btn-ghost" data-act="sent">Ya está respondida</button>
    <button type="button" class="btn-ghost" data-act="again">Otra propuesta</button>
    <button type="button" class="btn-ghost" data-act="ignore">Ignorar</button>
  </div></div>`;

// ---------------- Cuentas ----------------
function tabAccounts(el, d, params, rerender) {
  const filter = ['suggested', 'followed', 'discarded'].includes(params.f) ? params.f : 'suggested';
  const list = d.accounts.filter((a) => a.status === filter);
  const today = d.stats.accounts.followedToday;
  el.innerHTML = `
    <section class="card mb-6 p-5">
      <h2 class="mb-1 font-display text-xl font-extrabold uppercase">1. Busca en X</h2>
      <p class="mb-3 text-sm text-muted">Búsquedas de personas ya preparadas. Se abren en X y miras tú: el programa no lee X por su cuenta.</p>
      <div class="flex flex-wrap gap-2">${d.searches.map((s) => `<a class="btn-ghost" href="${esc(s.url)}" target="_blank" rel="noopener">${esc(d.accountCategories[s.cat])}: ${esc(s.label)}</a>`).join('')}</div>
    </section>
    <form class="card mb-6 grid gap-3 p-5" id="x-accounts">
      <h2 class="font-display text-xl font-extrabold uppercase">2. Pega las que te interesen</h2>
      <p class="text-sm text-muted">Una por línea: <code>@usuario</code> o el enlace del perfil y, si quieres, su bio detrás. Se clasifican por categoría y se ordenan: primero las de la zona (Lleida y alrededores), clubs y torneos.</p>
      <textarea class="input" name="text" rows="4" placeholder="@usuario Club de pàdel a Balaguer"></textarea>
      <div><button class="btn-primary" type="submit">Añadir y clasificar</button></div>
    </form>
    <section class="card p-5">
      <div class="mb-3 flex flex-wrap items-center gap-2">
        <h2 class="mr-auto font-display text-xl font-extrabold uppercase">3. A quién seguir</h2>
        ${[['suggested', 'Recomendadas'], ['followed', 'Ya las sigo'], ['discarded', 'Descartadas']].map(([k, v]) => `<a class="${k === filter ? 'btn-primary' : 'btn-ghost'}" href="#/x?tab=cuentas&f=${k}">${v}</a>`).join('')}
      </div>
      <p class="mb-3 text-sm ${today >= 15 ? 'text-critical' : 'text-muted'}">Hoy has seguido ${int(today)}. Recomendado: como mucho 10-15 al día y siempre a mano. Seguir en masa puede hacer que X limite la cuenta.</p>
      ${list.length ? `<div class="overflow-x-auto"><table class="w-full text-left text-sm"><thead class="text-xs uppercase text-muted"><tr><th class="py-2 pr-3">Cuenta</th><th class="py-2 pr-3">Categoría</th><th class="py-2 pr-3">Por qué</th><th class="py-2">Acción</th></tr></thead><tbody>
        ${list.map((a) => `<tr class="border-t border-line align-top" data-acc="${a.id}">
          <td class="py-3 pr-3"><a class="font-semibold underline" href="${esc(a.url)}" target="_blank" rel="noopener">@${esc(a.handle)}</a>${a.local ? ' ' + badge('Zona', 'bg-lime text-black') : ''}<br><span class="text-xs text-muted">${esc(a.bio)}</span></td>
          <td class="py-3 pr-3"><select class="input w-auto" data-cat>${Object.entries(d.accountCategories).map(([k, v]) => `<option value="${k}"${k === a.category ? ' selected' : ''}>${esc(v)}</option>`).join('')}</select></td>
          <td class="py-3 pr-3 text-muted">${esc(a.reason) || '—'}</td>
          <td class="py-3"><div class="flex flex-wrap gap-2">
            ${a.status !== 'followed' ? `<a class="btn-ghost" href="${esc(a.url)}" target="_blank" rel="noopener">Abrir perfil</a><button type="button" class="btn-primary" data-st="followed">Ya la sigo</button>` : ''}
            ${a.status !== 'discarded' ? `<button type="button" class="btn-ghost" data-st="discarded">Descartar</button>` : `<button type="button" class="btn-ghost" data-st="suggested">Recuperar</button>`}
          </div></td></tr>`).join('')}</tbody></table></div>` : '<p class="text-sm text-muted">No hay cuentas en esta lista.</p>'}
    </section>`;
  el.querySelector('#x-accounts').addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button'); btn.disabled = true;
    try {
      const r = await api.xAddAccounts(new FormData(e.target).get('text'));
      toast(`${r.added} cuentas añadidas${r.skipped ? `, ${r.skipped} ya estaban` : ''}${r.invalid ? `, ${r.invalid} líneas no válidas` : ''}.`); rerender();
    } catch (err) { toast(err.message, true); btn.disabled = false; }
  });
  el.querySelectorAll('[data-acc]').forEach((row) => {
    const id = row.dataset.acc;
    row.querySelector('[data-cat]').addEventListener('change', async (e) => { try { await api.xSaveAccount(id, { category: e.target.value }); toast('Categoría guardada.'); } catch (err) { toast(err.message, true); } });
    row.querySelectorAll('[data-st]').forEach((b) => b.addEventListener('click', async () => { try { await api.xSaveAccount(id, { status: b.dataset.st }); rerender(); } catch (err) { toast(err.message, true); } }));
  });
}

// ---------------- Resultados ----------------
function tabResults(el, d, params, rerender) {
  const st = d.stats;
  const last = st.followers[st.followers.length - 1];
  const tile = (label, value, note = '') => `<div class="rounded-xl bg-soft p-3"><dt class="text-xs text-muted">${esc(label)}</dt><dd class="num font-display text-2xl font-extrabold">${value}</dd>${note ? `<p class="text-xs text-muted">${note}</p>` : ''}</div>`;
  const perfRows = (rows, labelFn) => rows.length ? `<table class="w-full text-left text-sm"><thead class="text-xs uppercase text-muted"><tr><th class="py-2 pr-3"></th><th class="py-2 pr-3">Posts medidos</th><th class="py-2 pr-3">Interacciones medias</th><th class="py-2">Tasa</th></tr></thead><tbody>
    ${rows.map((r) => `<tr class="border-t border-line"><td class="py-2 pr-3 font-semibold">${esc(labelFn(r.key))}</td><td class="py-2 pr-3 num">${int(r.n)}</td><td class="py-2 pr-3 num">${r.avg.toFixed(1)}</td><td class="py-2 num">${r.rate != null ? pct(r.rate) : '—'}</td></tr>`).join('')}</tbody></table>`
    : '<p class="text-sm text-muted">Aún no hay datos: apunta me gusta, respuestas e impresiones de los posts publicados (Calendario → Publicados).</p>';
  const perf = st.performance;
  const best = perf.byCategory.filter((c) => c.n >= 3);
  const bestHour = perf.byHour.filter((h) => h.n >= 3)[0];
  const totalW = Object.values(st.weights).reduce((a, b) => a + b, 0) || 1;
  el.innerHTML = `
    <dl class="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
      ${tile('Publicados (30 días)', int(st.counts.published30))}
      ${tile('Por revisar', int(st.counts.toReview))}
      ${tile('Respuestas pendientes', int(st.replies.pending), `${int(st.replies.sent30)} respondidas en 30 días`)}
      ${tile('Seguidores', last ? int(last.followers) : '—', last ? `apuntado el ${esc(last.day)}` : 'apúntalos abajo')}
      ${tile('Visitas a la web desde X', int(st.web.visits), '90 días, enlaces ?ref=x')}
      ${tile('Suscripciones desde X', int(st.web.subscriptions), `${int(st.web.begin_checkout)} van a pagar`)}
    </dl>
    <section class="card mb-6 p-5">
      <div class="mb-3 flex flex-wrap items-end gap-3">
        <h2 class="mr-auto font-display text-xl font-extrabold uppercase">Seguidores</h2>
        <form id="x-followers" class="flex items-end gap-2"><label class="text-xs text-muted">Seguidores hoy<input class="input mt-1 w-32 num" type="number" min="0" name="followers" required></label><button class="btn-primary" type="submit">Apuntar</button></form>
      </div>
      <div id="x-fchart">${st.followers.length < 2 ? '<p class="text-sm text-muted">Apunta los seguidores una vez por semana (los ves en tu perfil de X) y aquí verás la evolución.</p>' : ''}</div>
    </section>
    <div class="mb-6 grid gap-6 lg:grid-cols-2">
      <section class="card p-5"><h2 class="mb-3 font-display text-xl font-extrabold uppercase">Qué funciona: categorías</h2>${perfRows(perf.byCategory, (k) => d.categories[k]?.label || k)}</section>
      <section class="card p-5"><h2 class="mb-3 font-display text-xl font-extrabold uppercase">Qué funciona: horas</h2>${perfRows(perf.byHour, (k) => k)}</section>
    </div>
    <section class="card mb-6 p-5">
      <h2 class="mb-1 font-display text-xl font-extrabold uppercase">Cómo se reparte la próxima semana</h2>
      <p class="mb-3 text-sm text-muted">${best.length >= 3 ? 'Ajustado con tus resultados: más de lo que funciona, sin dejar de probar las demás.' : 'Con 3 o más posts medidos en al menos 3 categorías, el reparto se ajusta solo según lo que funcione.'}
        ${bestHour ? ` La hora con mejores resultados es las <b>${esc(bestHour.key)}</b>: si no está entre tus horas, cámbiala en Ajustes.` : ''}</p>
      <div class="flex flex-wrap gap-2">${Object.entries(st.weights).filter(([, w]) => w > 0).sort((a, b) => b[1] - a[1]).map(([k, w]) => badge(`${d.categories[k]?.label || k} ${Math.round((w / totalW) * 100)} %`, 'bg-soft text-ink')).join('')}</div>
    </section>
    <section class="card p-5">
      <h2 class="mb-1 font-display text-xl font-extrabold uppercase">Actividad del agente</h2>
      <p class="mb-3 text-xs text-muted">IA gratuita usada hoy por el agente: ${int(st.ai.neuronsToday)} neuronas (siempre quedan 4.000 del cupo diario para el chat de la web).</p>
      ${st.activity.length ? `<ul class="space-y-1 text-sm">${st.activity.map((a) => `<li><span class="num text-muted">${esc(new Date(a.at).toLocaleString('es-ES', { timeZone: 'Europe/Madrid', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }))}</span> · ${esc(a.action.replace(/_/g, ' '))} ${esc(a.detail)}</li>`).join('')}</ul>` : '<p class="text-sm text-muted">Sin actividad todavía.</p>'}
    </section>`;
  if (st.followers.length >= 2) {
    barChart(el.querySelector('#x-fchart'), {
      title: 'Seguidores apuntados', categories: st.followers.map((f) => f.day), labels: st.followers.map((f) => f.day.slice(5).split('-').reverse().join('/')),
      series: [{ label: 'Seguidores', fill: 'fill-ink', swatch: 'bg-ink', values: st.followers.map((f) => f.followers) }], format: int, integer: true,
    });
  }
  el.querySelector('#x-followers').addEventListener('submit', async (e) => {
    e.preventDefault();
    try { await api.xFollowers(new FormData(e.target).get('followers')); toast('Seguidores apuntados.'); rerender(); } catch (err) { toast(err.message, true); }
  });
}

// ---------------- Ajustes ----------------
function tabSettings(el, d, params, rerender) {
  const s = d.settings;
  el.innerHTML = `
    <form class="card mb-6 grid gap-4 p-5" id="x-settings">
      <h2 class="font-display text-xl font-extrabold uppercase">Ajustes</h2>
      <label class="flex items-start gap-3 text-sm"><input type="checkbox" name="enabled" class="mt-1 size-4" ${s.enabled ? 'checked' : ''}>
        <span><b>Avisos para publicar.</b> A la hora de cada post aprobado te llega un aviso al móvil (activa también «Activar avisos de pedidos» en el menú, en cada móvil). Apagado = no se avisa de nada.</span></label>
      <label class="flex items-start gap-3 text-sm"><input type="checkbox" name="autoPlan" class="mt-1 size-4" ${s.autoPlan ? 'checked' : ''}>
        <span><b>Preparar la semana solo.</b> Cada domingo a partir de las 18:00 se preparan los borradores de la semana siguiente y te avisa para revisarlos. Nunca se aprueban solos.</span></label>
      <div class="grid gap-3 sm:grid-cols-4">
        <label class="text-xs text-muted">Posts al día<select class="input mt-1" name="postsPerDay">${[1, 2, 3].map((n) => `<option${n === s.postsPerDay ? ' selected' : ''}>${n}</option>`).join('')}</select></label>
        ${s.slots.map((t, i) => `<label class="text-xs text-muted">Hora ${i + 1}<input class="input mt-1" type="time" name="slot" value="${esc(t)}"></label>`).join('')}
      </div>
      <fieldset><legend class="mb-2 text-sm font-semibold">Peso de cada categoría (cuántos posts de cada tipo)</legend>
        <div class="grid grid-cols-2 gap-3 sm:grid-cols-4">${Object.entries(d.categories).map(([k, c]) => `<label class="text-xs text-muted">${esc(c.label)}<input class="input mt-1 num" type="number" min="0" max="100" name="w-${k}" value="${s.weights[k] ?? 0}"></label>`).join('')}</div></fieldset>
      <label class="text-xs text-muted">Voz de la marca (cómo escribe la IA)<textarea class="input mt-1" name="voice" rows="3" maxlength="600">${esc(s.voice)}</textarea></label>
      <div><button class="btn-primary" type="submit">Guardar ajustes</button></div>
    </form>
    <form class="card grid gap-3 p-5" id="x-import">
      <h2 class="font-display text-xl font-extrabold uppercase">Importar posts</h2>
      <p class="text-sm text-muted">Para posts escritos fuera (por ejemplo, por una tarea semanal de Claude con noticias y torneos reales). Formato: <code>[{"category":"noticias","format":"post","topic":"…","text":"…","source":"enlace","image":"idea de foto"}]</code>; un hilo lleva <code>"partes":["…","…"]</code> en vez de <code>text</code>. Con <code>"when":"2027-01-12 09:00"</code> va a esa hora; sin él, ocupa el siguiente hueco libre del calendario. Entran como borradores.</p>
      <textarea class="input font-mono text-xs" name="text" rows="5"></textarea>
      <div><button class="btn-ghost" type="submit">Importar</button></div>
    </form>`;
  const form = el.querySelector('#x-settings');
  form.querySelector('[name=postsPerDay]').addEventListener('change', () => toast('Guarda y se ajustarán las horas.'));
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const f = new FormData(form);
    const body = {
      enabled: f.get('enabled') === 'on', autoPlan: f.get('autoPlan') === 'on', postsPerDay: Number(f.get('postsPerDay')),
      slots: f.getAll('slot'), voice: f.get('voice'),
      weights: Object.fromEntries(Object.keys(d.categories).map((k) => [k, Number(f.get(`w-${k}`))])),
    };
    try { await api.xSettings(body); toast('Ajustes guardados.'); rerender(); } catch (err) { toast(err.message, true); }
  });
  el.querySelector('#x-import').addEventListener('submit', async (e) => {
    e.preventDefault();
    try { const r = await api.xImport(new FormData(e.target).get('text')); toast(`${r.imported} posts importados como borradores${r.skipped ? ` (${r.skipped} no válidos)` : ''}.`); location.hash = '#/x?tab=calendario'; } catch (err) { toast(err.message, true); }
  });
}
