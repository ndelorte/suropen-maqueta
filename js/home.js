/* Página de inicio — render de las secciones dinámicas. Requiere data.js + ui.js. */
(function () {
  'use strict';
  var SO = window.SO, ui = SO.ui, esc = ui.esc;

  /* ---------- Estado del torneo ---------- */
  var e = SO.estadoTorneo();
  var segs = SO.dias.map(function (d, i) {
    var cls = d < SO.hoy ? 'is-done' : (d === SO.hoy ? 'is-today' : '');
    var fase = SO.fases.filter(function (f) { return d >= f.desde && d <= f.hasta; })[0];
    return '<li class="tl__day ' + cls + ' tl__day--' + fase.clave + '" title="' + esc(SO.fmt.fecha(d)) + ' · ' + esc(fase.nombre) + '">' +
      '<span class="tl__num">' + (i + 1) + '</span><span class="tl__date">' + (+d.slice(8, 10)) + '<span class="tl__mes">/' + (+d.slice(5, 7)) + '</span></span></li>';
  }).join('');
  var pct = Math.round(e.jugados / e.totalGrupos * 100);
  function span(clave) { // días que dura cada fase (para la línea de tiempo)
    var f = SO.fases.filter(function (x) { return x.clave === clave; })[0];
    return SO.dias.filter(function (d) { return d >= f.desde && d <= f.hasta; }).length;
  }
  // Datos del hero y premios desde SO (no hardcodeados en el HTML)
  ui.mount('#hero-jugadores', String(e.jugadores));
  SO.torneo.premios.forEach(function (p, i) { ui.mount('#premio-monto-' + i, '<small>$</small>' + esc(p.montoTexto.replace('$', ''))); });
  ui.mount('#estado',
    '<div class="estado__head">' +
      '<p class="estado__dia"><span class="live-dot"></span><b>Día ' + e.dia + '</b> de ' + e.totalDias + '<span class="estado__fase">' + esc(e.fase.nombre) + '</span></p>' +
      '<p class="estado__hoy">' + esc(SO.fmt.fecha(SO.hoy)) + '</p>' +
    '</div>' +
    '<ol class="tl" aria-label="Días del torneo">' + segs + '</ol>' +
    '<ul class="tl__fases" aria-hidden="true">' +
      '<li style="--span:' + span('grupos') + '">Fase de grupos</li><li class="only-d" style="--span:' + span('cuartos') + '">4tos</li><li class="only-d" style="--span:' + span('semis') + '">Semis</li><li class="only-d is-final" style="--span:' + span('final') + '">Final</li>' +
      '<li class="only-m is-final" style="--span:' + (SO.dias.length - span('grupos')) + '">Llaves</li>' +
    '</ul>' +
    '<dl class="estado__stats">' +
      '<div><dt>Partidos de grupos jugados</dt><dd><b>' + e.jugados + '</b>/' + e.totalGrupos + '<span class="estado__bar"><i style="width:' + pct + '%"></i></span></dd></div>' +
      '<div><dt>En juego ahora</dt><dd><b class="is-live">' + e.enJuego + '</b></dd></div>' +
      '<div><dt>Partidos hoy</dt><dd><b>' + e.hoy + '</b></dd></div>' +
      '<div><dt>Jugadores</dt><dd><b>' + e.jugadores + '</b></dd></div>' +
    '</dl>'
  );

  /* ---------- Tablero EN JUEGO HOY (una placa por cancha) ---------- */
  var hoy = SO.partidosDe({ fecha: SO.hoy }).filter(function (m) { return !m.sinCancha; }); // los "a confirmar" no ocupan cancha
  var tablero = [];
  for (var c = 1; c <= SO.torneo.sede.canchas; c++) {
    var enCancha = hoy.filter(function (m) { return m.cancha === c; });
    var vivo = enCancha.filter(function (m) { return m.estado === 'en_juego'; })[0];
    var prox = enCancha.filter(function (m) { return m.estado === 'programado'; })[0];
    tablero.push(vivo ? ui.scoreboard(vivo) : ui.scoreboardIdle(c, prox || null));
  }
  ui.mount('#tablero', tablero.join(''));

  /* Grilla del día: turnos de hoy agrupados por horario */
  var horas = hoy.map(function (m) { return m.hora; }).filter(function (h, i, a) { return a.indexOf(h) === i; });
  ui.mount('#grilla-hoy',
    '<h3 class="title-rule">Grilla de hoy · ' + esc(SO.fmt.fechaCorta(SO.hoy)) + '</h3>' +
    '<ol class="turnos">' + horas.map(function (h) {
      var ms = hoy.filter(function (m) { return m.hora === h; });
      return '<li class="turno"><span class="turno__hora tnum">' + h + '</span><div class="turno__lista">' +
        ms.map(function (m) {
          var res = m.estado === 'programado' ? '' : '<span class="turno__res tnum">' + esc(SO.resultado(m, m.ganador || 'a')) + '</span>';
          var a = SO.participante(m.a), b = SO.participante(m.b);
          var ganA = m.ganador === 'a', ganB = m.ganador === 'b';
          return '<a class="turno__item" href="fixture.html?d=' + m.fecha + '">' +
            '<span class="turno__cancha">C' + m.cancha + '</span>' +
            '<span class="turno__vs"><span class="' + (ganA ? 'strong' : '') + '">' + esc(a.nombreCorto) + '</span> <span class="muted">vs</span> <span class="' + (ganB ? 'strong' : '') + '">' + esc(b.nombreCorto) + '</span>' +
            '<small>' + esc(SO.getCategoria(m.categoria).corto) + ' · ' + esc(SO.fmt.instancia(m)) + '</small></span>' +
            res + ui.statusPill(m) + '</a>';
        }).join('') + '</div></li>';
    }).join('') + '</ol>'
  );

  /* ---------- Categorías ---------- */
  ui.mount('#categorias', SO.categorias.map(ui.catCard).join(''));

  /* ---------- Últimos resultados / próximos ---------- */
  ui.mount('#ultimos', SO.ultimosResultados(4).map(function (m) { return ui.matchCard(m); }).join(''));
  ui.mount('#proximos', SO.proximos(4).map(function (m) { return ui.matchCard(m); }).join(''));

  /* ---------- Galería (lightbox con el modal compartido) ---------- */
  var fotos = SO.galeria.filter(function (g) { return g.src.indexOf('afiche') < 0; }).slice(0, 8);
  ui.mount('#galeria', fotos.map(function (g, i) {
    return '<a class="photo galeria__item galeria__item--' + (i + 1) + '" href="' + esc(g.src) + '" data-foto="' + i + '">' +
      '<img src="' + esc(g.src) + '" alt="' + esc(g.alt) + '" loading="lazy">' +
      '<span class="photo__caption">' + esc(g.titulo) + '</span></a>';
  }).join(''));
  document.getElementById('galeria').addEventListener('click', function (ev) {
    var a = ev.target.closest('[data-foto]');
    if (!a) return;
    ev.preventDefault();
    var g = fotos[+a.getAttribute('data-foto')];
    ui.modal.open({
      titulo: esc(g.titulo),
      html: '<img class="lightbox__img" src="' + esc(g.src) + '" alt="' + esc(g.alt) + '">',
      pie: '<a class="btn btn--ghost btn--sm" href="' + SO.torneo.instagram.url + '" target="_blank" rel="noopener">Ver más en ' + esc(SO.torneo.instagram.handle) + '</a>'
    });
  });

  /* ---------- Acompañan (lee SO.sponsors: orden y altas/bajas del panel) ---------- */
  var MARCA = {
    'Independiente Store': '<span class="sponsor__mark sponsor__mark--store">Independiente<br>Store.</span>',
    'Kirschbaum': '<span class="sponsor__mark sponsor__mark--kb">Kirschbaum<sup>®</sup><small>strings &amp; grips</small></span>',
    'Club Atlético Independiente': '<span class="sponsor__mark sponsor__mark--cai">C.A. Independiente</span>'
  };
  ui.mount('#sponsors', SO.sponsors.map(function (s) {
    var mark = MARCA[s.nombre] || '<span class="sponsor__mark sponsor__mark--store">' + esc(s.nombre) + (s.bajada ? '<br><small>' + esc(s.bajada) + '</small>' : '') + '</span>';
    var meta = s.rol === 'Sede' ? 'Sede oficial del torneo' : esc(s.rubro || s.rol) + (s.handle ? ' · ' + esc(s.handle) : '');
    var url = ui.urlSegura(s.url);
    return url
      ? '<a class="sponsor" href="' + esc(url) + '" target="_blank" rel="noopener">' + mark + '<span class="sponsor__meta">' + meta + '</span></a>'
      : '<div class="sponsor">' + mark + '<span class="sponsor__meta">' + meta + '</span></div>';
  }).join(''));

  /* ---------- Mapa estilizado de la sede ---------- */
  var vivos = {};
  SO.enJuego().forEach(function (m) { vivos[m.cancha] = true; });
  function cancha(x, y, n) {
    var live = vivos[n];
    return '<g transform="translate(' + x + ' ' + y + ')">' +
      '<rect width="150" height="250" rx="3" fill="#C4622D"/>' +
      '<rect x="18" y="22" width="114" height="206" fill="none" stroke="#fff" stroke-width="2.5" opacity=".9"/>' +
      '<path d="M32 22v206M118 22v206M32 76h86M32 174h86M75 76v98" stroke="#fff" stroke-width="2" opacity=".85" fill="none"/>' +
      '<path d="M8 125h134" stroke="#fff" stroke-width="3"/>' +
      '<text x="75" y="-10" text-anchor="middle" font-family="Archivo, Arial, sans-serif" font-weight="900" font-style="italic" font-size="18" fill="#fff">CANCHA ' + n + '</text>' +
      (live ? '<circle cx="138" cy="-16" r="7" fill="#D7F23A"><animate attributeName="r" values="6;9;6" dur="1.4s" repeatCount="indefinite"/></circle>' : '') +
      '</g>';
  }
  ui.mount('#sede-mapa',
    '<svg viewBox="0 0 760 560" role="img" aria-label="Plano estilizado del complejo con las cuatro canchas">' +
    '<rect width="760" height="560" fill="#4A060C"/>' +
    '<path d="M0 520h760" stroke="#fff" stroke-opacity=".25" stroke-width="26"/>' +
    '<text x="24" y="526" font-family="Archivo, Arial, sans-serif" font-size="12" font-weight="700" fill="#fff" opacity=".7" letter-spacing="2">ACCESO · AVELLANEDA</text>' +
    cancha(40, 60, 1) + cancha(215, 60, 2) + cancha(390, 60, 3) + cancha(565, 60, 4) +
    '<rect x="40" y="380" width="250" height="90" rx="3" fill="#0E1B3D"/>' +
    '<text x="165" y="432" text-anchor="middle" font-family="Archivo, Arial, sans-serif" font-weight="800" font-size="16" fill="#fff">CLUB HOUSE · MESA DE CONTROL</text>' +
    '<g transform="translate(470 380)">' + ui.logoSVG(90).replace('<svg ', '<svg x="0" y="0" ') + '</g>' +
    '<text x="575" y="420" font-family="Archivo, Arial, sans-serif" font-weight="900" font-style="italic" font-size="26" fill="#fff">SUR</text>' +
    '<text x="632" y="420" font-family="Archivo, Arial, sans-serif" font-weight="300" font-size="26" fill="#fff">OPEN</text>' +
    '<text x="575" y="444" font-family="Archivo, Arial, sans-serif" font-weight="700" font-size="12" fill="#fff" opacity=".8">COMPLEJO DEPORTIVO</text>' +
    '</svg>' +
    '<p class="sede__leyenda"><span class="live-dot"></span> Canchas con partido en juego ahora</p>'
  );
})();
