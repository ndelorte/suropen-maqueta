/* Cuadros por categoría (categoria.html?c=<slug>&v=zonas|llave) — requiere data.js + ui.js. */
(function () {
  'use strict';
  var SO = window.SO, ui = SO.ui, esc = ui.esc;
  var DEFAULT = 'caballeros-semipro';

  var state = { cat: DEFAULT, vista: 'zonas' };

  function leerURL() {
    var c = ui.qs('c');
    state.cat = SO.getCategoria(c) ? c : DEFAULT;
    state.vista = ui.qs('v') === 'llave' ? 'llave' : 'zonas';
  }
  function escribirURL(push) {
    var q = '?c=' + encodeURIComponent(state.cat) + (state.vista === 'llave' ? '&v=llave' : '');
    var fn = push ? 'pushState' : 'replaceState';
    try { history[fn]({ c: state.cat, v: state.vista }, '', q + location.hash); } catch (e) { /* file:// en algunos navegadores */ }
  }

  function inscriptos(cat) {
    return SO.gruposDe(cat).reduce(function (s, g) { return s + g.participantes.length; }, 0);
  }
  function icon(name, size) { return ui.icon(name).replace('<svg', '<svg width="' + (size || 18) + '" height="' + (size || 18) + '"'); }

  /* ---------- Pills de categoría ---------- */
  function renderPills() {
    ui.mount('#cat-pills', ui.categoriaPills(state.cat)); // ui.mount deja visible la pill activa en mobile
  }

  /* ---------- Hero ---------- */
  function renderHero() {
    var c = SO.getCategoria(state.cat);
    var principal = c.corto.replace(c.linea2, '').trim() || c.linea1;
    var n = inscriptos(c.slug);
    var sub = [esc(c.linea1.split(' ')[0]) + ' · ' + n + ' ' + (c.tipo === 'dobles' ? 'parejas' : 'jugadores')]
      .concat(c.formato.split(' · ').map(esc));
    if (c.premio) sub.push('<span class="cat-hero__premio">' + icon('trophy', 16) + ' 1er puesto ' + esc(c.premio) + '</span>');
    ui.mount('#hero', ui.pageHero({
      crumbs: [['Inicio', 'index.html'], ['Cuadros', 'categoria.html'], [c.corto]],
      titulo: '<em>' + esc(principal) + '</em> <span>' + esc(c.linea2) + '</span>',
      sub: sub,
      acciones: '<button class="btn btn--primary btn--lg cat-share-btn" type="button" data-compartir>' + icon('instagram', 20) + 'Compartir cuadro</button>' +
        '<a class="btn btn--ghost btn--lg" href="fixture.html?c=' + encodeURIComponent(c.slug) + '">' + icon('calendar', 20) + 'Ver fixture</a>'
    }));
    document.title = c.corto + ' · Cuadros · Sur Open';
  }

  /* ---------- Resumen (stats) ---------- */
  function renderResumen() {
    var c = SO.getCategoria(state.cat);
    var ps = SO.partidosDe({ categoria: c.slug, fase: 'grupos' });
    var jug = ps.filter(function (m) { return m.estado === 'finalizado'; }).length;
    var vivos = ps.filter(function (m) { return m.estado === 'en_juego'; }).length;
    var prox = ps.filter(function (m) { return m.estado === 'programado' && !m.sinCancha; })[0];
    var pct = ps.length ? Math.round(jug / ps.length * 100) : 0;
    var llave = SO.llave(c.slug);
    var primeraLlave = llave && llave.rondas[0] ? llave.rondas[0].partidos[0] : null;
    ui.mount('#resumen',
      '<dl class="cat-stats">' +
        '<div class="cat-stat cat-stat--wide"><dt>Partidos de grupos jugados</dt><dd><b>' + jug + '</b>/' + ps.length +
          '<span class="cat-stat__bar" aria-hidden="true"><i style="width:' + pct + '%"></i></span></dd></div>' +
        '<div class="cat-stat"><dt>En juego ahora</dt><dd>' + (vivos ? '<b class="is-live"><span class="live-dot"></span> ' + vivos + '</b>' : '<b>0</b>') + '</dd></div>' +
        '<div class="cat-stat"><dt>Próximo partido</dt><dd>' + (prox ? '<b class="cat-stat__sm">' + esc(SO.fmt.relativa(prox.fecha)) + ' ' + esc(prox.hora) + '</b>' : '<b class="cat-stat__sm">Grupos completos</b>') + '</dd></div>' +
        '<div class="cat-stat"><dt>' + (primeraLlave ? esc(SO.llave(c.slug).rondas[0].nombre) : 'Llave') + '</dt><dd><b class="cat-stat__sm">' + (primeraLlave ? esc(SO.fmt.fechaCorta(primeraLlave.fecha)) : '—') + '</b></dd></div>' +
      '</dl>'
    );
  }

  /* ---------- Zonas ---------- */
  function estadoZona(cat, g) {
    var ps = SO.partidosDe({ categoria: cat, grupo: g, fase: 'grupos' });
    var jug = ps.filter(function (m) { return m.estado === 'finalizado'; }).length;
    var vivos = ps.filter(function (m) { return m.estado === 'en_juego'; }).length;
    if (vivos) return '<span class="chip chip--lima"><span class="live-dot" style="background:var(--marino)"></span>En juego</span>';
    if (jug === ps.length) return '<span class="chip chip--outline">' + icon('check', 14) + 'Cerrada</span>';
    return '<span class="chip">' + jug + '/' + ps.length + ' jugados</span>';
  }
  function renderZonas() {
    var c = SO.getCategoria(state.cat);
    var grupos = SO.gruposDe(c.slug);
    var nav = grupos.length > 1
      ? '<nav class="zona-nav" aria-label="Ir a la zona">' + grupos.map(function (g) {
          return '<a class="pill pill--sm" href="#zona-' + g.grupo + '">' + esc(g.nombre) + '</a>';
        }).join('') + '</nav>'
      : '';
    var zonas = grupos.map(function (g) {
      var ps = SO.partidosDe({ categoria: c.slug, grupo: g.grupo, fase: 'grupos' });
      // en juego primero, después el orden del fixture
      ps = ps.filter(function (m) { return m.estado === 'en_juego'; }).concat(ps.filter(function (m) { return m.estado !== 'en_juego'; }));
      return '<article class="zona" id="zona-' + g.grupo + '" aria-labelledby="zona-t-' + g.grupo + '">' +
        '<header class="zona__head"><h2 class="zona__title" id="zona-t-' + g.grupo + '">' + esc(g.nombre) + '</h2>' + estadoZona(c.slug, g.grupo) + '</header>' +
        ui.tablaZona(c.slug, g.grupo, { titulo: false }) +
        '<h3 class="zona__sub">Partidos de la zona</h3>' +
        '<div class="match-list zona__partidos">' + ps.map(function (m) {
          // dentro de la zona, "Grupo A" sobra: mostramos la fecha (ronda) del round robin
          return ui.matchCard(m, { categoria: false }).replace('<header class="match__meta"><span>' + esc(SO.fmt.instancia(m)) + '</span>',
            '<header class="match__meta"><span>' + (m.ronda ? 'Fecha ' + m.ronda : esc(SO.fmt.instancia(m))) + '</span>');
        }).join('') + '</div>' +
        '</article>';
    }).join('');
    ui.mount('#panel-zonas', nav + '<div class="zonas' + (grupos.length === 1 ? ' zonas--one' : '') + '">' + zonas + '</div>');
  }

  /* ---------- Llave ---------- */
  function renderLlave() {
    var c = SO.getCategoria(state.cat);
    var nota = {
      'caballeros-semipro': 'Pasan 1° y 2° de cada grupo. Cruces: 1A–2B, 1C–2D, 1B–2A, 1D–2C.',
      'caballeros-amateur': 'Pasan 1° y 2° de cada grupo. Cruces: 1A–2B, 1C–2D, 1B–2A, 1D–2C.',
      'damas-semipro': 'Zona única todos contra todos: la 1° y la 2° juegan la final.',
      'mixto-semipro': 'Pasan las parejas 1° de cada grupo y el mejor 2° de los tres grupos (por partidos ganados, diferencia de sets y de games). Las semis se arman para que no se crucen dos parejas del mismo grupo.'
    }[c.slug] || c.formato;
    ui.mount('#panel-llave',
      '<div class="llave-intro">' +
        '<p class="lead">' + esc(nota) + '</p>' +
        '<p class="llave-legend"><span><span class="bracket__name is-provisional llave-legend__prov">Apellido N.</span> Clasificado provisorio según la tabla de hoy</span>' +
        '<span><span class="llave-legend__final"></span> Final · sábado 12/12</span></p>' +
      '</div>' +
      ui.bracket(c.slug) +
      '<p class="small muted llave-pie">Cada lugar se confirma cuando termina su grupo (la fase de grupos cierra el martes 8/12). Hasta entonces, los nombres marcados “hoy” pueden cambiar con cada resultado.</p>'
    );
  }

  /* ---------- Vistas (tabs) ---------- */
  function aplicarVista(focus) {
    ui.$$('.cat-tabs .tab').forEach(function (t) {
      var on = t.getAttribute('data-vista') === state.vista;
      t.classList.toggle('is-active', on);
      t.setAttribute('aria-selected', on ? 'true' : 'false');
      t.tabIndex = on ? 0 : -1;
      if (on && focus) t.focus();
    });
    ui.$('#panel-zonas').hidden = state.vista !== 'zonas';
    ui.$('#panel-llave').hidden = state.vista !== 'llave';
  }

  function render() {
    renderPills();
    renderHero();
    renderResumen();
    renderZonas();
    renderLlave();
    aplicarVista(false);
  }

  /* ---------- Compartir cuadro (placa IG) ---------- */
  var share = { modo: 'cuadros', fondo: 'bordo' };

  function placaHTML() {
    var html = ui.placaCuadros(state.cat, share.modo === 'posiciones'
      ? { titulo: 'Posiciones', posiciones: true }
      : { titulo: 'Cuadros', posiciones: false });
    if (share.fondo === 'rojo') html = html.replace('class="placa"', 'class="placa placa--rojo"');
    return html;
  }
  function caption() {
    var c = SO.getCategoria(state.cat);
    return (share.modo === 'posiciones'
      ? 'POSICIONES al ' + SO.fmt.diaMes(SO.hoy) + ' · ' + c.nombre + '. Así están las zonas después de la fecha de hoy.'
      : 'CUADROS · ' + c.nombre + '. Fase de grupos del 30/11 al 8/12, finales el sábado 12/12.') +
      ' Resultados en vivo en la web del torneo (link en la bio) · Complejo Deportivo Avellaneda (CAI). #SurOpen #TenisZonaSur';
  }
  function nombreArchivo() {
    return 'suropen-' + share.modo + '-' + state.cat + '-' + SO.fmt.diaMes(SO.hoy).replace('/', '-') + '.png';
  }
  function seg(nombre, opciones, actual) {
    return '<div class="seg" role="radiogroup" aria-label="' + esc(nombre) + '">' + opciones.map(function (o) {
      var on = o[0] === actual;
      return '<button type="button" role="radio" class="seg__btn' + (on ? ' is-active' : '') + '" aria-checked="' + on + '" data-' + nombre.toLowerCase() + '="' + o[0] + '">' + o[1] + '</button>';
    }).join('') + '</div>';
  }
  function heart() { return '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><path d="M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0 1 12 7.4 4.3 4.3 0 0 1 19.5 10c0 5.4-7.5 10-7.5 10z"/></svg>'; }
  function bubble() { return '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><path d="M20 11.5a8 8 0 0 1-11.8 7L4 20l1.4-4A8 8 0 1 1 20 11.5z"/></svg>'; }
  function send() { return '<svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><path d="M21 3 10 14M21 3l-7 18-4-7-7-4z"/></svg>'; }

  function shareBody() {
    var c = SO.getCategoria(state.cat);
    return '<div class="share">' +
      '<div class="share__preview">' +
        '<div class="igpost" aria-label="Vista previa del posteo de Instagram">' +
          '<div class="igpost__head">' + ui.logoImg(32, 'igpost__avatar') + '<span><b>suropen.tenis</b><small>Complejo Deportivo Avellaneda</small></span><span class="igpost__dots" aria-hidden="true">···</span></div>' +
          '<div class="igpost__media" id="share-placa">' + placaHTML() + '</div>' +
          '<div class="igpost__actions" aria-hidden="true">' + heart() + bubble() + send() + '<span class="igpost__save"><svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9"><path d="M6 3.5h12v17l-6-4.5-6 4.5z"/></svg></span></div>' +
          '<p class="igpost__caption" id="share-caption"><b>suropen.tenis</b> ' + esc(caption()) + '</p>' +
        '</div>' +
      '</div>' +
      '<div class="share__side">' +
        '<span class="chip chip--lima">' + icon('check', 14) + 'Se arma sola</span>' +
        '<h3 class="share__title">Tu placa de <em>' + esc(c.corto) + '</em>, lista para subir</h3>' +
        '<p class="share__lead">Sale con los datos del torneo al minuto: nombres, zonas y posiciones de hoy. Misma estética que las placas oficiales, en 1080 × 1350 px (formato 4:5 de Instagram).</p>' +
        '<div class="share__opt"><span class="share__label">Contenido</span>' + seg('Modo', [['cuadros', 'Cuadros'], ['posiciones', 'Posiciones al ' + SO.fmt.diaMes(SO.hoy)]], share.modo) + '</div>' +
        '<div class="share__opt"><span class="share__label">Fondo</span>' + seg('Fondo', [['bordo', 'Bordó placa'], ['rojo', 'Rojo afiche']], share.fondo) + '</div>' +
        '<ul class="share__checks">' +
          '<li>' + icon('check', 16) + 'Se actualiza sola con cada resultado</li>' +
          '<li>' + icon('check', 16) + 'Una por categoría, en un clic</li>' +
          '<li>' + icon('check', 16) + 'Texto del posteo incluido</li>' +
        '</ul>' +
        '<button class="btn btn--ghost btn--sm" type="button" data-share="copiar">Copiar texto del posteo</button>' +
        '<div class="share__actions">' + sharePie() + '</div>' +
      '</div>' +
    '</div>';
  }
  function sharePie() {
    return '<button class="btn btn--primary" type="button" data-share="descargar">' + icon('download', 20) + '<span>Descargar<span class="hide-mobile"> imagen</span></span></button>' +
      '<button class="btn btn--wa" type="button" data-share="whatsapp">' + ui.icon('whatsapp').replace('<svg', '<svg width="20" height="20"') + '<span><span class="hide-mobile">Enviar por </span>WhatsApp</span></button>';
  }
  function refrescarPlaca() {
    var m = ui.modal.el();
    if (!m) return;
    ui.mount(m.querySelector('#share-placa'), placaHTML());
    m.querySelector('#share-caption').innerHTML = '<b>suropen.tenis</b> ' + esc(caption());
    ui.$$('[data-modo]', m).forEach(function (b) { var on = b.getAttribute('data-modo') === share.modo; b.classList.toggle('is-active', on); b.setAttribute('aria-checked', on); });
    ui.$$('[data-fondo]', m).forEach(function (b) { var on = b.getAttribute('data-fondo') === share.fondo; b.classList.toggle('is-active', on); b.setAttribute('aria-checked', on); });
  }
  function flash() {
    var media = ui.$('#share-placa');
    if (!media) return;
    media.classList.remove('is-flash'); void media.offsetWidth; media.classList.add('is-flash');
  }
  function abrirCompartir() {
    var m = ui.modal.open({
      titulo: 'Compartir cuadro',
      html: shareBody(),
      pie: sharePie(),
      ancho: true
    });
    m.classList.add('modal--share');
    m.addEventListener('click', function (e) {
      var b = e.target.closest('[data-modo],[data-fondo],[data-share]');
      if (!b) return;
      if (b.hasAttribute('data-modo')) { share.modo = b.getAttribute('data-modo'); refrescarPlaca(); return; }
      if (b.hasAttribute('data-fondo')) { share.fondo = b.getAttribute('data-fondo'); refrescarPlaca(); return; }
      var accion = b.getAttribute('data-share');
      if (accion === 'descargar') {
        flash();
        ui.toast('Imagen descargada: ' + nombreArchivo() + ' (1080 × 1350 px)', 'ok', 3800);
      } else if (accion === 'whatsapp') {
        flash();
        ui.toast('Listo: se abriría WhatsApp con la placa y el link al cuadro de ' + SO.getCategoria(state.cat).corto + '.', 'ok', 3800);
      } else if (accion === 'copiar') {
        var txt = caption();
        var ok = function () { ui.toast('Texto del posteo copiado.', 'ok'); };
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(txt).then(ok, ok);
        else ok();
      }
    });
  }

  /* ---------- Eventos ---------- */
  document.addEventListener('click', function (e) {
    if (e.target.closest('[data-compartir]')) { e.preventDefault(); abrirCompartir(); return; }

    var pill = e.target.closest('#cat-pills .pill[data-cat]');
    if (pill && !e.metaKey && !e.ctrlKey && !e.shiftKey) {
      e.preventDefault();
      var slug = pill.getAttribute('data-cat');
      if (slug === state.cat) return;
      state.cat = slug;
      escribirURL(true);
      render();
      var activa = ui.$('#cat-pills .pill.is-active');
      if (activa && activa.scrollIntoView) activa.scrollIntoView({ block: 'nearest', inline: 'center' });
      return;
    }

    var tab = e.target.closest('.cat-tabs .tab');
    if (tab) {
      state.vista = tab.getAttribute('data-vista');
      escribirURL(false);
      aplicarVista(false);
    }
  });
  // Flechas entre tabs (patrón ARIA)
  ui.$('.cat-tabs').addEventListener('keydown', function (e) {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return;
    state.vista = state.vista === 'zonas' ? 'llave' : 'zonas';
    escribirURL(false);
    aplicarVista(true);
  });
  window.addEventListener('popstate', function () { leerURL(); render(); });

  leerURL();
  escribirURL(false);
  render();
  if (location.hash === '#compartir') abrirCompartir();
})();
