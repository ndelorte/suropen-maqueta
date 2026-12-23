/* Recorrido de la propuesta para la organización (no está en el menú del sitio). Requiere data.js + ui.js. */
(function () {
  'use strict';
  var SO = window.SO, ui = SO.ui;
  ui.mount('#hero', ui.pageHero({
    crumbs: [['Inicio', 'index.html'], ['Propuesta']],
    titulo: 'El sitio del Sur Open', foto: 'red.jpg', foco: '50% 26%',
    sub: ['Propuesta de Nicolas Delorte', 'Maqueta navegable'],
    acciones: '<a class="btn btn--primary" href="index.html">Entrar al sitio</a><a class="btn btn--ghost" href="panel.html">Entrar al panel</a>'
  }));
  ui.mount('#selector', ui.selectorSede());
  ui.mount('#vista', ui.lockup() + '<div class="placa-frame">' + ui.placaCuadros('caballeros-semipro', { titulo: 'Cuadros' }) + '</div>');
  ui.mount('#tareas', [
    ['“¿A qué hora juego?”', 'Cada jugador escribe su apellido y ve día, hora, cancha y rival. Menos mensajes para contestar.', 'index.html#busca', 'Buscador'],
    ['Anotar jugadores y seguir los pagos', 'La inscripción se completa online y te llega al panel, con el pago y el cupo a la vista.', 'inscripcion.html', 'Inscripción'],
    ['Armar grupos y horarios', 'Sorteás, movés partidos entre canchas y el panel avisa si un jugador quedó superpuesto.', 'panel.html#programacion', 'Programación'],
    ['Cargar un resultado', 'Lo cargás una vez desde el celular. Se actualizan la tabla, la llave y el ranking.', 'panel.html#resultados', 'Resultados'],
    ['Publicar en Instagram', 'La placa de cuadros, posiciones o resultados sale armada, con los sponsors y el texto.', 'panel.html#contenido', 'Placas'],
    ['Conseguir sponsors', 'Una página para mandarle a la marca, donde ve su propio nombre puesto en el torneo.', 'sponsors.html', 'Marcas']
  ].map(function (f) { return '<tr><th scope="row">' + f[0] + '</th><td>' + f[1] + '</td><td><a href="' + f[2] + '">' + f[3] + '</a></td></tr>'; }).join(''));
  ui.mount('#valor', [
    ['Para que vuelvan los jugadores', [
      ['Ficha de cada jugador', 'Récord, racha y próximo rival, con un link para compartir. Cada uno que la comparte difunde el torneo.', 'jugador.html?j=plaza-santiago'],
      ['Ranking y Masters', 'Un motivo para anotarse en la próxima: los puntos se acumulan entre ediciones.', 'ranking.html'],
      ['Cupos de la próxima edición', 'Se abren mientras se juega la actual, cuando hay más gente mirando.', 'inscripcion.html']]],
    ['Para sumar ingresos', [
      ['Página para marcas', 'Muestra dónde aparece cada sponsor y ordena la oferta en tres niveles.', 'sponsors.html'],
      ['Sponsors editables', 'Agregás, quitás o reordenás marcas en el panel y cambia en todo el sitio.', 'panel.html#contenido']]],
    ['Para llegar a más clubes', [
      ['El circuito', 'Reúne ediciones, sedes y campeones. El torneo se ve como algo que continúa.', 'circuito.html'],
      ['Traé el Sur Open a tu club', 'Un formulario para que las sedes se propongan.', 'circuito.html#tu-club']]]
  ].map(function (g) {
    return '<div class="valor"><h3>' + g[0] + '</h3><ul>' + g[1].map(function (x) { return '<li><b><a href="' + x[2] + '">' + x[0] + '</a></b>' + x[1] + '</li>'; }).join('') + '</ul></div>';
  }).join(''));
})();
