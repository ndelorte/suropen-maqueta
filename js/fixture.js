/* Fixture y resultados (fixture.html?d=<YYYY-MM-DD>&c=<slug>&v=horario|cancha) — requiere data.js + ui.js. */
(function () {
  'use strict';
  var SO = window.SO, ui = SO.ui, esc = ui.esc;

  // Resuelve los clasificados provisorios de todas las llaves (para mostrar "(hoy: …)" en los cruces)
  SO.categorias.forEach(function (c) { SO.llave(c.slug); });

  var state = { d: SO.hoy, c: '', v: 'horario' };
  var CANCHAS = SO.torneo.sede.canchas || 4;

  function leerURL() {
    var d = ui.qs('d'), c = ui.qs('c'), v = ui.qs('v');
    state.d = SO.dias.indexOf(d) >= 0 ? d : SO.hoy;
    state.c = SO.getCategoria(c) ? c : '';
    state.v = v === 'cancha' ? 'cancha' : 'horario';
  }
  function query(o) {
    o = Object.assign({}, state, o || {});
    var q = '?d=' + o.d;
    if (o.c) q += '&c=' + encodeURIComponent(o.c);
    if (o.v === 'cancha') q += '&v=cancha';
    return 'fixture.html' + q;
  }
  function escribirURL(push) {
    try { history[push ? 'pushState' : 'replaceState']({}, '', query().replace('fixture.html', '')); } catch (e) { /* file:// */ }
  }
  function icon(name, size) { return ui.icon(name).replace('<svg', '<svg width="' + (size || 18) + '" height="' + (size || 18) + '"'); }
  function faseDe(iso) { return SO.fases.filter(function (f) { return iso >= f.desde && iso <= f.hasta; })[0]; }
  function dia(iso) { return +iso.slice(8, 10); }

  /* ---------- Hero ---------- */
  ui.mount('#hero', ui.pageHero({
    crumbs: [['Inicio', 'index.html'], ['Fixture']],
    titulo: '<em>Fixture</em> <span>y resultados</span>',
    sub: ['30/11 al 12/12', SO.torneo.sede.canchas + ' canchas · polvo de ladrillo', 'Complejo Deportivo Avellaneda']
  }));

  /* ---------- Tira de días ---------- */
  var TAG = { cuartos: '4tos', semis: 'Semis', final: 'Final' };
  function renderDias() {
    var html = SO.dias.map(function (d) {
      var f = faseDe(d);
      var cls = 'day';
      if (d === SO.hoy) cls += ' is-today';
      if (d === state.d) cls += ' is-active';
      if (d < SO.hoy) cls += ' day--past';
      if (f.clave !== 'grupos') cls += ' day--llave';
      if (f.clave === 'final') cls += ' day--final';
      var tag = d === SO.hoy ? 'Hoy' : (TAG[f.clave] || (d < SO.hoy ? icon('check', 12) : ''));
      var n = SO.partidosDe({ fecha: d, categoria: state.c || null }).length;
      if (!n) cls += ' day--empty';
      return '<a class="' + cls + '" href="' + query({ d: d }) + '" data-dia="' + d + '"' + (d === state.d ? ' aria-current="date"' : '') +
        ' aria-label="' + esc(SO.fmt.fecha(d)) + (d === SO.hoy ? ' (hoy)' : '') + ' · ' + n + ' partidos">' +
        '<span class="day__dow">' + esc(SO.fmt.diaSemanaCorto(d)) + '</span><span class="day__num">' + dia(d) + '</span>' +
        '<span class="day__tag">' + tag + '</span></a>';
    }).join('');
    ui.mount('#daybar', '<nav class="daybar fx-daybar" aria-label="Días del torneo">' + html + '</nav>');
    // Fases arriba de la tira (sólo desktop)
    var spans = SO.fases.map(function (f) {
      var n = SO.dias.filter(function (d) { return d >= f.desde && d <= f.hasta; }).length;
      return '<span class="fx-phase fx-phase--' + f.clave + '" style="--n:' + n + '">' + esc(f.clave === 'cuartos' ? 'Cuartos' : f.nombre) + '</span>';
    }).join('');
    ui.mount('#fases', spans);
    // Centrar el día activo en la tira sin mover la página
    var bar = ui.$('.fx-daybar'), act = ui.$('.fx-daybar .is-active');
    if (bar && act && bar.scrollWidth > bar.clientWidth) {
      bar.scrollLeft = act.offsetLeft - bar.offsetLeft - (bar.clientWidth - act.offsetWidth) / 2;
    }
  }

  /* ---------- Cabecera del día ---------- */
  function renderDayhead() {
    var i = SO.dias.indexOf(state.d);
    var prev = SO.dias[i - 1], next = SO.dias[i + 1];
    var f = faseDe(state.d);
    var rel = state.d === SO.hoy ? 'Hoy' : (SO.fmt.relativa(state.d) === 'Mañana' || SO.fmt.relativa(state.d) === 'Ayer' ? SO.fmt.relativa(state.d) : '');
    ui.mount('#dayhead',
      '<a class="btn btn--ghost btn--icon fx-dayhead__nav' + (prev ? '' : ' is-disabled') + '" href="' + (prev ? query({ d: prev }) : '#') + '" data-dia="' + (prev || '') + '" aria-label="Día anterior">' + icon('arrow-left', 20) + '</a>' +
      '<div class="fx-dayhead__txt">' +
        '<p class="fx-dayhead__kicker">' + (rel ? '<span class="chip chip--lima">' + (state.d === SO.hoy ? '<span class="live-dot" style="background:var(--marino)"></span>' : '') + esc(rel) + '</span>' : '') +
        '<span>Día ' + (i + 1) + ' de ' + SO.dias.length + ' · ' + esc(f.nombre) + '</span></p>' +
        '<h2 class="fx-dayhead__title">' + esc(SO.fmt.fecha(state.d)) + '</h2>' +
      '</div>' +
      '<a class="btn btn--ghost btn--icon fx-dayhead__nav' + (next ? '' : ' is-disabled') + '" href="' + (next ? query({ d: next }) : '#') + '" data-dia="' + (next || '') + '" aria-label="Día siguiente">' + icon('arrow', 20) + '</a>'
    );
  }

  /* ---------- Filtro + vista ---------- */
  function renderToolbar() {
    ui.mount('#filtro', ui.categoriaPills(state.c, { href: function (slug) { return query({ c: slug }); }, todas: true, todasLabel: 'Todas' }).replace('aria-label="Categorías"', 'aria-label="Filtrar por categoría"'));
    ui.$$('#filtro .pill').forEach(function (p) { p.classList.add('pill--sm'); });
    ui.centrarPillActiva('#filtro'); // de nuevo: pill--sm cambia el ancho de las pills
    var labels = { horario: icon('list', 18) + '<span>Por horario</span>', cancha: icon('grid', 18) + '<span>Por cancha</span>' };
    ui.$$('.fx-view__btn').forEach(function (b) {
      var v = b.getAttribute('data-vista');
      b.innerHTML = labels[v];
      b.classList.toggle('is-active', v === state.v);
      b.setAttribute('aria-pressed', v === state.v ? 'true' : 'false');
    });
  }

  /* ---------- Contenido ---------- */
  function partidosDelDia() {
    return SO.partidosDe({ fecha: state.d, categoria: state.c || null });
  }
  function renderResumen(ps) {
    var n = { finalizado: 0, en_juego: 0, programado: 0 };
    ps.forEach(function (m) { n[m.estado]++; });
    var partes = [];
    if (n.en_juego) partes.push('<span class="fx-count fx-count--live"><span class="live-dot"></span><b>' + n.en_juego + '</b> en juego</span>');
    if (n.finalizado) partes.push('<span class="fx-count"><b>' + n.finalizado + '</b> ' + (n.finalizado === 1 ? 'finalizado' : 'finalizados') + '</span>');
    if (n.programado) partes.push('<span class="fx-count"><b>' + n.programado + '</b> ' + (n.programado === 1 ? 'programado' : 'programados') + '</span>');
    ui.mount('#resumen-dia', ps.length
      ? '<span class="fx-count fx-count--total"><b>' + ps.length + '</b> ' + (ps.length === 1 ? 'partido' : 'partidos') + '</span>' + partes.join('') +
        (state.d === SO.hoy ? '<span class="fx-count fx-count--hora">' + icon('clock', 14) + 'Actualizado ' + esc(SO.ahora) + ' h</span>' : '')
      : '');
  }

  function bannerLlave() {
    var f = faseDe(state.d);
    if (f.clave === 'grupos') return '';
    var txt = f.clave === 'final'
      ? '<strong>Día de finales.</strong> Se definen los campeones de las cuatro categorías y después, la premiación en cancha.'
      : '<strong>' + esc(f.nombre) + '.</strong> Los cruces se confirman cuando cierra la fase de grupos (martes 8/12). Los nombres "(hoy: …)" son los clasificados según la tabla de hoy.';
    return '<div class="fx-banner' + (f.clave === 'final' ? ' fx-banner--final' : '') + '">' + icon(f.clave === 'final' ? 'trophy' : 'calendar', 22) + '<p>' + txt + '</p></div>';
  }

  function vacio() {
    var c = state.c ? SO.getCategoria(state.c) : null;
    var otro = state.c ? SO.dias.filter(function (d) { return SO.partidosDe({ fecha: d, categoria: state.c }).length && d >= state.d; })[0] : null;
    return '<div class="empty fx-empty">' + icon('ball', 36) +
      '<p><strong>' + (c ? 'No hay partidos de ' + esc(c.corto) + ' este día.' : 'No hay partidos programados este día.') + '</strong></p>' +
      '<div class="btn-row" style="justify-content:center">' +
        (otro ? '<a class="btn btn--light btn--sm" href="' + query({ d: otro }) + '" data-dia="' + otro + '">Ir al ' + esc(SO.fmt.fechaCorta(otro)) + '</a>' : '') +
        (state.c ? '<a class="btn btn--ghost btn--sm" href="' + query({ c: '' }) + '" data-cat-link="">Ver todas las categorías</a>' : '') +
      '</div></div>';
  }

  function horas(ps) {
    return ps.map(function (m) { return m.hora; }).filter(function (h, i, a) { return a.indexOf(h) === i; }).sort();
  }

  function vistaHorario(ps) {
    var vivos = ps.filter(function (m) { return m.estado === 'en_juego'; });
    var resto = ps.filter(function (m) { return m.estado !== 'en_juego'; });
    var out = '';
    if (vivos.length) {
      out += '<section class="fx-live" aria-labelledby="fx-live-t">' +
        '<h3 class="fx-live__title" id="fx-live-t"><span class="live-dot"></span> En juego ahora</h3>' +
        '<div class="scoreboard-grid fx-live__grid">' + vivos.map(function (m) { return ui.scoreboard(m); }).join('') + '</div></section>';
    }
    out += '<ol class="fx-slots">' + horas(ps).map(function (h) {
      var ms = resto.filter(function (m) { return m.hora === h; });
      var enVivo = vivos.filter(function (m) { return m.hora === h; }).length;
      var todosFin = ms.length && ms.every(function (m) { return m.estado === 'finalizado'; });
      var total = ms.length + enVivo;
      var lista = ms.map(function (m) { return ui.matchCard(m, { foot: true }); }).join('');
      if (enVivo) lista += '<a class="fx-slot__live" href="#fx-live-t"><span class="live-dot"></span>' + enVivo + (enVivo === 1 ? ' partido de este turno está en juego' : ' partidos de este turno están en juego') + ' · ver arriba</a>';
      return '<li class="fx-slot' + (todosFin && !enVivo ? ' is-done' : '') + (enVivo ? ' is-live' : '') + '"><div class="fx-slot__hora"><span class="tnum">' + esc(h) + '</span><small>' + total + (total === 1 ? ' partido' : ' partidos') + '</small></div>' +
        '<div class="fx-slot__lista">' + lista + '</div></li>';
    }).join('') + '</ol>';
    return out;
  }

  function vistaCancha(ps) {
    var hs = horas(ps);
    var cells = hs.map(function (h, r) {
      return '<div class="fx-grid__hora tnum" style="grid-row:' + (r + 2) + '">' + esc(h) + '</div>';
    }).join('');
    for (var c = 1; c <= CANCHAS; c++) {
      var enCancha = ps.filter(function (m) { return m.cancha === c; });
      var vivo = enCancha.some(function (m) { return m.estado === 'en_juego'; });
      cells += '<div class="fx-grid__cancha' + (vivo ? ' is-live' : '') + '" style="grid-column:' + (c + 1) + '">' +
        '<span>Cancha</span><span class="fx-grid__num">' + c + '</span>' +
        (vivo ? '<span class="status status--live">En juego</span>' : '<small>' + enCancha.length + (enCancha.length === 1 ? ' partido' : ' partidos') + '</small>') + '</div>';
      if (!enCancha.length) cells += '<div class="fx-grid__cell fx-grid__cell--libre fx-grid__cell--allday" style="grid-column:' + (c + 1) + ';grid-row:2 / span ' + Math.max(hs.length, 1) + '">Sin partidos</div>';
      else hs.forEach(function (h, r) {
        var ms = enCancha.filter(function (m) { return m.hora === h; });
        var pos = 'grid-column:' + (c + 1) + ';grid-row:' + (r + 2);
        cells += ms.length
          ? '<div class="fx-grid__cell" style="' + pos + '"><span class="fx-grid__cellhora tnum">' + esc(h) + '</span>' + ms.map(function (m) { return ui.matchCard(m, { compact: true }); }).join('') + '</div>'
          : '<div class="fx-grid__cell fx-grid__cell--libre" style="' + pos + '">Libre</div>';
      });
    }
    return '<div class="fx-grid" style="--canchas:' + CANCHAS + '">' + '<div class="fx-grid__corner" aria-hidden="true">' + icon('clock', 18) + '</div>' + cells + '</div>';
  }

  function renderContenido() {
    var todos = partidosDelDia();
    // Los "sin cancha" (los sacó el panel de la grilla) van aparte: nunca ocupan una celda
    var ps = todos.filter(function (m) { return !m.sinCancha; });
    var aConfirmar = todos.filter(function (m) { return m.sinCancha; });
    renderResumen(todos);
    var html = bannerLlave();
    if (!todos.length) html += vacio();
    else if (ps.length) html += state.v === 'cancha' ? vistaCancha(ps) : vistaHorario(ps);
    if (aConfirmar.length) {
      html += '<section class="fx-confirmar" aria-labelledby="fx-conf-t"><h3 class="title-rule" id="fx-conf-t">Cancha y horario a confirmar</h3>' +
        '<div class="match-list">' + aConfirmar.map(function (m) { return ui.matchCard(m); }).join('') + '</div></section>';
    }
    ui.mount('#contenido', html);
  }

  function render() {
    renderDias();
    renderDayhead();
    renderToolbar();
    renderContenido();
  }

  /* ---------- Eventos ---------- */
  document.addEventListener('click', function (e) {
    if (e.metaKey || e.ctrlKey || e.shiftKey) return;
    var d = e.target.closest('[data-dia]');
    if (d) {
      e.preventDefault();
      var iso = d.getAttribute('data-dia');
      if (!iso || iso === state.d) return;
      state.d = iso; escribirURL(true); render();
      return;
    }
    var p = e.target.closest('#filtro .pill[data-cat], [data-cat-link]');
    if (p) {
      e.preventDefault();
      state.c = p.getAttribute('data-cat') || p.getAttribute('data-cat-link') || '';
      escribirURL(true); render();
      return;
    }
    var v = e.target.closest('.fx-view__btn');
    if (v) {
      state.v = v.getAttribute('data-vista');
      escribirURL(false); renderToolbar(); renderContenido();
    }
  });
  window.addEventListener('popstate', function () { leerURL(); render(); });

  leerURL();
  escribirURL(false);
  render();
})();
