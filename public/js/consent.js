/* RALLYBOX · aviso de cookies y píxel de Meta.
   - El píxel de Meta (publicidad) SOLO se carga si el visitante pulsa «Aceptar» o lo activa en «Configurar».
   - «Rechazar» es igual de fácil que «Aceptar» y no carga nada de Meta.
   - La elección se guarda en este navegador (localStorage "rb_consent") y se vuelve a preguntar a los 13 meses.
   - Cualquier enlace con data-cookies vuelve a abrir el panel para cambiar la elección.
   - Sin ID de píxel en CONFIG.metaPixel no se muestra el aviso: la web sigue sin cookies opcionales. */
(function () {
  var KEY = 'rb_consent', VER = 1, MAX_AGE = 396 * 864e5; // 13 meses
  var ca = (document.documentElement.lang || '').indexOf('ca') === 0;
  var cfg = window.CONFIG || {};
  var pixelId = String(cfg.metaPixel || '').replace(/\D/g, '');

  function read() {
    try {
      var v = JSON.parse(localStorage.getItem(KEY) || 'null');
      if (!v || v.v !== VER || !v.t || Date.now() - v.t > MAX_AGE) return null;
      return v;
    } catch (e) { return null; }
  }
  function save(ads) {
    try { localStorage.setItem(KEY, JSON.stringify({ v: VER, ads: !!ads, t: Date.now() })); } catch (e) {}
    if (!ads) {
      try { localStorage.removeItem('rb_last_checkout'); } catch (e) {}
      // Si ya estaba cargado, se recarga la página para que deje de funcionar en esta visita.
      if (window.fbq) { location.reload(); return; }
    } else loadPixel();
  }

  /* ---------- Píxel de Meta (solo con consentimiento) ---------- */
  var loaded = false;
  function loadPixel() {
    if (loaded || !pixelId) return;
    loaded = true;
    /* Código base oficial del píxel de Meta, sin <noscript> (sin JavaScript no hay consentimiento posible). */
    !function (f, b, e, v, n, t, s) {
      if (f.fbq) return; n = f.fbq = function () { n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments); };
      if (!f._fbq) f._fbq = n; n.push = n; n.loaded = !0; n.version = '2.0'; n.queue = [];
      t = b.createElement(e); t.async = !0; t.src = v; s = b.getElementsByTagName(e)[0]; s.parentNode.insertBefore(t, s);
    }(window, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
    window.fbq('init', pixelId);
    window.fbq('track', 'PageView');
    checkPurchase();
    addEventListener('hashchange', checkPurchase);
  }
  function allowed() { var c = read(); return !!(c && c.ads && pixelId); }

  /* Eventos de la web → eventos estándar de Meta. Los llama RB.track (js/site.js). Nunca se envían datos personales. */
  var PRICES = {};
  (window.PLANS || []).forEach(function (p) { PRICES[p.id] = p.price; });
  function ads(name, data) {
    if (!allowed() || !window.fbq) return;
    data = data || {};
    if (name === 'begin_checkout') {
      var value = PRICES[data.pack];
      var ev = { content_ids: [data.pack], content_type: 'product', currency: 'EUR' };
      if (value) ev.value = value;
      window.fbq('track', 'InitiateCheckout', ev);
      // Para atribuir la compra cuando Stripe devuelve al visitante a #/gracias (en otra pestaña).
      try { localStorage.setItem('rb_last_checkout', JSON.stringify({ pack: data.pack, value: value || 0, t: Date.now() })); } catch (e) {}
    } else if (name === 'view_packs') {
      window.fbq('track', 'ViewContent', { content_type: 'product', content_ids: ['start', 'player', 'pro'] });
    }
  }
  function checkPurchase() {
    if (location.hash !== '#/gracias' || !window.fbq) return;
    var last = null;
    try { last = JSON.parse(localStorage.getItem('rb_last_checkout') || 'null'); localStorage.removeItem('rb_last_checkout'); } catch (e) {}
    if (!last || Date.now() - last.t > 2 * 3600e3) return; // solo si viene de un pago iniciado hace menos de 2 h
    var ev = { currency: 'EUR', content_type: 'product', content_ids: [last.pack] };
    if (last.value) ev.value = last.value;
    window.fbq('track', 'Purchase', ev);
  }

  /* ---------- Aviso y panel ---------- */
  var T = ca ? {
    title: 'Galetes', body: 'Fem servir galetes tècniques necessàries perquè el web funcioni. Amb el teu permís, també farem servir el píxel de Meta per mesurar i millorar els nostres anuncis a Facebook i Instagram. ',
    more: 'Més informació', acc: 'Acceptar', rej: 'Rebutjar', cfg: 'Configurar', save: 'Desar', close: 'Tancar',
    tech: 'Tècniques (sempre actives)', techD: 'Necessàries perquè el web i el pagament funcionin.',
    ads: 'Publicitat (píxel de Meta)', adsD: 'Permet a Meta saber si arribes des d\'un anunci i si et subscrius, per mesurar-ne els resultats i mostrar-los a persones semblants.',
    policy: '/#/galetes'
  } : {
    title: 'Cookies', body: 'Usamos cookies técnicas necesarias para que la web funcione. Con tu permiso, también usaremos el píxel de Meta para medir y mejorar nuestros anuncios en Facebook e Instagram. ',
    more: 'Más información', acc: 'Aceptar', rej: 'Rechazar', cfg: 'Configurar', save: 'Guardar', close: 'Cerrar',
    tech: 'Técnicas (siempre activas)', techD: 'Necesarias para que la web y el pago funcionen.',
    ads: 'Publicidad (píxel de Meta)', adsD: 'Permite a Meta saber si llegas desde un anuncio y si te suscribes, para medir sus resultados y mostrarlos a personas parecidas.',
    policy: '/#/cookies'
  };

  var box = null;
  function el(tag, cls, html) { var e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; }
  function close() { if (box) { box.remove(); box = null; } }
  function show(panel) {
    close();
    var cur = read();
    box = el('div', 'ck' + (panel ? ' ck-p' : ''));
    box.setAttribute('role', 'dialog');
    box.setAttribute('aria-labelledby', 'ck-t');
    box.setAttribute('aria-live', 'polite');
    var h = '<p class="ck-t" id="ck-t">' + T.title + '</p><p class="ck-b">' + T.body + '<a href="' + T.policy + '">' + T.more + '</a></p>';
    if (panel) {
      h += '<div class="ck-o"><label class="ck-r"><input type="checkbox" checked disabled><span><b>' + T.tech + '</b><small>' + T.techD + '</small></span></label>' +
        '<label class="ck-r"><input type="checkbox" id="ck-ads"' + (cur && cur.ads ? ' checked' : '') + '><span><b>' + T.ads + '</b><small>' + T.adsD + '</small></span></label></div>' +
        '<div class="ck-a"><button type="button" class="ck-btn" data-ck="rej">' + T.rej + '</button><button type="button" class="ck-btn" data-ck="save">' + T.save + '</button><button type="button" class="ck-btn" data-ck="acc">' + T.acc + '</button></div>';
    } else {
      h += '<div class="ck-a"><button type="button" class="ck-btn" data-ck="rej">' + T.rej + '</button><button type="button" class="ck-btn" data-ck="cfg">' + T.cfg + '</button><button type="button" class="ck-btn" data-ck="acc">' + T.acc + '</button></div>';
    }
    box.innerHTML = h;
    box.addEventListener('click', function (e) {
      var b = e.target.closest('[data-ck]'); if (!b) return;
      var a = b.getAttribute('data-ck');
      if (a === 'cfg') return show(true);
      if (a === 'acc') { close(); save(true); }
      else if (a === 'rej') { close(); save(false); }
      else if (a === 'save') { var c = box.querySelector('#ck-ads'); var on = !!(c && c.checked); close(); save(on); }
    });
    document.body.appendChild(box);
    var first = box.querySelector(panel ? '#ck-ads' : '[data-ck="acc"]');
    if (panel && first) first.focus();
  }

  document.addEventListener('click', function (e) {
    var a = e.target.closest('[data-cookies]');
    if (!a || !pixelId) return; // sin píxel, el enlace lleva a la política de cookies
    e.preventDefault();
    show(true);
  });

  window.RBconsent = { ads: ads, open: function () { if (pixelId) show(true); } };

  if (!pixelId) return;
  var c = read();
  if (c) { if (c.ads) loadPixel(); }
  else if (!navigator.webdriver) {
    if (document.body) show(false); else document.addEventListener('DOMContentLoaded', function () { show(false); });
  }
})();
