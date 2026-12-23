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
  SO.torneo.premios.forEach(function (p, i) { ui.mount('#premio-monto-' + i, esc(p.montoTexto.replace('$', ''))); });
  // La foto principal acompaña a la sede: el afiche rojo sólo cuando el sitio se viste de Independiente
  if (SO.sede.actual() === 'cai') {
    var img = document.getElementById('hero-img');
    img.src = 'assets/ig/afiche-jugador.jpg'; img.width = 512; img.alt = 'Jugador sacando, foto del afiche oficial de la 2da Edición';
  }

  /* ---------- ¿Cuándo juego? ---------- */
  (function () {
    var q = document.getElementById('busca-q'), lista = document.getElementById('busca-lista'), res = document.getElementById('busca-res');
    var CLAVE = 'suropen-mi-jugador', idx = -1, vistos = [];
    function recordar(v) { try { if (v) localStorage.setItem(CLAVE, v); else localStorage.removeItem(CLAVE); } catch (err) { /* nada */ } }
    function cerrar() { lista.hidden = true; idx = -1; q.setAttribute('aria-expanded', 'false'); q.removeAttribute('aria-activedescendant'); }
    function mostrar(slug) {
      var j = SO.getJugador(slug);
      if (!j) return;
      cerrar(); q.value = SO.nombre(j); recordar(slug);
      var m = SO.partidosDe({ jugador: slug, estado: 'en_juego' })[0] || SO.proximos(1, { jugador: slug })[0];
      var cuerpo;
      if (m) {
        var rival = SO.participante(m[SO.ladoDe(m, slug) === 'a' ? 'b' : 'a']);
        var vivo = m.estado === 'en_juego';
        cuerpo = '<p class="busca__cuando">' + (vivo ? '<span class="live-dot"></span> Ahora' : esc(SO.fmt.relativa(m.fecha))) + (m.sinCancha ? '' : ' <b>' + m.hora + '</b>') + '</p>' +
          '<p class="busca__det">' + (m.sinCancha ? 'Horario y cancha a confirmar' : 'Cancha ' + m.cancha) + ' · contra <b>' + esc(rival ? rival.nombreCorto : 'rival a definir') + '</b><br>' + esc(SO.getCategoria(m.categoria).corto) + ', ' + esc(SO.fmt.instancia(m)) + '</p>';
      } else {
        cuerpo = '<p class="busca__det">Ya jugaste todos tus partidos de grupo. Si clasificás, tu cruce aparece acá.</p>';
      }
      res.innerHTML = '<div class="busca__res">' + cuerpo + '<div class="busca__acc"><a href="' + ui.url.jugador(slug) + '">Ver mi ficha</a>' +
        '<a href="#" data-simulado="el aviso por WhatsApp de cada partido de ' + esc(SO.nombreCorto(j)) + '">' + ui.icon('whatsapp') + 'Avisame por WhatsApp</a></div></div>';
    }
    function buscar() {
      var t = SO.slugify(q.value);
      vistos = t ? SO.jugadores.filter(function (j) { return (j.slug + '-' + SO.slugify(j.nombre + ' ' + j.apellido)).indexOf(t) >= 0; }).slice(0, 5) : [];
      idx = -1;
      if (!t) { res.innerHTML = ''; recordar(''); return cerrar(); }
      lista.innerHTML = vistos.length ? vistos.map(function (j, i) {
        return '<li role="option" id="bq-' + i + '" data-slug="' + j.slug + '" aria-selected="false">' + ui.avatar(j, { size: 'sm' }) + '<span>' + esc(SO.nombre(j)) + '<small>' + esc(SO.getCategoria(j.categoria).corto) + '</small></span></li>';
      }).join('') : '<li class="is-vacio" role="option" aria-disabled="true">No hay nadie con ese apellido en esta edición.</li>';
      lista.hidden = false; q.setAttribute('aria-expanded', 'true');
    }
    q.addEventListener('input', buscar);
    q.addEventListener('focus', function () { q.select(); });
    q.addEventListener('keydown', function (ev) {
      if (ev.key === 'Escape') return cerrar();
      if ((ev.key !== 'ArrowDown' && ev.key !== 'ArrowUp') || lista.hidden || !vistos.length) return;
      ev.preventDefault();
      idx = (idx + (ev.key === 'ArrowDown' ? 1 : -1) + vistos.length) % vistos.length;
      lista.querySelectorAll('li').forEach(function (li, i) { li.setAttribute('aria-selected', i === idx); });
      q.setAttribute('aria-activedescendant', 'bq-' + idx);
    });
    lista.addEventListener('mousedown', function (ev) { ev.preventDefault(); });
    lista.addEventListener('click', function (ev) { var li = ev.target.closest('[data-slug]'); if (li) mostrar(li.getAttribute('data-slug')); });
    q.addEventListener('blur', cerrar);
    document.getElementById('busca').addEventListener('submit', function (ev) {
      ev.preventDefault();
      if (!lista.hidden && vistos.length) mostrar(vistos[Math.max(0, idx)].slug);
    });
    var previo = null; try { previo = localStorage.getItem(CLAVE); } catch (err) { /* nada */ }
    if (previo) mostrar(previo);
  })();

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

  /* ---------- Circuito y cupos de la próxima ---------- */
  ui.mount('#ediciones', ui.ediciones());
  ui.mount('#cupos', SO.categorias.map(function (c) {
    var q = SO.cuposProxima(c.slug);
    return '<li><a href="' + ui.url.inscripcion() + '"><span class="cupos__cat">' + esc(c.corto) + '</span><span class="cupos__n"><b>' + q.quedan + '</b> de ' + q.cupos + (q.porPareja ? ' parejas' : ' lugares') + '</span>' +
      '<span class="cupos__bar"><i style="width:' + Math.round(q.ocupados / q.cupos * 100) + '%"></i></span></a></li>';
  }).join(''));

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

  ui.mount('#sponsors', SO.sponsors.map(ui.sponsorCard).join(''));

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
    '<rect width="760" height="560" style="fill:var(--sede-800)"/>' +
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
