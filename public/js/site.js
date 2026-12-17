/* RALLYBOX · comportamiento común de la portada y de /clubes:
   menú, cabecera, revelado al hacer scroll, acordeón, WhatsApp, recomendador, compartir y medición.
   Sin librerías: IntersectionObserver y CSS. Con «reducir movimiento» no se anima nada. */
(function () {
  var html = document.documentElement;
  var reduce = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return [].slice.call((r || document).querySelectorAll(s)); };
  var ref = (new URLSearchParams(location.search).get('ref') || '').toLowerCase().replace(/[^a-z0-9_-]/g, '').slice(0, 60);

  /* ---------- Medición ----------
     1) window.dataLayer: listo para Google Tag Manager / GA4 si se instala en el futuro (hoy no hay ninguno).
     2) /api/event: recuento ANÓNIMO por día y origen en nuestra base de datos (sin cookies ni identificadores).
     3) Píxel de Meta, solo con consentimiento del visitante (js/consent.js). */
  window.dataLayer = window.dataLayer || [];
  function track(name, data) {
    data = data || {};
    var r = data.ref || ref;
    try { window.dataLayer.push(Object.assign({ event: name, rb_ref: r || undefined }, data)); } catch (e) {}
    // Píxel de Meta: solo actúa si el visitante lo ha aceptado en el aviso de cookies (js/consent.js).
    try { window.RBconsent && window.RBconsent.ads(name, data); } catch (e) {}
    if (navigator.webdriver || !window.fetch) return;
    fetch('/api/event', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: name, ref: r, pack: data.pack, freq: data.freq, delivery: data.delivery, times: data.times, audience: data.audience }), keepalive: true, credentials: 'same-origin' }).catch(function () {});
  }

  /* ---------- Menú (móvil) y cabecera ---------- */
  var hdr = $('#hdr'), bg = $('#bg'), lk = $('#lk');
  function closeMenu() { if (!hdr) return; hdr.classList.remove('open'); if (bg) { bg.setAttribute('aria-expanded', 'false'); bg.setAttribute('aria-label', 'Abrir menú'); } document.body.style.overflow = ''; }
  if (bg) bg.addEventListener('click', function () {
    var o = hdr.classList.toggle('open');
    bg.setAttribute('aria-expanded', o); bg.setAttribute('aria-label', o ? 'Cerrar menú' : 'Abrir menú');
    document.body.style.overflow = o ? 'hidden' : '';
  });
  if (lk) lk.addEventListener('click', function (e) { if (e.target.closest('a')) closeMenu(); });
  document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && hdr && hdr.classList.contains('open')) { closeMenu(); bg.focus(); } });
  matchMedia('(min-width:1061px)').addEventListener('change', function (m) { if (m.matches) closeMenu(); });
  var solid = false;
  function onScroll() { var s = scrollY > 24; if (s !== solid) { solid = s; hdr && hdr.classList.toggle('solid', s); } }
  addEventListener('scroll', onScroll, { passive: true }); onScroll();

  window.RB = { track: track, closeMenu: closeMenu, ref: ref };

  /* ---------- Entrada del hero y revelado al hacer scroll ---------- */
  /* Vídeos que se reproducen solos (portada y /clubes): una vez, sin sonido, y se quedan en el último fotograma.
     Si el móvil bloquea la reproducción automática (p. ej. iPhone con ahorro de batería), se cambian por la misma
     animación en formato imagen (data-fb), que el navegador no puede bloquear: sin tocar nada. */
  function autoVideo(hv, fb) {
    hv.muted = true; hv.defaultMuted = true; hv.playsInline = true;
    hv.setAttribute('muted', ''); hv.setAttribute('playsinline', ''); hv.setAttribute('webkit-playsinline', '');
    var swapped = false;
    var toImage = function () {
      if (swapped || !hv.parentNode || !hv.paused) return;
      swapped = true;
      var im = new Image(); im.alt = hv.getAttribute('aria-label') || ''; im.decoding = 'async'; im.className = 'hx-anim';
      im.onload = function () { hv.parentNode && hv.parentNode.replaceChild(im, hv); };
      im.src = fb;
    };
    var kick = function () {
      if (!hv.paused || hv.ended) return;
      var p = hv.play();
      if (p && p.catch) p.catch(toImage);
      setTimeout(function () { if (hv.paused && !hv.ended) toImage(); }, 1500);
    };
    if (hv.readyState >= 2) kick(); else hv.addEventListener('canplay', kick, { once: true });
    setTimeout(function () { if (hv.readyState < 2) toImage(); }, 3000);
  }
  var hv = $('#hvid');
  if (hv) autoVideo(hv, '/media/hero-m.webp');
  $$('video.auto-vid').forEach(function (v) { autoVideo(v, v.getAttribute('data-fb')); });
  var hg = $('#hg');
  if (hg) requestAnimationFrame(function () { requestAnimationFrame(function () { hg.classList.add('ready'); }); });
  var targets = $$('.rv, .steps, .phases');
  if (reduce || !('IntersectionObserver' in window)) targets.forEach(function (t) { t.classList.add('in'); });
  else {
    var io = new IntersectionObserver(function (en) {
      en.forEach(function (x) { if (x.isIntersecting) { x.target.classList.add('in'); io.unobserve(x.target); } });
    }, { rootMargin: '0px 0px -12% 0px', threshold: 0.12 });
    targets.forEach(function (t) { io.observe(t); });
  }

  /* ---------- Packs vistos (una vez por visita) ---------- */
  var packs = $('#planes');
  if (packs && 'IntersectionObserver' in window) {
    var seen = new IntersectionObserver(function (en) { if (en[0].isIntersecting) { track('view_packs'); seen.disconnect(); } }, { threshold: 0.35 });
    seen.observe(packs);
  }
  // Visitas a las páginas de captación: si el enlace no lleva ?ref=, se anota de qué web llega (Google, Instagram…), sin cookies.
  function fromReferrer() {
    try {
      var h = new URL(document.referrer).hostname;
      if (!h || h === location.hostname) return '';
      if (/google\./.test(h)) return 'google';
      if (/bing\.|duckduckgo|yahoo/.test(h)) return 'buscador';
      if (/instagram/.test(h)) return 'instagram';
      if (/facebook|fb\.|messenger/.test(h)) return 'facebook';
      if (/linkedin|lnkd\.in/.test(h)) return 'linkedin';
      if (/tiktok/.test(h)) return 'tiktok';
      if (/whatsapp|wa\.me/.test(h)) return 'whatsapp';
      if (/t\.co$|twitter|x\.com/.test(h)) return 'x';
      if (/chatgpt|openai|perplexity|claude\.ai|copilot|gemini/.test(h)) return 'ia';
      return '';
    } catch (e) { return ''; }
  }
  if (location.pathname === '/clubes' || location.pathname === '/clubes.html') track('clubs_page_view', { ref: ref || fromReferrer() });
  if (/^\/rallybox-en-mi-club(\.html)?$/.test(location.pathname)) track('players_page_view', { ref: ref || fromReferrer() });

  /* ---------- Acordeón: <details> con apertura animada (accesible por teclado de serie) ---------- */
  $$('.acc details').forEach(function (d) {
    var s = $('summary', d), a = $('.ans', d), anim = null;
    s.addEventListener('click', function (e) {
      if (reduce || !a.animate) return;
      e.preventDefault();
      if (anim) anim.cancel();
      if (d.open) {
        anim = a.animate([{ height: a.offsetHeight + 'px', opacity: 1 }, { height: '0px', opacity: 0 }], { duration: 320, easing: 'cubic-bezier(.22,.61,.36,1)' });
        anim.onfinish = function () { d.open = false; anim = null; };
      } else {
        d.open = true;
        anim = a.animate([{ height: '0px', opacity: 0 }, { height: a.offsetHeight + 'px', opacity: 1 }], { duration: 380, easing: 'cubic-bezier(.16,1,.3,1)' });
        anim.onfinish = function () { anim = null; };
      }
    });
  });

  /* ---------- WhatsApp: número de js/config.js y mensaje según el público (cliente o club) ---------- */
  var cfg = window.CONFIG || {}, num = cfg.whatsapp, texts = cfg.waText || {};
  $$('[data-wa]').forEach(function (a) {
    if (!num) { a.hidden = true; return; }
    var t = texts[a.dataset.wa] || '';
    a.href = 'https://wa.me/' + num + (t ? '?text=' + encodeURIComponent(t) : '');
    a.addEventListener('click', function () { track('whatsapp_click', { audience: a.dataset.wa }); });
  });
  var wa = $('#wa');
  if (wa && num) {
    var showWa = function () { wa.classList.toggle('show', scrollY > innerHeight * 0.6); };
    addEventListener('scroll', showWa, { passive: true }); showWa();
    // El asistente de la web (chat.js) ocupa la misma esquina: cuando su panel está abierto, se oculta WhatsApp.
    new MutationObserver(function () { var p = $('.pdc-panel'); html.classList.toggle('chat-open', !!(p && p.classList.contains('open'))); })
      .observe(document.body, { subtree: true, attributes: true, attributeFilter: ['class'] });
  }

  /* ---------- Recomendador: orientativo, según las veces que juegas a la semana ---------- */
  var rq = $('#rq'), res = $('#rres');
  var REC = { 1: 'start', 2: 'player', 3: 'player', 4: 'pro' };
  var WHY = {
    start: 'Para un partido a la semana, START te mantiene con pelotas nuevas y grip fresco sin acumular material.',
    player: 'Si juegas 2 o 3 veces por semana, PLAYER es el equilibrio entre cantidad y precio. Es nuestra opción recomendada.',
    pro: 'Si juegas 4 veces o más, PRO te da más botes de pelotas para no quedarte corto entre caja y caja.',
  };
  if (rq && res) rq.addEventListener('change', function (e) {
    var shop = window.RBShop; if (!shop) return;
    var n = +e.target.value, id = REC[n], p = shop.plans.filter(function (x) { return x.id === id; })[0];
    if (!p) return;
    if (res.dataset.pack === id) { track('recommender_result', { pack: id, times: n }); return; }
    var stale = res.querySelectorAll('.in.out');
    for (var k = 0; k < stale.length; k++) stale[k].remove();
    var prev = res.querySelector('.in');
    if (prev) { prev.setAttribute('aria-hidden', 'true'); prev.style.top = prev.offsetTop + 'px'; prev.style.left = prev.offsetLeft + 'px'; prev.style.width = prev.offsetWidth + 'px'; prev.classList.add('out'); setTimeout(function () { prev.remove(); }, 170); }
    else res.innerHTML = '';
    res.dataset.pack = id; res.classList.add('on');
    res.insertAdjacentHTML('beforeend', '<div class="in go"><p class="lab">Te recomendamos</p><h3>' + (p.short || p.name) + '</h3><p>' + WHY[id] + '</p>' +
      '<div class="rk" role="img" aria-label="' + shop.botes(p.cans) + ' de pelotas y ' + p.grips + ' overgrips">' + shop.kit(p) + '</div>' +
      '<p class="rp"><strong>' + shop.eur(p.price) + '</strong><span>por caja · IVA incluido</span></p>' +
      '<button class="btn" type="button" data-rec="' + id + '">Quiero ' + (p.short || p.name).toUpperCase() + '<span class="bi"><svg><use href="#i-arrow"/></svg></span></button>' +
      '<p class="fine">Recomendación orientativa: cada jugador gasta las pelotas a un ritmo distinto. Puedes cambiar de pack o de frecuencia cuando quieras.</p></div>');
    track('recommender_result', { pack: id, times: n });
  });
  if (res) res.addEventListener('click', function (e) { var b = e.target.closest('[data-rec]'); if (b && window.RBShop) window.RBShop.select(b.dataset.rec); });

  /* ---------- Compartir RALLYBOX (sin recompensas hasta que se definan) ---------- */
  var shr = $('#shr'), shm = $('#shm');
  if (shr) shr.addEventListener('click', function () {
    var data = { title: 'RALLYBOX', text: 'Pelotas y grips de pádel por suscripción, cada 1, 2 o 3 meses. Mira:', url: location.origin + '/?ref=compartir' };
    track('share_click');
    if (navigator.share) { navigator.share(data).catch(function () {}); return; }
    var done = function () { shm.textContent = 'Enlace copiado. ¡Pásaselo a tu pareja de pádel!'; };
    if (navigator.clipboard) navigator.clipboard.writeText(data.url).then(done, function () { location.href = 'https://wa.me/?text=' + encodeURIComponent(data.text + ' ' + data.url); });
    else location.href = 'https://wa.me/?text=' + encodeURIComponent(data.text + ' ' + data.url);
  });
})();
