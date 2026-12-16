/* RALLYBOX · /rallybox-en-mi-club: propuestas de jugadores y mensajes para compartir.
   - Formulario: envía a /api/club-proposals. Club y localidad obligatorios; nombre y correo opcionales
     (si se rellena alguno, hace falta marcar el consentimiento). Antispam: campo trampa + tiempo mínimo.
   - Compartir: RALLYBOX nunca escribe al club. El jugador abre WhatsApp con el mensaje escrito y lo envía él. */
(function () {
  var RB = window.RB || { track: function () {} };
  var SITE = location.origin;
  var clubName = '';

  /* ---------- Mensajes para compartir ---------- */
  function texts() {
    var club = clubName ? ' en ' + clubName : '';
    return {
      encargado: 'Hola. Soy jugador del club y me gustaría poder pedir RALLYBOX' + club + '. Es una suscripción de pelotas de pádel HEAD y overgrips: '
        + 'dejan una lista en recepción, recogen las inscripciones el día 25 y traen los pedidos al club el día 1. '
        + 'El club no compra stock ni prepara pedidos y se lleva una parte del beneficio. Toda la información: ' + SITE + '/clubes?ref=propon-club',
      grupo: 'Estoy pidiendo que nuestro club tenga RALLYBOX: pelotas y grips nuevos cada mes, recogiéndolos en el club sin gastos de envío. '
        + 'Si te apetece, proponlo tú también, se tarda un minuto: ' + SITE + '/rallybox-en-mi-club?ref=compartir-club',
    };
  }
  function say(t) { ['shmsg', 'shmsg2'].forEach(function (id) { var e = document.getElementById(id); if (e) e.textContent = ''; }); var m = document.getElementById(document.getElementById('pf').classList.contains('sent') ? 'shmsg2' : 'shmsg'); if (m) m.textContent = t; }
  function wa(text) { window.open('https://wa.me/?text=' + encodeURIComponent(text), '_blank', 'noopener'); }
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-share]'); if (!b) return;
    var kind = b.dataset.share, t = texts()[kind];
    RB.track('proposal_share', { audience: kind });
    if (kind === 'encargado') { wa(t); say('Se ha abierto WhatsApp: elige al encargado o la recepción del club y envíalo.'); return; }
    if (navigator.share) { navigator.share({ title: 'RALLYBOX en nuestro club', text: t }).catch(function () {}); return; }
    wa(t); say('Se ha abierto WhatsApp: elige tu grupo de pádel y envíalo.');
  });

  /* ---------- Clubes que ya colaboran: sugerencias y aviso ---------- */
  var cfg = window.CONFIG || {}, partners = (cfg.pickupClubs || []);
  var dl = document.getElementById('p-clubs');
  if (dl) dl.innerHTML = partners.map(function (n) { return '<option value="' + n.replace(/"/g, '&quot;') + '">'; }).join('');
  var norm = function (s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^a-z0-9]/g, ''); };

  /* ---------- Formulario ---------- */
  var f = document.getElementById('pf'); if (!f) return;
  var t0 = Date.now(), send = document.getElementById('psend'), msg = document.getElementById('pmsg'), cons = document.getElementById('c-privacy');
  var LABEL = send.innerHTML;
  var CHECKS = {
    club_name: function (v) {
      if (v.length < 2) return 'Escribe el nombre del club.';
      if (partners.some(function (p) { return norm(p) === norm(v); })) return '¡Buenas noticias! Este club ya tiene RALLYBOX: elige «Recogida en club» al suscribirte en rallybox.es.';
      return true;
    },
    city: function (v) { return v.length >= 2 || 'Escribe la localidad del club.'; },
    email: function (v) { return v === '' || /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) || 'Escribe un correo válido o déjalo vacío.'; },
  };
  function setErr(name, text) {
    if (name === 'privacy') { cons.classList.toggle('bad', !!text); return; }
    var e = document.getElementById('e-' + name), input = f.elements[name];
    if (!e || !input) return;
    e.textContent = text || '';
    input.closest('.fld').classList.toggle('bad', !!text);
    input.setAttribute('aria-invalid', text ? 'true' : 'false');
    if (text) input.setAttribute('aria-describedby', e.id); else input.removeAttribute('aria-describedby');
  }
  function check(name) { var v = (f.elements[name].value || '').trim(), r = CHECKS[name](v); setErr(name, r === true ? '' : r); return r === true; }
  function needsConsent() { return !!(f.elements.name.value.trim() || f.elements.email.value.trim()); }
  function toggleConsent() { cons.hidden = !needsConsent(); if (cons.hidden) setErr('privacy', ''); }
  Object.keys(CHECKS).forEach(function (n) {
    f.elements[n].addEventListener('blur', function () { if (this.value.trim() || this.closest('.fld').classList.contains('bad')) check(n); });
    f.elements[n].addEventListener('input', function () { if (this.closest('.fld').classList.contains('bad')) check(n); });
  });
  f.elements.name.addEventListener('input', toggleConsent);
  f.elements.email.addEventListener('input', toggleConsent);
  f.elements.privacy.addEventListener('change', function () { if (this.checked) setErr('privacy', ''); });

  f.addEventListener('submit', function (e) {
    e.preventDefault();
    if (send.disabled) return;
    msg.textContent = ''; msg.className = 'fmsg';
    var bad = Object.keys(CHECKS).filter(function (n) { return !check(n); });
    if (needsConsent() && !f.elements.privacy.checked) { setErr('privacy', 'x'); bad.push('privacy'); }
    if (bad.length) {
      msg.className = 'fmsg ko';
      msg.textContent = bad.length === 1 && bad[0] === 'privacy' ? 'Marca la casilla para que podamos guardar tu nombre o tu correo, o deja esos campos vacíos.' : 'Revisa los campos marcados.';
      (bad[0] === 'privacy' ? f.elements.privacy : f.elements[bad[0]]).focus();
      return;
    }
    var body = { t: t0, website: f.elements.website.value, source: RB.ref || '', relation: f.elements.relation.value, privacy: needsConsent() ? true : undefined };
    ['club_name', 'city', 'name', 'email'].forEach(function (n) { body[n] = f.elements[n].value.trim(); });
    send.disabled = true; send.setAttribute('aria-busy', 'true'); send.innerHTML = 'Enviando…';
    fetch('/api/club-proposals', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body), credentials: 'same-origin' })
      .then(function (r) { return r.json().catch(function () { return {}; }).then(function (d) { return { ok: r.ok, status: r.status, d: d }; }); })
      .then(function (x) {
        if (x.ok && x.d.ok) {
          clubName = body.club_name;
          var n = Number(x.d.count) || 1, pc = document.getElementById('pcount');
          pc.textContent = n > 1 ? 'Ya sois ' + n + ' pidiendo RALLYBOX en ' + clubName : 'Eres el primero en proponer ' + clubName;
          if (body.relation === 'staff') document.getElementById('ptext').innerHTML = 'Como trabajas o colaboras con el club, en la <a class="lnk" href="/clubes#formulario">página para clubes</a> puedes pedirnos que os contactemos. También puedes pasar el mensaje a tus jugadores.';
          f.classList.add('sent'); document.getElementById('pok').focus();
          if (window.dataLayer) window.dataLayer.push({ event: 'club_proposal' });
          return;
        }
        if (x.d.fields) Object.keys(x.d.fields).forEach(function (k) { setErr(k, x.d.fields[k]); });
        throw new Error(x.d.error || 'No se ha podido enviar (error ' + x.status + ').');
      })
      .catch(function (err) {
        msg.className = 'fmsg ko';
        msg.textContent = (err && err.message && err.message !== 'Failed to fetch' ? err.message : 'No hay conexión.') + ' La propuesta no se ha enviado: vuelve a intentarlo.';
      })
      .then(function () { send.disabled = false; send.removeAttribute('aria-busy'); send.innerHTML = LABEL; });
  });
})();
