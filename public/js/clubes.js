/* RALLYBOX · /clubes: formulario de colaboración.
   Envía a /api/club-leads (se guarda en la base de datos y avisa al móvil del panel). Solo muestra «Recibido»
   si el servidor confirma que lo ha guardado. Antispam: campo trampa invisible + tiempo mínimo de relleno. */
(function () {
  var f = document.getElementById('cf'); if (!f) return;
  var t0 = Date.now(), send = document.getElementById('fsend'), msg = document.getElementById('fmsg');
  var LABEL = send.innerHTML;
  var CHECKS = {
    club_name: function (v) { return v.length >= 2 || 'Escribe el nombre del club.'; },
    city: function (v) { return v.length >= 2 || 'Escribe la localidad.'; },
    contact: function (v) { return v.length >= 2 || 'Escribe el nombre de la persona responsable.'; },
    phone: function (v) { return (/^\+?[0-9 ()-]{9,20}$/.test(v) && v.replace(/\D/g, '').length >= 9) || 'Escribe un teléfono válido (mínimo 9 cifras).'; },
    email: function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) || 'Escribe un correo electrónico válido.'; },
    courts: function (v) { return v === '' || (/^\d+$/.test(v) && +v >= 1 && +v <= 200) || 'Indica un número de pistas entre 1 y 200, o déjalo vacío.'; },
  };
  function setErr(name, text) {
    var e = document.getElementById('e-' + name), input = f.elements[name];
    if (name === 'privacy') { document.getElementById('c-privacy').classList.toggle('bad', !!text); return; }
    if (!e) return;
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
    var body = { t: t0, website: f.elements.website.value, privacy: true, source: (window.RB && RB.ref) || '' };
    ['club_name', 'city', 'contact', 'phone', 'email', 'courts', 'message'].forEach(function (n) { body[n] = f.elements[n].value.trim(); });
    send.disabled = true; send.setAttribute('aria-busy', 'true'); send.innerHTML = 'Enviando…';
    fetch('/api/club-leads', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), credentials: 'same-origin' })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { ok: r.ok, status: r.status, d: d }; }); })
      .then(function (x) {
        if (x.ok && x.d.ok) {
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
