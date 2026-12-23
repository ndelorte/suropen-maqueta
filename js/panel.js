/* =====================================================================
   SUR OPEN — Panel del organizador (js/panel.js)
   Requiere data.js + ui.js. Las mutaciones se hacen sobre los objetos
   de SO (partidos, inscripciones, sponsors, puntosRonda) para que las
   tablas se recalculen con los mismos helpers que usa el sitio, y se
   guardan en sessionStorage (SO.demo) para que el sitio público las
   muestre al navegar. "Reiniciar demo" borra todo y vuelve al original.
   ===================================================================== */
(function () {
  'use strict';
  var SO = window.SO, ui = SO.ui, esc = ui.esc, doc = document;

  /* ---------------------------------------------------------------
     Utilidades
     --------------------------------------------------------------- */
  function $(s, c) { return (c || doc).querySelector(s); }
  function $$(s, c) { return Array.prototype.slice.call((c || doc).querySelectorAll(s)); }
  function toMin(h) { var p = h.split(':'); return +p[0] * 60 + +p[1]; }
  function ico(n, size) { return ui.icon(n).replace('<svg', '<svg width="' + (size || 18) + '" height="' + (size || 18) + '"'); }
  function catDe(slug) { return SO.getCategoria(slug); }
  function plural(n, uno, otros) { return n === 1 ? uno : otros; }
  function shuffle(a) {
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(Math.random() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t;
    }
    return a;
  }
  function diaNum(iso) { return SO.isoToDate(iso).getDate(); }
  function sumarDia(iso, n) { var d = SO.isoToDate(iso); d.setDate(d.getDate() + n); return SO.dateToIso(d); }
  function nom(id) { var p = SO.participante(id); return p ? p.nombreCorto : ''; }
  function ladoTxt(m, lado) { return m[lado] ? nom(m[lado]) : (m[lado + 'Label'] || 'A definir'); }
  function vsTxt(m) { return ladoTxt(m, 'a') + ' vs ' + ladoTxt(m, 'b'); }
  function slugsDe(m) {
    var out = [];
    ['a', 'b'].forEach(function (l) { if (m[l]) SO.jugadoresDe(m[l]).forEach(function (j) { out.push(j.slug); }); });
    return out;
  }
  function nombreJug(slug) { var j = SO.getJugador(slug); return j ? SO.nombreCorto(j) : slug; }

  var PRECIO = { single: 28000, dobles: 44000 };          // 2da Edición, por participante (ejemplo; el KPI lo rotula así)
  // 3ra Edición: precios y cupos salen de SO.torneo.proximaEdicion.categorias (los mismos que la inscripción).
  var DURACION = 90;                                       // minutos que "ocupa" un partido en la agenda
  var HORAS_BASE = ['10:00', '11:30', '13:00', '14:30', '16:00', '17:00', '18:30', '20:00']; // último turno: 20:00

  /* ---------------------------------------------------------------
     Estado
     --------------------------------------------------------------- */
  var state = {
    ins: { tab: 'pendiente', cat: '' },
    cuadroCat: SO.categorias[0].slug, cuadros: {}, pick: null, busy: false,
    prog: { dia: SO.hoy },
    sinCancha: {},
    res: { cat: '', sel: null, saved: null, all: false },
    rank: { cat: SO.categorias[0].slug, dirty: false },
    puntos: {}, puntosOrig: {},
    cont: { tab: 'placa', cat: SO.categorias[0].slug, tipo: 'cuadros', dia: SO.hoy, caption: null, captionKey: '' },
    actividad: [], nuevas: 0
  };
  SO.puntosRonda.forEach(function (p) { state.puntos[p.clave] = p.puntos; state.puntosOrig[p.clave] = p.puntos; });

  /* Persistencia de la demo (sessionStorage vía SO.demo; data.js ya re-aplicó lo guardado) */
  var demo = SO.demo.leer();
  function esObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
  ['res', 'rep', 'ins', 'puntos'].forEach(function (k) { if (!esObj(demo[k])) demo[k] = {}; });
  // Actividad guardada: sólo entradas bien formadas; el texto se re-escapa (sin HTML) al leerlo
  demo.log = (Array.isArray(demo.log) ? demo.log : []).filter(function (a) {
    return esObj(a) && typeof a.txt === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(a.fecha) && /^\d{2}:\d{2}$/.test(a.t);
  }).slice(0, 9).map(function (a) {
    return { fecha: a.fecha, t: a.t, tipo: /^(res|ins|pub)$/.test(a.tipo) ? a.tipo : 'pub', txt: esc(a.txt.replace(/<[^>]*>/g, '')), nuevo: true };
  });
  var puedeGuardar = SO.demo.disponible();
  function persistir() { SO.demo.guardar(demo); }
  doc.addEventListener('so:sede', function (e) { demo.sede = e.detail; });
  function guardarSponsors() { demo.sponsors = SO.sponsors.slice(); persistir(); }

  // Partidos "sin cancha": la marca vive en el partido (m.sinCancha, la aplica data.js) para que el sitio los
  // muestre "a confirmar"; el panel los lleva también en state.sinCancha y los persiste en demo.sinCancha.
  SO.partidos.forEach(function (m) { if (m.sinCancha) state.sinCancha[m.id] = true; });
  demo.sinCancha = state.sinCancha;
  function marcarSinCancha(m, si) {
    if (si) { state.sinCancha[m.id] = true; m.sinCancha = true; }
    else { delete state.sinCancha[m.id]; delete m.sinCancha; }
  }

  /* Actividad reciente: semilla derivada de los datos + lo que se haga en la sesión */
  (function () {
    var items = [];
    SO.ultimosResultados(4).forEach(function (m) {
      var ganLado = m.ganador, perLado = ganLado === 'a' ? 'b' : 'a';
      items.push({ fecha: m.fecha, t: m.hora, tipo: 'res', txt: 'Resultado publicado: <b>' + esc(nom(m[ganLado])) + '</b> d. ' + esc(nom(m[perLado])) + ' ' + esc(SO.resultado(m, ganLado)) });
    });
    SO.inscripciones.slice(-3).reverse().forEach(function (i, k) {
      items.push({ fecha: i.fecha, t: ['11:42', '09:15', '21:08'][k], tipo: 'ins', txt: 'Nueva inscripción 3ra Edición: <b>' + esc(i.nombre + ' ' + i.apellido) + '</b> · ' + esc(catDe(i.categoria).corto) });
    });
    items.push({ fecha: '2026-12-03', t: '20:12', tipo: 'pub', txt: 'Placa de resultados publicada en <b>@suropen.tenis</b>' });
    items.sort(function (a, b) { return (b.fecha + b.t).localeCompare(a.fecha + a.t); });
    state.actividad = demo.log.concat(items).slice(0, 9);
  })();
  function log(txt, tipo) {
    var a = { fecha: SO.hoy, t: SO.ahora, tipo: tipo || 'pub', txt: txt, nuevo: true };
    state.actividad.unshift(a);
    state.actividad = state.actividad.slice(0, 9);
    demo.log = [a].concat(demo.log).slice(0, 9);
    persistir();
  }
  function hace(a) { return a.nuevo ? 'Ahora · ' + a.t : SO.fmt.relativa(a.fecha) + ' · ' + a.t; }

  /* ---------------------------------------------------------------
     Cálculos compartidos
     --------------------------------------------------------------- */
  function pendientesIns() { return SO.inscripciones.filter(function (i) { return i.estado === 'pendiente'; }); }
  function participantesDe(slug) {
    return SO.gruposDe(slug).reduce(function (s, g) { return s + g.participantes.length; }, 0);
  }
  function recaudacion() {
    var base = 0, ant = 0;
    SO.categorias.forEach(function (c) { base += participantesDe(c.slug) * PRECIO[c.tipo]; });
    SO.inscripciones.forEach(function (i) {
      if (i.pago === 'pagado' && i.estado !== 'rechazada') ant += SO.precioPorPersona(i.categoria);
    });
    return { base: base, anticipos: ant, total: base + ant };
  }
  function partidosGrupos(cat) { return SO.partidosDe({ categoria: cat, fase: 'grupos' }); }

  function conflictosEn(lista) {
    var out = [];
    for (var i = 0; i < lista.length; i++) {
      for (var j = i + 1; j < lista.length; j++) {
        var a = lista[i], b = lista[j];
        if (a.fecha !== b.fecha || Math.abs(toMin(a.hora) - toMin(b.hora)) >= DURACION) continue;
        var sb = slugsDe(b);
        slugsDe(a).forEach(function (s) { if (sb.indexOf(s) >= 0) out.push({ slug: s, a: a, b: b }); });
      }
    }
    return out;
  }
  function enAgenda() { return SO.partidos.filter(function (m) { return !state.sinCancha[m.id]; }); }
  function conflictos(iso) {
    return conflictosEn(enAgenda().filter(function (m) { return !iso || m.fecha === iso; }));
  }
  function ocupante(fecha, hora, cancha, salvo) {
    var r = enAgenda().filter(function (o) { return o !== salvo && o.fecha === fecha && o.hora === hora && o.cancha === cancha; });
    return r[0] || null;
  }
  function pillsCat(activo, act, conTodas, extraCls) {
    var items = SO.categorias.map(function (c) {
      return '<button type="button" class="pill pill--sm' + (c.slug === activo ? ' is-active' : '') + '" data-act="' + act + '" data-cat="' + c.slug + '" aria-pressed="' + (c.slug === activo) + '">' + esc(c.corto) + '</button>';
    });
    if (conTodas) items.unshift('<button type="button" class="pill pill--sm' + (!activo ? ' is-active' : '') + '" data-act="' + act + '" data-cat="" aria-pressed="' + (!activo) + '">Todas</button>');
    return '<div class="pills ' + (extraCls || '') + '" role="group" aria-label="Categoría">' + items.join('') + '</div>';
  }

  /* ---------------------------------------------------------------
     Navegación por hash
     --------------------------------------------------------------- */
  var SECC = [
    { id: 'resumen', label: 'Resumen', short: 'Resumen', icon: 'grid' },
    { id: 'inscripciones', label: 'Inscripciones', short: 'Inscrip.', icon: 'users' },
    { id: 'cuadros', label: 'Cuadros', short: 'Cuadros', icon: 'trophy' },
    { id: 'programacion', label: 'Programación', short: 'Horarios', icon: 'calendar' },
    { id: 'resultados', label: 'Cargar resultado', short: 'Resultado', icon: 'ball' },
    { id: 'ranking', label: 'Ranking', short: 'Ranking', icon: 'star' },
    { id: 'contenido', label: 'Contenido', short: 'Contenido', icon: 'image' }
  ];
  var RENDER = {};
  var actual = null;

  function badgeInfo(id) {
    if (id === 'inscripciones') { var n = pendientesIns().length; return n ? { n: n } : null; }
    if (id === 'resultados') { var v = SO.enJuego().length; return v ? { n: v, live: true } : null; }
    if (id === 'programacion') { var c = conflictos().length + Object.keys(state.sinCancha).length; return c ? { n: c } : null; }
    if (id === 'cuadros') {
      var b = Object.keys(state.cuadros).filter(function (k) { return state.cuadros[k].estado === 'borrador'; }).length;
      return b ? { n: b } : null;
    }
    return null;
  }
  function renderNav() {
    $('#pn-nav').innerHTML = SECC.map(function (s) {
      var b = badgeInfo(s.id);
      return '<a href="#' + s.id + '" data-nav="' + s.id + '"' + (s.id === actual ? ' class="is-active" aria-current="page"' : '') + '>' +
        ico(s.icon) + '<span class="pn-lbl pn-lbl--long">' + esc(s.label) + '</span><span class="pn-lbl pn-lbl--short">' + esc(s.short) + '</span>' +
        (b ? '<span class="panel-nav__badge' + (b.live ? ' panel-nav__badge--live' : '') + '">' + b.n + '</span>' : '') + '</a>';
    }).join('');
  }
  function refrescarEstado() {
    renderNav();
    var e = SO.estadoTorneo();
    $('#pn-dia').textContent = 'Día ' + e.dia + ' de ' + e.totalDias + ' · ' + e.fase.nombre;
  }
  function route() {
    var id = (location.hash || '#resumen').slice(1);
    if (!SECC.some(function (s) { return s.id === id; })) id = 'resumen';
    if (ui.modal.el()) ui.modal.close(true);
    actual = id;
    var s = SECC.filter(function (x) { return x.id === id; })[0];
    $$('.panel-section').forEach(function (el) { el.classList.toggle('is-active', el.id === id); });
    $('#pn-title').textContent = s.label;
    $('#pn-sub').textContent = SO.fmt.fecha(SO.hoy) + ' · Día ' + SO.diaTorneo() + ' de ' + SO.dias.length;
    doc.title = s.label + ' · Panel Sur Open';
    refrescarEstado();
    RENDER[id]();
    window.scrollTo(0, 0);
  }
  function ir(id) { if (location.hash === '#' + id) route(); else location.hash = '#' + id; }
  function rerender() { refrescarEstado(); RENDER[actual](); }

  /* ---------------------------------------------------------------
     RESUMEN
     --------------------------------------------------------------- */
  RENDER.resumen = function () {
    var e = SO.estadoTorneo();
    var pct = Math.round(e.jugados / e.totalGrupos * 100);
    var pend = pendientesIns();
    var pendPagas = pend.filter(function (i) { return i.pago === 'pagado'; }).length;
    var rec = recaudacion();
    var finHoy = SO.partidosDe({ fecha: SO.hoy, estado: 'finalizado', fase: 'grupos' }).length;
    var vivos = SO.enJuego();
    var maxC = Math.max.apply(null, SO.categorias.map(function (c) { return participantesDe(c.slug); }));

    var kpis =
      '<div class="kpis">' +
        '<div class="kpi kpi--accent"><span class="kpi__label">Partidos jugados</span><span class="kpi__value">' + e.jugados + '<small>/' + e.totalGrupos + '</small></span>' +
          '<span class="kpi__delta">+' + finHoy + ' hoy</span><span class="kpi__bar"><i style="width:' + pct + '%"></i></span></div>' +
        '<div class="kpi"><span class="kpi__label">En juego ahora</span><span class="kpi__value kpi__live">' + e.enJuego + '</span>' +
          '<span class="kpi__sub">' + (vivos.length ? vivos.map(function (m) { return 'Cancha ' + m.cancha; }).join(' · ') : 'Ninguna cancha ocupada') + '</span></div>' +
        '<div class="kpi"><span class="kpi__label">Inscripciones pendientes</span><span class="kpi__value">' + pend.length + '</span>' +
          '<span class="kpi__sub">' + pendPagas + ' con pago acreditado · 3ra Edición</span></div>' +
        '<div class="kpi"><span class="kpi__label">Recaudación (ejemplo)</span><span class="kpi__value kpi__value--money">' + SO.money(rec.total) + '</span>' +
          '<span class="kpi__delta">+' + SO.money(rec.anticipos) + ' en anticipos 3ra Ed.</span></div>' +
      '</div>';

    var porCat = '<ul class="pn-bars">' + SO.categorias.map(function (c) {
      var n = participantesDe(c.slug);
      var pendCat = pend.filter(function (i) { return i.categoria === c.slug; }).length;
      return '<li><div class="pn-bars__top"><span>' + esc(c.corto) + '</span><span><b>' + n + '</b><small>' + (c.tipo === 'dobles' ? 'parejas' : 'jugadores') + (pendCat ? ' · +' + pendCat + ' por aprobar' : '') + '</small></span></div>' +
        '<div class="pn-bar"><i style="width:' + Math.round(n / maxC * 100) + '%"></i></div></li>';
    }).join('') + '</ul>';

    var dias = '<ol class="pn-days" aria-label="Días del torneo" style="padding:0">' + SO.dias.map(function (d, i) {
      var cls = d < SO.hoy ? 'is-done' : (d === SO.hoy ? 'is-today' : '');
      if (d > '2026-12-08') cls += ' is-knockout';
      return '<li class="' + cls + '" title="' + esc(SO.fmt.fecha(d)) + '">' + (i + 1) + '</li>';
    }).join('') + '</ol>';
    var progreso =
      '<div class="pn-progress-head"><span><b>Día ' + e.dia + '</b> de ' + e.totalDias + '</span><span class="chip chip--marino">' + esc(e.fase.nombre) + '</span></div>' +
      dias + '<div class="pn-days-legend"><span>30/11</span><span>Eliminación directa desde el 9/12</span><span>12/12</span></div>' +
      '<ul class="pn-bars mt-4">' + SO.categorias.map(function (c) {
        var ps = partidosGrupos(c.slug), j = ps.filter(function (m) { return m.estado === 'finalizado'; }).length;
        return '<li><div class="pn-bars__top"><span>' + esc(c.corto) + '</span><span><b>' + j + '</b><small>de ' + ps.length + ' partidos</small></span></div>' +
          '<div class="pn-bar pn-bar--azul"><i style="width:' + Math.round(j / ps.length * 100) + '%"></i></div></li>';
      }).join('') + '</ul>';

    var sinC = Object.keys(state.sinCancha).length, conf = conflictos().length;
    var borr = Object.keys(state.cuadros).filter(function (k) { return state.cuadros[k].estado === 'borrador'; }).length;
    function todo(n, cls, txt, sub, href, btn, ok) {
      var hecho = !n;
      return { hecho: hecho, html: '<li class="' + (hecho ? 'is-done' : cls) + '"><span class="pn-todo__n">' + (hecho ? ico('check', 20) : n) + '</span>' +
        '<span class="pn-todo__t">' + (hecho ? esc(ok) : txt + '<small>' + sub + '</small>') + '</span>' +
        (hecho ? '' : '<a class="btn btn--sm btn--ghost" href="#' + href + '">' + btn + '</a>') + '</li>' };
    }
    var vivosSub = vivos.length ? vivos.slice(0, 2).map(function (m) { return esc(nom(m.a)) + ' vs ' + esc(nom(m.b)); }).join(' · ') + (vivos.length > 2 ? ' y ' + (vivos.length - 2) + ' más' : '') : '';
    var todoItems = [
      todo(vivos.length, 'is-live', plural(vivos.length, 'Resultado sin cargar', 'Resultados sin cargar'), vivosSub, 'resultados', 'Cargar', 'Todos los resultados al día'),
      todo(sinC, 'is-warn', plural(sinC, 'Partido sin cancha', 'Partidos sin cancha'), 'Mañana · asignales cancha y horario', 'programacion', 'Asignar', 'Todos los partidos tienen cancha'),
      todo(conf, 'is-warn', plural(conf, 'Jugador con partidos superpuestos', 'Jugadores con partidos superpuestos'), 'Revisá la grilla y reprogramá', 'programacion', 'Revisar', 'Sin jugadores con partidos superpuestos'),
      todo(pend.length, '', plural(pend.length, 'Inscripción por aprobar', 'Inscripciones por aprobar'), pendPagas + ' ' + plural(pendPagas, 'ya pagó', 'ya pagaron'), 'inscripciones', 'Aprobar', 'Inscripciones al día'),
      todo(borr, '', plural(borr, 'Sorteo simulado en borrador', 'Sorteos simulados en borrador'), 'Simulación del sorteo · 3ra Edición', 'cuadros', 'Revisar', 'Sin sorteos pendientes')
    ];
    var todos = '<ul class="pn-todo">' + todoItems.filter(function (x) { return !x.hecho; }).concat(todoItems.filter(function (x) { return x.hecho; })).map(function (x) { return x.html; }).join('') + '</ul>';

    var feed = '<ul class="pn-feed">' + state.actividad.map(function (a) {
      return '<li data-tipo="' + a.tipo + '"' + (a.nuevo ? ' class="is-new"' : '') + '><span class="pn-feed__dot"></span><span>' + a.txt + '<time>' + esc(hace(a)) + '</time></span></li>';
    }).join('') + '</ul>';

    $('#resumen').innerHTML = kpis +
      '<div class="pn-split">' +
        '<div class="panel-card"><div class="panel-card__head"><h2 class="panel-card__title">Para hacer hoy</h2><span class="chip chip--outline">' + esc(SO.fmt.fechaCorta(SO.hoy)) + '</span></div>' + todos + '</div>' +
        '<div class="panel-card"><div class="panel-card__head"><h2 class="panel-card__title">Progreso del torneo</h2></div>' + progreso + '</div>' +
      '</div>' +
      '<div class="pn-split pn-split--narrow">' +
        '<div class="panel-card"><div class="panel-card__head"><h2 class="panel-card__title">Inscriptos por categoría</h2><span class="chip chip--outline">2da Edición</span></div>' + porCat + '</div>' +
        '<div class="panel-card"><div class="panel-card__head"><h2 class="panel-card__title">Actividad reciente</h2></div>' + feed + '</div>' +
      '</div>' +
      '<div class="pn-note pn-demo"><span>' + (puedeGuardar
        ? 'Maqueta: lo que cargues en el panel se ve en el sitio mientras tengas abierta esta pestaña del navegador.'
        : 'Maqueta: en este navegador los cambios no se trasladan al sitio (quedan sólo en esta página del panel).') + '</span>' +
        '<button type="button" class="btn btn--link btn--sm" data-act="demo-reset">Reiniciar demo</button></div>';
  };

  /* ---------------------------------------------------------------
     INSCRIPCIONES
     --------------------------------------------------------------- */
  var TABS_INS = [['pendiente', 'Pendientes'], ['aprobada', 'Aprobadas'], ['rechazada', 'Rechazadas']];
  function insFiltradas() {
    return SO.inscripciones.filter(function (i) {
      return i.estado === state.ins.tab && (!state.ins.cat || i.categoria === state.ins.cat);
    });
  }
  function pagoBadge(i) {
    return i.pago === 'pagado' ? '<span class="badge badge--ok badge--dot">Pagado</span>' : '<span class="badge badge--warn badge--dot">Pago pendiente</span>';
  }
  RENDER.inscripciones = function () {
    var cup = SO.cuposProxima();
    var cuenta = function (e) { return SO.inscripciones.filter(function (i) { return i.estado === e; }).length; };
    var lista = insFiltradas();
    var pagas = lista.filter(function (i) { return i.pago === 'pagado'; }).length;

    var tabs = '<div class="tabs pn-tabs pn-tabs--3" role="tablist" style="--n:3">' + TABS_INS.map(function (t) {
      return '<button type="button" class="tab' + (state.ins.tab === t[0] ? ' is-active' : '') + '" role="tab" aria-selected="' + (state.ins.tab === t[0]) + '" data-act="ins-tab" data-tab="' + t[0] + '">' + t[1] + '<small>' + cuenta(t[0]) + '</small></button>';
    }).join('') + '</div>';

    var filas = lista.map(function (i) {
      var c = catDe(i.categoria);
      var acc;
      if (i.estado === 'pendiente') {
        acc = '<button class="btn btn--sm btn--danger" data-act="ins-rechazar" data-id="' + i.id + '">Rechazar</button>' +
              '<button class="btn btn--sm btn--ok" data-act="ins-aprobar" data-id="' + i.id + '">Aprobar</button>' +
              '<button class="btn btn--sm btn--ghost btn--ver" data-act="ins-ver" data-id="' + i.id + '">Detalle</button>';
      } else {
        acc = '<button class="btn btn--sm btn--ghost" data-act="ins-volver" data-id="' + i.id + '">Volver a pendiente</button>' +
              '<button class="btn btn--sm btn--ghost btn--ver" data-act="ins-ver" data-id="' + i.id + '">Detalle</button>';
      }
      return '<tr id="row-' + i.id + '">' +
        '<td class="c-name"><span class="pn-person"><strong>' + esc(i.nombre + ' ' + i.apellido) + '</strong><small>' + (i.companero ? 'con ' + esc(i.companero) : esc(i.edad + ' años')) + '</small></span></td>' +
        '<td class="c-cat">' + esc(c.corto) + '</td>' +
        '<td class="c-club">' + esc(i.club) + '</td>' +
        '<td class="c-fecha">' + esc(SO.fmt.fechaCorta(i.fecha)) + '</td>' +
        '<td class="c-pago">' + pagoBadge(i) + '</td>' +
        '<td class="actions c-actions">' + acc + '</td></tr>';
    }).join('');

    var tabla = lista.length ?
      '<div class="table-wrap"><table class="data-table pn-resp"><thead><tr><th>Jugador</th><th>Categoría</th><th>Club</th><th>Fecha</th><th>Pago</th><th class="actions">Acciones</th></tr></thead><tbody>' + filas + '</tbody></table></div>' :
      '<div class="pn-empty"><strong>' + (state.ins.tab === 'pendiente' ? 'No quedan inscripciones por aprobar' : 'Nada por acá todavía') + '</strong>' +
        (state.ins.tab === 'pendiente' ? 'Cuando alguien se anote desde el sitio, aparece acá al instante.' : 'Las inscripciones que ' + (state.ins.tab === 'aprobada' ? 'apruebes' : 'rechaces') + ' quedan registradas en esta pestaña.') + '</div>';

    $('#inscripciones').innerHTML =
      '<div class="panel-card">' +
        '<div class="panel-card__head"><div><h2 class="panel-card__title">3ra Edición · Marzo 2027</h2><p class="xsmall muted">Cupos: ' + cup.lugares.cupos + ' lugares (' + cup.lugares.quedan + ' libres) + ' + cup.parejas.cupos + ' parejas (' + cup.parejas.quedan + ' libres) · ocupados cuentan pendientes · ' + cuenta('aprobada') + ' aprobadas</p></div>' +
          (state.ins.tab === 'pendiente' && pagas ? '<button class="btn btn--sm btn--primary pn-wrap" data-act="ins-todas">' + ico('check') + ' Aprobar las ' + pagas + ' con pago acreditado</button>' : '') + '</div>' +
        '<div class="pn-ins-summary"><div><b>' + cuenta('pendiente') + '</b><span>Pendientes</span></div><div><b>' + cuenta('aprobada') + '</b><span>Aprobadas</span></div><div><b>' + cuenta('rechazada') + '</b><span>Rechazadas</span></div></div>' +
      '</div>' +
      '<div class="panel-card">' + tabs + '<div class="pn-card-pills mb-4">' + pillsCat(state.ins.cat, 'ins-cat', true) + '</div>' + tabla + '</div>';
  };

  function insPorId(id) { return SO.inscripciones.filter(function (i) { return i.id === id; })[0]; }
  function cambiarIns(id, estado) {
    var i = insPorId(id); if (!i || i.estado === estado) return;
    var row = $('#row-' + id), nombre = i.nombre + ' ' + i.apellido;
    // Evita doble ejecución: se deshabilitan los botones de la fila (y del detalle) al primer clic
    $$('[data-id="' + id + '"]').forEach(function (b) { if (b.tagName === 'BUTTON') b.disabled = true; });
    var fin = function () {
      i.estado = estado;
      demo.ins[id] = estado; persistir();
      if (estado === 'aprobada') {
        ui.toast('Inscripción de ' + nombre + ' aprobada. Ya le llegó el mail de confirmación' + (i.pago === 'pendiente' ? ' con el link de pago.' : '.'), 'ok', 4200);
        log('Inscripción aprobada: <b>' + esc(nombre) + '</b> · ' + esc(catDe(i.categoria).corto), 'ins');
      } else if (estado === 'rechazada') {
        ui.toast('Inscripción de ' + nombre + ' rechazada.', 'info');
        log('Inscripción rechazada: <b>' + esc(nombre) + '</b>', 'ins');
      } else {
        ui.toast(nombre + ' volvió a pendientes.', 'info');
      }
      if (ui.modal.el()) ui.modal.close();
      rerender();
    };
    if (row && estado !== 'pendiente') { row.classList.add('pn-row-out'); setTimeout(fin, 280); } else fin();
  }
  function verIns(id) {
    var i = insPorId(id); if (!i) return;
    var c = catDe(i.categoria);
    var est = { pendiente: '<span class="badge badge--warn badge--dot">Pendiente</span>', aprobada: '<span class="badge badge--ok badge--dot">Aprobada</span>', rechazada: '<span class="badge badge--danger badge--dot">Rechazada</span>' }[i.estado];
    var filas = [
      ['Estado', est], ['Categoría', esc(c.nombre)], ['Inscripta el', esc(SO.fmt.fecha(i.fecha))], ['Edad', esc(i.edad + ' años')], ['Club', esc(i.club)],
      ['Teléfono', esc(i.telefono)], ['Email', esc(i.email)], ['Pago', pagoBadge(i) + ' <span class="muted xsmall">' + (function () { var o = SO.cuposProxima(i.categoria); return SO.money(o.precio) + (o.porPareja ? ' por pareja' : ''); })() + '</span>']
    ];
    if (i.companero) filas.splice(2, 0, ['Compañero/a', esc(i.companero)]);
    var pie = i.estado === 'pendiente' ?
      '<button class="btn btn--ok" data-act="ins-aprobar" data-id="' + i.id + '">Aprobar</button><button class="btn btn--danger" data-act="ins-rechazar" data-id="' + i.id + '">Rechazar</button>' :
      '<button class="btn btn--ghost" data-act="ins-volver" data-id="' + i.id + '">Volver a pendiente</button>';
    ui.modal.open({
      titulo: esc(i.nombre + ' ' + i.apellido),
      html: '<dl class="pn-detail">' + filas.map(function (f) { return '<div><dt>' + f[0] + '</dt><dd>' + f[1] + '</dd></div>'; }).join('') + '</dl>',
      pie: pie
    });
  }
  function aprobarPagas() {
    var ids = insFiltradas().filter(function (i) { return i.pago === 'pagado'; });
    ids.forEach(function (i) { i.estado = 'aprobada'; demo.ins[i.id] = 'aprobada'; });
    persistir();
    ui.toast(ids.length + ' inscripciones aprobadas de una. Ya recibieron su mail de confirmación.', 'ok', 4200);
    log('<b>' + ids.length + ' inscripciones</b> con pago acreditado aprobadas en bloque', 'ins');
    rerender();
  }

  /* ---------------------------------------------------------------
     CUADROS
     --------------------------------------------------------------- */
  function cuadro(slug) {
    var c = state.cuadros[slug];
    if (!c) {
      c = state.cuadros[slug] = { grupos: {}, estado: 'publicado', llave: true };
      SO.gruposDe(slug).forEach(function (g) { c.grupos[g.grupo] = g.participantes.slice(); });
    }
    return c;
  }
  function nombreZona(g) { return g === 'U' ? 'Zona única' : 'Grupo ' + g; }
  function zonasHTML(slug) {
    var c = cuadro(slug), pick = state.pick;
    return Object.keys(c.grupos).map(function (g) {
      return '<div class="pn-zona"><div class="pn-zona__head"><h3>' + esc(nombreZona(g)) + '</h3><span>' + c.grupos[g].length + ' ' + (catDe(slug).tipo === 'dobles' ? 'parejas' : 'jugadores') + '</span></div>' +
        c.grupos[g].map(function (id) {
          var p = SO.participante(id);
          var av = '<span class="avatar-stack">' + p.jugadores.map(function (j) { return ui.avatar(j, { size: 'sm' }); }).join('') + '</span>';
          var sel = pick === id;
          return '<button type="button" class="pn-player' + (sel ? ' is-selected' : (pick ? ' is-target' : '')) + '" data-act="pick" data-id="' + id + '" aria-pressed="' + sel + '">' + av +
            '<span class="pn-player__name">' + esc(p.nombre) + '</span><span class="pn-player__swap">Cambiar</span></button>';
        }).join('') + '</div>';
    }).join('');
  }
  function pickBarHTML() {
    if (!state.pick) return '<div class="pn-pickbar" id="pickbar">' + ico('users') + '<span>Tocá un jugador y después otro para <strong>intercambiarlos</strong> de zona.</span></div>';
    return '<div class="pn-pickbar is-active" id="pickbar"><span>Seleccionado: <strong>' + esc(nom(state.pick)) + '</strong> · tocá a quién querés cambiarlo de zona.</span><button type="button" class="btn btn--link btn--sm" data-act="pick-cancel">Cancelar</button></div>';
  }
  /** Lado de un cruce: etiqueta + clasificado (provisorio, o confirmado si su grupo ya cerró). */
  function ladoLlave(m, lado) {
    if (m[lado]) return '<span><b>' + esc(nom(m[lado])) + '</b></span>';
    var prov = m[lado + 'Provisorio'];
    if (!prov) return '<span>' + esc(m[lado + 'Label'] || 'A definir') + '</span>';
    return '<span>' + esc(m[lado + 'Label']) + ' · <b>' + esc(nom(prov)) + '</b>' + (m[lado + 'Confirmado'] ? '' : ' <em class="pn-prov">(provisorio)</em>') + '</span>';
  }
  function llaveHTML(slug) {
    var c = cuadro(slug), l = SO.llave(slug);
    if (!c.llave) {
      return '<div class="pn-empty"><strong>Todavía no generaste la llave</strong>Se arma sola con los clasificados de cada zona: tocá “Generar llave”.</div>';
    }
    return '<div class="pn-llave">' + l.rondas.map(function (r) {
      return '<div class="pn-llave__ronda"><h4>' + esc(r.nombre) + '</h4>' + r.partidos.map(function (m) {
        return '<div class="pn-llave__m' + (m.fase === 'final' ? ' is-final' : '') + '">' + ladoLlave(m, 'a') + ladoLlave(m, 'b') + '<small>' + esc(SO.fmt.fechaCorta(m.fecha)) + ' · ' + m.hora + ' · C' + m.cancha + '</small></div>';
      }).join('') + '</div>';
    }).join('') + '</div>';
  }
  RENDER.cuadros = function () {
    var slug = state.cuadroCat, cat = catDe(slug), c = cuadro(slug);
    var unica = SO.gruposDe(slug).length === 1;
    var estado = c.estado === 'publicado' ?
      '<span class="badge badge--ok badge--dot">Publicado</span>' :
      '<span class="badge badge--warn badge--dot">Borrador · sin publicar</span>';
    $('#cuadros').innerHTML =
      '<div class="panel-card">' +
        '<div class="pn-card-pills mb-4">' + pillsCat(slug, 'cuadro-cat') + '</div>' +
        '<div class="pn-head"><div><p class="chip" style="margin-bottom:var(--s-2)">Simulación del sorteo · 3ra Edición</p><h2>' + esc(cat.nombre) + '</h2><p class="xsmall muted mt-2">' + esc(cat.formato) + '</p></div><div class="pn-chips">' + estado + '<span class="badge ' + (c.llave ? 'badge--info' : '') + '">' + (c.llave ? 'Llave generada' : 'Llave sin generar') + '</span></div></div>' +
        '<div class="pn-actions mt-4">' +
          '<button type="button" class="btn btn--dark" data-act="sortear"' + (unica ? ' disabled title="Zona única: no hay nada que sortear"' : '') + '>' + ico('grid') + ' Sortear zonas</button>' +
          '<button type="button" class="btn btn--ghost" data-act="llave">' + ico('trophy') + ' Generar llave</button>' +
          '<button type="button" class="btn btn--primary" data-act="publicar-cuadro"' + (c.estado === 'publicado' ? ' disabled' : '') + '>' + ico('check') + ' Publicar</button>' +
          (c.estado === 'publicado' ? '<button type="button" class="btn btn--ghost" data-act="ir-placa" data-cat="' + slug + '">' + ico('image') + ' Armar placa</button>' : '') +
        '</div>' +
      '</div>' +
      pickBarHTML() +
      '<div class="pn-zonas" id="zonas">' + zonasHTML(slug) + '</div>' +
      '<div class="panel-card"><div class="panel-card__head"><h2 class="panel-card__title">Llave de eliminación · 2da Edición (en curso)</h2></div><div id="llave">' + llaveHTML(slug) + '</div></div>' +
      '<p class="pn-note">Simulación del sorteo de la 3ra Edición, hecha con los jugadores de la 2da para mostrar cómo funciona: no cambia el cuadro en curso ni el sitio. En la 3ra Edición el sorteo se hace sobre los inscriptos aprobados.</p>';
  };
  function sortear() {
    if (state.busy) return;
    var slug = state.cuadroCat, c = cuadro(slug), keys = Object.keys(c.grupos);
    var tam = keys.map(function (g) { return c.grupos[g].length; });
    var ids = [].concat.apply([], keys.map(function (g) { return c.grupos[g]; }));
    state.busy = true; state.pick = null;
    $$('#cuadros [data-act]').forEach(function (b) { b.disabled = true; });
    $('#zonas').classList.add('is-shuffling');
    var ticks = 0;
    var timer = setInterval(function () {
      ticks++;
      var mezcla = shuffle(ids.slice()), k = 0;
      keys.forEach(function (g, i) { c.grupos[g] = mezcla.slice(k, k + tam[i]); k += tam[i]; });
      $('#zonas').innerHTML = zonasHTML(slug);
      if (ticks >= 7) {
        clearInterval(timer);
        state.busy = false;
        c.estado = 'borrador'; c.llave = false;
        ui.toast('Zonas sorteadas: ' + ids.length + ' ' + (catDe(slug).tipo === 'dobles' ? 'parejas' : 'jugadores') + ' en ' + keys.length + ' zonas. Revisalas y publicá.', 'ok', 3800);
        log('Sorteo de zonas: <b>' + esc(catDe(slug).corto) + '</b> (borrador)', 'pub');
        rerender();
      }
    }, 110);
  }
  function pickJugador(id) {
    var slug = state.cuadroCat, c = cuadro(slug);
    if (!state.pick) { state.pick = id; }
    else if (state.pick === id) { state.pick = null; }
    else {
      var a = state.pick, ga, gb, ia, ib;
      Object.keys(c.grupos).forEach(function (g) {
        var x = c.grupos[g].indexOf(a), y = c.grupos[g].indexOf(id);
        if (x >= 0) { ga = g; ia = x; }
        if (y >= 0) { gb = g; ib = y; }
      });
      c.grupos[ga][ia] = id; c.grupos[gb][ib] = a;
      c.estado = 'borrador';
      state.pick = null;
      ui.toast('Intercambiados: ' + nom(a) + ' ⇄ ' + nom(id) + (ga === gb ? '' : ' (' + nombreZona(ga) + ' ⇄ ' + nombreZona(gb) + ')'), 'info', 3200);
      rerender();
      return;
    }
    $('#zonas').innerHTML = zonasHTML(slug);
    $('#pickbar').outerHTML = pickBarHTML();
  }
  function generarLlave(btn) {
    var slug = state.cuadroCat, c = cuadro(slug);
    btn.classList.add('is-busy');
    setTimeout(function () {
      c.llave = true;
      var l = SO.llaves[slug], n = l.rondas.reduce(function (s, r) { return s + r.partidos.length; }, 0);
      ui.toast('Llave generada: ' + n + ' ' + plural(n, 'cruce', 'cruces') + ' (' + l.rondas.map(function (r) { return r.nombre.toLowerCase(); }).join(' → ') + ').', 'ok', 3800);
      rerender();
    }, 650);
  }
  function publicarCuadro() {
    var slug = state.cuadroCat, c = cuadro(slug);
    c.estado = 'publicado';
    ui.toast('Sorteo de ' + catDe(slug).corto + ' listo (simulación): en la 3ra Edición, así se publica en el sitio' + (c.llave ? ' con su llave.' : '. Falta generar la llave.'), c.llave ? 'ok' : 'info', 4200);
    log('Simulación del sorteo <b>' + esc(catDe(slug).corto) + '</b> · 3ra Edición', 'pub');
    rerender();
  }

  /* ---------------------------------------------------------------
     PROGRAMACIÓN
     --------------------------------------------------------------- */
  function horasDelDia(iso) {
    var h = [];
    enAgenda().filter(function (m) { return m.fecha === iso; }).forEach(function (m) { if (h.indexOf(m.hora) < 0) h.push(m.hora); });
    return h.sort();
  }
  function opcionesHora() {
    var h = HORAS_BASE.slice();
    SO.partidos.forEach(function (m) { if (h.indexOf(m.hora) < 0) h.push(m.hora); });
    return h.sort();
  }
  function editable(m) { return m.estado === 'programado'; }
  function pasado(fecha, hora) { return fecha < SO.hoy || (fecha === SO.hoy && toMin(hora) <= toMin(SO.ahora)); }
  function celdaPartido(m, enConf) {
    var c = catDe(m.categoria);
    var cls = 'pn-cell' + (m.estado === 'en_juego' ? ' is-live' : '') + (m.estado === 'finalizado' ? ' is-done' : '') + (enConf ? ' is-conflict' : '');
    var res = m.estado !== 'programado' && m.sets.length ? '<span class="pn-cell__score">' + esc(SO.resultado(m, m.ganador || 'a')) + '</span>' : '';
    var inner = '<span class="pn-cell__cat">' + esc(c.corto) + ' · ' + esc(SO.fmt.instancia(m)) + '</span>' +
      '<span class="pn-cell__vs">' + esc(ladoTxt(m, 'a')) + ' <span class="muted">vs</span> ' + esc(ladoTxt(m, 'b')) + '</span>' +
      '<span class="pn-cell__meta">' + ui.statusPill(m) + res +
        (enConf ? '<span class="pn-warn-chip">' + ico('clock', 13) + 'Superpuesto</span>' : '') + '</span>';
    var attrs = ' data-cl="Cancha ' + m.cancha + '" data-fecha="' + m.fecha + '" data-hora="' + m.hora + '" data-cancha="' + m.cancha + '"';
    if (editable(m)) return '<button type="button" class="' + cls + '" draggable="true" data-act="rep" data-id="' + m.id + '"' + attrs + ' aria-label="Reprogramar ' + esc(vsTxt(m)) + '">' + inner + '</button>';
    return '<div class="' + cls + ' is-lock"' + attrs + '>' + inner + '</div>';
  }
  RENDER.programacion = function () {
    var dia = state.prog.dia;
    var ms = enAgenda().filter(function (m) { return m.fecha === dia; });
    var conf = conflictos(dia);
    var idsConf = {};
    conf.forEach(function (x) { idsConf[x.a.id] = 1; idsConf[x.b.id] = 1; });

    var daybar = '<nav class="daybar pn-daybar" aria-label="Día">' + SO.dias.map(function (d) {
      var act = d === dia, hoy = d === SO.hoy;
      var n = enAgenda().filter(function (m) { return m.fecha === d; }).length;
      return '<button type="button" class="day' + (hoy ? ' is-today' : '') + (act ? ' is-active' : '') + '" data-act="dia" data-dia="' + d + '" aria-pressed="' + act + '" title="' + esc(SO.fmt.fecha(d)) + ' · ' + n + ' partidos">' +
        '<span class="day__dow">' + esc(SO.fmt.diaSemanaCorto(d)) + '</span><span class="day__num">' + diaNum(d) + '</span><span class="day__tag">' + (hoy ? 'Hoy' : '') + '</span></button>';
    }).join('') + '</nav>';

    var avisos = conf.length ?
      '<div class="pn-alert pn-alert--danger" role="alert">' + ico('clock', 20) + '<div><strong>' + conf.length + ' ' + plural(conf.length, 'jugador con partidos superpuestos', 'superposiciones de jugadores') + ' este día.</strong><ul>' +
        conf.map(function (x) { return '<li>' + esc(nombreJug(x.slug)) + ': ' + x.a.hora + ' (C' + x.a.cancha + ') y ' + x.b.hora + ' (C' + x.b.cancha + ')</li>'; }).join('') + '</ul></div></div>' : '';

    var horas = horasDelDia(dia);
    var grilla;
    if (!horas.length) {
      grilla = '<div class="pn-empty"><strong>No hay partidos programados este día</strong>Podés llevar partidos acá desde otro día o desde la lista “sin cancha”.</div>';
    } else {
      grilla = '<div class="pn-grid" role="group" aria-label="Grilla de canchas y horarios"><div class="pn-grid__head" aria-hidden="true"><span>Horario</span>' +
        [1, 2, 3, 4].map(function (n) { return '<span>Cancha ' + n + '</span>'; }).join('') + '</div>' +
        horas.map(function (h) {
          var celdas = [1, 2, 3, 4].map(function (n) {
            var m = ms.filter(function (x) { return x.hora === h && x.cancha === n; })[0];
            if (m) return celdaPartido(m, !!idsConf[m.id]);
            if (pasado(dia, h)) return '<div class="pn-cell is-free is-past" data-cl="Cancha ' + n + '" data-fecha="' + dia + '" data-hora="' + h + '" data-cancha="' + n + '"><span class="pn-cell__vs">Libre · horario pasado</span></div>';
            return '<button type="button" class="pn-cell is-free" data-act="asignar-libre" data-cl="Cancha ' + n + '" data-fecha="' + dia + '" data-hora="' + h + '" data-cancha="' + n + '" aria-label="Cancha ' + n + ' a las ' + h + ' libre: asignar un partido"><span class="pn-cell__vs">Libre · asignar partido</span></button>';
          }).join('');
          var cuenta = ms.filter(function (x) { return x.hora === h; }).length;
          return '<div class="pn-slot"><div class="pn-slot__hora">' + h + '<small>' + cuenta + ' ' + plural(cuenta, 'partido', 'partidos') + '</small></div>' + celdas + '</div>';
        }).join('') + '</div>';
    }

    var tray = Object.keys(state.sinCancha).map(function (id) { return SO.getPartido(id); }).filter(Boolean);
    var trayHTML = tray.length ?
      '<div class="panel-card"><div class="panel-card__head"><div><h2 class="panel-card__title">Sin cancha asignada · ' + tray.length + '</h2><p class="xsmall muted">Asignales cancha y horario para que aparezcan en el fixture.</p></div></div><div class="pn-tray">' +
        tray.map(function (m) {
          return '<div class="pn-tray__item"><div><span class="pn-cell__cat">' + esc(catDe(m.categoria).corto) + ' · ' + esc(SO.fmt.instancia(m)) + ' · ' + esc(SO.fmt.fechaCorta(m.fecha)) + '</span><div class="pn-cell__vs">' + esc(vsTxt(m)) + '</div></div>' +
            '<button class="btn btn--sm btn--ok" data-act="rep" data-id="' + m.id + '">Asignar</button></div>';
        }).join('') + '</div></div>' : '';

    $('#programacion').innerHTML =
      '<div class="panel-card"><div class="panel-card__head"><div><h2 class="panel-card__title">' + esc(SO.fmt.fecha(dia)) + (dia === SO.hoy ? ' · hoy' : '') + '</h2>' +
        '<p class="xsmall muted">Tocá un partido programado para cambiarle cancha u horario' + '. También podés arrastrarlo a otra celda.</p></div>' +
        '<span class="chip chip--outline">' + ms.length + ' ' + plural(ms.length, 'partido', 'partidos') + '</span></div>' + daybar + '</div>' +
      trayHTML + avisos + grilla;
    var act = $('#programacion .day.is-active'), bar = $('#programacion .daybar');
    if (act && bar) bar.scrollLeft = Math.max(0, act.getBoundingClientRect().left - bar.getBoundingClientRect().left + bar.scrollLeft - bar.clientWidth / 2 + act.offsetWidth / 2);
  };

  function avisoMovimiento(m, fecha, hora, cancha) {
    var msgs = [], tipo = 'ok';
    var oc = ocupante(fecha, hora, cancha, m);
    var hip = { id: m.id, fecha: fecha, hora: hora, a: m.a, b: m.b };
    if (pasado(fecha, hora)) return [{ t: 'block', txt: 'Ese horario ya pasó (ahora son las ' + SO.ahora + '). Elegí uno posterior.' }];
    // Conflicto de jugadores contra el resto de la agenda de ese día (sin contar el ocupante, que se intercambia)
    var otros = enAgenda().filter(function (o) { return o !== m && o !== oc && o.fecha === fecha; });
    conflictosEn([hip].concat(otros)).forEach(function (x) {
      var otro = x.a === hip ? x.b : x.a;
      msgs.push({ t: 'warn', txt: '<strong>' + esc(nombreJug(x.slug)) + '</strong> ya juega a las ' + otro.hora + ' (Cancha ' + otro.cancha + ', ' + esc(vsTxt(otro)) + '). Los dos partidos se superponen.' });
    });
    if (oc) {
      if (!editable(oc)) msgs.unshift({ t: 'block', txt: 'Esa cancha está ocupada a esa hora por un partido ' + (oc.estado === 'en_juego' ? 'en juego' : 'ya jugado') + '. Elegí otra.' });
      else msgs.unshift({ t: 'info', txt: 'La Cancha ' + cancha + ' a las ' + hora + ' la ocupa <strong>' + esc(vsTxt(oc)) + '</strong>: al guardar se <strong>intercambian</strong>.' });
    }
    return msgs;
  }
  function avisoHTML(msgs) {
    if (!msgs.length) return '<div class="pn-alert pn-alert--ok">' + ico('check', 20) + '<div>Cancha libre y sin superposiciones de jugadores.</div></div>';
    return msgs.map(function (x) {
      return '<div class="pn-alert' + (x.t === 'block' ? ' pn-alert--danger' : (x.t === 'info' ? ' pn-alert--info' : '')) + '" role="' + (x.t === 'info' ? 'status' : 'alert') + '">' + ico(x.t === 'info' ? 'users' : 'clock', 20) + '<div>' + x.txt + '</div></div>';
    }).join('');
  }
  function optsDias(sel) {
    return SO.dias.filter(function (d) { return d >= SO.hoy; }).map(function (d) {
      return '<option value="' + d + '"' + (d === sel ? ' selected' : '') + '>' + esc(SO.fmt.fecha(d)) + '</option>';
    }).join('');
  }
  function optsHoras(sel) {
    return opcionesHora().map(function (h) { return '<option value="' + h + '"' + (h === sel ? ' selected' : '') + '>' + h + '</option>'; }).join('');
  }
  function optsCanchas(sel) {
    return [1, 2, 3, 4].map(function (n) { return '<option value="' + n + '"' + (n === sel ? ' selected' : '') + '>Cancha ' + n + '</option>'; }).join('');
  }
  function leerRep() { return { fecha: $('#rep-fecha').value, hora: $('#rep-hora').value, cancha: +$('#rep-cancha').value }; }
  function actualizarRep() {
    var form = $('#rep-form'); if (!form) return;
    var m = SO.getPartido(form.getAttribute('data-id')), v = leerRep();
    var msgs = avisoMovimiento(m, v.fecha, v.hora, v.cancha);
    $('#rep-aviso').innerHTML = avisoHTML(msgs);
    var bloq = msgs.some(function (x) { return x.t === 'block'; }), warn = msgs.some(function (x) { return x.t === 'warn'; });
    var btn = $('#rep-guardar');
    btn.disabled = bloq;
    btn.textContent = warn ? 'Guardar igual' : 'Guardar cambios';
  }
  function abrirReprogramar(id, pre) {
    var m = SO.getPartido(id); if (!m) return;
    var enTray = !!state.sinCancha[id];
    var v = pre || { fecha: m.fecha < SO.hoy ? SO.hoy : m.fecha, hora: m.hora, cancha: m.cancha };
    ui.modal.open({
      titulo: enTray ? 'Asignar cancha' : 'Reprogramar partido',
      html: '<p class="small mb-4"><strong>' + esc(vsTxt(m)) + '</strong><br><span class="muted">' + esc(catDe(m.categoria).corto) + ' · ' + esc(SO.fmt.instancia(m)) + ' · ' + (enTray ? 'sin cancha asignada' : 'ahora: ' + esc(SO.fmt.fechaCorta(m.fecha)) + ' ' + m.hora + ', Cancha ' + m.cancha) + '</span></p>' +
        '<form class="form" id="rep-form" data-id="' + id + '" onsubmit="return false">' +
          '<div class="field"><label class="label" for="rep-fecha">Día</label><select class="select" id="rep-fecha">' + optsDias(v.fecha) + '</select></div>' +
          '<div class="field field--row"><div class="field"><label class="label" for="rep-hora">Horario</label><select class="select" id="rep-hora">' + optsHoras(v.hora) + '</select></div>' +
          '<div class="field"><label class="label" for="rep-cancha">Cancha</label><select class="select" id="rep-cancha">' + optsCanchas(v.cancha) + '</select></div></div>' +
          '<div id="rep-aviso" class="stack-sm" aria-live="polite"></div></form>',
      pie: '<button class="btn btn--primary" id="rep-guardar" data-act="rep-guardar" data-id="' + id + '">Guardar cambios</button>' +
        (enTray ? '' : '<button class="btn btn--ghost" data-act="rep-quitar" data-id="' + id + '">Dejar sin cancha</button>') +
        '<button class="btn btn--ghost" data-close>Cancelar</button>'
    });
    actualizarRep();
  }
  function colocar(m, fecha, hora, cancha) {
    var oc = ocupante(fecha, hora, cancha, m);
    if (oc && !editable(oc)) return false;
    var viejo = state.sinCancha[m.id] ? null : { fecha: m.fecha, hora: m.hora, cancha: m.cancha };
    if (oc) {
      if (viejo) { oc.fecha = viejo.fecha; oc.hora = viejo.hora; oc.cancha = viejo.cancha; }
      else marcarSinCancha(oc, true);
    }
    m.fecha = fecha; m.hora = hora; m.cancha = cancha;
    marcarSinCancha(m, false);
    return true;
  }
  function guardarMovimiento(m, v) {
    // Sin cambios (mismo día, hora y cancha): no se avisa ni se registra nada
    if (!state.sinCancha[m.id] && m.fecha === v.fecha && m.hora === v.hora && m.cancha === v.cancha) {
      if (ui.modal.el()) ui.modal.close();
      return;
    }
    var msgs = avisoMovimiento(m, v.fecha, v.hora, v.cancha);
    if (msgs.some(function (x) { return x.t === 'block'; })) { ui.toast('Esa cancha no está disponible.', 'error'); return; }
    var oc = ocupante(v.fecha, v.hora, v.cancha, m);
    if (!colocar(m, v.fecha, v.hora, v.cancha)) return;
    [m, oc].forEach(function (x) { if (x) demo.rep[x.id] = { fecha: x.fecha, hora: x.hora, cancha: x.cancha }; });
    persistir();
    var warn = msgs.filter(function (x) { return x.t === 'warn'; });
    if (ui.modal.el()) ui.modal.close();
    state.prog.dia = v.fecha;
    state.prog.flash = m.id;
    log('Partido reprogramado: <b>' + esc(vsTxt(m)) + '</b> → ' + esc(SO.fmt.fechaCorta(m.fecha)) + ' ' + m.hora + ', Cancha ' + m.cancha, 'pub');
    if (warn.length) {
      var s = warn.length ? msgs.filter(function (x) { return x.t === 'warn'; })[0].txt.replace(/<[^>]+>/g, '') : '';
      ui.toast('Reprogramado, pero ojo: ' + s, 'error', 6500);
    } else {
      ui.toast('Reprogramado a ' + SO.fmt.fechaCorta(m.fecha) + ' ' + m.hora + ', Cancha ' + m.cancha + (oc ? ' (intercambiado con ' + vsTxt(oc) + ')' : '') + '. Se avisó a los jugadores por WhatsApp.', 'ok', 4600);
    }
    rerender();
    var cel = $('#programacion [data-id="' + m.id + '"]');
    if (cel) { cel.classList.add('is-moved'); }
  }
  function asignarLibre(fecha, hora, cancha) {
    var cand = SO.partidos.filter(function (m) { return editable(m) && (m.a || m.b); });
    cand.sort(function (a, b) {
      var ta = state.sinCancha[a.id] ? 0 : 1, tb = state.sinCancha[b.id] ? 0 : 1;
      return (ta - tb) || (a.fecha + a.hora).localeCompare(b.fecha + b.hora);
    });
    var opts = cand.map(function (m) {
      return '<option value="' + m.id + '">' + (state.sinCancha[m.id] ? 'Sin cancha · ' : SO.fmt.fechaCorta(m.fecha) + ' ' + m.hora + ' · ') + esc(vsTxt(m)) + ' (' + esc(catDe(m.categoria).corto) + ')</option>';
    }).join('');
    ui.modal.open({
      titulo: 'Asignar partido',
      html: '<p class="small mb-4">Cancha ' + cancha + ' · ' + esc(SO.fmt.fecha(fecha)) + ' · <strong>' + hora + '</strong></p>' +
        '<form class="form" onsubmit="return false"><div class="field"><label class="label" for="as-partido">Partido a ubicar acá</label><select class="select" id="as-partido">' + opts + '</select></div>' +
        '<div id="as-aviso" aria-live="polite"></div></form>',
      pie: '<button class="btn btn--primary" id="as-guardar" data-act="as-guardar" data-fecha="' + fecha + '" data-hora="' + hora + '" data-cancha="' + cancha + '">Asignar</button><button class="btn btn--ghost" data-close>Cancelar</button>'
    });
    var upd = function () {
      var m = SO.getPartido($('#as-partido').value);
      var msgs = avisoMovimiento(m, fecha, hora, cancha).filter(function (x) { return x.t !== 'info'; });
      $('#as-aviso').innerHTML = avisoHTML(msgs);
      $('#as-guardar').disabled = msgs.some(function (x) { return x.t === 'block'; });
      $('#as-guardar').textContent = msgs.some(function (x) { return x.t === 'warn'; }) ? 'Asignar igual' : 'Asignar';
    };
    $('#as-partido').addEventListener('change', upd);
    upd();
  }

  /* ---------------------------------------------------------------
     CARGAR RESULTADO
     --------------------------------------------------------------- */
  /** Sólo se cargan partidos en juego o ya iniciados (fecha pasada, u hoy con hora ≤ ahora de la maqueta). */
  function cargable(m) { return m.estado === 'en_juego' || m.estado === 'finalizado' || pasado(m.fecha, m.hora); }
  function matchRow(m) {
    var ok = cargable(m);
    return '<button type="button" class="pn-match' + (state.res.sel === m.id ? ' is-sel' : '') + '" data-act="res-sel" data-id="' + m.id + '"' + (ok ? '' : ' disabled aria-disabled="true"') + '>' +
      '<span class="pn-match__time"><b>' + m.hora + '</b><small>C' + m.cancha + '</small></span>' +
      '<span class="pn-match__who"><span>' + esc(nom(m.a)) + '</span><span>' + esc(nom(m.b)) + '</span><small>' + esc(catDe(m.categoria).corto) + ' · ' + esc(SO.fmt.instancia(m)) + '</small>' +
        (ok ? '' : '<small class="pn-match__nota">Todavía no se jugó</small>') + '</span>' +
      ui.statusPill(m) + '</button>';
  }
  function listaPendientes() {
    var f = { estado: ['en_juego', 'programado'], fase: 'grupos' };
    if (state.res.cat) f.categoria = state.res.cat;
    return SO.partidosDe(f).filter(function (m) { return m.a && m.b; });
  }
  function listaResHTML() {
    var todos = listaPendientes();
    var vivos = todos.filter(function (m) { return m.estado === 'en_juego'; });
    var hoy = todos.filter(function (m) { return m.estado === 'programado' && m.fecha === SO.hoy; });
    var manana = sumarDia(SO.hoy, 1);
    var prox = todos.filter(function (m) { return m.estado === 'programado' && m.fecha > SO.hoy; });
    var proxVis = state.res.all ? prox : prox.filter(function (m) { return m.fecha === manana; });
    var cargados = SO.partidosDe({ fecha: SO.hoy, estado: 'finalizado', fase: 'grupos' }).filter(function (m) { return !state.res.cat || m.categoria === state.res.cat; }).reverse().slice(0, 4);
    function bloque(t, arr, extra) {
      return arr.length ? '<div><h3>' + t + extra + '</h3><div class="pn-matches">' + arr.map(matchRow).join('') + '</div></div>' : '';
    }
    var html = bloque('<span class="live-dot"></span> En juego ahora', vivos, ' · ' + vivos.length) +
      bloque('Hoy · más tarde', hoy, ' · ' + hoy.length) +
      bloque('Próximos días', proxVis, ' · ' + proxVis.length) +
      (!state.res.all && prox.length > proxVis.length ? '<button type="button" class="btn btn--ghost btn--sm pn-more" data-act="res-todos">Ver los ' + (prox.length - proxVis.length) + ' partidos siguientes</button>' : '') +
      bloque('Cargados hoy (para corregir)', cargados, '');
    return html || '<div class="pn-empty"><strong>No hay partidos pendientes</strong>En esta categoría ya se cargó todo lo que se jugó.</div>';
  }
  function formHTML(m) {
    var pa = SO.participante(m.a), pb = SO.participante(m.b), c = catDe(m.categoria);
    var yaCargado = m.estado === 'finalizado';
    var s = yaCargado && !m.wo ? m.sets : [];
    function v(set, lado) { return s[set] ? s[set][lado] : ''; }
    function inp(set, lado) {
      return '<input class="input set-input" type="number" inputmode="numeric" pattern="[0-9]*" min="0" max="99" step="1" data-set="' + set + '" data-lado="' + lado + '" value="' + v(set, lado) + '" aria-label="Games de ' + esc(lado === 0 ? pa.nombreCorto : pb.nombreCorto) + ' en el ' + (set === 2 ? 'súper tie-break' : 'set ' + (set + 1)) + '" ' + (set === 2 ? 'disabled' : '') + '>';
    }
    var vivo = m.estado === 'en_juego' ?
      '<div class="pn-live-now"><span class="live-dot"></span><span>Marcador en cancha ahora: <b>' + esc(SO.resultado(m)) + '</b>' + (m.vivo && m.vivo.puntos ? ' · game ' + esc(m.vivo.puntos.join('-')) : '') + '</span></div>' : '';
    return '<div class="panel-card"><div class="pn-form-head"><div><h2 class="panel-card__title">' + (yaCargado ? 'Corregir resultado' : 'Cargar resultado') + '</h2>' +
      '<p>' + esc(c.corto) + ' · ' + esc(SO.fmt.instancia(m)) + ' · ' + esc(SO.fmt.fechaCorta(m.fecha)) + ' ' + m.hora + ' · Cancha ' + m.cancha + '</p></div>' + ui.statusPill(m) + '</div>' +
      '<form class="form mt-4" id="res-form" data-id="' + m.id + '" onsubmit="return false">' + vivo +
        '<div id="res-sets"><div class="pn-score" id="pn-score">' +
          '<span class="pn-score__col">Set 1</span><span class="pn-score__col">Set 2</span><span class="pn-score__col" id="col-stb">Súper TB<small>a 10 puntos</small></span>' +
          '<div class="pn-score__name"><span class="tag">A</span><span>' + esc(pa.nombre) + '</span></div>' + inp(0, 0) + inp(1, 0) + inp(2, 0) +
          '<div class="pn-score__name is-b"><span class="tag">B</span><span>' + esc(pb.nombre) + '</span></div>' + inp(0, 1) + inp(1, 1) + inp(2, 1) +
        '</div></div>' +
        '<div class="pn-wo"><label class="check"><input type="checkbox" id="wo-check"' + (yaCargado && m.wo ? ' checked' : '') + '> El partido terminó por WO</label></div>' +
        '<div class="pn-wo-pick" id="wo-pick" hidden><label><input type="radio" name="wo-gana" value="a"' + (m.wo && m.ganador === 'a' ? ' checked' : '') + '><span>Gana ' + esc(pa.nombreCorto) + '</span></label>' +
          '<label><input type="radio" name="wo-gana" value="b"' + (m.wo && m.ganador === 'b' ? ' checked' : '') + '><span>Gana ' + esc(pb.nombreCorto) + '</span></label></div>' +
        '<div class="pn-preview" id="res-prev" aria-live="polite"></div>' +
        '<div class="btn-row"><button type="button" class="btn btn--primary btn--lg" id="res-guardar" data-act="res-guardar" data-id="' + m.id + '" disabled>' + ico('check') + ' Guardar y publicar</button>' +
        '<button type="button" class="btn btn--ghost btn--lg" data-act="res-volver">Cancelar</button></div>' +
      '</form></div>';
  }
  function setValido(x, y) {
    var hi = Math.max(x, y), lo = Math.min(x, y);
    return (hi === 6 && lo <= 4) || (hi === 7 && (lo === 5 || lo === 6));
  }
  function leerForm() {
    var f = $('#res-form'); if (!f) return null;
    var pa = nom(SO.getPartido(f.getAttribute('data-id')).a), pb = nom(SO.getPartido(f.getAttribute('data-id')).b);
    if ($('#wo-check').checked) {
      var g = $('input[name=wo-gana]:checked');
      if (!g) return { ok: false, msg: 'Elegí quién gana por WO.', neutro: true };
      var a = g.value === 'a';
      return { ok: true, wo: true, ganador: g.value, sets: a ? [[6, 0], [6, 0]] : [[0, 6], [0, 6]], txt: 'WO · gana <strong>' + esc(a ? pa : pb) + '</strong>' };
    }
    function val(set, lado) {
      var el = $('input[data-set="' + set + '"][data-lado="' + lado + '"]');
      var t = el.value.trim();
      return t === '' ? NaN : +t;
    }
    var sets = [], bad = {}, falta = false;
    for (var i = 0; i < 2; i++) {
      var x = val(i, 0), y = val(i, 1);
      if (isNaN(x) || isNaN(y)) { falta = true; continue; }
      if (x < 0 || y < 0 || x % 1 || y % 1 || !setValido(x, y)) return { ok: false, bad: i, msg: 'Set ' + (i + 1) + ': ' + x + '-' + y + ' no es un resultado válido (se juega a 6; 7-5 o 7-6 para cerrar).' };
      sets.push([x, y]);
    }
    if (falta) return { ok: false, msg: 'Cargá los games de cada set.', neutro: true, sets: sets };
    var wa = sets.filter(function (s) { return s[0] > s[1]; }).length;
    if (wa === 1) {
      var p = val(2, 0), q = val(2, 1);
      if (isNaN(p) || isNaN(q)) return { ok: false, msg: 'Van 1 set cada uno: cargá el súper tie-break.', neutro: true, stb: true };
      var hi = Math.max(p, q), lo = Math.min(p, q);
      var okStb = p % 1 === 0 && q % 1 === 0 && lo >= 0 && ((hi === 10 && lo <= 8) || (hi > 10 && hi - lo === 2));
      if (!okStb) return { ok: false, bad: 2, stb: true, msg: 'Súper tie-break ' + p + '-' + q + ': se juega a 10 con diferencia de 2.' };
      sets.push([p, q]);
    }
    var ga = sets.filter(function (s) { return s[0] > s[1]; }).length;
    var gan = ga > sets.length - ga ? 'a' : 'b';
    return { ok: true, sets: sets, ganador: gan, stb: sets.length === 3, txt: 'Gana <strong>' + esc(gan === 'a' ? pa : pb) + '</strong> · <strong>' + sets.map(function (s) { return s[0] + '-' + s[1]; }).join(' ') + '</strong>' };
  }
  function actualizarForm() {
    var f = $('#res-form'); if (!f) return;
    var wo = $('#wo-check').checked;
    $('#wo-pick').hidden = !wo;
    $('#res-sets').hidden = wo;
    // El súper tie-break sólo se habilita si van 1 set cada uno
    var s0a = $('input[data-set="0"][data-lado="0"]').value, s0b = $('input[data-set="0"][data-lado="1"]').value;
    var s1a = $('input[data-set="1"][data-lado="0"]').value, s1b = $('input[data-set="1"][data-lado="1"]').value;
    var tres = false;
    if (s0a !== '' && s0b !== '' && s1a !== '' && s1b !== '') {
      var w0 = +s0a > +s0b, w1 = +s1a > +s1b;
      tres = (+s0a !== +s0b) && (+s1a !== +s1b) && w0 !== w1;
    }
    $$('input[data-set="2"]', f).forEach(function (el) { el.disabled = !tres; if (!tres) el.value = ''; });
    var r = leerForm();
    $$('.set-input', f).forEach(function (el) { el.classList.remove('is-bad', 'is-win'); });
    var prev = $('#res-prev');
    if (r.ok) {
      prev.className = 'pn-preview is-ok'; prev.innerHTML = ico('check', 20) + '<span>' + r.txt + '</span>';
    } else if (r.neutro) {
      prev.className = 'pn-preview'; prev.innerHTML = '<span class="muted">' + esc(r.msg) + '</span>';
    } else {
      prev.className = 'pn-preview is-bad'; prev.innerHTML = '<span>' + esc(r.msg) + '</span>';
      $$('input[data-set="' + r.bad + '"]', f).forEach(function (el) { el.classList.add('is-bad'); });
    }
    $('#res-guardar').disabled = !r.ok;
  }
  function posiciones(cat, grupo) {
    var o = {};
    SO.tablaGrupo(cat, grupo).forEach(function (f) { o[f.id] = { pos: f.pos, g: f.g, p: f.p, pj: f.pj }; });
    return o;
  }
  function guardarResultado(id) {
    var m = SO.getPartido(id), r = leerForm();
    if (!m || !cargable(m)) { ui.toast('Ese partido todavía no se jugó.', 'error'); return; }
    if (!r || !r.ok) { ui.toast('Revisá los games cargados.', 'error'); return; }
    var antes = posiciones(m.categoria, m.grupo);
    m.sets = r.sets; m.ganador = r.ganador; m.wo = !!r.wo;
    m.superTiebreak = !r.wo && r.sets.length === 3;
    m.estado = 'finalizado'; m.vivo = null;
    m.duracion = r.wo ? null : (r.sets.length === 3 ? 108 : 76);
    demo.res[m.id] = { sets: m.sets, ganador: m.ganador, wo: m.wo, estado: m.estado, superTiebreak: m.superTiebreak, duracion: m.duracion };
    persistir();
    var despues = posiciones(m.categoria, m.grupo);
    var cambios = [];
    [m.a, m.b].forEach(function (pid) {
      var x = antes[pid], y = despues[pid];
      var mov = y.pos < x.pos ? ' <span class="trend trend--up">▲ sube</span>' : (y.pos > x.pos ? ' <span class="trend trend--down">▼ baja</span>' : '');
      cambios.push('<strong>' + esc(nom(pid)) + '</strong>: ' + x.pos + '° → ' + y.pos + '° · G-P ' + x.g + '-' + x.p + ' → ' + y.g + '-' + y.p + mov);
    });
    Object.keys(despues).forEach(function (pid) {
      if (pid !== m.a && pid !== m.b && antes[pid].pos !== despues[pid].pos) {
        cambios.push('<strong>' + esc(nom(pid)) + '</strong>: ' + antes[pid].pos + '° → ' + despues[pid].pos + '°' + (despues[pid].pos < antes[pid].pos ? ' <span class="trend trend--up">▲ sube</span>' : ' <span class="trend trend--down">▼ baja</span>'));
      }
    });
    var gan = m.ganador, per = gan === 'a' ? 'b' : 'a';
    state.res.saved = { id: m.id, cambios: cambios };
    state.res.sel = null;
    log('Resultado publicado: <b>' + esc(nom(m[gan])) + '</b> d. ' + esc(nom(m[per])) + ' ' + esc(SO.resultado(m, gan)), 'res');
    ui.toast('Publicado en el sitio', 'ok', 3600);
    rerender();
    var det = $('#res-detail'); if (det && det.scrollIntoView) det.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }
  function guardadoHTML() {
    var sv = state.res.saved, m = SO.getPartido(sv.id), c = catDe(m.categoria);
    var filas = SO.tablaGrupo(m.categoria, m.grupo), ids = [m.a, m.b];
    return '<div class="panel-card pn-saved"><div class="pn-saved__ok"><span class="ico">' + ico('check', 24) + '</span><div><h2>Resultado guardado</h2><p class="small muted">' + esc(vsTxt(m)) + ' · ' + esc(SO.resultado(m, m.ganador)) + '</p></div></div>' +
      '<ul class="pn-checks mt-4"><li>Publicado en el sitio: ya figura en Fixture y en el perfil de los jugadores.</li>' +
      '<li>Tabla de ' + esc(SO.fmt.instancia(m)) + ' recalculada al instante.</li><li>Ranking de la 2da Edición actualizado.</li></ul>' +
      '<ul class="pn-cambios">' + sv.cambios.map(function (x) { return '<li>' + x + '</li>'; }).join('') + '</ul>' +
      '</div>' +
      '<div class="panel-card"><div class="panel-card__head"><h2 class="panel-card__title">Así queda la zona · ' + esc(c.corto) + '</h2></div><div id="zona-tabla">' + ui.tablaZona(m.categoria, m.grupo, { titulo: false }) + '</div></div>' +
      '<div class="btn-row"><button class="btn btn--primary" data-act="res-sig">Cargar el siguiente partido</button>' +
      '<button class="btn btn--ghost" data-act="res-sel" data-id="' + m.id + '">Corregir este resultado</button>' +
      '<button class="btn btn--ghost" data-act="ir-placa-res">' + ico('image') + ' Armar placa de resultados</button></div>' +
      '<span class="visually-hidden" id="zona-ids" data-ids="' + (ids.join(',')) + '"></span>';
  }
  function marcarFilasZona() {
    var z = $('#zona-ids'); if (!z) return;
    var sv = state.res.saved, m = SO.getPartido(sv.id);
    var ids = z.getAttribute('data-ids').split(',');
    SO.tablaGrupo(m.categoria, m.grupo).forEach(function (f, i) {
      if (ids.indexOf(f.id) >= 0) { var tr = $('#zona-tabla tbody tr:nth-child(' + (i + 1) + ')'); if (tr) tr.classList.add('is-flash'); }
    });
  }
  RENDER.resultados = function () {
    var sel = state.res.sel ? SO.getPartido(state.res.sel) : null;
    var detalle;
    if (sel) detalle = '<button type="button" class="btn btn--link btn--sm pn-back pn-res-back" data-act="res-volver">' + ico('arrow-left', 16) + ' Volver a la lista</button>' + formHTML(sel);
    else if (state.res.saved) detalle = '<button type="button" class="btn btn--link btn--sm pn-back pn-res-back" data-act="res-volver">' + ico('arrow-left', 16) + ' Volver a la lista</button>' + guardadoHTML();
    else detalle = '<div class="pn-empty pn-res-empty"><strong>Elegí un partido de la lista</strong>Cargás los sets, guardás, y la tabla de la zona se actualiza y se publica en el sitio al instante.</div>';
    $('#resultados').innerHTML =
      '<div class="pn-res' + (sel || state.res.saved ? ' has-detail' : '') + '">' +
        '<div class="pn-res-list"><div class="panel-card"><div class="pn-card-pills">' + pillsCat(state.res.cat, 'res-cat', true) + '</div></div><div id="res-lista" class="stack">' + listaResHTML() + '</div></div>' +
        '<div class="pn-res-detail" id="res-detail">' + detalle + '</div>' +
      '</div>';
    if (sel) {
      actualizarForm();
    } else { marcarFilasZona(); }
  };
  function seleccionarPartido(id) {
    var m = SO.getPartido(id);
    if (!m || !cargable(m)) { ui.toast('Ese partido todavía no se jugó: se carga cuando empieza.', 'info'); return; }
    state.res.sel = id; state.res.saved = null;
    RENDER.resultados(); refrescarEstado();
    var det = $('#res-detail'); if (det && det.scrollIntoView) det.scrollIntoView({ behavior: 'smooth', block: 'start' });
    var primero = $('#res-form input[data-set="0"][data-lado="0"]');
    if (primero && !(window.matchMedia && window.matchMedia('(pointer: coarse)').matches)) primero.focus({ preventScroll: true });
  }

  /* ---------------------------------------------------------------
     RANKING
     --------------------------------------------------------------- */
  function rankingCalculado(cat, puntos) {
    var base = SO.ranking(cat);
    var filas = base.map(function (r) {
      var p1 = r.ed1Ronda ? (puntos[r.ed1Ronda] || 0) : 0;
      var p2 = puntos.grupos + r.ed2Victorias * puntos.victoria;
      return { r: r, ed1: p1, ed2: p2, total: p1 + p2 };
    });
    filas.sort(function (x, y) { return (y.total - x.total) || (y.ed2 - x.ed2) || x.r.participante.nombre.localeCompare(y.r.participante.nombre); });
    filas.forEach(function (f, i) { f.pos = i + 1; });
    return filas;
  }
  function rankPreviewHTML() {
    var slug = state.rank.cat;
    var nuevo = rankingCalculado(slug, state.puntos), viejo = {};
    rankingCalculado(slug, state.puntosOrig).forEach(function (f) { viejo[f.r.id] = f.pos; });
    var filas = nuevo.map(function (f) {
      var d = viejo[f.r.id] - f.pos;
      var tr = d > 0 ? '<span class="trend trend--up">▲' + d + '</span>' : (d < 0 ? '<span class="trend trend--down">▼' + (-d) + '</span>' : '<span class="trend trend--same">=</span>');
      var p = f.r.participante;
      var av = '<span class="avatar-stack">' + p.jugadores.map(function (j) { return ui.avatar(j, { size: 'sm' }); }).join('') + '</span>';
      var cls = (f.pos <= 8 ? 'is-masters' : '') + (f.pos === 1 ? ' is-top1' : '') + (f.pos === 8 ? ' is-cutoff' : '');
      return '<tr class="' + cls + '"><td class="col-pos">' + f.pos + '</td><td class="col-name"><span class="table__player">' + av + '<span class="name">' + esc(p.nombre) + '</span></span></td>' +
        '<td>' + f.ed1 + '</td><td class="col-live">' + f.ed2 + '</td><td class="col-strong">' + f.total + '</td><td>' + tr + '</td></tr>';
    }).join('');
    return '<div class="table-wrap"><table class="table table--ranking pn-rank-table"><thead><tr><th>#</th><th class="col-name">Jugador</th><th>1ra Ed.</th><th>2da Ed.</th><th>Total</th><th title="Variación contra la tabla de puntos publicada">Δ</th></tr></thead><tbody>' + filas + '</tbody></table></div>' +
      '<p class="table-legend"><span><i></i>Top 8: clasifican al Masters Sur Open</span><span>Δ compara contra la tabla de puntos publicada.</span></p>';
  }
  RENDER.ranking = function () {
    var hayCambios = SO.puntosRonda.some(function (p) { return state.puntos[p.clave] !== state.puntosOrig[p.clave]; });
    var filas = SO.puntosRonda.map(function (p) {
      var ch = state.puntos[p.clave] !== state.puntosOrig[p.clave];
      return '<div class="pn-pts__row' + (ch ? ' is-changed' : '') + '" data-row="' + p.clave + '"><div><strong>' + esc(p.ronda) + '</strong><small>' + (p.extra ? 'Se suman por cada partido ganado' : (p.clave === 'grupos' ? 'Por participar de la fase de grupos' : 'Puntos por llegar a esta instancia')) + '</small></div>' +
        '<div class="num-stepper"><button type="button" data-act="pt-step" data-clave="' + p.clave + '" data-d="-5" aria-label="Restar 5 puntos a ' + esc(p.ronda) + '">−</button>' +
        '<input type="number" inputmode="numeric" min="0" max="5000" step="5" data-pt="' + p.clave + '" value="' + state.puntos[p.clave] + '" aria-label="Puntos: ' + esc(p.ronda) + '">' +
        '<button type="button" data-act="pt-step" data-clave="' + p.clave + '" data-d="5" aria-label="Sumar 5 puntos a ' + esc(p.ronda) + '">+</button></div></div>';
    }).join('');
    $('#ranking').innerHTML =
      '<div class="pn-split pn-split--narrow">' +
        '<div class="panel-card"><div class="panel-card__head"><div><h2 class="panel-card__title">Puntos por ronda</h2><p class="xsmall muted">Editá los valores y mirá cómo cambia el ranking.</p></div>' +
          '<span class="badge ' + (hayCambios ? 'badge--warn badge--dot' : 'badge--ok badge--dot') + '" id="rank-badge">' + (hayCambios ? 'Cambios sin publicar' : 'Publicado') + '</span></div>' +
          '<div class="pn-pts" id="pn-pts">' + filas + '</div>' +
          '<div class="btn-row mt-4"><button class="btn btn--primary" data-act="rank-publicar"' + (hayCambios ? '' : ' disabled') + ' id="rank-pub">Publicar ranking</button><button class="btn btn--ghost" data-act="rank-reset"' + (hayCambios ? '' : ' disabled') + ' id="rank-reset">Restaurar</button></div></div>' +
        '<div class="panel-card"><div class="panel-card__head"><h2 class="panel-card__title">Vista previa del ranking</h2><span class="chip chip--outline">Top 8 al Masters</span></div>' +
          '<div class="pn-card-pills mb-4">' + pillsCat(state.rank.cat, 'rank-cat') + '</div><div id="rank-prev">' + rankPreviewHTML() + '</div></div>' +
      '</div>';
  };
  function ptsCambio() {
    var hay = SO.puntosRonda.some(function (p) { return state.puntos[p.clave] !== state.puntosOrig[p.clave]; });
    $('#rank-prev').innerHTML = rankPreviewHTML();
    var b = $('#rank-badge');
    b.className = 'badge ' + (hay ? 'badge--warn badge--dot' : 'badge--ok badge--dot'); b.textContent = hay ? 'Cambios sin publicar' : 'Publicado';
    $('#rank-pub').disabled = !hay; $('#rank-reset').disabled = !hay;
    SO.puntosRonda.forEach(function (p) {
      var row = $('[data-row="' + p.clave + '"]'); if (row) row.classList.toggle('is-changed', state.puntos[p.clave] !== state.puntosOrig[p.clave]);
    });
  }
  function setPunto(clave, v) {
    v = Math.max(0, Math.min(5000, Math.round(+v || 0)));
    state.puntos[clave] = v;
    var inp = $('input[data-pt="' + clave + '"]'); if (inp && +inp.value !== v && doc.activeElement !== inp) inp.value = v;
    ptsCambio();
  }

  /* ---------------------------------------------------------------
     CONTENIDO: placas + sponsors
     --------------------------------------------------------------- */
  var TIPOS = [
    { id: 'cuadros', t: 'Cuadros', s: 'Zonas y jugadores' },
    { id: 'posiciones', t: 'Posiciones', s: 'Tabla de cada zona' },
    { id: 'resultados', t: 'Resultados del día', s: 'Para el cierre de la jornada' },
    { id: 'proximos', t: 'Próximos partidos', s: 'Programación del día' }
  ];
  var ABREV = { 'caballeros-semipro': 'CAB SP', 'caballeros-amateur': 'CAB AM', 'damas-semipro': 'DAM SP', 'mixto-semipro': 'MIX SP' };
  function placaShell(titulo, sub, bodyHTML, cls) {
    return '<div class="placa ' + (cls || '') + '" role="img" aria-label="Placa para Instagram: ' + esc(titulo) + '"><div class="placa__inner">' +
      '<div class="placa__head">' + ui.logoImg(54, 'placa__logo') + '<div class="placa__brand">' + ui.semipro() + '<br>' + ui.lockup() + '</div></div>' +
      '<div class="placa__title">' + esc(titulo) + '</div><div class="placa__sub">' + esc(sub) + '</div>' + bodyHTML +
      '<div class="placa__foot">' + ui.sponsorsPie() + '</div></div></div>';
  }
  function placaHTML() {
    var k = state.cont, tipo = k.tipo, cat = k.cat;
    if (tipo === 'cuadros') return ui.placaCuadros(cat, { titulo: 'Cuadros' });
    if (tipo === 'posiciones') return ui.placaCuadros(cat, { titulo: 'Posiciones', posiciones: true }).replace('class="placa"', 'class="placa placa--long"');
    var res = tipo === 'resultados';
    var f = { fecha: k.dia, estado: res ? 'finalizado' : 'programado' };
    if (cat) f.categoria = cat;
    var ms = SO.partidosDe(f).filter(function (m) { return m.a && m.b && !m.sinCancha; });
    var MAX = 8, extra = Math.max(0, ms.length - MAX);
    var li = ms.slice(0, MAX).map(function (m) {
      var tag = cat ? '' : '<small>' + ABREV[m.categoria] + '</small>';
      if (res) {
        var g = m.ganador, p = g === 'a' ? 'b' : 'a';
        return '<li>' + '<span>' + tag + '<strong>' + esc(nom(m[g])) + '</strong> d. ' + esc(nom(m[p])) + '</span><b>' + esc(SO.resultado(m, g)) + '</b></li>';
      }
      return '<li><span>' + tag + esc(nom(m.a)) + ' vs ' + esc(nom(m.b)) + '</span><b>' + m.hora + ' · C' + m.cancha + '</b></li>';
    }).join('');
    var sub = SO.fmt.fecha(k.dia) + ' · ' + (cat ? catDe(cat).nombre : 'Todas las categorías');
    var cuerpo = ms.length ?
      '<div class="placa__body placa__body--one"><div class="placa__group"><h4>' + (res ? 'Resultados' : 'Programación') + (extra ? ' · +' + extra + ' más en el sitio' : '') + '</h4><ol>' + li + '</ol></div></div>' :
      '<div class="placa__body placa__body--one"><p class="placa__vacio">' + (res ? 'Todavía no hay resultados para este día.' : 'No hay partidos programados este día.') + '</p></div>';
    return placaShell(res ? 'Resultados' : 'Próximos', sub, cuerpo, 'placa--lista placa--medio');
  }
  function captionDefault() {
    var k = state.cont, c = k.cat ? catDe(k.cat) : null, nombre = c ? c.nombre : 'todas las categorías';
    var tag = '#SurOpen #TenisZonaSur #SemiPro';
    var t = {
      cuadros: 'Cuadros ' + nombre + '. Así quedaron las zonas de la 2da Edición del Sur Open. ¡Mucha suerte a todos!',
      posiciones: 'Posiciones al ' + SO.fmt.diaMes(SO.hoy) + ' en ' + nombre + '. Se define quiénes pasan a la llave.',
      resultados: 'Resultados del ' + SO.fmt.fecha(k.dia) + ' (' + nombre + '). Gracias a todos los que vinieron a alentar.',
      proximos: 'Programación del ' + SO.fmt.fecha(k.dia) + ' (' + nombre + '). Los esperamos en el Complejo Deportivo Avellaneda.'
    }[k.tipo];
    return t + '\n\n' + tag;
  }
  function nombreArchivo() {
    return 'suropen-' + state.cont.tipo + '-' + (state.cont.cat || 'todas') + '.png';
  }
  function contPlaca() {
    var k = state.cont, soloCat = (k.tipo === 'cuadros' || k.tipo === 'posiciones');
    var diaSel = !soloCat ?
      '<div class="field"><label class="label" for="cont-dia">Día</label><select class="select" id="cont-dia">' + SO.dias.map(function (d) { return '<option value="' + d + '"' + (d === k.dia ? ' selected' : '') + '>' + esc(SO.fmt.fecha(d)) + (d === SO.hoy ? ' (hoy)' : '') + '</option>'; }).join('') + '</select></div>' : '';
    var key = k.tipo + '|' + k.cat + '|' + k.dia;
    if (k.captionKey !== key) { k.caption = captionDefault(); k.captionKey = key; }
    return '<div class="pn-placa"><div class="pn-placa__ctrl panel-card">' +
        '<div><span class="pn-label">Qué querés publicar</span><div class="pn-choice" role="group">' + TIPOS.map(function (t) {
          return '<button type="button" class="' + (k.tipo === t.id ? 'is-active' : '') + '" data-act="placa-tipo" data-tipo="' + t.id + '" aria-pressed="' + (k.tipo === t.id) + '">' + t.t + '<small>' + t.s + '</small></button>';
        }).join('') + '</div></div>' +
        '<div><span class="pn-label">Categoría</span><div class="pn-card-pills">' + pillsCat(k.cat, 'placa-cat', !soloCat) + '</div></div>' + diaSel +
        '<div class="field"><label class="label" for="cont-caption">Texto del posteo</label><textarea class="textarea" id="cont-caption" rows="4">' + esc(k.caption) + '</textarea></div>' +
        '<div class="pn-placa__btns">' +
          '<button class="btn btn--primary" data-act="placa-ig">' + ico('instagram') + ' Publicar en Instagram</button>' +
          '<button class="btn btn--dark" data-act="placa-descargar">' + ico('download') + ' Descargar imagen</button>' +
          '<button class="btn btn--wa" data-act="placa-wa">' + ico('whatsapp') + ' Compartir por WhatsApp</button>' +
        '</div><p class="xsmall muted">4:5, listo para feed de Instagram · ' + esc(nombreArchivo()) + '</p></div>' +
      '<div class="pn-placa__stage"><div class="placa-frame" id="placa-prev">' + placaHTML() + '</div></div></div>';
  }
  function contSponsors() {
    var l = SO.sponsors;
    var items = l.map(function (s, i) {
      var ini = s.nombre.split(/\s+/).map(function (w) { return w.charAt(0); }).join('').slice(0, 2).toUpperCase();
      return '<li class="pn-sp" draggable="true" data-idx="' + i + '"><span class="pn-sp__handle" aria-hidden="true">⋮⋮</span>' +
        '<span class="pn-sp__mark' + (s.rol === 'Sede' ? ' pn-sp__mark--sede' : '') + '">' + esc(ini) + '</span>' +
        '<span class="pn-sp__info"><strong>' + esc(s.nombre) + (s.bajada ? ' <span class="muted">' + esc(s.bajada) + '</span>' : '') + '</strong><small>' + esc(s.rol) + ' · ' + esc(s.rubro || 'Sin rubro') + (s.handle ? ' · ' + esc(s.handle) : '') + '</small></span>' +
        '<span class="pn-sp__btns"><button class="btn btn--ghost" data-act="sp-up" data-idx="' + i + '" aria-label="Subir ' + esc(s.nombre) + '"' + (i === 0 ? ' disabled' : '') + '>' + ico('arrow-left').replace('<svg', '<svg style="transform:rotate(90deg)"') + '</button>' +
        '<button class="btn btn--ghost" data-act="sp-down" data-idx="' + i + '" aria-label="Bajar ' + esc(s.nombre) + '"' + (i === l.length - 1 ? ' disabled' : '') + '>' + ico('arrow-left').replace('<svg', '<svg style="transform:rotate(-90deg)"') + '</button>' +
        '<button class="btn btn--ghost" data-act="sp-edit" data-idx="' + i + '" aria-label="Editar ' + esc(s.nombre) + '">' + ico('edit') + '</button>' +
        '<button class="btn btn--danger" data-act="sp-del" data-idx="' + i + '" aria-label="Quitar ' + esc(s.nombre) + '">' + ico('close') + '</button></span></li>';
    }).join('');
    return '<div class="panel-card"><div class="panel-card__head"><div><h2 class="panel-card__title">Sponsors</h2><p class="xsmall muted">El orden de esta lista es el que se ve en “Acompañan” del sitio. Arrastrá o usá las flechas.</p></div>' +
      '<button class="btn btn--sm btn--primary" data-act="sp-add">' + ico('check').replace('<path d="m5 12.5 4.5 4.5L19 7.5"/>', '<path d="M12 5v14M5 12h14"/>') + ' Agregar sponsor</button></div>' +
      (l.length ? '<ul class="pn-spons" id="pn-spons">' + items + '</ul>' : '<div class="pn-empty"><strong>Todavía no hay sponsors</strong>Agregá el primero con el botón de arriba.</div>') + '</div>';
  }
  function contSede() {
    return '<div class="pn-placa"><div class="pn-placa__ctrl panel-card"><div><h2 class="panel-card__title">Colores de la sede</h2>' +
      '<p class="small muted">Elegí el color del club que recibe la edición. Cambian el sitio y las placas de Instagram. El escudo, la lima y el tablero quedan siempre iguales.</p></div>' +
      ui.selectorSede() + '<div><a class="btn btn--dark" href="index.html">Ver el sitio con estos colores</a></div></div>' +
      '<div class="pn-placa__stage"><div class="placa-frame">' + ui.placaCuadros(SO.categorias[0].slug, { titulo: 'Cuadros' }) + '</div></div></div>';
  }
  RENDER.contenido = function () {
    var t = state.cont.tab;
    $('#contenido').innerHTML =
      '<div class="tabs pn-tabs" role="tablist" style="--n:3">' +
        '<button type="button" class="tab' + (t === 'placa' ? ' is-active' : '') + '" role="tab" aria-selected="' + (t === 'placa') + '" data-act="cont-tab" data-tab="placa">Publicar placa</button>' +
        '<button type="button" class="tab' + (t === 'sponsors' ? ' is-active' : '') + '" role="tab" aria-selected="' + (t === 'sponsors') + '" data-act="cont-tab" data-tab="sponsors">Sponsors<small>' + SO.sponsors.length + '</small></button>' +
        '<button type="button" class="tab' + (t === 'sede' ? ' is-active' : '') + '" role="tab" aria-selected="' + (t === 'sede') + '" data-act="cont-tab" data-tab="sede">Colores de la sede</button></div>' +
      '<div id="cont-body">' + (t === 'placa' ? contPlaca() : t === 'sede' ? contSede() : contSponsors()) + '</div>';
  };
  function formSponsor(idx) {
    var s = idx >= 0 ? SO.sponsors[idx] : { nombre: '', bajada: '', handle: '', url: '', rol: 'Acompaña', rubro: '' };
    ui.modal.open({
      titulo: idx >= 0 ? 'Editar sponsor' : 'Nuevo sponsor',
      html: '<form class="form" id="sp-form" onsubmit="return false" novalidate>' +
        '<div class="field"><label class="label" for="sp-nombre">Nombre <span class="req">*</span></label><input class="input" id="sp-nombre" value="' + esc(s.nombre) + '" autocomplete="off"><span class="field__error" id="sp-err" hidden>Poné el nombre del sponsor.</span></div>' +
        '<div class="field--row field"><div class="field"><label class="label" for="sp-bajada">Bajada</label><input class="input" id="sp-bajada" value="' + esc(s.bajada || '') + '" placeholder="Strings &amp; Grips"></div>' +
        '<div class="field"><label class="label" for="sp-rol">Rol</label><select class="select" id="sp-rol">' + ['Acompaña', 'Sede', 'Principal'].map(function (r) { return '<option' + (r === s.rol ? ' selected' : '') + '>' + r + '</option>'; }).join('') + '</select></div></div>' +
        '<div class="field"><label class="label" for="sp-rubro">Rubro</label><input class="input" id="sp-rubro" value="' + esc(s.rubro || '') + '" placeholder="Indumentaria, encordados…"></div>' +
        '<div class="field--row field"><div class="field"><label class="label" for="sp-handle">Instagram</label><input class="input" id="sp-handle" value="' + esc(s.handle || '') + '" placeholder="@usuario" autocapitalize="none"></div>' +
        '<div class="field"><label class="label" for="sp-url">Link</label><input class="input" id="sp-url" value="' + esc(s.url || '') + '" placeholder="https://…" inputmode="url" autocapitalize="none"></div></div></form>',
      pie: '<button class="btn btn--primary" data-act="sp-save" data-idx="' + idx + '">Guardar</button><button class="btn btn--ghost" data-close>Cancelar</button>'
    });
    var n = $('#sp-nombre'); if (n) n.focus();
  }
  function guardarSponsor(idx) {
    var nombre = $('#sp-nombre').value.trim();
    if (!nombre) { $('#sp-err').hidden = false; $('#sp-nombre').closest('.field').classList.add('is-error'); $('#sp-nombre').focus(); return; }
    var h = $('#sp-handle').value.trim();
    if (h && h.charAt(0) !== '@') h = '@' + h;
    var o = { nombre: nombre, bajada: $('#sp-bajada').value.trim() || undefined, handle: h, url: $('#sp-url').value.trim(), rol: $('#sp-rol').value, rubro: $('#sp-rubro').value.trim() };
    if (idx >= 0) { var viejo = SO.sponsors[idx]; if (viejo.foto) o.foto = viejo.foto; if (viejo.corto && viejo.nombre === nombre) o.corto = viejo.corto; SO.sponsors[idx] = o; ui.toast('Sponsor actualizado: ' + nombre, 'ok'); }
    else { SO.sponsors.push(o); ui.toast('Sponsor agregado: ' + nombre + '. Ya figura en el sitio.', 'ok'); }
    if (o.bajada === undefined) delete o.bajada;
    guardarSponsors();
    log('Sponsors actualizados: <b>' + esc(nombre) + '</b>', 'pub');
    ui.modal.close(); RENDER.contenido();
  }
  function moverSponsor(i, j) {
    var l = SO.sponsors; if (j < 0 || j >= l.length || i === j) return;
    var x = l.splice(i, 1)[0]; l.splice(j, 0, x);
    guardarSponsors();
    RENDER.contenido();
    ui.toast('Orden actualizado en el sitio.', 'ok', 1800);
  }
  function simular(btn, ocupado, ok, tipo) {
    if (btn.classList.contains('is-busy')) return;
    btn.classList.add('is-busy');
    setTimeout(function () {
      btn.classList.remove('is-busy');
      ui.toast(ok, tipo || 'ok', 4200);
    }, ocupado);
  }

  /* ---------------------------------------------------------------
     Eventos (delegados)
     --------------------------------------------------------------- */
  var ACT = {
    /* demo */
    'demo-reset': function () {
      ui.modal.open({
        titulo: 'Reiniciar demo',
        html: '<p>Se borran los resultados, reprogramaciones, inscripciones, puntos y sponsors que cargaste en esta sesión, y el panel y el sitio vuelven a los datos originales de la maqueta.</p>',
        pie: '<button class="btn btn--danger" data-act="demo-reset-ok">Reiniciar</button><button class="btn btn--ghost" data-close>Cancelar</button>'
      });
    },
    'demo-reset-ok': function () { SO.demo.borrar(); window.location.reload(); },
    /* inscripciones */
    'ins-tab': function (el) { state.ins.tab = el.getAttribute('data-tab'); RENDER.inscripciones(); },
    'ins-cat': function (el) { state.ins.cat = el.getAttribute('data-cat'); RENDER.inscripciones(); },
    'ins-aprobar': function (el) { cambiarIns(el.getAttribute('data-id'), 'aprobada'); },
    'ins-rechazar': function (el) { cambiarIns(el.getAttribute('data-id'), 'rechazada'); },
    'ins-volver': function (el) { cambiarIns(el.getAttribute('data-id'), 'pendiente'); },
    'ins-ver': function (el) { verIns(el.getAttribute('data-id')); },
    'ins-todas': aprobarPagas,
    /* cuadros */
    'cuadro-cat': function (el) { state.cuadroCat = el.getAttribute('data-cat'); state.pick = null; RENDER.cuadros(); },
    'sortear': sortear,
    'llave': generarLlave,
    'publicar-cuadro': publicarCuadro,
    'pick': function (el) { pickJugador(el.getAttribute('data-id')); },
    'pick-cancel': function () { state.pick = null; RENDER.cuadros(); },
    'ir-placa': function (el) { state.cont.tab = 'placa'; state.cont.tipo = 'cuadros'; state.cont.cat = el.getAttribute('data-cat'); ir('contenido'); },
    /* programación */
    'dia': function (el) { state.prog.dia = el.getAttribute('data-dia'); RENDER.programacion(); },
    'rep': function (el) { abrirReprogramar(el.getAttribute('data-id')); },
    'rep-guardar': function (el) { guardarMovimiento(SO.getPartido(el.getAttribute('data-id')), leerRep()); },
    'rep-quitar': function (el) {
      var m = SO.getPartido(el.getAttribute('data-id')); marcarSinCancha(m, true); persistir();
      ui.modal.close(); ui.toast('Partido sacado de la grilla: quedó sin cancha.', 'info'); rerender();
    },
    'asignar-libre': function (el) { asignarLibre(el.getAttribute('data-fecha'), el.getAttribute('data-hora'), +el.getAttribute('data-cancha')); },
    'as-guardar': function (el) {
      var m = SO.getPartido($('#as-partido').value);
      guardarMovimiento(m, { fecha: el.getAttribute('data-fecha'), hora: el.getAttribute('data-hora'), cancha: +el.getAttribute('data-cancha') });
    },
    /* resultados */
    'res-cat': function (el) { state.res.cat = el.getAttribute('data-cat'); state.res.sel = null; RENDER.resultados(); },
    'res-sel': function (el) { seleccionarPartido(el.getAttribute('data-id')); },
    'res-todos': function () { state.res.all = true; $('#res-lista').innerHTML = listaResHTML(); },
    'res-volver': function () { state.res.sel = null; state.res.saved = null; RENDER.resultados(); window.scrollTo(0, 0); },
    'res-guardar': function (el) { guardarResultado(el.getAttribute('data-id')); },
    'res-sig': function () {
      var lista = listaPendientes();
      var sig = lista.filter(function (m) { return m.estado === 'en_juego'; })[0] || lista.filter(cargable)[0];
      if (sig) seleccionarPartido(sig.id); else { state.res.saved = null; RENDER.resultados(); }
    },
    'ir-placa-res': function () { state.cont.tab = 'placa'; state.cont.tipo = 'resultados'; state.cont.cat = ''; state.cont.dia = SO.hoy; ir('contenido'); },
    /* ranking */
    'rank-cat': function (el) { state.rank.cat = el.getAttribute('data-cat'); RENDER.ranking(); },
    'pt-step': function (el) { setPunto(el.getAttribute('data-clave'), state.puntos[el.getAttribute('data-clave')] + (+el.getAttribute('data-d'))); },
    'rank-reset': function () { Object.keys(state.puntosOrig).forEach(function (k) { state.puntos[k] = state.puntosOrig[k]; }); RENDER.ranking(); ui.toast('Valores restaurados.', 'info', 2000); },
    'rank-publicar': function () {
      SO.puntosRonda.forEach(function (p) { p.puntos = state.puntos[p.clave]; state.puntosOrig[p.clave] = state.puntos[p.clave]; demo.puntos[p.clave] = p.puntos; });
      persistir();
      ui.toast('Ranking actualizado en el sitio con la nueva tabla de puntos.', 'ok', 3800);
      log('Tabla de puntos del ranking actualizada y publicada', 'pub');
      RENDER.ranking(); refrescarEstado();
    },
    /* contenido */
    'cont-tab': function (el) { state.cont.tab = el.getAttribute('data-tab'); RENDER.contenido(); },
    'placa-tipo': function (el) {
      var t = el.getAttribute('data-tipo'); state.cont.tipo = t;
      if ((t === 'cuadros' || t === 'posiciones') && !state.cont.cat) state.cont.cat = SO.categorias[0].slug;
      if (t === 'resultados') { state.cont.dia = SO.hoy; state.cont.cat = ''; }
      if (t === 'proximos') { state.cont.dia = sumarDia(SO.hoy, 1); state.cont.cat = ''; }
      RENDER.contenido();
    },
    'placa-cat': function (el) { state.cont.cat = el.getAttribute('data-cat'); RENDER.contenido(); },
    'placa-descargar': function (el) { simular(el, 900, 'Imagen lista: ' + nombreArchivo() + ' (simulado, no se descarga nada en la maqueta).', 'info'); },
    'placa-wa': function (el) { simular(el, 700, 'Se abriría WhatsApp con la placa adjunta y el texto del posteo (simulado).', 'info'); },
    'placa-ig': function (el) {
      simular(el, 1100, 'Placa publicada en @suropen.tenis (simulado).', 'ok');
      log('Placa «' + esc((TIPOS.filter(function (t) { return t.id === state.cont.tipo; })[0] || {}).t) + '» publicada en <b>@suropen.tenis</b>', 'pub');
    },
    'sp-up': function (el) { var i = +el.getAttribute('data-idx'); moverSponsor(i, i - 1); },
    'sp-down': function (el) { var i = +el.getAttribute('data-idx'); moverSponsor(i, i + 1); },
    'sp-add': function () { formSponsor(-1); },
    'sp-edit': function (el) { formSponsor(+el.getAttribute('data-idx')); },
    'sp-save': function (el) { guardarSponsor(+el.getAttribute('data-idx')); },
    'sp-del': function (el) {
      var i = +el.getAttribute('data-idx'), s = SO.sponsors[i];
      ui.modal.open({
        titulo: 'Quitar sponsor',
        html: '<p>¿Querés quitar a <strong>' + esc(s.nombre) + '</strong> del sitio? Dejan de mostrarse su logo y su link.</p>',
        pie: '<button class="btn btn--danger" data-act="sp-del-ok" data-idx="' + i + '">Quitar</button><button class="btn btn--ghost" data-close>Cancelar</button>'
      });
    },
    'sp-del-ok': function (el) {
      var i = +el.getAttribute('data-idx'), s = SO.sponsors.splice(i, 1)[0];
      guardarSponsors();
      ui.modal.close(); ui.toast(s.nombre + ' quitado de los sponsors.', 'info'); log('Sponsor quitado: <b>' + esc(s.nombre) + '</b>', 'pub'); RENDER.contenido();
    }
  };

  doc.addEventListener('click', function (e) {
    var el = e.target.closest('[data-act]');
    if (!el || el.disabled) return;
    var fn = ACT[el.getAttribute('data-act')];
    if (fn) { e.preventDefault(); fn(el, e); }
  });
  doc.addEventListener('input', function (e) {
    var t = e.target;
    if (t.matches && t.matches('.set-input')) {
      // avance automático entre games de los dos primeros sets (cómodo con el teclado del celu)
      if (t.value.length >= 1 && +t.getAttribute('data-set') < 2 && t.value.length === 1 && +t.value <= 7) {
        var set = +t.getAttribute('data-set'), lado = +t.getAttribute('data-lado');
        var sig = lado === 0 ? $('input[data-set="' + set + '"][data-lado="1"]') : (set === 0 ? $('input[data-set="1"][data-lado="0"]') : null);
        if (sig && !sig.disabled && sig.value === '') sig.focus();
      }
      actualizarForm();
    } else if (t.id === 'cont-caption') { state.cont.caption = t.value; }
    else if (t.matches && t.matches('[data-pt]')) { setPunto(t.getAttribute('data-pt'), t.value); }
  });
  doc.addEventListener('change', function (e) {
    var t = e.target;
    if (t.id === 'wo-check' || t.name === 'wo-gana') actualizarForm();
    else if (t.id === 'rep-fecha' || t.id === 'rep-hora' || t.id === 'rep-cancha') actualizarRep();
    else if (t.id === 'cont-dia') { state.cont.dia = t.value; RENDER.contenido(); }
    else if (t.matches && t.matches('[data-pt]')) { t.value = state.puntos[t.getAttribute('data-pt')]; }
  });
  doc.addEventListener('focusin', function (e) { if (e.target.matches && e.target.matches('.set-input')) { try { e.target.select(); } catch (err) { /* nada */ } } });

  /* Arrastrar y soltar: partidos en la grilla y sponsors en la lista */
  var arrastrando = null;
  doc.addEventListener('dragstart', function (e) {
    var cel = e.target.closest && e.target.closest('.pn-cell[data-id]');
    var sp = e.target.closest && e.target.closest('.pn-sp');
    if (cel) { arrastrando = { tipo: 'partido', id: cel.getAttribute('data-id') }; }
    else if (sp) { arrastrando = { tipo: 'sponsor', idx: +sp.getAttribute('data-idx') }; sp.classList.add('is-dragging'); }
    else return;
    if (e.dataTransfer) { e.dataTransfer.effectAllowed = 'move'; try { e.dataTransfer.setData('text/plain', 'so'); } catch (err) { /* nada */ } }
  });
  doc.addEventListener('dragover', function (e) {
    if (!arrastrando) return;
    var cel = e.target.closest && e.target.closest('.pn-cell[data-fecha]');
    var sp = e.target.closest && e.target.closest('.pn-sp');
    if ((arrastrando.tipo === 'partido' && cel) || (arrastrando.tipo === 'sponsor' && sp)) {
      e.preventDefault();
      $$('.is-drop, .is-over').forEach(function (x) { x.classList.remove('is-drop', 'is-over'); });
      (cel || sp).classList.add(cel ? 'is-drop' : 'is-over');
    }
  });
  doc.addEventListener('drop', function (e) {
    if (!arrastrando) return;
    var cel = e.target.closest && e.target.closest('.pn-cell[data-fecha]');
    var sp = e.target.closest && e.target.closest('.pn-sp');
    var a = arrastrando; arrastrando = null;
    $$('.is-drop, .is-over, .is-dragging').forEach(function (x) { x.classList.remove('is-drop', 'is-over', 'is-dragging'); });
    if (a.tipo === 'partido' && cel) {
      e.preventDefault();
      var m = SO.getPartido(a.id);
      guardarMovimiento(m, { fecha: cel.getAttribute('data-fecha'), hora: cel.getAttribute('data-hora'), cancha: +cel.getAttribute('data-cancha') });
    } else if (a.tipo === 'sponsor' && sp) {
      e.preventDefault(); moverSponsor(a.idx, +sp.getAttribute('data-idx'));
    }
  });
  doc.addEventListener('dragend', function () { arrastrando = null; $$('.is-drop, .is-over, .is-dragging').forEach(function (x) { x.classList.remove('is-drop', 'is-over', 'is-dragging'); }); });

  /* ---------------------------------------------------------------
     Arranque
     --------------------------------------------------------------- */
  window.addEventListener('hashchange', route);
  route();
})();
