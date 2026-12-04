/* Inscripción online 3ra Edición — wizard de 4 pasos. Requiere data.js + ui.js.
   Maqueta: no envía nada ni guarda la inscripción (sólo lee cupos y precios de data.js). */
(function () {
  'use strict';
  var SO = window.SO, ui = SO.ui, esc = ui.esc;
  var prox = SO.torneo.proximaEdicion;

  /* Oferta de la 3ra Edición: precios y cupos salen de SO.torneo.proximaEdicion.categorias (data.js),
     y los ocupados, de las inscripciones que ve el panel (SO.cuposProxima). */
  function oferta(slug) { return SO.cuposProxima(slug); }
  var NRO_INSCRIPCION = 301 + SO.inscripciones.length; // sigue la numeración del panel

  var form = ui.$('#ins-form');
  var paso = 1;
  var estado = { cat: null };

  /* ---------- Hero ---------- */
  ui.mount('#hero', ui.pageHero({
    crumbs: [['Inicio', 'index.html'], ['Inscripción']],
    titulo: '<em>Inscripción</em> <span>' + esc(prox.texto) + '</span>',
    sub: [esc(prox.fechas), esc(SO.torneo.sede.nombre), 'Polvo de ladrillo', 'Cupos limitados'],
    art: true
  }));

  /* ---------- Paso 1: tarjetas de categoría ---------- */
  var preCat = ui.qs('c');
  ui.mount('#ins-cats', SO.categorias.map(function (c) {
    var o = oferta(c.slug), quedan = o.quedan;
    var pct = Math.round(o.ocupados / o.cupos * 100);
    var unidad = c.tipo === 'dobles' ? (quedan === 1 ? 'pareja' : 'parejas') : 'lugares';
    return '<label class="choice ins-cat">' +
      '<input type="radio" name="categoria" value="' + c.slug + '"' + (preCat === c.slug ? ' checked' : '') + '>' +
      '<span class="choice__box">' +
        '<span class="ins-cat__kicker">' + esc(o.extra) + (quedan <= 3 ? ' · <b>Últimos lugares</b>' : '') + '</span>' +
        '<strong class="ins-cat__title">' + esc(c.linea1) + ' <em>' + esc(c.linea2) + '</em></strong>' +
        '<span class="ins-cat__formato">' + esc(c.formato) + '</span>' +
        '<span class="ins-cat__precio"><b class="tnum">' + esc(SO.money(o.precio)) + '</b>' + (o.porPareja ? ' por pareja' : ' por jugador') + '</span>' +
        '<span class="ins-cat__cupo"><span class="ins-cat__bar" aria-hidden="true"><i style="width:' + pct + '%"></i></span>' +
          '<span><b>' + quedan + '</b> ' + unidad + ' disponibles de ' + o.cupos + '</span></span>' +
        '<span class="ins-cat__check" aria-hidden="true">' + ui.icon('check') + '</span>' +
      '</span></label>';
  }).join(''));
  if (preCat && SO.getCategoria(preCat)) estado.cat = preCat;

  /* Clubes sugeridos (los de los jugadores actuales) */
  var clubes = SO.jugadores.map(function (j) { return j.club; }).filter(function (c, i, a) { return c !== 'Libre' && a.indexOf(c) === i; }).sort();
  ui.mount('#clubes', clubes.map(function (c) { return '<option value="' + esc(c) + '">'; }).join(''));

  /* ---------- Helpers ---------- */
  function cat() { return estado.cat ? SO.getCategoria(estado.cat) : null; }
  function esDobles() { var c = cat(); return !!(c && c.tipo === 'dobles'); }
  function val(id) { var el = document.getElementById(id); return el ? el.value.trim() : ''; }
  function soloDigitos(s) { return s.replace(/\D/g, ''); }
  function radio(name) { var r = form.querySelector('input[name="' + name + '"]:checked'); return r ? r.value : ''; }
  function sinPareja() { return ui.$('#f-sinpareja').checked; }
  function pasosActivos() { return (!estado.cat || esDobles()) ? [1, 2, 3, 4] : [1, 2, 4]; }

  function setError(id, msg) {
    var input = document.getElementById(id);
    var field = input.closest('.field');
    var err = field.querySelector('.field__error');
    if (msg) {
      field.classList.add('is-error');
      if (!err) { err = document.createElement('span'); err.className = 'field__error'; err.id = id + '-err'; field.appendChild(err); }
      err.textContent = msg;
      input.setAttribute('aria-invalid', 'true');
      input.setAttribute('aria-describedby', err.id);
    } else {
      field.classList.remove('is-error');
      if (err) err.remove();
      input.removeAttribute('aria-invalid');
      input.removeAttribute('aria-describedby');
    }
    return !msg;
  }
  function toggleErr(id, show) { ui.$('#' + id).hidden = !show; return !show; }

  /* ---------- Validación por paso ---------- */
  var REGLAS = {
    'f-nombre': function (v) { return v.length < 2 ? 'Escribí tu nombre.' : ''; },
    'f-apellido': function (v) { return v.length < 2 ? 'Escribí tu apellido.' : ''; },
    'f-dni': function (v) { var d = soloDigitos(v); return !d ? 'Necesitamos tu DNI.' : (d.length < 7 || d.length > 8 ? 'El DNI tiene que tener 7 u 8 números.' : ''); },
    'f-tel': function (v) { var d = soloDigitos(v); return !d ? 'Dejanos un teléfono para avisarte horarios.' : (d.length < 8 || d.length > 13 ? 'Revisá el teléfono: con código de área, sin el 0 ni el 15 si podés.' : ''); },
    'f-email': function (v) { return !v ? 'Necesitamos tu email.' : (/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v) ? '' : 'Revisá el email: parece incompleto.'); },
    'f-nivel': function (v) { return v ? '' : 'Elegí tu nivel de juego.'; },
    'p-nombre': function (v) { return v.length < 2 ? 'Escribí el nombre de tu compañero/a.' : ''; },
    'p-apellido': function (v) { return v.length < 2 ? 'Escribí el apellido.' : ''; },
    'p-dni': function (v) {
      var d = soloDigitos(v);
      if (!d) return 'Necesitamos el DNI de tu compañero/a.';
      if (d.length < 7 || d.length > 8) return 'El DNI tiene que tener 7 u 8 números.';
      if (d === soloDigitos(val('f-dni'))) return 'Es el mismo DNI que el tuyo.';
      return '';
    },
    'p-tel': function (v) { var d = soloDigitos(v); return d && (d.length < 8 || d.length > 13) ? 'Revisá el teléfono (o dejalo vacío).' : ''; }
  };
  function validarCampos(ids) {
    var primero = null;
    ids.forEach(function (id) {
      var ok = setError(id, REGLAS[id](val(id)));
      if (!ok && !primero) primero = document.getElementById(id);
    });
    return primero;
  }
  function validar(n) {
    if (n === 1) {
      var ok = toggleErr('err-cat', !estado.cat);
      if (!ok) { var r = form.querySelector('input[name="categoria"]'); if (r) r.focus(); }
      return ok;
    }
    if (n === 2) {
      var f = validarCampos(['f-nombre', 'f-apellido', 'f-dni', 'f-tel', 'f-email', 'f-nivel']);
      if (f) { f.focus(); return false; }
      return true;
    }
    if (n === 3) {
      if (sinPareja()) { ['p-nombre', 'p-apellido', 'p-dni', 'p-tel'].forEach(function (id) { setError(id, ''); }); return true; }
      var g = validarCampos(['p-nombre', 'p-apellido', 'p-dni', 'p-tel']);
      if (g) { g.focus(); return false; }
      return true;
    }
    if (n === 4) {
      var okPago = toggleErr('err-pago', !radio('pago'));
      var okRegl = toggleErr('err-regl', !ui.$('#f-regl').checked);
      if (!okPago) form.querySelector('input[name="pago"]').focus();
      else if (!okRegl) ui.$('#f-regl').focus();
      return okPago && okRegl;
    }
    return true;
  }

  /* Revalidar en vivo los campos que ya marcaron error */
  form.addEventListener('input', function (e) {
    var id = e.target.id;
    if (REGLAS[id] && e.target.closest('.field').classList.contains('is-error')) setError(id, REGLAS[id](val(id)));
    resumenAside();
  });
  form.addEventListener('change', function (e) {
    if (e.target.name === 'categoria') {
      estado.cat = e.target.value;
      toggleErr('err-cat', false);
      pintarSteps();
    }
    if (e.target.name === 'pago') toggleErr('err-pago', false);
    if (e.target.id === 'f-regl' && e.target.checked) toggleErr('err-regl', false);
    if (e.target.id === 'f-sinpareja') {
      ui.$('#ins-pareja').classList.toggle('is-disabled', e.target.checked);
      ui.$$('#ins-pareja input').forEach(function (i) { i.disabled = e.target.checked; });
    }
    resumenAside();
  });

  /* ---------- Stepper ---------- */
  function pintarSteps() {
    var activos = pasosActivos();
    ui.$$('#ins-steps .step').forEach(function (li) {
      var n = +li.getAttribute('data-step');
      var salteado = activos.indexOf(n) < 0;
      li.classList.toggle('is-skipped', salteado);
      li.classList.toggle('is-current', n === paso);
      li.classList.toggle('is-done', !salteado && n < paso);
      if (n === paso) li.setAttribute('aria-current', 'step'); else li.removeAttribute('aria-current');
      var label = li.querySelector('span');
      label.textContent = n === 3 ? (salteado && estado.cat ? 'Compañero/a · no aplica' : 'Compañero/a') : label.textContent;
    });
  }
  function irA(n, foco) {
    paso = n;
    ui.$$('.ins-panel').forEach(function (p) { p.hidden = +p.getAttribute('data-panel') !== n; });
    ui.$('#btn-atras').hidden = n === 1;
    var seguir = ui.$('#btn-seguir');
    seguir.textContent = n === 4 ? 'Confirmar inscripción' : 'Continuar';
    if (n === 3) {
      ui.$('#ins-pareja-lead').textContent = 'En ' + cat().nombre + ' se inscribe la pareja completa: una dama y un caballero. Tu compañero/a no necesita llenar otro formulario.';
    }
    if (n === 4) renderResumen();
    pintarSteps();
    resumenAside();
    if (foco !== false) {
      var top = ui.$('#ins-main').getBoundingClientRect().top + window.scrollY - 90;
      if (window.scrollY > top) window.scrollTo({ top: top, behavior: 'smooth' });
      var lg = ui.$('.ins-panel[data-panel="' + n + '"] .ins-panel__title');
      if (lg) lg.focus({ preventScroll: true });
    }
  }
  function siguiente() {
    var activos = pasosActivos();
    return activos[activos.indexOf(paso) + 1];
  }
  function anterior() {
    var activos = pasosActivos();
    return activos[activos.indexOf(paso) - 1];
  }

  form.addEventListener('submit', function (e) {
    e.preventDefault();
    if (!validar(paso)) { ui.toast('Revisá los datos marcados.', 'error'); return; }
    if (paso === 4) { exito(); return; }
    irA(siguiente());
  });
  ui.$('#btn-atras').addEventListener('click', function () { var a = anterior(); if (a) irA(a); });
  ui.$('#ins-form').addEventListener('click', function (e) {
    var ed = e.target.closest('[data-editar]');
    if (!ed) return;
    e.preventDefault();
    irA(+ed.getAttribute('data-editar'));
  });

  /* ---------- Resumen (paso 4) ---------- */
  function datos() {
    var c = cat(), o = oferta(c.slug);
    return {
      c: c, o: o,
      yo: { nombre: val('f-nombre'), apellido: val('f-apellido'), dni: soloDigitos(val('f-dni')), tel: val('f-tel'), email: val('f-email'), club: val('f-club') || 'Libre', nivel: val('f-nivel') },
      pareja: esDobles() ? (sinPareja() ? null : { nombre: val('p-nombre'), apellido: val('p-apellido'), dni: soloDigitos(val('p-dni')), tel: val('p-tel') }) : undefined
    };
  }
  function fila(dt, dd) { return '<div><dt>' + esc(dt) + '</dt><dd>' + dd + '</dd></div>'; }
  function renderResumen() {
    var d = datos();
    var bloques = '<section class="ins-res"><header><h3>Categoría</h3><a href="#" data-editar="1">Cambiar</a></header><dl>' +
      fila('Categoría', '<b>' + esc(d.c.nombre) + '</b>') + fila('Formato', esc(d.c.formato)) + fila('Edición', esc(prox.texto) + ' · ' + esc(prox.fechas)) + '</dl></section>' +
      '<section class="ins-res"><header><h3>Tus datos</h3><a href="#" data-editar="2">Editar</a></header><dl>' +
      fila('Nombre', '<span class="name">' + esc(d.yo.apellido) + ', ' + esc(d.yo.nombre) + '</span>') + fila('DNI', esc(d.yo.dni)) +
      fila('Teléfono', esc(d.yo.tel)) + fila('Email', esc(d.yo.email)) + fila('Club', esc(d.yo.club)) + fila('Nivel', esc(d.yo.nivel)) + '</dl></section>';
    if (d.pareja !== undefined) {
      bloques += '<section class="ins-res"><header><h3>Compañero/a</h3><a href="#" data-editar="3">Editar</a></header><dl>' +
        (d.pareja ? fila('Nombre', '<span class="name">' + esc(d.pareja.apellido) + ', ' + esc(d.pareja.nombre) + '</span>') + fila('DNI', esc(d.pareja.dni)) + (d.pareja.tel ? fila('Teléfono', esc(d.pareja.tel)) : '')
          : fila('Pareja', 'Lista de búsqueda: el organizador te contacta para armarla')) + '</dl></section>';
    }
    bloques += '<div class="ins-total"><span>Total a pagar</span><b class="tnum">' + esc(SO.money(d.o.precio)) + '</b><small>' + (d.o.porPareja ? 'por pareja' : 'por jugador') + ' · se abona cuando se aprueba la inscripción</small></div>';
    ui.mount('#ins-resumen', bloques);
  }

  /* ---------- Aside: tu inscripción ---------- */
  function resumenAside() {
    var c = cat();
    var o = c ? oferta(c.slug) : null;
    var nombre = (val('f-nombre') + ' ' + val('f-apellido')).trim();
    var pareja = esDobles() && !sinPareja() ? (val('p-nombre') + ' ' + val('p-apellido')).trim() : '';
    ui.mount('#ins-aside',
      '<div class="ins-aside__head">' + ui.logoImg(44, 'ins-aside__logo') + '<div><span class="semipro">Torneo <span>Semi</span><em>PRO</em></span><br>' + ui.lockup('lockup--sm') + '</div></div>' +
      '<h2 class="ins-aside__title" id="t-aside">' + esc(prox.texto) + '<span>' + esc(prox.fechas) + '</span></h2>' +
      '<dl class="ins-aside__list">' +
        fila('Categoría', c ? esc(c.corto) : '<span class="muted">Sin elegir</span>') +
        fila(esDobles() ? 'Pareja' : 'Jugador/a', (nombre ? '<span class="name">' + esc(nombre) + '</span>' : '<span class="muted">—</span>') + (pareja ? ' <span class="muted">/</span> <span class="name">' + esc(pareja) + '</span>' : '')) +
        fila('Sede', esc(SO.torneo.sede.nombre)) +
        fila('Inscripción', o ? '<b class="tnum">' + esc(SO.money(o.precio)) + '</b> ' + (o.porPareja ? 'por pareja' : 'por jugador') : '<span class="muted">—</span>') +
      '</dl>' +
      '<ul class="ins-aside__perks">' +
        '<li>' + ui.icon('ball') + 'Mínimo ' + (esDobles() ? 2 : 3) + ' partidos en la fase de grupos</li>' +
        '<li>' + ui.icon('trophy') + 'Suma puntos para el Ranking y el Masters</li>' +
        '<li>' + ui.icon('whatsapp') + 'Horarios y resultados por WhatsApp</li>' +
      '</ul>'
    );
  }

  /* ---------- Éxito ---------- */
  function exito() {
    var d = datos();
    var nro = 'SO3-' + String(NRO_INSCRIPCION).padStart(4, '0');
    var nombrePareja = d.pareja ? d.pareja.nombre + ' ' + d.pareja.apellido : null;
    var pago = radio('pago') === 'transferencia'
      ? 'Transferencia: cuando el organizador apruebe la inscripción te mandamos los datos de la cuenta por WhatsApp al ' + d.yo.tel + '.'
      : 'Efectivo en la sede: pagás en la mesa de control del Complejo antes de tu primer partido.';
    ui.mount('#ins-main',
      '<section class="ins-ok" aria-labelledby="t-ok" tabindex="-1" id="ins-ok">' +
        '<div class="ins-ok__badge" aria-hidden="true">' + ui.icon('check') + '</div>' +
        '<p class="ins-ok__kicker">Inscripción recibida</p>' +
        '<h2 class="ins-ok__title" id="t-ok">¡Listo, ' + esc(d.yo.nombre) + '!</h2>' +
        '<div class="ins-ok__ticket">' +
          '<div class="ins-ok__nro"><span>N.º de inscripción</span><b class="tnum">' + nro + '</b></div>' +
          '<span class="chip ins-ok__estado">Pendiente de aprobación</span>' +
          '<dl class="ins-ok__dl">' +
            fila('Categoría', esc(d.c.nombre)) +
            fila(d.pareja !== undefined ? 'Pareja' : 'Jugador/a', '<span class="name">' + esc(d.yo.apellido + ', ' + d.yo.nombre) + '</span>' + (nombrePareja ? ' / <span class="name">' + esc(d.pareja.apellido + ', ' + d.pareja.nombre) + '</span>' : (d.pareja === null ? ' <span class="muted">(busca pareja)</span>' : ''))) +
            fila('Edición', esc(prox.texto) + ' · ' + esc(prox.fechas)) +
            fila('Total', '<b class="tnum">' + esc(SO.money(d.o.precio)) + '</b>') +
          '</dl>' +
        '</div>' +
        '<p class="lead">Tu inscripción queda <b>pendiente de aprobación del organizador</b>. La organización la revisa y te confirma por WhatsApp y email.</p>' +
        '<p class="small ins-ok__pago">' + ui.icon('clock') + '<span>' + esc(pago) + '</span></p>' +
        '<div class="btn-row">' +
          '<a class="btn btn--light" href="#" data-simulado="la descarga del comprobante en PDF">' + ui.icon('download') + 'Descargar comprobante</a>' +
          '<a class="btn btn--wa" href="#" data-simulado="WhatsApp para invitar a tus amigos">' + ui.icon('whatsapp') + 'Avisale a tus amigos</a>' +
          '<a class="btn btn--ghost" href="index.html">Volver al inicio</a>' +
        '</div>' +
        '<p class="ins-privacidad">Maqueta: no se envió ningún dato. En la versión real, la inscripción le llega al panel del organizador para aprobarla.</p>' +
      '</section>'
    );
    var ok = ui.$('#ins-ok');
    var top = ok.getBoundingClientRect().top + window.scrollY - 90;
    window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
    ok.focus({ preventScroll: true });
    ui.toast('Inscripción ' + nro + ' registrada (simulada).', 'ok');
  }

  /* ---------- Inicio ---------- */
  irA(1, false);
})();
