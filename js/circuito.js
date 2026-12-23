/* El circuito: ediciones, campeones y convocatoria a clubes. Requiere data.js + ui.js. */
(function () {
  'use strict';
  var SO = window.SO, ui = SO.ui, esc = ui.esc;
  ui.mount('#hero', ui.pageHero({
    crumbs: [['Inicio', 'index.html'], ['Circuito']],
    titulo: 'El circuito', foto: 'premiacion.jpg', foco: '50% 42%',
    sub: ['Tenis SemiPRO en la Zona Sur', 'Ediciones, sedes y campeones'],
    acciones: '<a class="btn btn--primary" href="#tu-club">Traer el torneo a mi club</a><a class="btn btn--ghost" href="ranking.html">Ver ranking</a>'
  }));
  ui.mount('#ediciones', ui.ediciones());
  ui.mount('#campeones', SO.categorias.map(function (c) {
    var p = SO.participante(SO.campeonesEd1[c.slug]);
    return '<a class="campeon" href="' + ui.url.jugador(p.jugadores[0].slug) + '"><span class="avatar-stack">' + p.jugadores.map(function (j) { return ui.avatar(j, { size: 'md' }); }).join('') + '</span>' +
      '<span><small>' + esc(c.nombre) + '</small><strong>' + esc(p.nombre) + '</strong></span></a>';
  }).join(''));
  ui.mount('#mov', 'La 2da Edición reúne a ' + SO.jugadores.length + ' jugadores en ' + SO.partidos.length + ' partidos durante ' + SO.dias.length + ' días.');
})();
