/* Perfil de jugador — jugador.html?j=<slug>. Requiere data.js + ui.js. */
(function () {
  'use strict';
  var SO = window.SO, ui = SO.ui, esc = ui.esc;
  var DEFAULT = 'arce-lucas'; // juega single y mixto, tiene partidos jugados, uno en juego y próximos

  /* ---------- Buscador (siempre disponible) ---------- */
  function norm(s) { return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
  var indice = SO.jugadores.map(function (x) {
    var cats = x.categorias.map(function (c) { return SO.getCategoria(c).corto; });
    return { j: x, cats: cats, txt: norm(x.apellido + ' ' + x.nombre + ' ' + x.nombre + ' ' + x.apellido + ' ' + x.club) };
  }).sort(function (a, b) { return SO.nombre(a.j).localeCompare(SO.nombre(b.j)); });

  var q = ui.$('#pj-q'), res = ui.$('#pj-res'), activo = -1;
  function cerrar() { res.hidden = true; res.innerHTML = ''; activo = -1; q.setAttribute('aria-expanded', 'false'); q.removeAttribute('aria-activedescendant'); }
  function buscar() {
    var t = norm(q.value.trim());
    if (!t) { cerrar(); return; }
    var tokens = t.split(/\s+/);
    var hits = indice.filter(function (it) { return tokens.every(function (k) { return it.txt.indexOf(k) >= 0; }); }).slice(0, 8);
    activo = -1;
    res.innerHTML = hits.length ? hits.map(function (it, i) {
      return '<li role="option" id="pj-opt-' + i + '" aria-selected="false"><a href="' + ui.url.jugador(it.j.slug) + '">' + ui.avatar(it.j, { size: 'sm' }) +
        '<span><span class="name">' + esc(SO.nombre(it.j)) + '</span><small>' + esc(it.cats.join(' · ')) + '</small></span></a></li>';
    }).join('') : '<li class="pj-search__empty" role="presentation">No encontramos a nadie con "' + esc(q.value.trim()) + '".</li>';
    res.hidden = false;
    q.setAttribute('aria-expanded', 'true');
  }
  function marcar(i) {
    var items = ui.$$('[role="option"]', res);
    if (!items.length) return;
    activo = (i + items.length) % items.length;
    items.forEach(function (el, k) { el.classList.toggle('is-active', k === activo); el.setAttribute('aria-selected', k === activo ? 'true' : 'false'); });
    q.setAttribute('aria-activedescendant', items[activo].id);
    items[activo].scrollIntoView({ block: 'nearest' });
  }
  q.addEventListener('input', buscar);
  q.addEventListener('keydown', function (e) {
    if (e.key === 'ArrowDown') { e.preventDefault(); if (res.hidden) buscar(); marcar(activo + 1); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); marcar(activo - 1); }
    else if (e.key === 'Enter') {
      var items = ui.$$('[role="option"] a', res);
      var a = items[activo >= 0 ? activo : 0];
      if (a) { e.preventDefault(); window.location.href = a.getAttribute('href'); }
    } else if (e.key === 'Escape') { cerrar(); }
  });
  document.addEventListener('click', function (e) { if (!e.target.closest('.pj-search')) cerrar(); });

  /* ---------- Jugador ---------- */
  var pedido = ui.qs('j');
  var j = SO.getJugador(pedido || DEFAULT);
  if (!j) {
    ui.mount('#crumbs', '<a href="index.html">Inicio</a><span aria-hidden="true">/</span><span aria-current="page">Jugador</span>');
    ui.mount('#card', '<section class="section"><div class="container"><div class="empty">' +
      '<p class="h-2">No encontramos ese perfil</p><p class="mt-2">Buscá al jugador o jugadora arriba, o mirá los <a href="categoria.html">cuadros</a>.</p></div></div></section>');
    q.focus();
    return;
  }

  var catPrincipal = SO.getCategoria(j.categoria);
  document.title = SO.nombre(j) + ' · Sur Open';

  /** id de participante del jugador en una categoría (slug en singles, id de pareja en dobles) */
  function idEn(catSlug) {
    if (SO.getCategoria(catSlug).tipo === 'single') return j.slug;
    var p = SO.parejas.filter(function (x) { return x.categoria === catSlug && x.jugadores.indexOf(j.slug) >= 0; })[0];
    return p ? p.id : null;
  }
  function ladoDe(m) {
    var id = idEn(m.categoria);
    return m.a === id ? 'a' : (m.b === id ? 'b' : null);
  }
  function otro(l) { return l === 'a' ? 'b' : 'a'; }

  var partidos = SO.partidosDe({ jugador: j.slug }).filter(function (m) { return ladoDe(m); });
  var jugados = partidos.filter(function (m) { return m.estado === 'finalizado'; });
  var vivos = partidos.filter(function (m) { return m.estado === 'en_juego'; });
  // Los "a confirmar" (sin cancha) van al final: no tienen hora ni cancha para destacar
  var proximos = partidos.filter(function (m) { return m.estado === 'programado' && !m.sinCancha; })
    .concat(partidos.filter(function (m) { return m.estado === 'programado' && m.sinCancha; }));

  /* Récord, sets, racha */
  var g = 0, p = 0, sf = 0, sc = 0, gf = 0, gc = 0;
  var racha = jugados.map(function (m) {
    var l = ladoDe(m), i = l === 'a' ? 0 : 1, o = 1 - i;
    var gano = m.ganador === l;
    if (gano) g++; else p++;
    if (!m.wo) m.sets.forEach(function (s, k) {
      if (s[i] > s[o]) sf++; else sc++;
      if (!(m.superTiebreak && k === 2)) { gf += s[i]; gc += s[o]; }
    });
    return gano ? 'G' : 'P';
  });
  var ult = racha.slice(-5);
  var seguidas = 0;
  for (var k = racha.length - 1; k >= 0 && racha[k] === racha[racha.length - 1]; k--) seguidas++;
  var rachaTxt = !racha.length ? 'Todavía sin partidos' :
    (racha[racha.length - 1] === 'G' ? (seguidas > 1 ? seguidas + ' victorias seguidas' : 'Viene de ganar') : (seguidas > 1 ? seguidas + ' derrotas seguidas' : 'Viene de perder'));

  /* Ranking por categoría */
  var rankings = j.categorias.map(function (c) {
    var id = idEn(c);
    var fila = SO.ranking(c).filter(function (f) { return f.id === id; })[0];
    return { cat: SO.getCategoria(c), fila: fila };
  });
  var rkP = rankings[0];

  /* Compañero/a de dobles */
  var companeros = j.categorias.filter(function (c) { return SO.getCategoria(c).tipo === 'dobles'; }).map(function (c) {
    var par = SO.getPareja(idEn(c));
    var comp = par ? SO.getJugador(par.jugadores.filter(function (s) { return s !== j.slug; })[0]) : null;
    return comp ? { cat: SO.getCategoria(c), j: comp } : null;
  }).filter(Boolean);

  /* ---------- Migas ---------- */
  ui.mount('#crumbs', '<a href="index.html">Inicio</a><span aria-hidden="true">/</span><a href="' + ui.url.categoria(catPrincipal.slug) + '">' + esc(catPrincipal.corto) + '</a><span aria-hidden="true">/</span><span aria-current="page">' + esc(SO.nombre(j)) + '</span>');

  /* ---------- Player card ---------- */
  var esF = j.genero === 'F';
  var chips = j.categorias.map(function (c) {
    var cc = SO.getCategoria(c);
    return '<a class="chip ' + (c === j.categoria ? 'chip--lima' : 'chip--outline') + '" href="' + ui.url.categoria(c) + '">' + esc(cc.nombre) + '</a>';
  }).join('');
  // Datos de ficha inventados: se rotulan como "Perfil de ejemplo" (sin edad ni datos personales).
  var facts = [
    ['Club', j.club],
    ['Juega', j.mano],
    ['Revés', j.reves]
  ];
  var statsRank = rankings.map(function (r) {
    if (!r.fila) return '';
    return '<div class="pj-stat pj-stat--rank"><span class="pj-stat__value">#' + r.fila.pos + '</span>' +
      '<span class="pj-stat__label">Ranking ' + esc(r.cat.corto) + '</span>' +
      '<span class="pj-stat__sub tnum">' + r.fila.total.toLocaleString('es-AR') + ' pts' + (r.fila.masters ? ' · <b>zona Masters</b>' : '') + '</span></div>';
  }).join('');
  var rachaHTML = ult.length ? ult.map(function (r) { return '<span class="pj-streak__pill pj-streak__pill--' + r.toLowerCase() + '" title="' + (r === 'G' ? 'Ganó' : 'Perdió') + '">' + r + '</span>'; }).join('') : '<span class="muted small">—</span>';

  ui.mount('#card',
    '<section class="pj-card" aria-labelledby="pj-nombre">' +
      '<div class="pj-card__bg photo" aria-hidden="true"><img src="assets/ig/polvo.jpg" alt=""></div>' +
      '<div class="container pj-card__grid">' +
        '<div class="pj-card__media">' +
          '<span class="pj-card__num" aria-hidden="true">' + (rkP.fila ? rkP.fila.pos : '') + '</span>' +
          ui.avatar(j, { size: 'xl' }) +
          (vivos.length ? '<span class="pj-card__live"><span class="live-dot"></span>Jugando ahora</span>' : '') +
        '</div>' +
        '<div class="pj-card__info">' +
          '<p class="pj-card__kicker">' + ui.semipro() + '<span class="pj-card__ed">' + esc(SO.torneo.edicionTexto) + '</span></p>' +
          '<h1 class="lockup pj-name" id="pj-nombre" aria-label="' + esc(SO.nombre(j)) + '"><span class="lockup__sur" aria-hidden="true">' + esc(j.apellido) + '</span><span class="lockup__open" aria-hidden="true">' + esc(j.nombre) + '</span></h1>' +
          '<div class="pj-card__chips">' + chips + '</div>' +
          (companeros.length ? '<p class="pj-card__partner">' + companeros.map(function (c) { return 'En ' + esc(c.cat.linea1.toLowerCase()) + ' juega con <a href="' + ui.url.jugador(c.j.slug) + '">' + esc(SO.nombre(c.j)) + '</a>'; }).join(' · ') + '</p>' : '') +
          '<p class="pj-facts__tag">Perfil de ejemplo</p>' +
          '<dl class="pj-facts">' + facts.map(function (f) { return '<div><dt>' + esc(f[0]) + '</dt><dd>' + esc(f[1]) + '</dd></div>'; }).join('') + '</dl>' +
          '<div class="btn-row pj-card__actions">' +
            '<button class="btn btn--light" type="button" id="compartir">' + ui.icon('share') + 'Compartir perfil</button>' +
            '<a class="btn btn--ghost" href="' + ui.url.ranking(j.categoria) + '">Ver ranking</a>' +
          '</div>' +
        '</div>' +
        '<div class="pj-card__stats">' +
          statsRank +
          '<div class="pj-stat"><span class="pj-stat__value tnum">' + g + '-' + p + '</span><span class="pj-stat__label">Récord G-P</span><span class="pj-stat__sub">' + jugados.length + ' ' + (jugados.length === 1 ? 'partido' : 'partidos') + ' en esta edición</span></div>' +
          '<div class="pj-stat"><span class="pj-stat__value tnum">' + sf + '-' + sc + '</span><span class="pj-stat__label">Sets</span><span class="pj-stat__sub tnum">Games ' + gf + '-' + gc + '</span></div>' +
          '<div class="pj-stat pj-stat--streak"><span class="pj-streak" aria-label="Últimos resultados: ' + esc(ult.join(', ') || 'ninguno') + '">' + rachaHTML + '</span><span class="pj-stat__label">Racha</span><span class="pj-stat__sub">' + esc(rachaTxt) + '</span></div>' +
        '</div>' +
      '</div>' +
    '</section>'
  );

  ui.$('#compartir').addEventListener('click', function () {
    var url = window.location.href.split('#')[0];
    if (url.indexOf('?j=') < 0) url = url.split('?')[0] + '?j=' + encodeURIComponent(j.slug);
    var msg = 'Link del perfil de ' + SO.nombreCorto(j) + ' copiado. Pegalo en WhatsApp o en tu historia.';
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(url).catch(function () {});
    } catch (err) { /* maqueta: alcanza con el toast */ }
    ui.toast(msg, 'ok');
  });

  /* ---------- Contenido ---------- */
  function rivalHTML(m) {
    return ui.nombreParticipante(m[otro(ladoDe(m))]);
  }
  function rivalAvatares(m) {
    var pr = SO.participante(m[otro(ladoDe(m))]);
    return '<span class="avatar-stack">' + pr.jugadores.map(function (x) { return ui.avatar(x, { size: 'md', link: true }); }).join('') + '</span>';
  }
  function propioAvatares(m) {
    var pr = SO.participante(m[ladoDe(m)]);
    return '<span class="avatar-stack">' + pr.jugadores.map(function (x) { return ui.avatar(x, { size: 'md' }); }).join('') + '</span>';
  }
  function meta(m) {
    return esc(SO.getCategoria(m.categoria).corto) + ' · ' + esc(SO.fmt.instancia(m));
  }

  /* Ahora / próximo partido */
  var destacadoHTML = '';
  vivos.forEach(function (m) {
    destacadoHTML += '<div class="pj-now"><p class="pj-now__label"><span class="live-dot"></span>En juego ahora · ' + meta(m) + '</p>' + ui.scoreboard(m) + '</div>';
  });
  var prox = proximos[0];
  if (prox) {
    var pp = SO.participante(prox[ladoDe(prox)]);
    destacadoHTML += '<article class="pj-next">' +
      '<header class="pj-next__top"><span class="chip chip--lima">Próximo partido</span><span>' + meta(prox) + '</span></header>' +
      '<div class="pj-next__when">' + '<span class="pj-next__day">' + esc(/^(Hoy|Mañana)$/.test(SO.fmt.relativa(prox.fecha)) ? SO.fmt.relativa(prox.fecha) + ' · ' + SO.fmt.diaSemana(prox.fecha) : SO.fmt.fecha(prox.fecha)) + '</span>' +
        '<span class="pj-next__date">' + esc(SO.fmt.diaSemanaCorto(prox.fecha) + ' ' + SO.fmt.diaMes(prox.fecha)) + '</span>' +
        (prox.sinCancha ? '<span class="pj-next__court">Cancha y horario a confirmar</span></div>' :
        '<span class="pj-next__hour tnum">' + esc(prox.hora) + '</span>' +
        '<span class="pj-next__court">Cancha <b>' + prox.cancha + '</b></span></div>') +
      '<div class="pj-next__vs">' +
        '<div class="pj-next__side">' + propioAvatares(prox) + '<span class="name">' + esc(pp.tipo === 'pareja' ? pp.nombreCorto : SO.nombre(j)) + '</span></div>' +
        '<span class="pj-next__x" aria-hidden="true">VS</span>' +
        '<div class="pj-next__side">' + rivalAvatares(prox) + '<span class="name">' + rivalHTML(prox) + '</span></div>' +
      '</div>' +
      '<footer class="pj-next__foot"><span>' + ui.icon('pin') + esc(SO.torneo.sede.nombre) + '</span><a href="' + ui.url.fixture(prox.fecha) + '">Ver programación del día</a></footer>' +
      '</article>';
  }
  if (!destacadoHTML) destacadoHTML = '<div class="empty">No tiene partidos programados por ahora. Cuando se definan las llaves, aparecen acá.</div>';
  var resto = proximos.slice(1);

  /* Historial */
  var historial = jugados.slice().reverse().map(function (m) {
    var l = ladoDe(m), gano = m.ganador === l;
    return '<li class="pj-res ' + (gano ? 'is-win' : 'is-loss') + '">' +
      '<span class="pj-res__wl" aria-label="' + (gano ? 'Ganó' : 'Perdió') + '">' + (gano ? 'G' : 'P') + '</span>' +
      '<div class="pj-res__main"><span class="pj-res__vs">vs <span class="name">' + rivalHTML(m) + '</span></span>' +
        '<span class="pj-res__meta">' + meta(m) + ' · ' + esc(SO.fmt.fechaCorta(m.fecha)) + ' · ' + esc(m.hora) + ' · Cancha ' + m.cancha + (m.duracion ? ' · ' + esc(SO.fmt.duracion(m.duracion)) : '') + '</span></div>' +
      '<span class="pj-res__score tnum">' + (m.wo ? 'WO' : esc(SO.resultado(m, l))) + '</span>' +
      '</li>';
  }).join('');

  /* Zona + camino en la llave, por categoría */
  function camino(catSlug) {
    var pid = idEn(catSlug);
    var c = SO.getCategoria(catSlug);
    var gr = SO.gruposDe(catSlug).filter(function (x) { return x.participantes.indexOf(pid) >= 0; })[0];
    if (!gr) return '';
    var fila = SO.tablaGrupo(catSlug, gr.grupo).filter(function (f) { return f.id === pid; })[0];
    var llave = SO.llave(catSlug);
    if (!llave) return '';
    var todos = [], ronda = {};
    llave.rondas.forEach(function (r) { r.partidos.forEach(function (m) { todos.push(m); ronda[m.id] = r.nombre; }); });
    var porId = {}; todos.forEach(function (m) { porId[m.id] = m; });
    var objetivo = catSlug === 'mixto-semipro' ? 1 : 2;
    var entrada = todos.filter(function (m) { return m.a === pid || m.b === pid || m.aProvisorio === pid || m.bProvisorio === pid; })[0];
    var hipotetico = false, lado;
    if (entrada) {
      lado = (entrada.a === pid || entrada.aProvisorio === pid) ? 'a' : 'b';
    } else {
      hipotetico = true;
      entrada = todos.filter(function (m) {
        return (m.aRef && m.aRef.grupo === gr.grupo && m.aRef.pos === objetivo) || (m.bRef && m.bRef.grupo === gr.grupo && m.bRef.pos === objetivo);
      })[0];
      if (!entrada) return '';
      lado = (entrada.aRef && entrada.aRef.grupo === gr.grupo && entrada.aRef.pos === objetivo) ? 'a' : 'b';
    }
    var zonaTxt = gr.grupo === 'U' ? 'Zona única' : 'Grupo ' + gr.grupo;
    var estadoZona = fila.pj === 0 ? (fila.enJuego ? 'Jugando ahora su primer partido de la zona' : 'Todavía no jugó en la zona') : 'Hoy ' + fila.pos + '° · ' + fila.g + '-' + fila.p + (fila.enJuego ? ' · jugando ahora' : (fila.pendientes ? ' · le ' + (fila.pendientes === 1 ? 'queda 1 partido' : 'quedan ' + fila.pendientes + ' partidos') : ''));
    var nota = hipotetico
      ? 'Hoy queda afuera: necesita terminar ' + objetivo + '°' + (catSlug === 'mixto-semipro' ? ' (o ser el mejor 2°)' : '') + ' para entrar a la llave. Este sería su camino.'
      : 'Si la zona terminara hoy, éste es su camino al título.';
    var pasos = ['<li class="pj-path__step is-current"><span class="pj-path__dot"></span><div><strong>Fase de grupos · ' + esc(zonaTxt) + '</strong><span>' + esc(estadoZona) + '</span></div></li>'];
    var m = entrada, prevId = null, guard = 0;
    while (m && guard++ < 5) {
      var l = prevId ? ((m.aRef && m.aRef.ganador === prevId) ? 'a' : 'b') : lado;
      var o = otro(l);
      var rivalTxt = m[o] ? SO.participante(m[o]).nombreCorto : (m[o + 'Label'] || 'A definir') + (m[o + 'Provisorio'] ? ' (' + (m[o + 'Confirmado'] ? '' : 'hoy: ') + SO.participante(m[o + 'Provisorio']).nombreCorto + ')' : '');
      var esFinal = m.fase === 'final';
      pasos.push('<li class="pj-path__step' + (esFinal ? ' is-final' : '') + '"><span class="pj-path__dot"></span><div><strong>' + esc(ronda[m.id]) + '</strong>' +
        '<span>vs ' + esc(rivalTxt) + '</span><small>' + esc(SO.fmt.fechaCorta(m.fecha)) + ' · ' + esc(m.hora) + ' · Cancha ' + m.cancha + '</small></div></li>');
      prevId = m.id;
      m = m.siguiente ? porId[m.siguiente] : null;
    }
    var ptsCampeon = SO.money(SO.puntosDe('campeon')).slice(1); // "1.000"
    pasos.push('<li class="pj-path__step is-champ"><span class="pj-path__dot">' + ui.icon('trophy') + '</span><div><strong>' + (esF && c.tipo === 'single' ? 'Campeona' : 'Campeón') + ' · ' + esc(c.corto) + '</strong>' +
      (c.premio ? '<span>Premio ' + esc(c.premio) + ' + ' + ptsCampeon + ' pts de ranking</span>' : '<span>' + ptsCampeon + ' pts de ranking</span>') + '</div></li>');
    return '<p class="small pj-path__nota' + (hipotetico ? ' is-out' : '') + '">' + esc(nota) + '</p><ol class="pj-path">' + pasos.join('') + '</ol>';
  }

  var bloquesCat = j.categorias.map(function (cslug) {
    var c = SO.getCategoria(cslug);
    var pid = idEn(cslug);
    var gr = SO.gruposDe(cslug).filter(function (x) { return x.participantes.indexOf(pid) >= 0; })[0];
    if (!gr) return '';
    return '<section class="pj-cat" data-pid="' + esc(pid) + '" aria-labelledby="pj-cat-' + cslug + '">' +
      '<div class="section-head"><h2 id="pj-cat-' + cslug + '">' + esc(c.linea1) + ' <span class="pj-cat__sub">' + esc(c.linea2) + '</span></h2>' +
      '<a class="section-head__link" href="' + ui.url.categoria(cslug) + '">Ver cuadro completo</a></div>' +
      '<div class="pj-cat__grid">' +
        '<div><h3 class="title-rule">Posición en su zona</h3>' + ui.tablaZona(cslug, gr.grupo, { titulo: false }) + '</div>' +
        '<div><h3 class="title-rule">Camino en la llave</h3>' + camino(cslug) + '</div>' +
      '</div></section>';
  }).join('');

  ui.mount('#contenido',
    '<section class="section section--tight" aria-labelledby="t-agenda"><div class="container">' +
      '<div class="pj-main">' +
        '<div class="pj-main__col">' +
          '<div class="section-head"><h2 id="t-agenda">' + (vivos.length ? 'Ahora y lo que viene' : 'Lo que viene') + '</h2></div>' +
          '<div class="stack">' + destacadoHTML + '</div>' +
          (resto.length ? '<h3 class="title-rule mt-6">Después</h3><div class="match-list">' + resto.map(function (m) { return ui.matchCard(m, { compact: true }); }).join('') + '</div>' : '') +
        '</div>' +
        '<div class="pj-main__col">' +
          '<div class="section-head"><h2>Partidos jugados</h2><span class="small muted">' + jugados.length + ' en esta edición</span></div>' +
          (historial ? '<ol class="pj-hist">' + historial + '</ol>' : '<div class="empty">Todavía no jugó partidos en esta edición.</div>') +
        '</div>' +
      '</div>' +
    '</div></section>' +
    '<section class="section section--dark"><div class="container stack-lg">' + bloquesCat + '</div></section>'
  );

  /* Resaltar su fila en la(s) tabla(s) de zona */
  ui.$$('.pj-cat').forEach(function (sec) {
    var pr = SO.participante(sec.getAttribute('data-pid'));
    var href = ui.url.jugador(pr.jugadores[0].slug);
    ui.$$('tbody tr', sec).forEach(function (tr) {
      if (tr.querySelector('a[href="' + href + '"]')) tr.classList.add('pj-is-me');
    });
  });
})();
