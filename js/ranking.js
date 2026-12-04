/* Ranking Sur Open (circuito anual) — ?c=<slug>. Requiere data.js + ui.js. */
(function () {
  'use strict';
  var SO = window.SO, ui = SO.ui, esc = ui.esc;

  var slug = ui.qs('c');
  var cat = SO.getCategoria(slug) || SO.categorias[0];
  var esDobles = cat.tipo === 'dobles';
  var filas = SO.ranking(cat.slug);
  var CUPO_MASTERS = 8;

  /* ---------- Hero ---------- */
  ui.mount('#hero', ui.pageHero({
    crumbs: [['Inicio', 'index.html'], ['Ranking']],
    titulo: '<em>Ranking</em> <span>Sur Open</span>',
    sub: ['<span class="chip chip--outline">Propuesta</span> Circuito anual 2026/27', '3 ediciones + Masters', '<span class="rk-live"><span class="live-dot"></span>Puntos en vivo</span>'],
    acciones: '<a class="btn btn--light" href="#t-ranking">Ver ranking</a>' +
      '<a class="btn btn--ghost" href="#t-puntos">Cómo se suman puntos</a>'
  }));

  /* ---------- Circuito: ediciones ---------- */
  var ed1 = SO.torneo.ediciones[0], ed2 = SO.torneo.ediciones[1], prox = SO.torneo.proximaEdicion, cupos = SO.cuposProxima();
  var campeon = SO.campeonesEd1[cat.slug] ? SO.participante(SO.campeonesEd1[cat.slug]) : null;
  var e = SO.estadoTorneo();
  ui.mount('#circuito',
    '<li class="rk-ed rk-ed--done">' +
      '<span class="rk-ed__num">1</span>' +
      '<div class="rk-ed__body"><span class="rk-ed__kicker">' + esc(ed1.texto) + ' · Jugada</span>' +
      '<strong class="rk-ed__fecha">' + esc(ed1.fechas) + '</strong>' +
      '<span class="chip chip--outline rk-ejemplo">Datos de ejemplo</span>' +
      '<span class="rk-ed__meta">' + (campeon ? 'Campeón ' + esc(cat.corto) + ': <a href="' + ui.url.jugador(campeon.jugadores[0].slug) + '">' + esc(campeon.nombreCorto) + '</a>' : 'Puntos cerrados') + '</span></div>' +
    '</li>' +
    '<li class="rk-ed rk-ed--live">' +
      '<span class="rk-ed__num">2</span>' +
      '<div class="rk-ed__body"><span class="rk-ed__kicker">' + esc(ed2.texto) + ' · <span class="rk-live"><span class="live-dot"></span>En juego</span></span>' +
      '<strong class="rk-ed__fecha">Nov/Dic 2026</strong>' +
      '<span class="rk-ed__meta">30/11 al 12/12 · día ' + e.dia + ' de ' + e.totalDias + '. Los puntos se suman con cada resultado.</span>' +
      '<span class="rk-ed__bar" aria-hidden="true"><i style="width:' + Math.round(e.dia / e.totalDias * 100) + '%"></i></span></div>' +
    '</li>' +
    '<li class="rk-ed rk-ed--next">' +
      '<span class="rk-ed__num">3</span>' +
      '<div class="rk-ed__body"><span class="rk-ed__kicker">' + esc(prox.texto) + ' · Próximamente</span>' +
      '<strong class="rk-ed__fecha">' + esc(prox.fechas) + '</strong>' +
      '<span class="rk-ed__meta"><a href="inscripcion.html">Inscripción abierta</a> · ' + cupos.lugares.cupos + ' lugares + ' + cupos.parejas.cupos + ' parejas</span></div>' +
    '</li>' +
    '<li class="rk-ed rk-ed--masters">' +
      '<span class="rk-ed__num">' + ui.icon('trophy') + '</span>' +
      '<div class="rk-ed__body"><span class="rk-ed__kicker">Cierre del circuito · Propuesta</span>' +
      '<strong class="rk-ed__fecha">Masters</strong>' +
      '<span class="rk-ed__meta">Top 8 de cada categoría</span></div>' +
    '</li>'
  );

  /* ---------- Pills + encabezado ---------- */
  ui.mount('#pills', ui.categoriaPills(cat.slug, { href: ui.url.ranking })); // ui.mount deja visible la pill activa en mobile
  ui.mount('#cat-name', esc(cat.corto));
  ui.mount('#rk-actualizado', 'Actualizado ' + esc(SO.fmt.fecha(SO.hoy)) + ', ' + esc(SO.ahora) + ' h. La 2da Edición suma en vivo: cada victoria en la zona se ve acá al toque.');

  /* ---------- Helpers ---------- */
  function avatares(p, size) {
    return '<span class="avatar-stack">' + p.jugadores.map(function (j) { return ui.avatar(j, { size: size }); }).join('') + '</span>';
  }
  function trend(f) {
    if (f.variacion === null || f.variacion === undefined) return '<span class="trend rk-trend--new" title="Primera edición en el ranking">Nuevo</span>';
    if (f.variacion > 0) return '<span class="trend trend--up" title="Subió ' + f.variacion + ' puestos">▲' + f.variacion + '</span>';
    if (f.variacion < 0) return '<span class="trend trend--down" title="Bajó ' + (-f.variacion) + ' puestos">▼' + (-f.variacion) + '</span>';
    return '<span class="trend trend--same" title="Mantiene el puesto">=</span>';
  }
  function n(x) { return x.toLocaleString('es-AR'); }

  /* ---------- Podio (top 3) ---------- */
  var orden = [1, 0, 2]; // 2°, 1°, 3° (visual)
  ui.mount('#podio', orden.map(function (i) {
    var f = filas[i];
    if (!f) return '';
    var p = f.participante;
    var titulo = p.tipo === 'pareja'
      ? p.jugadores.map(function (j) { return '<a href="' + ui.url.jugador(j.slug) + '">' + esc(j.apellido) + '</a>'; }).join(' / ')
      : '<a href="' + ui.url.jugador(p.jugadores[0].slug) + '">' + esc(p.jugadores[0].apellido) + '</a>';
    var sub = p.tipo === 'pareja' ? p.jugadores.map(function (j) { return esc(j.nombre.split(' ')[0]); }).join(' / ') : esc(p.jugadores[0].nombre);
    return '<article class="rk-step rk-step--' + f.pos + '">' +
      '<div class="rk-step__who">' + avatares(p, f.pos === 1 ? 'lg' : 'md') +
        '<h3 class="rk-step__name">' + titulo + '</h3><span class="rk-step__sub">' + sub + '</span></div>' +
      '<div class="rk-step__block"><span class="rk-step__pos">' + f.pos + '°</span>' +
        '<span class="rk-step__pts tnum">' + n(f.total) + '<small>pts</small></span>' + trend(f) + '</div>' +
      '</article>';
  }).join(''));

  /* ---------- Tabla ---------- */
  var hayCorte = filas.length > CUPO_MASTERS;
  var rows = filas.map(function (f) {
    var p = f.participante;
    var cls = [];
    if (f.masters) cls.push('is-masters');
    if (f.pos === 1) cls.push('is-top1');
    if (hayCorte && f.pos === CUPO_MASTERS) cls.push('is-cutoff');
    var ronda1 = f.ed1Ronda ? SO.nombreRonda(f.ed1Ronda) : 'No jugó';
    var ronda2 = f.ed2Victorias + (f.ed2Victorias === 1 ? ' victoria' : ' victorias') + ' en zona';
    var tr = '<tr class="' + cls.join(' ') + '">' +
      '<td class="col-pos">' + f.pos + '<span class="rk-trend-m">' + trend(f) + '</span></td>' +
      '<td class="rk-col-var">' + trend(f) + '</td>' +
      '<td class="col-name"><span class="table__player">' + avatares(p, 'sm') +
        '<span><span class="name">' + ui.nombreParticipante(p.id) + '</span>' +
        '<span class="rk-mini">1ra <b>' + n(f.ed1) + '</b> · 2da <b class="rk-mini__live">' + n(f.ed2) + '</b></span></span></span></td>' +
      '<td class="rk-col-ed"><b>' + (f.ed1 ? n(f.ed1) : '—') + '</b><small>' + esc(ronda1) + '</small></td>' +
      '<td class="rk-col-ed col-live"><b>' + n(f.ed2) + '</b><small>' + esc(ronda2) + '</small></td>' +
      '<td class="rk-col-ed rk-col-next" aria-label="Sin jugar">—</td>' +
      '<td class="col-strong rk-col-total">' + n(f.total) + '</td>' +
      '</tr>';
    if (hayCorte && f.pos === CUPO_MASTERS) {
      tr += '<tr class="rk-cut" aria-hidden="true"><td colspan="7"><span>▲ Clasifican al Masters Sur Open</span></td></tr>';
    }
    return tr;
  }).join('');
  var nota = hayCorte
    ? 'Los primeros ' + CUPO_MASTERS + ' clasifican al Masters Sur Open (provisorio).'
    : (cat.slug === 'damas-semipro'
      ? 'Con ' + filas.length + ' jugadoras en el ranking, hoy todas están dentro del cupo del Masters.'
      : 'Con ' + filas.length + (esDobles ? ' parejas' : ' jugadores') + ' en el ranking, hoy todos están dentro del cupo del Masters.');
  ui.mount('#tabla',
    '<div class="table-wrap rk-table-wrap"><table class="table table--ranking rk-table">' +
    '<caption class="visually-hidden">Ranking Sur Open ' + esc(cat.nombre) + '</caption>' +
    '<thead><tr><th scope="col">#</th><th scope="col" class="rk-col-var"><span class="visually-hidden">Variación</span>+/−</th>' +
    '<th scope="col" class="col-name">' + (esDobles ? 'Pareja' : 'Jugador') + '</th>' +
    '<th scope="col" class="rk-col-ed">1ra Ed.<small>Datos de ejemplo</small></th>' +
    '<th scope="col" class="rk-col-ed rk-th-live">2da Ed.<small><span class="live-dot"></span>En vivo</small></th>' +
    '<th scope="col" class="rk-col-ed rk-col-next">3ra Ed.<small>Mar 2027</small></th>' +
    '<th scope="col">Total</th></tr></thead>' +
    '<tbody>' + rows + '</tbody></table></div>' +
    '<p class="table-legend"><span><i></i>' + esc(nota) + '</span><span>▲▼ Variación respecto del ranking tras la 1ra Edición.</span><span>2da Ed.: ' + SO.puntosDe('grupos') + ' pts por jugar la zona + ' + SO.puntosDe('victoria') + ' por victoria; las rondas finales suman al cerrar el torneo.</span></p>'
  );

  /* ---------- Puntos por ronda ---------- */
  var base = SO.puntosRonda.filter(function (x) { return !x.extra; });
  var extra = SO.puntosRonda.filter(function (x) { return x.extra; });
  var max = base[0].puntos;
  ui.mount('#puntos',
    '<ol class="rk-pts">' + base.map(function (x) {
      return '<li class="rk-pts__row' + (x.clave === 'campeon' ? ' is-champ' : '') + '"><span class="rk-pts__ronda">' + esc(x.ronda) + '</span>' +
        '<span class="rk-pts__bar" aria-hidden="true"><i style="width:' + Math.round(x.puntos / max * 100) + '%"></i></span>' +
        '<span class="rk-pts__val tnum">' + n(x.puntos) + '</span></li>';
    }).join('') + '</ol>' +
    extra.map(function (x) {
      return '<p class="rk-pts__extra"><span class="chip chip--lima">+' + x.puntos + '</span> por cada ' + esc(x.ronda.toLowerCase()) + '. Se suma a los puntos de la ronda alcanzada.</p>';
    }).join('') +
    '<p class="small muted mt-4">Los puntos son por la mejor ronda alcanzada en cada edición. En dobles, cada pareja suma como equipo. WO: el ganador suma la victoria (+' + SO.puntosDe('victoria') + '); el que no se presenta no suma la victoria, pero conserva los ' + SO.puntosDe('grupos') + ' pts de la fase de grupos.</p>'
  );
})();
