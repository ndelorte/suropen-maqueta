/* Página para marcas: el visitante escribe su nombre y lo ve puesto en cada soporte. Requiere data.js + ui.js. */
(function () {
  'use strict';
  var SO = window.SO, ui = SO.ui, esc = ui.esc;
  ui.mount('#hero', ui.pageHero({
    crumbs: [['Inicio', 'index.html'], ['Marcas']],
    titulo: 'Tu marca en la cancha', foto: 'grupo-mixto.jpg', foco: '50% 66%',
    sub: ['Jugadores, familias y clubes de la Zona Sur'],
    acciones: '<a class="btn btn--primary" href="#t-prueba">Probar con mi marca</a>'
  }));
  ui.mount('#cifras', [[SO.jugadores.length, 'jugadores en la 2da Edición'], [SO.partidos.length, 'partidos, cada uno con su resultado online'], [SO.dias.length, 'días seguidos de torneo'], [SO.categorias.length, 'categorías, con damas y mixto']].map(function (x) {
    return '<div><dt>' + x[1] + '</dt><dd>' + x[0] + '</dd></div>';
  }).join(''));
  var vivo = SO.enJuego()[0] || SO.ultimosResultados(1)[0];
  ui.mount('#p-tablero', ui.scoreboard(vivo));
  ui.mount('#p-placa', ui.placaCuadros(SO.categorias[0].slug, { titulo: 'Cuadros' }));
  document.querySelector('#p-placa .placa__foot').innerHTML = '<span>Acompaña</span><b data-marca style="font-size:4.4cqw"></b>';
  var campo = document.getElementById('marca');
  function pintar() {
    document.querySelectorAll('[data-marca]').forEach(function (n) { n.textContent = campo.value.trim() || 'Tu marca'; });
  }
  campo.addEventListener('input', pintar); pintar();
  ui.mount('#sponsors', SO.sponsors.map(ui.sponsorCard).join(''));
  var si = ui.icon('check').replace('aria-hidden="true"', 'role="img" aria-label="Incluido"'), no = '<span class="no" role="img" aria-label="No incluido">–</span>';
  ui.mount('#niveles', '<thead><tr><td></td><th scope="col" class="es-top">Principal</th><th scope="col">Oficial</th><th scope="col">Acompaña</th></tr></thead><tbody>' +
    [['Logo y link en el sitio', 1, 1, 1], ['Sorteo o premio con tu nombre', 1, 1, 1], ['Placas de Instagram', 1, 1, 0], ['Lona en cancha', 1, 1, 0], ['Tablero en vivo', 1, 0, 0], ['Nombre en la edición', 1, 0, 0]].map(function (f) {
      return '<tr><th scope="row">' + esc(f[0]) + '</th>' + [1, 2, 3].map(function (i) { return '<td' + (i === 1 ? ' class="es-top"' : '') + '>' + (f[i] ? si : no) + '</td>'; }).join('') + '</tr>';
    }).join('') + '</tbody>');
})();
