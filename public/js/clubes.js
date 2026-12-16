/* RALLYBOX · /clubes: calculadora de ventas y formulario de colaboración.
   - Calculadora: usa los precios de js/config.js (PLANS, que salen de config/pricing.json). Solo muestra VENTAS con IVA;
     el beneficio del club se explica en la reunión (no se publica ningún margen).
   - Formulario: envía a /api/club-leads (se guarda en la base de datos y avisa al móvil del panel). Solo muestra «Recibido»
     si el servidor confirma que lo ha guardado. Antispam: campo trampa invisible + tiempo mínimo de relleno. */
(function () {
  var RB = window.RB || { track: function () {} };

  /* ---------- Calculadora ---------- */
  var calc = document.getElementById('calc');
  if (calc && window.PLANS) {
    var price = {}; window.PLANS.forEach(function (p) { price[p.id] = p.price; });
    var eur = function (n) { return n.toLocaleString('es-ES', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ' €'; };
    var inputs = [].slice.call(calc.querySelectorAll('input[data-pack]'));
    var sales = document.getElementById('c-sales'), boxes = document.getElementById('c-boxes'), used = false;
    var val = function (i) { var n = Math.floor(+i.value); return isFinite(n) && n > 0 ? Math.min(n, 500) : 0; };
    var update = function () {
      var total = 0, n = 0;
      inputs.forEach(function (i) { var k = val(i); n += k; total += k * (price[i.dataset.pack] || 0); });
      sales.textContent = eur(total);
      boxes.textContent = n === 1 ? '1 caja' : n + ' cajas';
    };
    var touched = function () { if (!used) { used = true; RB.track('club_calc_use'); } };
    calc.addEventListener('input', function () { update(); touched(); });
    calc.addEventListener('change', function (e) { if (e.target.dataset.pack) e.target.value = val(e.target); update(); });
    calc.addEventListener('click', function (e) {
      var b = e.target.closest('[data-step]'); if (!b) return;
      var i = document.getElementById(b.dataset.for);
      i.value = Math.max(0, Math.min(500, val(i) + +b.dataset.step)); update(); touched();
    });
    update();
  }

  /* ---------- Formulario ---------- */
  var f = document.getElementById('cf'); if (!f) return;
  var t0 = Date.now(), send = document.getElementById('fsend'), msg = document.getElementById('fmsg');
  var LABEL = send.innerHTML;
  var HOW = { call: 'por teléfono', whatsapp: 'por WhatsApp', visit: 'para acordar la presentación en tu club', email: 'por correo' };
  var CHECKS = {
    club_name: function (v) { return v.length >= 2 || 'Escribe el nombre del club.'; },
    contact: function (v) { return v.length >= 2 || 'Escribe tu nombre.'; },
    phone: function (v) { return (/^\+?[0-9 ()-]{9,20}$/.test(v) && v.replace(/\D/g, '').length >= 9) || 'Escribe un teléfono válido (mínimo 9 cifras).'; },
    city: function (v) { return v === '' || v.length >= 2 || 'Escribe la localidad o déjala vacía.'; },
    email: function (v) {
      if (v === '' && f.elements.preferred.value === 'email') return 'Escribe tu correo para que te contactemos por correo.';
      return v === '' || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) || 'Escribe un correo electrónico válido o déjalo vacío.';
    },
    courts: function (v) { return v === '' || (/^\d+$/.test(v) && +v >= 1 && +v <= 200) || 'Indica un número de pistas entre 1 y 200, o déjalo vacío.'; },
  };
  function setErr(name, text) {
    var e = document.getElementById('e-' + name), input = f.elements[name];
    if (name === 'privacy') { document.getElementById('c-privacy').classList.toggle('bad', !!text); return; }
    if (!e || !input || !input.closest) return;
    e.textContent = text || '';
    input.closest('.fld').classList.toggle('bad', !!text);
    input.setAttribute('aria-invalid', text ? 'true' : 'false');
    if (text) input.setAttribute('aria-describedby', e.id); else input.removeAttribute('aria-describedby');
  }
  function check(name) {
    var v = (f.elements[name].value || '').trim(), r = CHECKS[name](v);
    setErr(name, r === true ? '' : r); return r === true;
  }
  Object.keys(CHECKS).forEach(function (n) {
    f.elements[n].addEventListener('blur', function () { if (this.value.trim() || this.closest('.fld').classList.contains('bad')) check(n); });
    f.elements[n].addEventListener('input', function () { if (this.closest('.fld').classList.contains('bad')) check(n); });
  });
  f.addEventListener('change', function (e) { if (e.target.name === 'preferred' && f.elements.email.closest('.fld').classList.contains('bad')) check('email'); });
  f.elements.privacy.addEventListener('change', function () { if (this.checked) setErr('privacy', ''); });

  f.addEventListener('submit', function (e) {
    e.preventDefault();
    if (send.disabled) return;
    msg.textContent = ''; msg.className = 'fmsg';
    var bad = Object.keys(CHECKS).filter(function (n) { return !check(n); });
    if (!f.elements.privacy.checked) { setErr('privacy', 'x'); bad.push('privacy'); }
    if (bad.length) {
      msg.className = 'fmsg ko';
      msg.textContent = bad.length === 1 && bad[0] === 'privacy' ? 'Marca la casilla de consentimiento para poder contactarte.' : 'Revisa los campos marcados.';
      var first = bad[0] === 'privacy' ? f.elements.privacy : f.elements[bad[0]]; first.focus();
      return;
    }
    var body = { t: t0, website: f.elements.website.value, privacy: true, source: RB.ref || '', preferred: f.elements.preferred.value };
    ['club_name', 'city', 'contact', 'phone', 'email', 'courts', 'message'].forEach(function (n) { body[n] = f.elements[n].value.trim(); });
    send.disabled = true; send.setAttribute('aria-busy', 'true'); send.innerHTML = 'Enviando…';
    fetch('/api/club-leads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), credentials: 'same-origin' })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { ok: r.ok, status: r.status, d: d }; }); })
      .then(function (x) {
        if (x.ok && x.d.ok) {
          document.getElementById('fok-how').textContent = HOW[body.preferred] || HOW.call;
          f.classList.add('sent'); var ok = document.getElementById('fok'); ok.focus();
          if (window.dataLayer) window.dataLayer.push({ event: 'club_form_submit' });
          return;
        }
        if (x.d.fields) Object.keys(x.d.fields).forEach(function (n) { setErr(n, x.d.fields[n]); });
        throw new Error(x.d.error || 'No se ha podido enviar (error ' + x.status + ').');
      })
      .catch(function (err) {
        msg.className = 'fmsg ko';
        msg.textContent = (err && err.message && err.message !== 'Failed to fetch' ? err.message : 'No hay conexión.') + ' Tus datos no se han enviado: vuelve a intentarlo o escríbenos por WhatsApp o a rallyboox@gmail.com.';
      })
      .then(function () { send.disabled = false; send.removeAttribute('aria-busy'); send.innerHTML = LABEL; });
  });
})();
