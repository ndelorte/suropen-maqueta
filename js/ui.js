/* =====================================================================
   SUR OPEN — UI compartida (SO.ui)
   - Inyecta header/nav en #site-header y footer en #site-footer.
   - Inyecta el botón flotante de WhatsApp (salvo <body data-no-wa>).
   - Helpers de render que devuelven STRINGS de HTML (usar con innerHTML).
   Requiere js/data.js cargado antes.
   ===================================================================== */
(function (root) {
  'use strict';
  var SO = root.SO;
  if (!SO) throw new Error('ui.js: falta cargar js/data.js antes');
  var ui = SO.ui = SO.ui || {};
  var doc = root.document;

  /* ---------- Básicos ---------- */
  ui.esc = function (s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  };
  var esc = ui.esc;
  ui.qs = function (name) { return new URLSearchParams(root.location ? root.location.search : '').get(name); };
  ui.$ = function (sel, ctx) { return (ctx || doc).querySelector(sel); };
  ui.$$ = function (sel, ctx) { return Array.prototype.slice.call((ctx || doc).querySelectorAll(sel)); };
  ui.mount = function (target, html) {
    var el = typeof target === 'string' ? doc.querySelector(target) : target;
    if (el) {
      el.innerHTML = html;
      if (String(html).indexOf('class="pills"') >= 0) ui.centrarPillActiva(el);
    }
    return el;
  };
  /** En mobile las .pills scrollean en horizontal: deja la pill activa visible (centrada) sin mover la página. */
  ui.centrarPillActiva = function (ctx) {
    var cont = typeof ctx === 'string' ? doc.querySelector(ctx) : (ctx || doc);
    if (!cont) return;
    var bars = cont.classList && cont.classList.contains('pills') ? [cont] : ui.$$('.pills', cont);
    bars.forEach(function (bar) {
      var act = bar.querySelector('.pill.is-active');
      if (!act || bar.scrollWidth <= bar.clientWidth) return;
      var delta = act.getBoundingClientRect().left - bar.getBoundingClientRect().left;
      bar.scrollLeft = Math.max(0, bar.scrollLeft + delta - (bar.clientWidth - act.offsetWidth) / 2);
    });
  };
  /** Sólo links http(s) (los sponsors se cargan a mano en el panel); si no, ''. */
  ui.urlSegura = function (u) { return /^https?:\/\//i.test(String(u || '')) ? String(u) : ''; };
  ui.url = {
    categoria: function (slug) { return 'categoria.html?c=' + encodeURIComponent(slug); },
    jugador: function (slug) { return 'jugador.html?j=' + encodeURIComponent(slug); },
    fixture: function (fecha) { return 'fixture.html' + (fecha ? '?d=' + fecha : ''); },
    ranking: function (slug) { return 'ranking.html' + (slug ? '?c=' + encodeURIComponent(slug) : ''); },
    inscripcion: function () { return 'inscripcion.html'; }
  };

  /* ---------- Íconos (SVG inline, trazo) ---------- */
  var ICONS = {
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    'arrow-left': '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    close: '<path d="M6 6l12 12M18 6 6 18"/>',
    pin: '<path d="M12 22s7-6.2 7-12a7 7 0 1 0-14 0c0 5.8 7 12 7 12z"/><circle cx="12" cy="10" r="2.5"/>',
    calendar: '<rect x="3.5" y="5" width="17" height="15" rx="1.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    share: '<circle cx="18" cy="5.5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="18.5" r="2.5"/><path d="m8.2 10.8 7.6-4.1M8.2 13.2l7.6 4.1"/>',
    download: '<path d="M12 4v11M7 10.5l5 5 5-5M5 19.5h14"/>',
    trophy: '<path d="M8 4h8v5a4 4 0 0 1-8 0V4zM8 6H4.5a3.5 3.5 0 0 0 3.6 3.9M16 6h3.5a3.5 3.5 0 0 1-3.6 3.9M12 13v4M8.5 20h7M9.5 17h5"/>',
    ball: '<circle cx="12" cy="12" r="8.5"/><path d="M5.2 6.8c3 2.4 3 8 0 10.4M18.8 6.8c-3 2.4-3 8 0 10.4"/>',
    court: '<rect x="4" y="3" width="16" height="18" rx="1"/><path d="M4 12h16M8 3v18M16 3v18M8 7.5h8M8 16.5h8M12 7.5v9"/>',
    users: '<circle cx="9" cy="8" r="3.2"/><path d="M3 20c.6-3.3 3-5 6-5s5.4 1.7 6 5"/><circle cx="17" cy="9" r="2.6"/><path d="M16 14.6c2.5.1 4.4 1.6 5 4.4"/>',
    list: '<path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><rect x="13" y="13" width="7" height="7" rx="1"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16v4zM13.5 6.5l4 4"/>',
    check: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
    lock: '<rect x="5" y="10.5" width="14" height="10" rx="1.5"/><path d="M8 10.5V7.5a4 4 0 0 1 8 0v3"/>',
    image: '<rect x="3.5" y="4.5" width="17" height="15" rx="1.5"/><circle cx="9" cy="10" r="1.8"/><path d="m4 18 5-5 4 4 3-3 4 4"/>',
    instagram: '<rect x="3.5" y="3.5" width="17" height="17" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.3" cy="6.7" r=".6" fill="currentColor"/>',
    menu: '<path d="M4 7h16M4 12h16M4 17h16"/>',
    star: '<path d="m12 4 2.4 5 5.4.6-4 3.7 1.1 5.4L12 16l-4.9 2.7 1.1-5.4-4-3.7 5.4-.6z"/>'
  };
  ui.icon = function (name, cls) {
    if (name === 'whatsapp') {
      return '<svg class="' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor"><path d="M12.04 2C6.58 2 2.13 6.45 2.13 11.91c0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38a9.9 9.9 0 0 0 4.74 1.2h.01c5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.84 9.84 0 0 0 12.04 2zm0 18.15h-.01a8.23 8.23 0 0 1-4.19-1.15l-.3-.18-3.12.82.83-3.04-.2-.31a8.2 8.2 0 0 1-1.26-4.38c0-4.54 3.7-8.23 8.25-8.23 2.2 0 4.27.86 5.82 2.42a8.18 8.18 0 0 1 2.41 5.82c0 4.54-3.7 8.23-8.23 8.23zm4.52-6.16c-.25-.12-1.47-.72-1.69-.81-.23-.08-.39-.12-.56.12-.17.25-.64.81-.78.97-.14.17-.29.19-.54.06-.25-.12-1.05-.39-1.99-1.23-.74-.66-1.23-1.47-1.38-1.72-.14-.25-.02-.38.11-.51.11-.11.25-.29.37-.43.12-.14.17-.25.25-.41.08-.17.04-.31-.02-.43-.06-.12-.56-1.34-.76-1.84-.2-.48-.41-.42-.56-.43h-.48a.92.92 0 0 0-.66.31c-.23.25-.87.85-.87 2.07 0 1.22.89 2.4 1.01 2.56.12.17 1.75 2.67 4.23 3.74.59.26 1.05.41 1.41.52.59.19 1.13.16 1.56.1.48-.07 1.47-.6 1.67-1.18.21-.58.21-1.07.14-1.18-.06-.1-.22-.16-.47-.28z"/></svg>';
    }
    return '<svg class="' + (cls || '') + '" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + (ICONS[name] || '') + '</svg>';
  };

  /* ---------- Logo (recreación SVG del escudo) ---------- */
  var logoN = 0;
  ui.logoSVG = function (size, opts) {
    opts = opts || {};
    var id = 'so-logo-' + (++logoN);
    var s = size || 120;
    return '<svg class="logo-svg ' + (opts.cls || '') + '" width="' + s + '" height="' + s + '" viewBox="0 0 200 200" role="img" aria-label="Escudo Sur Open Tenis">' +
      '<defs><path id="' + id + 't" d="M40 100a60 60 0 0 1 120 0"/><path id="' + id + 'b" d="M34 100a66 66 0 0 0 132 0"/></defs>' +
      '<circle cx="100" cy="100" r="98" fill="#0E1B3D"/>' +
      '<circle cx="100" cy="100" r="88" fill="none" stroke="#D7F23A" stroke-width="4"/>' +
      '<text font-family="Archivo, Arial, sans-serif" font-weight="900" font-size="25" fill="#D7F23A" letter-spacing="1.5" text-anchor="middle"><textPath href="#' + id + 't" startOffset="50%">SUR OPEN</textPath></text>' +
      '<text font-family="Archivo, Arial, sans-serif" font-weight="900" font-size="25" fill="#D7F23A" letter-spacing="3" text-anchor="middle" dominant-baseline="hanging"><textPath href="#' + id + 'b" startOffset="50%">TENIS</textPath></text>' +
      '<circle cx="100" cy="100" r="40" fill="#D7F23A"/>' +
      '<path d="M114 76c-6-5-20-6-24 2-5 10 20 12 18 25-2 11-19 12-27 5" fill="none" stroke="#0E1B3D" stroke-width="7" stroke-linecap="round"/>' +
      '<path d="M100 60c-14 12-14 68 0 80" fill="none" stroke="#0E1B3D" stroke-width="2.5" opacity=".35"/>' +
      '<g fill="#E0303C"><path d="m30 100 3 6 6.5.8-4.8 4.4 1.3 6.4L30 114.4l-6 3.2 1.3-6.4-4.8-4.4 6.5-.8z" transform="translate(0 -8)"/><path d="m170 100 3 6 6.5.8-4.8 4.4 1.3 6.4-6-3.2-6 3.2 1.3-6.4-4.8-4.4 6.5-.8z" transform="translate(0 -8)"/></g>' +
      '</svg>';
  };
  ui.logoImg = function (size, cls) {
    return '<img class="' + (cls || 'brand__logo') + '" src="assets/ig/logo.jpg" width="' + (size || 40) + '" height="' + (size || 40) + '" alt="Escudo Sur Open">';
  };
  ui.lockup = function (cls) {
    return '<span class="lockup ' + (cls || '') + '" aria-label="Sur Open"><span class="lockup__sur" aria-hidden="true">SUR</span><span class="lockup__open" aria-hidden="true">OPEN</span></span>';
  };
  ui.semipro = function () { return '<span class="semipro">Torneo <span>Semi</span><em>PRO</em></span>'; };

  /* ---------- Estado ---------- */
  var ESTADOS = {
    en_juego: { cls: 'status--live', txt: 'En juego' },
    finalizado: { cls: 'status--done', txt: 'Finalizado' },
    programado: { cls: 'status--sched', txt: 'Programado' },
    wo: { cls: 'status--wo', txt: 'WO' }
  };
  /** statusPill('en_juego'|'finalizado'|'programado'|'wo') o statusPill(partido) */
  ui.statusPill = function (x) {
    var key = typeof x === 'string' ? x : (x.wo ? 'wo' : x.estado);
    var e = ESTADOS[key] || ESTADOS.programado;
    return '<span class="status ' + e.cls + '">' + e.txt + '</span>';
  };

  /* ---------- Avatar ---------- */
  /** avatar(jugador|slug, {size:'sm'|'md'|'lg'|'xl', link:true, tono:'polvo'|'sede'}) */
  ui.avatar = function (j, o) {
    o = o || {};
    if (typeof j === 'string') j = SO.getJugador(j);
    if (!j) return '<span class="avatar">?</span>';
    var cls = 'avatar' + (o.size ? ' avatar--' + o.size : '') + (o.tono ? ' avatar--' + o.tono : '');
    var inner = j.foto ? '<img src="' + esc(j.foto) + '" alt="">' : esc(SO.iniciales(j));
    var tag = o.link ? 'a href="' + ui.url.jugador(j.slug) + '"' : 'span';
    return '<' + tag + ' class="' + cls + '" title="' + esc(SO.nombre(j)) + '" aria-hidden="' + (o.link ? 'false' : 'true') + '">' + inner + '</' + (o.link ? 'a' : 'span') + '>';
  };

  /* ---------- Nombres con link ---------- */
  /** HTML con el/los nombre(s) del participante, cada jugador linkeado a su perfil. */
  ui.nombreParticipante = function (id, o) {
    o = o || {};
    var p = SO.participante(id);
    if (!p) return '';
    return p.jugadores.map(function (j) {
      // singles: "Apellido, Nombre" (o "Apellido N." con corto); dobles: siempre "Apellido N."
      var txt = (o.corto || p.tipo === 'pareja') ? SO.nombreCorto(j) : SO.nombre(j);
      return o.link === false ? esc(txt) : '<a href="' + ui.url.jugador(j.slug) + '">' + esc(txt) + '</a>';
    }).join(' / ');
  };

  /* ---------- Tarjeta de partido ---------- */
  function setsHTML(m, lado) {
    var i = lado === 'a' ? 0 : 1, o = 1 - i;
    if (m.wo) return m.ganador === lado ? '<span class="set set--wo">WO</span>' : '';
    var out = m.sets.map(function (s, k) {
      var esActual = m.estado === 'en_juego' && k === m.sets.length - 1;
      var won = !esActual && s[i] > s[o];
      var stb = m.superTiebreak && k === 2;
      return '<span class="set' + (won ? ' is-won' : '') + (stb ? ' is-stb' : '') + '">' + s[i] + '</span>';
    }).join('');
    if (m.estado === 'en_juego' && m.vivo && m.vivo.puntos) out += '<span class="set set--points">' + esc(m.vivo.puntos[i]) + '</span>';
    return out;
  }
  function filaPartido(m, lado, o) {
    var id = m[lado];
    var cls = 'match__row';
    if (m.ganador) cls += m.ganador === lado ? ' is-winner' : ' is-loser';
    var nombre;
    if (id) nombre = ui.nombreParticipante(id, { link: o.link !== false });
    else {
      var prov = m[lado + 'Provisorio'];
      cls += ' is-tbd';
      nombre = esc(m[lado + 'Label'] || 'A definir') + (prov ? ' <span class="xsmall">(' + (m[lado + 'Confirmado'] ? '' : 'hoy: ') + esc(SO.participante(prov).nombreCorto) + ')</span>' : '');
    }
    var saque = m.estado === 'en_juego' && m.vivo && m.vivo.saque === lado ? '<span class="match__serve" title="Saca"></span>' : '';
    return '<div class="' + cls + '"><span class="match__name">' + saque + nombre + '</span><span class="match__sets">' + setsHTML(m, lado) + '</span></div>';
  }
  /**
   * matchCard(partido, {compact, categoria:true, link:true, foot:true})
   * Tarjeta de partido para listas (fixture, últimos resultados, perfil).
   */
  ui.matchCard = function (m, o) {
    o = o || {};
    var cat = SO.getCategoria(m.categoria);
    var meta = (o.categoria === false ? '' : '<a href="' + ui.url.categoria(m.categoria) + '">' + esc(cat.corto) + '</a> · ') + esc(SO.fmt.instancia(m));
    // Sin cancha (lo sacó el panel de la grilla): no se muestra hora ni cancha
    var foot = m.sinCancha
      ? '<span>' + esc(SO.fmt.relativa(m.fecha)) + '</span><span>Cancha y horario a confirmar</span>'
      : '<span class="match__time">' + esc(m.hora) + '</span><span>' + esc(SO.fmt.relativa(m.fecha)) + '</span><span>Cancha ' + m.cancha + '</span>';
    if (m.estado === 'finalizado' && m.duracion) foot += '<span>' + esc(SO.fmt.duracion(m.duracion)) + '</span>';
    if (m.estado === 'en_juego' && m.vivo && m.vivo.superTiebreak) foot += '<strong>Super tie-break</strong>';
    return '<article class="match' + (m.estado === 'en_juego' ? ' match--live' : '') + (o.compact ? ' match--compact' : '') + '" data-partido="' + esc(m.id) + '">' +
      '<header class="match__meta"><span>' + meta + '</span>' + ui.statusPill(m) + '</header>' +
      '<div class="match__rows">' + filaPartido(m, 'a', o) + filaPartido(m, 'b', o) + '</div>' +
      (o.foot === false ? '' : '<footer class="match__foot">' + foot + '</footer>') +
      '</article>';
  };

  /* ---------- Scoreboard tipo TV ---------- */
  function filaTV(m, lado) {
    var p = SO.participante(m[lado]);
    var i = lado === 'a' ? 0 : 1, o = 1 - i;
    var sets = m.sets.map(function (s, k) {
      var actual = m.estado === 'en_juego' && k === m.sets.length - 1;
      var won = !actual && s[i] > s[o];
      return '<span class="scoreboard__set' + (won ? ' is-won' : '') + (actual ? ' is-current' : '') + '">' + s[i] + '</span>';
    }).join('');
    var pts = m.estado === 'en_juego' && m.vivo && m.vivo.puntos ? '<span class="scoreboard__points">' + esc(m.vivo.puntos[i]) + '</span>' : '';
    var serving = m.estado === 'en_juego' && m.vivo && m.vivo.saque === lado;
    var nombres = p.tipo === 'pareja' ? p.jugadores.map(function (j) { return j.apellido; }).join(' / ') : p.jugadores[0].apellido;
    var sub = p.tipo === 'pareja' ? p.jugadores.map(function (j) { return j.nombre.split(' ')[0]; }).join(' / ') : p.jugadores[0].nombre;
    var href = ui.url.jugador(p.jugadores[0].slug);
    return '<div class="scoreboard__row"><span class="scoreboard__serve' + (serving ? ' is-serving' : '') + '"' + (serving ? ' title="Saca"' : '') + '></span>' +
      '<span class="scoreboard__name"><span><a href="' + href + '">' + esc(nombres) + '</a></span><small>' + esc(sub) + '</small></span>' +
      '<span class="scoreboard__scores">' + sets + pts + '</span></div>';
  }
  /** scoreboard(partido, {cancha}) — marcador tipo TV (para EN JUEGO y destacados). */
  ui.scoreboard = function (m, o) {
    o = o || {};
    var cat = SO.getCategoria(m.categoria);
    var nota = m.vivo && m.vivo.superTiebreak ? 'Super tie-break' : (m.estado === 'en_juego' ? 'Set ' + m.sets.length : SO.resultado(m));
    return '<article class="scoreboard" data-partido="' + esc(m.id) + '">' +
      '<header class="scoreboard__top"><span class="scoreboard__court">Cancha <b>' + m.cancha + '</b></span>' + ui.statusPill(m) + '</header>' +
      '<div class="scoreboard__body">' + filaTV(m, 'a') + filaTV(m, 'b') + '</div>' +
      '<footer class="scoreboard__foot"><span>' + esc(cat.corto) + ' · ' + esc(SO.fmt.instancia(m)) + '</span><span>' + esc(nota) + '</span></footer>' +
      '</article>';
  };
  /** scoreboardIdle(cancha, proximoPartido|null) — cancha sin partido en juego. */
  ui.scoreboardIdle = function (cancha, prox) {
    var body = prox
      ? '<span>Próximo partido · <strong class="tnum">' + esc(prox.hora) + '</strong></span><strong>' + esc(SO.participante(prox.a).nombreCorto) + ' vs ' + esc(SO.participante(prox.b).nombreCorto) + '</strong><span>' + esc(SO.getCategoria(prox.categoria).corto) + ' · ' + esc(SO.fmt.instancia(prox)) + '</span>'
      : '<strong>Cancha libre</strong><span>No hay más partidos programados hoy en esta cancha.</span>';
    return '<article class="scoreboard scoreboard--idle"><header class="scoreboard__top"><span class="scoreboard__court">Cancha <b>' + cancha + '</b></span>' +
      (prox ? ui.statusPill('programado') : '<span class="status status--done">Libre</span>') + '</header><div class="scoreboard__body">' + body + '</div></article>';
  };

  /* ---------- Tabla de zona ---------- */
  /** tablaZona(catSlug, grupo, {titulo:true}) — posiciones calculadas desde los partidos. */
  ui.tablaZona = function (cat, grupo, o) {
    o = o || {};
    var filas = SO.tablaGrupo(cat, grupo);
    var gr = SO.getGrupo(cat, grupo);
    var rows = filas.map(function (f) {
      var p = f.participante;
      var avs = p.jugadores.map(function (j) { return ui.avatar(j, { size: 'sm' }); }).join('');
      return '<tr class="' + (f.clasifica ? 'is-qualified' : '') + (f.mejorSegundo ? ' is-best2' : '') + (f.enJuego ? ' is-live' : '') + '">' +
        '<td class="col-pos">' + f.pos + '</td>' +
        '<td class="col-name"><span class="table__player"><span class="avatar-stack">' + avs + '</span><span class="name">' + ui.nombreParticipante(p.id) + (f.mejorSegundo ? ' <span class="tag-best2" title="Hoy es el mejor 2° de los tres grupos: pasa a semifinales">Mejor 2°</span>' : '') + '</span></span></td>' +
        '<td>' + f.pj + '</td><td class="col-strong">' + f.g + '</td><td>' + f.p + '</td>' +
        '<td>' + f.sf + '-' + f.sc + '</td><td>' + f.gf + '-' + f.gc + '</td></tr>';
    }).join('');
    var cupo = cat === 'mixto-semipro' ? 'Clasifica el 1° de cada grupo y el mejor 2°' : (cat === 'damas-semipro' ? '1° y 2° juegan la final' : 'Clasifican 1° y 2°');
    return '<div class="table-wrap"><table class="table table--zona">' +
      (o.titulo === false ? '' : '<caption>' + esc(gr ? gr.nombre : grupo) + '</caption>') +
      '<thead><tr><th>#</th><th class="col-name">Jugador</th><th title="Partidos jugados">PJ</th><th title="Ganados">G</th><th title="Perdidos">P</th><th title="Sets a favor-en contra">Sets</th><th title="Games a favor-en contra">Games</th></tr></thead>' +
      '<tbody>' + rows + '</tbody></table></div>' +
      '<p class="table-legend"><span><i></i>' + cupo + ' (provisorio)</span><span>Desempate: partidos ganados, diferencia de sets, diferencia de games, resultado entre sí.</span></p>';
  };

  /* ---------- Llave / bracket ---------- */
  function equipoLlave(m, lado) {
    var id = m[lado];
    var nombre, cls = 'bracket__name';
    if (id) nombre = ui.nombreParticipante(id);
    else if (m[lado + 'Provisorio']) { nombre = esc(SO.participante(m[lado + 'Provisorio']).nombreCorto); if (!m[lado + 'Confirmado']) cls += ' is-provisional'; }
    else nombre = '<span class="muted">A definir</span>';
    var seed = m[lado + 'Label'] ? '<span class="bracket__seed">' + esc(m[lado + 'Label']) + '</span>' : '';
    var score = m.sets && m.sets.length ? SO.resultado(m, lado) : '';
    return '<div class="bracket__team' + (m.ganador === lado ? ' is-winner' : '') + '"><span>' + seed + '<span class="' + cls + '">' + nombre + '</span></span><span class="bracket__score">' + esc(score) + '</span></div>';
  }
  /** bracket(catSlug) — árbol de eliminación con placeholders y provisorios (" · hoy"); confirmados sin marca cuando su grupo cerró. */
  ui.bracket = function (cat) {
    var l = SO.llave(cat);
    if (!l) return '<p class="empty">Esta categoría no tiene llave.</p>';
    var rounds = l.rondas.map(function (r, ri) {
      var pares = [];
      for (var i = 0; i < r.partidos.length; i += 2) pares.push(r.partidos.slice(i, i + 2));
      var fechas = r.partidos.map(function (m) { return SO.fmt.fechaCorta(m.fecha); }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(' y ');
      var body = pares.map(function (par) {
        return '<div class="bracket__pair">' + par.map(function (m) {
          return '<div class="bracket__match' + (m.fase === 'final' ? ' is-final' : '') + '">' + equipoLlave(m, 'a') + equipoLlave(m, 'b') +
            '<span class="bracket__info">' + esc(SO.fmt.fechaCorta(m.fecha)) + ' · ' + esc(m.hora) + ' · Cancha ' + m.cancha + '</span></div>';
        }).join('') + '</div>';
      }).join('');
      return '<section class="bracket__round"><h3 class="bracket__title">' + esc(r.nombre) + '<small>' + esc(fechas) + '</small></h3><div class="bracket__body">' + body + '</div>' +
        (ri === l.rondas.length - 1 ? '<p class="bracket__champion">' + ui.icon('trophy', '') .replace('<svg', '<svg width="16" height="16" style="display:inline;vertical-align:-3px"') + ' Campeón · sáb 12/12</p>' : '') + '</section>';
    }).join('');
    return '<div class="bracket-wrap" tabindex="0" aria-label="Llave de eliminación (desplazable)"><div class="bracket">' + rounds + '</div></div>';
  };

  /* ---------- Pills de categoría ---------- */
  /** categoriaPills(activo, {href:fn(slug), todas:false, todasLabel:'Todas'}) */
  ui.categoriaPills = function (activo, o) {
    o = o || {};
    var href = o.href || ui.url.categoria;
    var items = SO.categorias.map(function (c) {
      var act = c.slug === activo;
      return '<a class="pill' + (act ? ' is-active' : '') + '" href="' + href(c.slug) + '"' + (act ? ' aria-current="page"' : '') + ' data-cat="' + c.slug + '">' + esc(c.corto) + '</a>';
    });
    if (o.todas) items.unshift('<a class="pill' + (!activo ? ' is-active' : '') + '" href="' + href('') + '"' + (!activo ? ' aria-current="page"' : '') + ' data-cat="">' + esc(o.todasLabel || 'Todas') + '</a>');
    return '<nav class="pills" aria-label="Categorías">' + items.join('') + '</nav>';
  };

  /* ---------- Tarjeta de categoría ---------- */
  ui.catCard = function (c) {
    var ps = SO.partidosDe({ categoria: c.slug, fase: 'grupos' });
    var jug = ps.filter(function (m) { return m.estado === 'finalizado'; }).length;
    var vivos = ps.filter(function (m) { return m.estado === 'en_juego'; }).length;
    var inscriptos = SO.gruposDe(c.slug).reduce(function (s, g) { return s + g.participantes.length; }, 0);
    return '<a class="cat-card' + (c.premio ? ' cat-card--prize' : '') + '" href="' + ui.url.categoria(c.slug) + '">' +
      '<span class="cat-card__ball" aria-hidden="true"></span>' +
      '<span class="cat-card__kicker">' + esc(c.formato.split(' · ')[0]) + '</span>' +
      '<h3 class="cat-card__title">' + esc(c.linea1) + '<span><em>' + esc(c.linea2) + '</em></span></h3>' +
      '<span class="cat-card__meta"><span><strong>' + inscriptos + '</strong> ' + (c.tipo === 'dobles' ? 'parejas' : 'jugadores') + '</span>' +
      '<span><strong>' + jug + '/' + ps.length + '</strong> jugados</span>' +
      (vivos ? '<span class="chip chip--lima"><span class="live-dot" style="background:var(--marino)"></span>' + vivos + ' en juego</span>' : '') +
      (c.premio ? '<span class="chip chip--outline">Premio ' + esc(c.premio) + '</span>' : '') + '</span>' +
      '<span class="cat-card__bar" aria-hidden="true"><i style="width:' + Math.round(jug / ps.length * 100) + '%"></i></span>' +
      '<span class="cat-card__go" aria-hidden="true">' + ui.icon('arrow') + '</span>' +
      '</a>';
  };

  /* ---------- Placa para Instagram (4:5) ---------- */
  /** Pie de sponsors de las placas: lee SO.sponsors (el orden lo define el panel). */
  ui.sponsorsPie = function () {
    return SO.sponsors.map(function (s) { return '<span' + (s.nombre === 'Kirschbaum' ? ' class="placa__kb"' : '') + '>' + esc(s.corto || s.nombre) + '</span>'; }).join('');
  };
  /** placaCuadros(catSlug, {titulo:'CUADROS', posiciones:false}) — placa con la estética oficial. */
  ui.placaCuadros = function (cat, o) {
    o = o || {};
    var c = SO.getCategoria(cat);
    var grupos = SO.gruposDe(cat);
    var body = grupos.map(function (g) {
      var lista = o.posiciones ? SO.tablaGrupo(cat, g.grupo) : g.participantes.map(function (id) { return { id: id, participante: SO.participante(id) }; });
      return '<div class="placa__group"><h4>' + esc(g.nombre) + '</h4><ol>' + lista.map(function (f) {
        var p = f.participante;
        var nom = p.tipo === 'pareja' ? p.jugadores.map(function (j) { return j.apellido; }).join(' / ') : SO.nombre(p.jugadores[0]);
        return '<li class="' + (o.posiciones && f.clasifica ? 'is-q' : '') + '"><span>' + esc(nom) + '</span>' + (o.posiciones ? '<b>' + f.g + '-' + f.p + '</b>' : '') + '</li>';
      }).join('') + '</ol></div>';
    }).join('');
    return '<div class="placa" role="img" aria-label="Placa para Instagram: ' + esc(c.nombre) + '"><div class="placa__inner">' +
      '<div class="placa__head">' + ui.logoImg(54, 'placa__logo') + '<div class="placa__brand">' + ui.semipro() + '<br>' + ui.lockup() + '</div></div>' +
      // títulos largos ("POSICIONES") achican la letra para no desbordar
      '<div class="placa__title' + ((o.titulo || 'Cuadros').length > 8 ? ' placa__title--long' : '') + '">' + esc(o.titulo || 'Cuadros') + '</div>' +
      '<div class="placa__sub">' + esc(c.nombre) + ' · ' + (o.posiciones ? 'Posiciones al ' + esc(SO.fmt.diaMes(SO.hoy)) : 'Fase de grupos') + '</div>' +
      '<div class="placa__body' + (grupos.length === 1 ? ' placa__body--one placa__body--unica' + (o.posiciones ? ' placa__body--pos' : '') : '') + '">' + body + '</div>' +
      '<div class="placa__foot">' + ui.sponsorsPie() + '</div>' +
      '</div></div>';
  };

  /* ---------- Hero de página interior ---------- */
  /** pageHero({crumbs:[['Inicio','index.html'],['Cuadros']], titulo:'<em>Cuadros</em>', sub:['...'], acciones:'html', art:true}) */
  ui.pageHero = function (o) {
    var crumbs = (o.crumbs || []).map(function (c, i, a) {
      var it = c[1] ? '<a href="' + c[1] + '">' + esc(c[0]) + '</a>' : '<span aria-current="page">' + esc(c[0]) + '</span>';
      return it + (i < a.length - 1 ? '<span aria-hidden="true">/</span>' : '');
    }).join('');
    return '<header class="page-hero"><div class="container">' +
      (crumbs ? '<nav class="page-hero__crumbs" aria-label="Migas de pan">' + crumbs + '</nav>' : '') +
      '<h1 class="page-hero__title">' + o.titulo + '</h1>' +
      (o.sub && o.sub.length ? '<div class="page-hero__sub">' + o.sub.map(function (s) { return '<span>' + s + '</span>'; }).join('') + '</div>' : '') +
      (o.acciones ? '<div class="page-hero__actions btn-row">' + o.acciones + '</div>' : '') +
      '</div>' + (o.art === false ? '' : '<div class="page-hero__art" aria-hidden="true">' + ui.logoSVG(420) + '</div>') + '</header>';
  };

  /* ---------- Modal ---------- */
  var modalEl = null, lastFocus = null;
  ui.modal = {
    /** open({titulo, html, pie (html de botones), ancho:true}) → elemento .modal */
    open: function (o) {
      o = o || {};
      ui.modal.close(true);
      lastFocus = doc.activeElement;
      modalEl = doc.createElement('div');
      modalEl.className = 'modal is-open' + (o.ancho ? ' modal--wide' : '');
      modalEl.innerHTML = '<div class="modal__backdrop" data-close></div>' +
        '<div class="modal__dialog" role="dialog" aria-modal="true" aria-labelledby="modal-title" tabindex="-1">' +
        '<div class="modal__head"><h2 class="modal__title" id="modal-title">' + (o.titulo || '') + '</h2>' +
        '<button class="modal__close" type="button" data-close aria-label="Cerrar">' + ui.icon('close') + '</button></div>' +
        '<div class="modal__body">' + (o.html || '') + '</div>' +
        (o.pie ? '<div class="modal__foot">' + o.pie + '</div>' : '') + '</div>';
      doc.body.appendChild(modalEl);
      doc.body.classList.add('modal-open');
      modalEl.addEventListener('click', function (e) { if (e.target.closest('[data-close]')) ui.modal.close(); });
      var dlg = modalEl.querySelector('.modal__dialog');
      dlg.focus();
      return modalEl;
    },
    close: function (silent) {
      if (!modalEl) return;
      modalEl.remove(); modalEl = null;
      doc.body.classList.remove('modal-open');
      if (!silent && lastFocus && lastFocus.focus) lastFocus.focus();
    },
    el: function () { return modalEl; }
  };

  /* ---------- Toast ---------- */
  /** toast('Mensaje', 'ok'|'error'|'info', ms=3200) */
  ui.toast = function (msg, tipo, ms) {
    var cont = doc.querySelector('.toasts');
    if (!cont) { cont = doc.createElement('div'); cont.className = 'toasts'; cont.setAttribute('role', 'status'); cont.setAttribute('aria-live', 'polite'); doc.body.appendChild(cont); }
    var t = doc.createElement('div');
    t.className = 'toast' + (tipo && tipo !== 'ok' ? ' toast--' + tipo : '');
    t.innerHTML = (tipo === 'error' ? '' : ui.icon(tipo === 'info' ? 'ball' : 'check').replace('<svg', '<svg width="20" height="20"')) + '<span>' + esc(msg) + '</span>';
    cont.appendChild(t);
    setTimeout(function () { t.classList.add('is-leaving'); setTimeout(function () { t.remove(); }, 220); }, ms || 3200);
    return t;
  };

  /* ---------- Marcas (nombre compuesto de cada sponsor) ---------- */
  var MARCA = {
    'Independiente Store': '<span class="sponsor__mark sponsor__mark--store">Independiente<br>Store.</span>',
    'Kirschbaum': '<span class="sponsor__mark sponsor__mark--kb">Kirschbaum<sup>®</sup><small>strings &amp; grips</small></span>',
    'Club Atlético Independiente': '<span class="sponsor__mark sponsor__mark--cai">C.A. Independiente</span>'
  };
  /** Tarjeta de sponsor (SO.sponsors: orden y altas/bajas del panel) */
  ui.sponsorCard = function (s) {
    var mark = MARCA[s.nombre] || '<span class="sponsor__mark sponsor__mark--store">' + esc(s.nombre) + (s.bajada ? '<br><small>' + esc(s.bajada) + '</small>' : '') + '</span>';
    var meta = s.rol === 'Sede' ? 'Sede de la 2da Edición' : esc(s.rubro || s.rol) + (s.handle ? ' · ' + esc(s.handle) : '');
    var url = ui.urlSegura(s.url), cuerpo = mark + '<span class="sponsor__meta">' + meta + '</span>';
    return url ? '<a class="sponsor" href="' + esc(url) + '" target="_blank" rel="noopener">' + cuerpo + '</a>' : '<div class="sponsor">' + cuerpo + '</div>';
  };

  /* ---------- Tarjetas de edición: cada una con el color de su sede ---------- */
  ui.ediciones = function () {
    var t = SO.torneo, e = SO.estadoTorneo(), p = t.proximaEdicion, q = SO.cuposProxima();
    function card(cls, n, chip, fecha, sede, pie) {
      return '<li class="edi ' + cls + '"><span class="edi__n" aria-hidden="true">' + n + '</span><span class="chip">' + chip + '</span>' +
        '<h3 class="edi__t">' + fecha + '</h3><p class="edi__sede">' + sede + '</p><p class="edi__pie">' + pie + '</p></li>';
    }
    return '<ol class="edis">' +
      card('edi--ed1', '1', 'Jugada', esc(t.ediciones[0].fechas), 'Donde empezó todo', 'Primeros campeones y primeros puntos del ranking.') +
      card('edi--cai', '2', '<span class="live-dot"></span>Día ' + e.dia + ' de ' + e.totalDias, '30/11 al 12/12', esc(t.sede.nombre), 'Vestida de rojo por jugarse en Independiente. <a href="fixture.html">Ver partidos</a>') +
      card('edi--prox', '3', 'Inscripción abierta', esc(p.fechas), 'Sede a confirmar', q.lugares.quedan + ' lugares y ' + q.parejas.quedan + ' parejas disponibles. <a href="inscripcion.html">Anotarme</a>') +
      card('edi--masters', ui.icon('trophy'), 'Propuesta', 'Masters', 'Cierre de temporada', 'Los 8 mejores de cada categoría. <a href="ranking.html">Ver quiénes entran hoy</a>') +
      '</ol>';
  };

  /* ---------- Selector de colores de la sede ---------- */
  ui.selectorSede = function () {
    var v = SO.sede.actual(), libre = v.charAt(0) === '#';
    return '<div class="skins" role="group" aria-label="Colores de la sede">' + SO.sede.presets.map(function (s) {
      return '<button type="button" class="skin' + (v === s.id ? ' is-active' : '') + '" data-sede-id="' + s.id + '" aria-pressed="' + (v === s.id) + '">' +
        '<i style="background:' + s.color + '"></i><span><b>' + esc(s.nombre) + '</b><small>' + esc(s.nota) + '</small></span></button>';
    }).join('') +
      '<label class="skin' + (libre ? ' is-active' : '') + '"><input type="color" data-sede-color value="' + (libre ? v : '#0B6B3A') + '" aria-label="Color del próximo club"><span><b>Otro club</b><small>Elegí su color</small></span></label></div>';
  };
  function cambiarSede(v) {
    SO.sede.elegir(v);
    var id = SO.sede.actual();
    doc.querySelectorAll('.skin').forEach(function (b) {
      var on = b.hasAttribute('data-sede-id') ? b.getAttribute('data-sede-id') === id : id.charAt(0) === '#';
      b.classList.toggle('is-active', on);
      if (b.hasAttribute('data-sede-id')) b.setAttribute('aria-pressed', on);
    });
    doc.dispatchEvent(new CustomEvent('so:sede', { detail: id }));
  }

  /* ---------- Header / footer ---------- */
  var NAV = [
    { href: 'index.html', label: 'Inicio', key: 'inicio' },
    { href: 'categoria.html', label: 'Cuadros', key: 'categoria' },
    { href: 'fixture.html', label: 'Fixture', key: 'fixture' },
    { href: 'ranking.html', label: 'Ranking', key: 'ranking' },
    { href: 'circuito.html', label: 'Circuito', key: 'circuito' },
    { href: 'sponsors.html', label: 'Marcas', key: 'sponsors' }
  ];
  function paginaActual() {
    var b = doc.body.getAttribute('data-page');
    if (b) return b;
    var f = (root.location.pathname.split('/').pop() || 'index.html').replace('.html', '');
    if (f === 'index' || f === '') return 'inicio';
    // jugador.html no corresponde a ningún ítem del menú: no se marca ninguno.
    return f;
  }
  ui.headerHTML = function (activa) {
    var links = NAV.map(function (n) {
      var act = n.key === activa;
      return '<li><a class="nav__link' + (act ? ' is-active' : '') + '" href="' + n.href + '"' + (act ? ' aria-current="page"' : '') + '>' + n.label + '</a></li>';
    }).join('');
    var mob = NAV.concat([{ href: 'inscripcion.html', label: 'Inscripción', key: 'inscripcion' }]).map(function (n) {
      var act = n.key === activa;
      return '<li><a href="' + n.href + '"' + (act ? ' class="is-active" aria-current="page"' : '') + '>' + n.label + ui.icon('arrow').replace('<svg', '<svg width="28" height="28"') + '</a></li>';
    }).join('');
    var e = SO.estadoTorneo();
    return '<a class="skip-link" href="#main">Saltar al contenido</a>' +
      '<header class="site-header"><div class="container site-header__inner">' +
      '<a class="brand" href="index.html" aria-label="Sur Open — inicio">' + ui.logoImg(40) + ui.lockup() + '<span class="brand__ed hide-mobile">' + esc(SO.torneo.edicionTexto) + '<br>Semi Pro</span></a>' +
      '<nav class="nav" aria-label="Principal"><ul class="nav__list">' + links +
      '<li><a class="nav__link nav__link--cta' + (activa === 'inscripcion' ? ' is-active' : '') + '" href="inscripcion.html">Inscripción</a></li>' +
      '<li><a class="nav__link nav__link--panel' + (activa === 'panel' ? ' is-active' : '') + '" href="panel.html" title="Panel del organizador">' + ui.icon('lock').replace('<svg', '<svg width="14" height="14"') + 'Panel</a></li>' +
      '</ul></nav>' +
      '<button class="nav-toggle" type="button" aria-expanded="false" aria-controls="mobile-menu" aria-label="Abrir menú"><span class="nav-toggle__bars"></span></button>' +
      '</div></header>' +
      '<div class="mobile-menu" id="mobile-menu"><ul class="mobile-menu__list">' + mob + '</ul>' +
      '<div class="mobile-menu__foot"><span class="chip chip--lima"><span class="live-dot" style="background:var(--marino)"></span>Día ' + e.dia + ' de ' + e.totalDias + ' · ' + esc(e.fase.nombre) + '</span>' +
      '<a class="mobile-menu__panel" href="panel.html">' + ui.icon('lock').replace('<svg', '<svg width="14" height="14" style="display:inline;vertical-align:-2px"') + ' Panel del organizador</a></div></div>';
  };
  ui.footerHTML = function () {
    var t = SO.torneo;
    return '<footer class="site-footer"><div class="container">' +
      '<div class="site-footer__grid">' +
      '<div class="site-footer__brand stack-sm">' + ui.semipro() + '<div>' + ui.lockup() + '</div><p class="small muted">' + esc(t.lema) + '. ' + esc(t.edicionTexto) + ', del 30 de noviembre al 12 de diciembre de 2026 en el ' + esc(t.sede.nombre) + ' (' + esc(t.sede.club) + ').</p></div>' +
      '<div><h3>Torneo</h3><ul><li><a href="categoria.html">Cuadros y zonas</a></li><li><a href="fixture.html">Fixture y resultados</a></li><li><a href="ranking.html">Ranking Sur Open</a></li><li><a href="inscripcion.html">Inscripción 3ra Edición</a></li><li><a href="circuito.html">El circuito</a></li></ul></div>' +
      '<div><h3>Organizan</h3><ul><li><span class="muted small">' + esc(t.organizan.join(' & ')) + '</span></li><li><a href="' + t.instagram.url + '" target="_blank" rel="noopener">' + esc(t.instagram.handle) + '</a></li><li><a href="#" data-simulado="WhatsApp de la organización">WhatsApp</a></li></ul></div>' +
      '<div><h3>Acompañan</h3><ul>' + SO.sponsors.filter(function (s) { return s.rol !== 'Sede'; }).map(function (s) { var u = ui.urlSegura(s.url), txt = esc(s.nombre) + (s.bajada ? ' ' + esc(s.bajada) : ''); return '<li>' + (u ? '<a href="' + esc(u) + '" target="_blank" rel="noopener">' + txt + '</a>' : '<span class="muted small">' + txt + '</span>') + '</li>'; }).join('') + '<li><span class="muted small">Sede: ' + esc(t.sede.club) + '</span></li><li><a href="sponsors.html">Sumá tu marca</a></li><li><a href="circuito.html#tu-club">Traé el torneo a tu club</a></li></ul></div>' +
      '</div>' +
      '<div class="site-footer__bottom"><span>© 2026 Sur Open Tenis · Avellaneda</span><span class="maqueta-tag">Maqueta · datos de prueba</span><a href="panel.html">Acceso organizadores</a></div>' +
      '</div></footer>';
  };
  ui.fabHTML = function () {
    return '<a class="fab-wa" href="#" data-simulado="WhatsApp de la organización" aria-label="Escribinos por WhatsApp">' + ui.icon('whatsapp') + '<span class="fab-wa__label">¿Consultas? Escribinos</span></a>';
  };

  function initChrome() {
    var activa = paginaActual();
    var h = doc.getElementById('site-header');
    if (h) h.innerHTML = ui.headerHTML(activa);
    var f = doc.getElementById('site-footer');
    if (f) f.innerHTML = ui.footerHTML();
    if (!doc.body.hasAttribute('data-no-wa') && !doc.body.classList.contains('theme-panel')) doc.body.insertAdjacentHTML('beforeend', ui.fabHTML());

    var toggle = doc.querySelector('.nav-toggle');
    if (toggle) toggle.addEventListener('click', function () {
      var open = doc.body.classList.toggle('nav-open');
      toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
      toggle.setAttribute('aria-label', open ? 'Cerrar menú' : 'Abrir menú');
    });
    var header = doc.querySelector('.site-header');
    var onScroll = function () { if (header) header.classList.toggle('is-scrolled', root.scrollY > 8); };
    root.addEventListener('scroll', onScroll, { passive: true }); onScroll();

    doc.addEventListener('keydown', function (e) {
      if (e.key !== 'Escape') return;
      if (modalEl) ui.modal.close();
      else if (doc.body.classList.contains('nav-open') && toggle) toggle.click();
    });
    doc.addEventListener('click', function (e) {
      var b = e.target.closest('[data-sede-id]');
      if (b) cambiarSede(b.getAttribute('data-sede-id'));
    });
    doc.addEventListener('input', function (e) { if (e.target.matches('[data-sede-color]')) cambiarSede(e.target.value); });
    // Formularios de contacto simulados: <form data-form="Mensaje de confirmación">
    doc.addEventListener('submit', function (e) {
      var f = e.target.closest('[data-form]');
      if (!f) return;
      e.preventDefault(); ui.toast(f.getAttribute('data-form'), 'ok', 4000); f.reset();
    });
    // Acciones simuladas: <a data-simulado="Descripción">
    doc.addEventListener('click', function (e) {
      var a = e.target.closest('[data-simulado]');
      if (!a) return;
      e.preventDefault();
      ui.toast('Maqueta: acá se abriría ' + (a.getAttribute('data-simulado') || 'esta acción') + '.', 'info');
    });
  }
  if (doc) {
    if (doc.readyState === 'loading') doc.addEventListener('DOMContentLoaded', initChrome);
    else initChrome();
  }
})(typeof window !== 'undefined' ? window : globalThis);
