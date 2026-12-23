/* =====================================================================
   SUR OPEN — datos de la maqueta (window.SO)
   Script clásico: funciona con file:// (sin fetch ni modules).
   Datos REALES: torneo, sede, fechas, categorías, jugadores y grupos.
   Datos INVENTADOS: resultados, horarios, canchas, ranking, perfiles,
   inscripciones. Los resultados salen de un generador con semilla fija,
   así que son siempre los mismos en cada carga, y las tablas de posiciones
   se CALCULAN desde los partidos (nada hardcodeado).
   ===================================================================== */
(function (root) {
  'use strict';

  var SO = root.SO || {};
  root.SO = SO;

  /* ---------- Reloj fijo de la maqueta ---------- */
  SO.hoy = '2026-12-04';   // viernes 4/12/2026 — día 5 de 13
  SO.ahora = '19:35';      // hora "actual" para decidir qué está en juego

  /* ---------- Utilidades internas ---------- */
  function slugify(s) {
    return String(s).normalize('NFD').replace(/[̀-ͯ]/g, '')
      .toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  }
  function hashStr(s) {
    var h = 2166136261;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function rngFrom(seed) { // mulberry32
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function pick(rng, arr) { return arr[Math.floor(rng() * arr.length)]; }
  SO.slugify = slugify;

  /* ---------- Torneo ---------- */
  SO.torneo = {
    nombre: 'Sur Open',
    tipo: 'Torneo Semi Pro',
    lema: 'El torneo SemiPRO de la Zona Sur',
    edicion: 2,
    edicionTexto: '2da Edición',
    inicio: '2026-11-30',
    fin: '2026-12-12',
    sede: {
      nombre: 'Complejo Deportivo Avellaneda',
      club: 'Club Atlético Independiente',
      clubCorto: 'CAI',
      localidad: 'Avellaneda, Provincia de Buenos Aires',
      superficie: 'Polvo de ladrillo',
      canchas: 4,
      direccion: 'Dirección a confirmar con la organización', // NO inventar la dirección real
      mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Complejo+Deportivo+Club+Atletico+Independiente+Avellaneda'
    },
    organizan: ['Betina Buris', 'Adrián Puerta'],
    instagram: { handle: '@suropen.tenis', url: 'https://www.instagram.com/suropen.tenis/' },
    whatsapp: { texto: '¡Hola! Quiero consultar por el Sur Open', simulado: true },
    inscripcionActual: 'App "Tenis Independiente"',
    premios: [
      { titulo: '1er puesto Single', monto: 250000, montoTexto: '$250.000' },
      { titulo: '1er puesto Dobles', monto: 300000, montoTexto: '$300.000' }
    ],
    premiosExtra: 'y muchos premios más: sorteos de Independiente Store y Kirschbaum entre todos los inscriptos.',
    // 3ra Edición: ÚNICA fuente de precios y cupos (la usan inscripción, ranking y panel). Inventado.
    proximaEdicion: { numero: 3, texto: '3ra Edición', fechas: 'Marzo 2027', inscripcionAbierta: true,
      categorias: {
        'caballeros-semipro': { precio: 45000, cupos: 16, extra: 'Premio al campeón' },
        'caballeros-amateur': { precio: 38000, cupos: 16, extra: 'Ideal para tu primer torneo' },
        'damas-semipro': { precio: 38000, cupos: 8, extra: 'Zona única, todas contra todas' },
        'mixto-semipro': { precio: 70000, cupos: 9, extra: 'Premio a la pareja campeona', porPareja: true }
      } },
    ediciones: [
      { numero: 1, texto: '1ra Edición', fechas: 'Mayo 2026', clave: 'ed1' },
      { numero: 2, texto: '2da Edición', fechas: '30/11 al 12/12/2026', clave: 'ed2', enCurso: true }
    ]
  };

  /* ---------- Categorías ---------- */
  SO.categorias = [
    { slug: 'caballeros-semipro', nombre: 'Single Caballeros Semi Pro', corto: 'Caballeros Semi Pro', linea1: 'Single Caballeros', linea2: 'Semi Pro', tipo: 'single', formato: '4 grupos de 4 · pasan 2 por grupo a cuartos de final', grupos: ['A', 'B', 'C', 'D'], premio: '$250.000' },
    { slug: 'caballeros-amateur', nombre: 'Single Caballeros Amateur', corto: 'Caballeros Amateur', linea1: 'Single Caballeros', linea2: 'Amateur', tipo: 'single', formato: '4 grupos de 4 · pasan 2 por grupo a cuartos de final', grupos: ['A', 'B', 'C', 'D'], premio: null },
    { slug: 'damas-semipro', nombre: 'Single Damas Semi Pro', corto: 'Damas Semi Pro', linea1: 'Single Damas', linea2: 'Semi Pro', tipo: 'single', formato: 'Zona única todos contra todos · final entre 1° y 2°', grupos: ['U'], premio: null },
    { slug: 'mixto-semipro', nombre: 'Dobles Mixto Semi Pro', corto: 'Mixto Semi Pro', linea1: 'Dobles Mixto', linea2: 'Semi Pro', tipo: 'dobles', formato: '3 grupos de 3 · pasan los 1° y el mejor 2° (de los tres grupos) a semifinales', grupos: ['A', 'B', 'C'], premio: '$300.000' }
  ];
  var CAT_PREFIJO = { 'caballeros-semipro': 'cs', 'caballeros-amateur': 'ca', 'damas-semipro': 'ds', 'mixto-semipro': 'mx' };

  /* ---------- Jugadores (nombres reales, perfil inventado) ---------- */
  // [apellido, nombre] tal como figuran en los cuadros oficiales ("Apellido Nombre").
  var CUADROS = {
    'caballeros-semipro': {
      A: [['Catz', 'Agustín'], ['Torres', 'Román'], ['Sánchez', 'Federico'], ['Barbieri', 'Yannick']],
      B: [['Arce', 'Lucas'], ['Guiñazú', 'Uriel'], ['Leal', 'Santiago'], ['Noceto', 'Rodrigo']],
      C: [['Casey', 'Tomás'], ['Amor', 'Ciro Casco'], ['Valdez', 'Ramiro'], ['Delorte', 'Nicolás']],
      D: [['Plaza', 'Santiago'], ['Fano', 'Benjamín'], ['Ventura', 'Leandro'], ['Trotta', 'Lucas']]
    },
    'caballeros-amateur': {
      A: [['Carreira', 'Mateo'], ['Boudou', 'Amado'], ['Moure', 'Daniel'], ['Flores', 'Franco']],
      B: [['Jordan', 'Ignacio Martín'], ['Álvarez', 'Matías'], ['Adorante', 'Nicolás'], ['Fernández', 'Pablo']],
      C: [['Del Campo', 'Martiniano'], ['Gude', 'Octavio'], ['Corsinte', 'Víctor'], ['Barbagallo', 'Nico']],
      D: [['Barboza', 'Cristian'], ['Drago', 'Juan Cruz'], ['Presa', 'Lucas'], ['Ortuño', 'Jonathan Daniel']]
    },
    'damas-semipro': {
      U: [['Paso Díaz', 'Rosario'], ['Rey', 'Maia'], ['Leiva', 'Eugenia'], ['Bravo', 'Rebeca']]
    },
    'mixto-semipro': {
      A: [[['Lista', 'Fiorella'], ['Centurión', 'Facundo']], [['Menéndez', 'Daniela'], ['Lavolpe', 'Agustín']], [['Valdez', 'Ramiro'], ['Staffolani', 'Dana']]],
      B: [[['Quiroz', 'Juan Ignacio'], ['Crocitta', 'Emilia']], [['Crevani', 'Ceci'], ['Torres', 'Ignacio']], [['Rodríguez', 'Jeremías'], ['Rey', 'Maia']]],
      C: [[['Blasi', 'Sofía del Mar'], ['Arce', 'Lucas']], [['Álvarez', 'Micaela'], ['Martínez', 'Joaquín']], [['Sánchez', 'Federico'], ['Giordano', 'Mariana']]]
    }
  };
  var MUJERES = ['rey-maia', 'paso-diaz-rosario', 'leiva-eugenia', 'bravo-rebeca', 'lista-fiorella', 'menendez-daniela', 'staffolani-dana', 'crocitta-emilia', 'crevani-ceci', 'blasi-sofia-del-mar', 'alvarez-micaela', 'giordano-mariana'];
  var CLUBES = ['Independiente', 'Independiente', 'Independiente', 'Independiente', 'Club Atlético Lanús', 'Quilmes AC', 'Arsenal de Sarandí', 'Club Banfield', 'Talleres (R. de Escalada)', 'Club Atlético Temperley', 'Sporting Club Wilde', 'Club Pucará', 'Libre'];
  // "Nivel" inventado (1–10) que usa el generador de resultados.
  var NIVEL = {
    'plaza-santiago': 9.4, 'catz-agustin': 9.0, 'arce-lucas': 8.6, 'casey-tomas': 8.3,
    'torres-roman': 7.6, 'leal-santiago': 7.4, 'fano-benjamin': 7.5, 'valdez-ramiro': 7.2,
    'carreira-mateo': 7.8, 'jordan-ignacio-martin': 7.6, 'del-campo-martiniano': 7.7, 'drago-juan-cruz': 7.9,
    'leiva-eugenia': 8.8, 'paso-diaz-rosario': 8.4, 'rey-maia': 7.6
  };

  SO.jugadores = [];
  var JMAP = {};
  function addJugador(apellido, nombre, catSlug) {
    var slug = slugify(apellido + ' ' + nombre);
    var j = JMAP[slug];
    if (!j) {
      var r = rngFrom(hashStr('perfil:' + slug));
      // Sin edad ni "compite desde" (no se inventan datos personales); sus sorteos se consumen
      // igual para no alterar el resto de la semilla (mano, revés, club, nivel).
      r();
      var mano = r() < 0.82 ? 'Diestro' : 'Zurdo', reves = r() < 0.7 ? 'A dos manos' : 'A una mano', club = pick(r, CLUBES);
      r();
      j = {
        slug: slug,
        nombre: nombre,
        apellido: apellido,
        genero: MUJERES.indexOf(slug) >= 0 ? 'F' : 'M',
        mano: mano,
        reves: reves,
        club: club,
        nivel: NIVEL[slug] || +(5 + r() * 2.6).toFixed(1),
        categoria: catSlug,                       // categoría principal
        categorias: [],
        foto: null                                // sin foto: se usa avatar con iniciales
      };
      if (j.genero === 'F') { j.mano = j.mano === 'Diestro' ? 'Diestra' : 'Zurda'; }
      JMAP[slug] = j;
      SO.jugadores.push(j);
    }
    if (j.categorias.indexOf(catSlug) < 0) j.categorias.push(catSlug);
    return j;
  }

  /* ---------- Parejas y grupos ---------- */
  SO.parejas = [];
  var PMAP = {};
  SO.grupos = [];
  Object.keys(CUADROS).forEach(function (cat) {
    Object.keys(CUADROS[cat]).forEach(function (g) {
      var ids = CUADROS[cat][g].map(function (item, i) {
        if (typeof item[0] === 'string') return addJugador(item[0], item[1], cat).slug;
        var j1 = addJugador(item[0][0], item[0][1], cat), j2 = addJugador(item[1][0], item[1][1], cat);
        var p = { id: 'mx-' + g.toLowerCase() + (i + 1), categoria: cat, grupo: g, jugadores: [j1.slug, j2.slug] };
        PMAP[p.id] = p; SO.parejas.push(p);
        return p.id;
      });
      SO.grupos.push({ categoria: cat, grupo: g, nombre: g === 'U' ? 'Zona única' : 'Grupo ' + g, participantes: ids });
    });
  });
  // Mixto: la categoría principal de quien juega dos categorías es la de singles.
  SO.jugadores.forEach(function (j) { j.categoria = j.categorias[0]; });

  /* ---------- Generación de partidos de grupos ---------- */
  function rondasRR(ids) {
    if (ids.length === 4) return [[[0, 1], [2, 3]], [[0, 2], [1, 3]], [[0, 3], [1, 2]]];
    if (ids.length === 3) return [[[0, 1]], [[0, 2]], [[1, 2]]];
    throw new Error('Grupo de tamaño no soportado');
  }
  var pendientes = [];
  [1, 2, 3].forEach(function (ronda) {
    // intercalar categorías para que cada día haya de todo
    var porCat = SO.categorias.map(function (c) {
      return SO.grupos.filter(function (g) { return g.categoria === c.slug; });
    });
    var maxG = Math.max.apply(null, porCat.map(function (l) { return l.length; }));
    for (var gi = 0; gi < maxG; gi++) {
      porCat.forEach(function (lista) {
        var g = lista[gi]; if (!g) return;
        rondasRR(g.participantes)[ronda - 1].forEach(function (par, k) {
          pendientes.push({
            id: CAT_PREFIJO[g.categoria] + '-' + g.grupo.toLowerCase() + '-r' + ronda + (k + 1),
            categoria: g.categoria, fase: 'grupos', grupo: g.grupo, ronda: ronda,
            a: g.participantes[par[0]], b: g.participantes[par[1]]
          });
        });
      });
    }
  });

  // Grilla de turnos (fecha, hora, canchas). Lun 30/11 → mar 8/12.
  var GRILLA = [
    ['2026-11-30', '17:00', [1, 2]], ['2026-11-30', '18:30', [1, 2, 3]], ['2026-11-30', '20:00', [1, 2, 3]],
    ['2026-12-01', '17:00', [1, 2]], ['2026-12-01', '18:30', [1, 2, 3]], ['2026-12-01', '20:00', [1, 2, 3]],
    ['2026-12-02', '17:00', [1, 2]], ['2026-12-02', '18:30', [1, 2, 3]], ['2026-12-02', '20:00', [1, 2, 3]],
    ['2026-12-03', '17:00', [1, 2]], ['2026-12-03', '18:30', [1, 2, 3]], ['2026-12-03', '20:00', [1, 2, 3]],
    ['2026-12-04', '17:00', [1, 2, 3]], ['2026-12-04', '18:30', [1, 2, 3]], ['2026-12-04', '20:00', [1, 2]],
    ['2026-12-05', '10:00', [1, 2, 3]], ['2026-12-05', '11:30', [1, 2, 3]],
    ['2026-12-06', '10:00', [1, 2, 3]], ['2026-12-06', '11:30', [1, 2, 3]],
    ['2026-12-07', '18:30', [1, 2, 3]], ['2026-12-07', '20:00', [1, 2, 3]],
    ['2026-12-08', '18:30', [1, 2, 3]], ['2026-12-08', '20:00', [1, 2, 3, 4]]
  ];
  function jugadoresDe(id) { return PMAP[id] ? PMAP[id].jugadores.slice() : [id]; }

  var ocupado = {}; // 'fecha|hora|slug' y 'fecha|slug'
  SO.partidos = [];
  GRILLA.forEach(function (t) {
    t[2].forEach(function (cancha) {
      if (!pendientes.length) return;
      var idx = -1;
      for (var pass = 0; pass < 2 && idx < 0; pass++) {
        for (var i = 0; i < pendientes.length; i++) {
          var js = jugadoresDe(pendientes[i].a).concat(jugadoresDe(pendientes[i].b));
          var ok = js.every(function (s) {
            if (ocupado[t[0] + '|' + t[1] + '|' + s]) return false;
            if (pass === 0 && ocupado[t[0] + '|' + s]) return false;
            return true;
          });
          if (ok) { idx = i; break; }
        }
      }
      if (idx < 0) return;
      var m = pendientes.splice(idx, 1)[0];
      jugadoresDe(m.a).concat(jugadoresDe(m.b)).forEach(function (s) {
        ocupado[t[0] + '|' + t[1] + '|' + s] = 1; ocupado[t[0] + '|' + s] = 1;
      });
      m.fecha = t[0]; m.hora = t[1]; m.cancha = cancha;
      SO.partidos.push(m);
    });
  });
  if (pendientes.length) { throw new Error('SO: quedaron ' + pendientes.length + ' partidos sin turno'); }

  function minutos(h) { var p = h.split(':'); return +p[0] * 60 + +p[1]; }
  function estadoPorHorario(fecha, hora) {
    if (fecha < SO.hoy) return 'finalizado';
    if (fecha > SO.hoy) return 'programado';
    var d = minutos(SO.ahora) - minutos(hora);
    if (d < 0) return 'programado';
    if (d < 90) return 'en_juego';
    return 'finalizado';
  }

  /* ---------- Resultados (semilla fija) ---------- */
  var SET_GANADO = [[6, 0], [6, 1], [6, 2], [6, 2], [6, 3], [6, 3], [6, 4], [6, 4], [6, 4], [7, 5], [7, 6]];
  function nivelDe(id) {
    var js = jugadoresDe(id);
    return js.reduce(function (s, x) { return s + JMAP[x].nivel; }, 0) / js.length;
  }
  function generarResultado(m) {
    var r = rngFrom(hashStr('resultado:' + m.id));
    var pA = 1 / (1 + Math.exp(-(nivelDe(m.a) - nivelDe(m.b)) * 0.9));
    var ganaA = r() < pA;
    var tres = r() < 0.3;
    var sets = []; // desde el punto de vista del GANADOR: [g, p]
    if (!tres) { sets.push(pick(r, SET_GANADO), pick(r, SET_GANADO)); }
    else {
      var perdido = pick(r, SET_GANADO).slice().reverse();
      var stb = r() < 0.2 ? [11 + Math.floor(r() * 2), 9 + Math.floor(r() * 2)] : [10, Math.floor(r() * 9)];
      if (stb[0] - stb[1] < 2) stb[1] = stb[0] - 2;
      sets = r() < 0.5 ? [pick(r, SET_GANADO), perdido, stb] : [perdido, pick(r, SET_GANADO), stb];
    }
    m.sets = sets.map(function (s) { return ganaA ? [s[0], s[1]] : [s[1], s[0]]; });
    m.ganador = ganaA ? 'a' : 'b';
    m.superTiebreak = sets.length === 3;
    m.duracion = (tres ? 110 : 70) + Math.floor(r() * 35); // minutos
  }

  var PLANTILLAS_VIVO = [
    { sets: [[6, 4], [3, 2]], puntos: ['40', '30'], saque: 'a' },
    { sets: [[4, 6], [6, 3], [6, 5]], puntos: null, saque: 'b', superTiebreak: true },
    { sets: [[5, 4]], puntos: ['15', '40'], saque: 'b' }
  ];
  var vivoIdx = 0;
  var WO_ID = 'ca-d-r12'; // un WO verosímil en Amateur Grupo D
  SO.partidos.forEach(function (m) {
    m.estado = estadoPorHorario(m.fecha, m.hora);
    m.sets = []; m.ganador = null; m.wo = false; m.vivo = null; m.superTiebreak = false; m.duracion = null;
    if (m.estado === 'finalizado') {
      if (m.id === WO_ID) { m.wo = true; m.ganador = 'a'; m.sets = [[6, 0], [6, 0]]; }
      else generarResultado(m);
    } else if (m.estado === 'en_juego') {
      var tpl = PLANTILLAS_VIVO[vivoIdx++ % PLANTILLAS_VIVO.length];
      m.sets = tpl.sets.map(function (s) { return s.slice(); });
      m.vivo = { saque: tpl.saque, puntos: tpl.puntos ? tpl.puntos.slice() : null, setActual: tpl.sets.length, superTiebreak: !!tpl.superTiebreak };
      m.superTiebreak = !!tpl.superTiebreak;
    }
  });

  /* ---------- Llaves (eliminación) ---------- */
  function ref(grupo, pos) { return { grupo: grupo, pos: pos }; }
  function cruce(id, cat, fase, ra, rb, fecha, hora, cancha, sigue) {
    return { id: id, categoria: cat, fase: fase, grupo: null, ronda: null, a: null, b: null, aRef: ra, bRef: rb,
      aLabel: etiquetaRef(ra), bLabel: etiquetaRef(rb), fecha: fecha, hora: hora, cancha: cancha,
      estado: 'programado', sets: [], ganador: null, wo: false, vivo: null, superTiebreak: false, duracion: null, siguiente: sigue || null };
  }
  function etiquetaRef(r) {
    if (!r) return 'A definir';
    if (r.ganador) return 'Ganador ' + r.ganadorTexto;
    if (r.mejorSegundo) return 'Mejor 2°';
    return r.pos + '° ' + (r.grupo === 'U' ? 'Zona única' : 'Grupo ' + r.grupo);
  }
  function g(id, texto) { return { ganador: id, ganadorTexto: texto }; }

  SO.llaves = {};
  ['caballeros-semipro', 'caballeros-amateur'].forEach(function (cat, k) {
    var p = CAT_PREFIJO[cat];
    // Cuartos del miércoles 9/12: Semi Pro en canchas 1-2 (18:30 y 20:00), Amateur en canchas 3-4 (17:00 y 18:30).
    var h1 = k === 0 ? '18:30' : '17:00', h2 = k === 0 ? '20:00' : '18:30';
    var c1 = k === 0 ? 1 : 3, c2 = k === 0 ? 2 : 4;
    SO.llaves[cat] = { rondas: [
      { nombre: 'Cuartos de final', fase: 'cuartos', partidos: [
        cruce(p + '-qf1', cat, 'cuartos', ref('A', 1), ref('B', 2), '2026-12-09', h1, c1, p + '-sf1'),
        cruce(p + '-qf2', cat, 'cuartos', ref('C', 1), ref('D', 2), '2026-12-09', h1, c2, p + '-sf1'),
        cruce(p + '-qf3', cat, 'cuartos', ref('B', 1), ref('A', 2), '2026-12-09', h2, c1, p + '-sf2'),
        cruce(p + '-qf4', cat, 'cuartos', ref('D', 1), ref('C', 2), '2026-12-09', h2, c2, p + '-sf2')
      ] },
      { nombre: 'Semifinales', fase: 'semis', partidos: [
        cruce(p + '-sf1', cat, 'semis', g(p + '-qf1', 'CF1'), g(p + '-qf2', 'CF2'), k === 0 ? '2026-12-11' : '2026-12-10', '19:00', 1, p + '-f'),
        cruce(p + '-sf2', cat, 'semis', g(p + '-qf3', 'CF3'), g(p + '-qf4', 'CF4'), k === 0 ? '2026-12-11' : '2026-12-10', '19:00', 2, p + '-f')
      ] },
      { nombre: 'Final', fase: 'final', partidos: [
        cruce(p + '-f', cat, 'final', g(p + '-sf1', 'SF1'), g(p + '-sf2', 'SF2'), '2026-12-12', k === 0 ? '17:00' : '11:00', 1)
      ] }
    ] };
  });
  SO.llaves['damas-semipro'] = { rondas: [
    { nombre: 'Final', fase: 'final', partidos: [
      cruce('ds-f', 'damas-semipro', 'final', ref('U', 1), ref('U', 2), '2026-12-12', '14:00', 1)
    ] }
  ] };
  SO.llaves['mixto-semipro'] = { rondas: [
    { nombre: 'Semifinales', fase: 'semis', partidos: [
      // Jueves 10/12 (no viernes): Arce, Sánchez y Valdez también pueden jugar la semi de Caballeros del 11/12.
      // Los cruces de semis se arman con armarSemisMixto() según de qué grupo sea el mejor 2°.
      cruce('mx-sf1', 'mixto-semipro', 'semis', ref('A', 1), { mejorSegundo: true }, '2026-12-10', '20:30', 1, 'mx-f'),
      cruce('mx-sf2', 'mixto-semipro', 'semis', ref('B', 1), ref('C', 1), '2026-12-10', '20:30', 2, 'mx-f')
    ] },
    { nombre: 'Final', fase: 'final', partidos: [
      cruce('mx-f', 'mixto-semipro', 'final', g('mx-sf1', 'SF1'), g('mx-sf2', 'SF2'), '2026-12-12', '19:30', 1)
    ] }
  ] };
  Object.keys(SO.llaves).forEach(function (cat) {
    SO.llaves[cat].rondas.forEach(function (r) { r.partidos.forEach(function (m) { SO.partidos.push(m); }); });
  });

  /* ---------- Consultas ---------- */
  var ORDEN_FASE = { grupos: 0, cuartos: 1, semis: 2, final: 3 };
  function ordenar(a, b) {
    return (a.fecha + a.hora + a.cancha).localeCompare(b.fecha + b.hora + b.cancha);
  }

  SO.getCategoria = function (slug) {
    for (var i = 0; i < SO.categorias.length; i++) if (SO.categorias[i].slug === slug) return SO.categorias[i];
    return null;
  };
  SO.getJugador = function (slug) { return JMAP[slug] || null; };
  SO.getPareja = function (id) { return PMAP[id] || null; };
  SO.getPartido = function (id) {
    for (var i = 0; i < SO.partidos.length; i++) if (SO.partidos[i].id === id) return SO.partidos[i];
    return null;
  };
  SO.getGrupo = function (cat, grupo) {
    for (var i = 0; i < SO.grupos.length; i++) if (SO.grupos[i].categoria === cat && SO.grupos[i].grupo === grupo) return SO.grupos[i];
    return null;
  };
  SO.gruposDe = function (cat) { return SO.grupos.filter(function (x) { return x.categoria === cat; }); };

  /** Participante = jugador (singles) o pareja (dobles). */
  SO.participante = function (id) {
    if (!id) return null;
    if (PMAP[id]) {
      var js = PMAP[id].jugadores.map(function (s) { return JMAP[s]; });
      return { id: id, tipo: 'pareja', jugadores: js,
        nombre: js.map(SO.nombre).join(' / '),
        nombreCorto: js.map(function (j) { return j.apellido; }).join(' / ') };
    }
    var j = JMAP[id];
    if (!j) return null;
    return { id: id, tipo: 'jugador', jugadores: [j], nombre: SO.nombre(j), nombreCorto: SO.nombreCorto(j) };
  };
  SO.jugadoresDe = function (id) { return jugadoresDe(id).map(function (s) { return JMAP[s]; }).filter(Boolean); };

  /** Filtra partidos (grupos + llaves). Todos los filtros son opcionales. */
  SO.partidosDe = function (f) {
    f = f || {};
    return SO.partidos.filter(function (m) {
      if (f.categoria && m.categoria !== f.categoria) return false;
      if (f.grupo && m.grupo !== f.grupo) return false;
      if (f.fase && m.fase !== f.fase) return false;
      if (f.fecha && m.fecha !== f.fecha) return false;
      if (f.cancha && m.cancha !== +f.cancha) return false;
      if (f.estado) {
        var est = Array.isArray(f.estado) ? f.estado : [f.estado];
        if (est.indexOf(m.estado) < 0) return false;
      }
      if (f.jugador) {
        var js = (m.a ? jugadoresDe(m.a) : []).concat(m.b ? jugadoresDe(m.b) : []);
        if (js.indexOf(f.jugador) < 0 && m.a !== f.jugador && m.b !== f.jugador) return false;
      }
      return true;
    }).sort(ordenar);
  };

  /** Lado ('a'|'b') de un jugador o pareja dentro de un partido, o null. */
  SO.ladoDe = function (m, idOSlug) {
    if (m.a === idOSlug || (m.a && jugadoresDe(m.a).indexOf(idOSlug) >= 0)) return 'a';
    if (m.b === idOSlug || (m.b && jugadoresDe(m.b).indexOf(idOSlug) >= 0)) return 'b';
    return null;
  };

  /** Resultado como texto: "6-3 4-6 10-7", "WO" o "" si no se jugó. */
  SO.resultado = function (m, desde) {
    if (m.wo) return 'WO';
    if (!m.sets || !m.sets.length) return '';
    return m.sets.map(function (s) { return desde === 'b' ? s[1] + '-' + s[0] : s[0] + '-' + s[1]; }).join(' ');
  };

  function sumarPartido(fila, m, lado) {
    var yo = lado === 'a' ? 0 : 1, el = 1 - yo;
    fila.pj++;
    if (m.ganador === lado) fila.g++; else fila.p++;
    if (m.wo) {
      if (m.ganador === lado) { fila.sf += 2; fila.gf += 12; } else { fila.sc += 2; fila.gc += 12; }
      if (m.ganador !== lado) fila.wo++;
      return;
    }
    m.sets.forEach(function (s, i) {
      var stb = m.superTiebreak && i === 2;
      if (s[yo] > s[el]) fila.sf++; else fila.sc++;
      if (stb) { if (s[yo] > s[el]) fila.gf++; else fila.gc++; } // super tie-break cuenta como 1 game
      else { fila.gf += s[yo]; fila.gc += s[el]; }
    });
  }

  /** Tabla de posiciones calculada desde los partidos FINALIZADOS del grupo. */
  function tablaBase(cat, grupo) {
    var gr = SO.getGrupo(cat, grupo);
    if (!gr) return [];
    var filas = {};
    gr.participantes.forEach(function (id) {
      filas[id] = { id: id, participante: SO.participante(id), pj: 0, g: 0, p: 0, sf: 0, sc: 0, gf: 0, gc: 0, wo: 0, pendientes: 0, enJuego: false };
    });
    var partidos = SO.partidosDe({ categoria: cat, grupo: grupo, fase: 'grupos' });
    partidos.forEach(function (m) {
      if (m.estado === 'finalizado') { sumarPartido(filas[m.a], m, 'a'); sumarPartido(filas[m.b], m, 'b'); }
      else {
        filas[m.a].pendientes++; filas[m.b].pendientes++;
        if (m.estado === 'en_juego') { filas[m.a].enJuego = true; filas[m.b].enJuego = true; }
      }
    });
    function h2h(x, y) {
      for (var i = 0; i < partidos.length; i++) {
        var m = partidos[i];
        if (m.estado !== 'finalizado') continue;
        if (m.a === x && m.b === y) return m.ganador === 'a' ? -1 : 1;
        if (m.a === y && m.b === x) return m.ganador === 'b' ? -1 : 1;
      }
      return 0;
    }
    var lista = Object.keys(filas).map(function (k) {
      var f = filas[k];
      f.difSets = f.sf - f.sc; f.difGames = f.gf - f.gc; f.puntos = f.g * 2 + f.p; // 2 por PG, 1 por PP
      return f;
    });
    lista.sort(function (x, y) {
      return (y.g - x.g) || (y.difSets - x.difSets) || (y.difGames - x.difGames) || h2h(x.id, y.id) ||
        x.participante.nombre.localeCompare(y.participante.nombre);
    });
    var cupos = cat === 'mixto-semipro' ? 1 : 2;
    lista.forEach(function (f, i) {
      f.pos = i + 1;
      f.clasifica = f.pos <= cupos;   // posición de clasificación (provisoria mientras haya pendientes)
      f.mejorSegundo = false;
    });
    return lista;
  }
  /** Referencia {mejorSegundo} de la llave de la categoría (Mixto), o null. */
  function refMejorSegundo(cat) {
    var l = SO.llaves && SO.llaves[cat];
    if (!l) return null;
    for (var i = 0; i < l.rondas.length; i++) {
      for (var k = 0; k < l.rondas[i].partidos.length; k++) {
        var m = l.rondas[i].partidos[k];
        if (m.aRef && m.aRef.mejorSegundo) return m.aRef;
        if (m.bRef && m.bRef.mejorSegundo) return m.bRef;
      }
    }
    return null;
  }
  /** Mejor 2° provisorio entre TODOS los grupos de la categoría: {id, grupo} o null. */
  function mejorSegundo(cat) {
    var segundos = SO.gruposDe(cat).map(function (gr) {
      var f = tablaBase(cat, gr.grupo)[1];
      return f ? { f: f, grupo: gr.grupo } : null;
    }).filter(Boolean);
    segundos.sort(function (x, y) {
      return (y.f.g - x.f.g) || (y.f.difSets - x.f.difSets) || (y.f.difGames - x.f.difGames) ||
        x.f.participante.nombre.localeCompare(y.f.participante.nombre);
    });
    return segundos[0] ? { id: segundos[0].f.id, grupo: segundos[0].grupo } : null;
  }
  function mejorSegundoId(cat) { var x = mejorSegundo(cat); return x ? x.id : null; }
  /**
   * Mixto: arma las semis para que no se crucen dos parejas del mismo grupo.
   * Mejor 2° del A → SF1 1°B vs Mejor 2°, SF2 1°A vs 1°C. Del B o del C → SF1 1°A vs Mejor 2°, SF2 1°B vs 1°C.
   */
  function armarSemisMixto() {
    var l = SO.llaves && SO.llaves['mixto-semipro'];
    if (!l) return;
    var sf1 = l.rondas[0].partidos[0], sf2 = l.rondas[0].partidos[1];
    var m2 = mejorSegundo('mixto-semipro');
    var g2 = m2 ? m2.grupo : null;
    sf1.aRef = ref(g2 === 'A' ? 'B' : 'A', 1);
    sf1.bRef = { mejorSegundo: true, grupo2: g2 };
    sf2.aRef = ref(g2 === 'A' ? 'A' : 'B', 1);
    sf2.bRef = ref('C', 1);
    [sf1, sf2].forEach(function (m) { m.aLabel = etiquetaRef(m.aRef); m.bLabel = etiquetaRef(m.bRef); });
  }
  /** Tabla de posiciones; en Mixto marca además al mejor 2° provisorio (el mismo que muestra la llave). */
  SO.tablaGrupo = function (cat, grupo) {
    var lista = tablaBase(cat, grupo);
    var r = refMejorSegundo(cat);
    if (r && lista[1] && mejorSegundoId(cat) === lista[1].id) {
      lista[1].mejorSegundo = true;
      lista[1].clasifica = true;
    }
    return lista;
  };

  /** Resuelve una referencia de llave ({grupo,pos} | {mejorSegundo} | {ganador}) al participante provisorio. */
  SO.resolverRef = function (cat, r) {
    if (!r || r.ganador) return null;
    if (r.mejorSegundo) return mejorSegundoId(cat);
    var t = SO.tablaGrupo(cat, r.grupo);
    return t[r.pos - 1] ? t[r.pos - 1].id : null;
  };
  /** ¿Terminó la fase de grupos de un grupo? */
  SO.grupoCerrado = function (cat, grupo) {
    return SO.partidosDe({ categoria: cat, grupo: grupo, fase: 'grupos' }).every(function (m) { return m.estado === 'finalizado'; });
  };
  /** ¿La referencia ya está definida? (su grupo terminó; el mejor 2°, cuando terminaron todos los grupos) */
  SO.refCerrada = function (cat, r) {
    if (!r || r.ganador) return false;
    // Mixto: el cruce de semis depende del mejor 2°, así que nada se confirma hasta que cierran los tres grupos
    if (r.mejorSegundo || cat === 'mixto-semipro') return SO.gruposDe(cat).every(function (gr) { return SO.grupoCerrado(cat, gr.grupo); });
    return SO.grupoCerrado(cat, r.grupo);
  };
  /**
   * Llave de una categoría con los clasificados según las tablas actuales:
   * m.aProvisorio/m.bProvisorio = id del participante; m.aConfirmado/m.bConfirmado = true si su grupo ya cerró.
   */
  SO.llave = function (cat) {
    var l = SO.llaves[cat];
    if (!l) return null;
    if (cat === 'mixto-semipro') armarSemisMixto();
    l.rondas.forEach(function (r) {
      r.partidos.forEach(function (m) {
        m.aProvisorio = SO.resolverRef(cat, m.aRef);
        m.bProvisorio = SO.resolverRef(cat, m.bRef);
        m.aConfirmado = !!m.aProvisorio && SO.refCerrada(cat, m.aRef);
        m.bConfirmado = !!m.bProvisorio && SO.refCerrada(cat, m.bRef);
      });
    });
    return l;
  };

  SO.enJuego = function () { return SO.partidosDe({ estado: 'en_juego' }); };
  SO.ultimosResultados = function (n, f) {
    var lista = SO.partidosDe(Object.assign({}, f || {}, { estado: 'finalizado' })).reverse();
    return n ? lista.slice(0, n) : lista;
  };
  SO.proximos = function (n, f) {
    var lista = SO.partidosDe(Object.assign({}, f || {}, { estado: 'programado' }));
    return n ? lista.slice(0, n) : lista;
  };

  /* ---------- Días del torneo y estado general ---------- */
  function isoToDate(iso) { var p = iso.split('-'); return new Date(+p[0], +p[1] - 1, +p[2], 12); }
  function dateToIso(d) {
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
  }
  SO.dias = (function () {
    var out = [], d = isoToDate(SO.torneo.inicio), fin = isoToDate(SO.torneo.fin);
    while (d <= fin) { out.push(dateToIso(d)); d.setDate(d.getDate() + 1); }
    return out;
  })();
  SO.diaTorneo = function (iso) { return SO.dias.indexOf(iso || SO.hoy) + 1; };

  SO.fases = [
    { clave: 'grupos', nombre: 'Fase de grupos', desde: '2026-11-30', hasta: '2026-12-08' },
    { clave: 'cuartos', nombre: 'Cuartos de final', desde: '2026-12-09', hasta: '2026-12-09' },
    { clave: 'semis', nombre: 'Semifinales', desde: '2026-12-10', hasta: '2026-12-11' },
    { clave: 'final', nombre: 'Finales', desde: '2026-12-12', hasta: '2026-12-12' }
  ];
  SO.faseActual = function () {
    for (var i = 0; i < SO.fases.length; i++) if (SO.hoy >= SO.fases[i].desde && SO.hoy <= SO.fases[i].hasta) return SO.fases[i];
    return SO.fases[0];
  };
  SO.estadoTorneo = function () {
    var gr = SO.partidosDe({ fase: 'grupos' });
    var cuenta = function (e) { return gr.filter(function (m) { return m.estado === e; }).length; };
    return {
      dia: SO.diaTorneo(), totalDias: SO.dias.length, fase: SO.faseActual(),
      totalGrupos: gr.length, jugados: cuenta('finalizado'), enJuego: cuenta('en_juego'), programados: cuenta('programado'),
      hoy: SO.partidosDe({ fecha: SO.hoy }).length,
      jugadores: SO.jugadores.length
    };
  };

  /* ---------- Ranking Sur Open ---------- */
  SO.puntosRonda = [
    { ronda: 'Campeón', clave: 'campeon', puntos: 1000 },
    { ronda: 'Finalista', clave: 'finalista', puntos: 600 },
    { ronda: 'Semifinal', clave: 'semis', puntos: 360 },
    { ronda: 'Cuartos de final', clave: 'cuartos', puntos: 180 },
    { ronda: 'Fase de grupos', clave: 'grupos', puntos: 60 },
    { ronda: 'Victoria en fase de grupos', clave: 'victoria', puntos: 25, extra: true }
  ];
  /** Puntos de una ronda leídos EN EL MOMENTO de SO.puntosRonda (el panel puede editar esa tabla). */
  function ptsDe(clave) {
    for (var i = 0; i < SO.puntosRonda.length; i++) if (SO.puntosRonda[i].clave === clave) return +SO.puntosRonda[i].puntos || 0;
    return 0;
  }
  SO.puntosDe = ptsDe;
  // 1ra Edición — DATOS DE EJEMPLO (inventados; el sitio los rotula así). Quien no figura no jugó la 1ra.
  SO.edicion1 = {
    'caballeros-semipro': { 'plaza-santiago': 'campeon', 'catz-agustin': 'finalista', 'arce-lucas': 'semis', 'casey-tomas': 'semis',
      'torres-roman': 'cuartos', 'leal-santiago': 'cuartos', 'valdez-ramiro': 'cuartos', 'fano-benjamin': 'cuartos',
      'sanchez-federico': 'grupos', 'guinazu-uriel': 'grupos', 'ventura-leandro': 'grupos', 'noceto-rodrigo': 'grupos', 'trotta-lucas': 'grupos' },
    'caballeros-amateur': { 'drago-juan-cruz': 'campeon', 'carreira-mateo': 'finalista', 'del-campo-martiniano': 'semis', 'jordan-ignacio-martin': 'semis',
      'boudou-amado': 'cuartos', 'alvarez-matias': 'cuartos', 'gude-octavio': 'cuartos', 'presa-lucas': 'cuartos',
      'moure-daniel': 'grupos', 'fernandez-pablo': 'grupos', 'barboza-cristian': 'grupos', 'corsinte-victor': 'grupos' },
    'damas-semipro': { 'leiva-eugenia': 'campeon', 'paso-diaz-rosario': 'finalista', 'rey-maia': 'grupos', 'bravo-rebeca': 'grupos' }, // zona única + final: no hay semis
    'mixto-semipro': { 'mx-c1': 'campeon', 'mx-a1': 'finalista', 'mx-b2': 'semis', 'mx-a3': 'semis', 'mx-c3': 'grupos', 'mx-b1': 'grupos' }
  };
  SO.campeonesEd1 = {};
  Object.keys(SO.edicion1).forEach(function (cat) {
    Object.keys(SO.edicion1[cat]).forEach(function (id) { if (SO.edicion1[cat][id] === 'campeon') SO.campeonesEd1[cat] = id; });
  });

  /** Ranking por categoría. ed2 se calcula EN VIVO desde los partidos de grupos ya jugados. */
  SO.ranking = function (cat) {
    var ids = [];
    SO.gruposDe(cat).forEach(function (gr) { ids = ids.concat(gr.participantes); });
    var ed1 = SO.edicion1[cat] || {};
    var filas = ids.map(function (id) {
      var victorias = SO.partidosDe({ categoria: cat, fase: 'grupos', estado: 'finalizado' })
        .filter(function (m) { return (m.a === id && m.ganador === 'a') || (m.b === id && m.ganador === 'b'); }).length;
      var r1 = ed1[id] || null;
      var p1 = r1 ? ptsDe(r1) : 0;
      var p2 = ptsDe('grupos') + victorias * ptsDe('victoria');
      return { id: id, participante: SO.participante(id), ed1: p1, ed1Ronda: r1, ed2: p2, ed2Victorias: victorias,
        ed2Ronda: 'grupos', ed2EnVivo: true, total: p1 + p2 };
    });
    filas.sort(function (x, y) { return (y.total - x.total) || (y.ed2 - x.ed2) || x.participante.nombre.localeCompare(y.participante.nombre); });
    filas.forEach(function (f, i) {
      f.pos = i + 1;
      // posición sólo con la 1ra edición, para mostrar la variación
      f.posAnterior = null;
    });
    var previo = filas.slice().sort(function (x, y) { return (y.ed1 - x.ed1) || x.participante.nombre.localeCompare(y.participante.nombre); });
    previo.forEach(function (f, i) { f.posAnterior = f.ed1 ? i + 1 : null; f.variacion = f.posAnterior ? f.posAnterior - f.pos : null; });
    filas.forEach(function (f) { f.masters = f.pos <= 8; });
    return filas;
  };
  SO.nombreRonda = function (clave) {
    for (var i = 0; i < SO.puntosRonda.length; i++) if (SO.puntosRonda[i].clave === clave) return SO.puntosRonda[i].ronda;
    return clave ? clave : 'No participó';
  };

  /* ---------- Inscripciones 3ra Edición (panel) — inventado ---------- */
  SO.inscripciones = [
    { id: 'ins-301', fecha: '2026-12-01', nombre: 'Gonzalo', apellido: 'Ibarra', categoria: 'caballeros-semipro', edad: 27, club: 'Sporting Club Wilde', telefono: '11 5555-0101', email: 'gonzalo.ibarra@ejemplo.com', pago: 'pagado', estado: 'pendiente', companero: null },
    { id: 'ins-302', fecha: '2026-12-01', nombre: 'Julieta', apellido: 'Ferraro', categoria: 'damas-semipro', edad: 24, club: 'Independiente', telefono: '11 5555-0102', email: 'juli.ferraro@ejemplo.com', pago: 'pendiente', estado: 'pendiente', companero: null },
    { id: 'ins-303', fecha: '2026-12-02', nombre: 'Martín', apellido: 'Sosa', categoria: 'caballeros-amateur', edad: 35, club: 'Quilmes AC', telefono: '11 5555-0103', email: 'msosa@ejemplo.com', pago: 'pagado', estado: 'pendiente', companero: null },
    { id: 'ins-304', fecha: '2026-12-02', nombre: 'Camila', apellido: 'Benítez', categoria: 'mixto-semipro', edad: 29, club: 'Club Banfield', telefono: '11 5555-0104', email: 'cami.benitez@ejemplo.com', pago: 'pagado', estado: 'pendiente', companero: 'Ezequiel Vidal' },
    { id: 'ins-305', fecha: '2026-12-03', nombre: 'Tobías', apellido: 'Luna', categoria: 'caballeros-amateur', edad: 22, club: 'Libre', telefono: '11 5555-0105', email: 'tobias.luna@ejemplo.com', pago: 'pendiente', estado: 'pendiente', companero: null },
    { id: 'ins-306', fecha: '2026-12-03', nombre: 'Agustina', apellido: 'Paz', categoria: 'damas-semipro', edad: 31, club: 'Club Atlético Lanús', telefono: '11 5555-0106', email: 'agus.paz@ejemplo.com', pago: 'pagado', estado: 'pendiente', companero: null },
    { id: 'ins-307', fecha: '2026-12-03', nombre: 'Lautaro', apellido: 'Quinteros', categoria: 'caballeros-semipro', edad: 25, club: 'Independiente', telefono: '11 5555-0107', email: 'lauti.q@ejemplo.com', pago: 'pendiente', estado: 'pendiente', companero: null },
    { id: 'ins-308', fecha: '2026-12-04', nombre: 'Ezequiel', apellido: 'Vidal', categoria: 'mixto-semipro', edad: 30, club: 'Club Banfield', telefono: '11 5555-0108', email: 'eze.vidal@ejemplo.com', pago: 'pagado', estado: 'pendiente', companero: 'Camila Benítez' },
    { id: 'ins-309', fecha: '2026-12-04', nombre: 'Bruno', apellido: 'Maidana', categoria: 'caballeros-amateur', edad: 41, club: 'Sporting Club Wilde', telefono: '11 5555-0109', email: 'bruno.maidana@ejemplo.com', pago: 'pendiente', estado: 'pendiente', companero: null }
  ];

  /* ---------- Sponsors y galería ---------- */
  SO.sponsors = [
    { nombre: 'Independiente Store', corto: 'Independiente Store.', handle: '@store_cai', url: 'https://www.instagram.com/store_cai/', rol: 'Acompaña', rubro: 'Indumentaria oficial del Rojo' },
    { nombre: 'Kirschbaum', corto: 'Kirschbaum', bajada: 'Strings & Grips', handle: '@kirschbaumarg', url: 'https://www.instagram.com/kirschbaumarg/', rol: 'Acompaña', rubro: 'Encordados y grips', foto: 'assets/ig/sponsor.jpg' },
    { nombre: 'Club Atlético Independiente', corto: 'C.A. Independiente', handle: '', url: '', rol: 'Sede', rubro: 'Complejo Deportivo Avellaneda' }
  ];
  SO.galeria = [
    { src: 'assets/ig/afiche.jpg', alt: 'Afiche oficial del Sur Open: jugador sacando sobre fondo rojo', titulo: 'Afiche oficial · 2da Edición' },
    { src: 'assets/ig/saque.jpg', alt: 'Jugador de remera celeste pegando un drive en polvo de ladrillo', titulo: 'Fase de grupos' },
    { src: 'assets/ig/grupo-mixto.jpg', alt: 'Dos parejas de dobles mixto posando en la red', titulo: 'Dobles Mixto' },
    { src: 'assets/ig/premiacion.jpg', alt: 'Tres jugadores con sus premios en la cancha', titulo: 'Premiación' },
    { src: 'assets/ig/red.jpg', alt: 'Dos jugadores saludándose en la red', titulo: 'Fair play' },
    { src: 'assets/ig/polvo.jpg', alt: 'Zapatillas sobre el polvo de ladrillo con la placa Sur Open', titulo: 'Polvo de ladrillo' },
    { src: 'assets/ig/organizadores.jpg', alt: 'La organización del torneo, con raquetas', titulo: 'La organización' },
    { src: 'assets/ig/reel-2.jpg', alt: 'Mesa de premios en la cancha', titulo: 'Premios y sorteos' },
    { src: 'assets/ig/jugador.jpg', alt: 'Retrato de un jugador en la cancha', titulo: 'Jugadores' },
    { src: 'assets/ig/reel-1.jpg', alt: 'Retrato en el bar del club', titulo: 'El tercer tiempo' }
  ];

  /* ---------- Formato ---------- */
  var DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  var DIAS_C = ['dom', 'lun', 'mar', 'mié', 'jue', 'vie', 'sáb'];
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var MESES_C = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

  SO.nombre = function (j) { return j ? j.apellido + ', ' + j.nombre : ''; };
  SO.nombreCorto = function (j) { return j ? j.apellido + ' ' + j.nombre.charAt(0) + '.' : ''; };
  SO.iniciales = function (j) { return j ? (j.nombre.charAt(0) + j.apellido.charAt(0)).toUpperCase() : '?'; };
  SO.money = function (n) { return '$' + String(n).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); };

  SO.fmt = {
    /** "viernes 4 de diciembre" */
    fecha: function (iso) { var d = isoToDate(iso); return DIAS[d.getDay()] + ' ' + d.getDate() + ' de ' + MESES[d.getMonth()]; },
    /** "vie 4/12" */
    fechaCorta: function (iso) { var d = isoToDate(iso); return DIAS_C[d.getDay()] + ' ' + d.getDate() + '/' + (d.getMonth() + 1); },
    /** "4/12" */
    diaMes: function (iso) { var d = isoToDate(iso); return d.getDate() + '/' + (d.getMonth() + 1); },
    /** "4 dic" */
    diaMesTexto: function (iso) { var d = isoToDate(iso); return d.getDate() + ' ' + MESES_C[d.getMonth()]; },
    /** "viernes" */
    diaSemana: function (iso) { return DIAS[isoToDate(iso).getDay()]; },
    diaSemanaCorto: function (iso) { return DIAS_C[isoToDate(iso).getDay()]; },
    /** "Hoy" / "Mañana" / "Ayer" / "vie 4/12" */
    relativa: function (iso) {
      var diff = Math.round((isoToDate(iso) - isoToDate(SO.hoy)) / 86400000);
      if (diff === 0) return 'Hoy';
      if (diff === 1) return 'Mañana';
      if (diff === -1) return 'Ayer';
      return SO.fmt.fechaCorta(iso);
    },
    /** "1 h 25 min" */
    duracion: function (min) { if (!min) return ''; var h = Math.floor(min / 60), m = min % 60; return (h ? h + ' h ' : '') + m + ' min'; },
    /** "Grupo A" / "Zona única" / "Cuartos de final"… */
    instancia: function (m) {
      if (m.fase === 'grupos') return m.grupo === 'U' ? 'Zona única' : 'Grupo ' + m.grupo;
      return { cuartos: 'Cuartos de final', semis: 'Semifinal', final: 'Final' }[m.fase] || m.fase;
    }
  };
  SO.isoToDate = isoToDate;
  SO.dateToIso = dateToIso;

  /* ---------- 3ra Edición: cupos y precios (una sola fuente) ---------- */
  /** Cupos de la 3ra Edición. Ocupados = inscripciones no rechazadas (en dobles, por pareja). Sin slug: totales. */
  SO.cuposProxima = function (slug) {
    var cats = SO.torneo.proximaEdicion.categorias;
    function uno(s) {
      var o = cats[s], c = SO.getCategoria(s);
      var ins = SO.inscripciones.filter(function (i) { return i.categoria === s && i.estado !== 'rechazada'; });
      var ocup = ins.length;
      if (c && c.tipo === 'dobles') {
        var claves = {};
        ins.forEach(function (i) {
          var yo = i.nombre + ' ' + i.apellido;
          claves[i.companero ? [yo, i.companero].sort().join('|') : yo] = 1;
        });
        ocup = Object.keys(claves).length;
      }
      return { cupos: o.cupos, ocupados: Math.min(ocup, o.cupos), quedan: Math.max(0, o.cupos - ocup), precio: o.precio, porPareja: !!o.porPareja, extra: o.extra };
    }
    if (slug) return cats[slug] ? uno(slug) : null;
    // Totales separados: lugares (singles) y parejas (dobles) no se suman entre sí
    var tot = { lugares: { cupos: 0, ocupados: 0, quedan: 0 }, parejas: { cupos: 0, ocupados: 0, quedan: 0 } };
    Object.keys(cats).forEach(function (s) {
      var x = uno(s), t = tot[x.porPareja ? 'parejas' : 'lugares'];
      t.cupos += x.cupos; t.ocupados += x.ocupados; t.quedan += x.quedan;
    });
    return tot;
  };
  /** Precio de inscripción por persona (en dobles, la mitad del precio por pareja). */
  SO.precioPorPersona = function (slug) {
    var o = SO.torneo.proximaEdicion.categorias[slug];
    return o ? (o.porPareja ? o.precio / 2 : o.precio) : 0;
  };

  /* ---------- Persistencia de demo (sessionStorage) ----------
     Lo que se hace en el panel se guarda acá y se re-aplica al cargar cualquier página,
     ANTES de que se calcule nada, así el sitio público muestra lo cargado.
     Si el navegador no deja usar sessionStorage (file:// en algunos navegadores, modo privado),
     todo sigue funcionando en memoria, sin avisos. */
  var DEMO_KEY = 'suropen-demo-v1';
  function almacen() { try { return root.sessionStorage || null; } catch (e) { return null; } }
  SO.demo = {
    leer: function () {
      try { var st = almacen(), t = st && st.getItem(DEMO_KEY); var d = t ? JSON.parse(t) : null; return d && typeof d === 'object' ? d : {}; }
      catch (e) { return {}; }
    },
    guardar: function (d) { try { var st = almacen(); if (!st) return false; st.setItem(DEMO_KEY, JSON.stringify(d)); return true; } catch (e) { return false; } },
    borrar: function () { try { var st = almacen(); if (st) st.removeItem(DEMO_KEY); } catch (e) { /* nada */ } },
    /** ¿Se puede guardar en este navegador? (prueba escribir y borrar una clave) */
    disponible: function () {
      try { var st = almacen(); if (!st) return false; st.setItem(DEMO_KEY + '-test', '1'); st.removeItem(DEMO_KEY + '-test'); return true; }
      catch (e) { return false; }
    },
    activa: false
  };
  function esObj(x) { return !!x && typeof x === 'object' && !Array.isArray(x); }
  function entero(n, max) { return typeof n === 'number' && n % 1 === 0 && n >= 0 && n <= max; }
  function setsValidos(sets) {
    return Array.isArray(sets) && sets.length >= 2 && sets.length <= 3 &&
      sets.every(function (x) { return Array.isArray(x) && x.length === 2 && entero(x[0], 99) && entero(x[1], 99); });
  }
  /** Cada entrada se valida y se aplica por separado: una mala no descarta las demás. */
  function aplicarDemo(d) {
    var hubo = false;
    if (!esObj(d)) return false;
    function cadaUna(obj, fn) {
      if (!esObj(obj)) return;
      Object.keys(obj).forEach(function (id) { try { if (fn(id, obj[id]) !== false) hubo = true; } catch (e) { /* entrada inválida: se ignora */ } });
    }
    // Resultados: sólo partidos de fase de grupos con los dos lados definidos y sets válidos
    cadaUna(d.res, function (id, x) {
      var m = SO.getPartido(id);
      if (!m || m.fase !== 'grupos' || !m.a || !m.b || !esObj(x) || !setsValidos(x.sets) || (x.ganador !== 'a' && x.ganador !== 'b')) return false;
      m.sets = x.sets.map(function (s) { return [s[0], s[1]]; });
      m.ganador = x.ganador;
      m.wo = !!x.wo; m.estado = 'finalizado'; m.vivo = null;
      m.superTiebreak = !m.wo && m.sets.length === 3;
      m.duracion = entero(x.duracion, 600) ? x.duracion : null;
    });
    // Reprogramaciones: fecha del torneo, hora HH:MM válida y cancha 1–4
    cadaUna(d.rep, function (id, x) {
      var m = SO.getPartido(id);
      if (!m || !esObj(x) || SO.dias.indexOf(x.fecha) < 0 || !/^([01]\d|2[0-3]):[0-5]\d$/.test(x.hora) || !entero(x.cancha, 4) || x.cancha < 1) return false;
      m.fecha = x.fecha; m.hora = x.hora; m.cancha = x.cancha;
    });
    cadaUna(d.ins, function (id, est) {
      var i = SO.inscripciones.filter(function (x) { return x.id === id; })[0];
      if (!i || !/^(pendiente|aprobada|rechazada)$/.test(est)) return false;
      i.estado = est;
    });
    if (esObj(d.puntos)) {
      SO.puntosRonda.forEach(function (p) {
        var v = d.puntos[p.clave];
        if (entero(v, 5000)) { p.puntos = v; hubo = true; }
      });
    }
    try {
      if (Array.isArray(d.sponsors)) {
        var ok = d.sponsors.filter(function (x) { return esObj(x) && typeof x.nombre === 'string' && x.nombre; });
        SO.sponsors.length = 0;
        ok.forEach(function (x) { SO.sponsors.push(x); });
        hubo = true;
      }
    } catch (e) { /* nada */ }
    // Partidos "sin cancha" (los saca el panel de la grilla): el sitio los muestra "a confirmar".
    // Si el panel nunca los tocó, quedan dos partidos de mañana sin cancha para que la demo tenga algo por resolver.
    if (esObj(d.sinCancha)) {
      cadaUna(d.sinCancha, function (id, v) {
        var m = SO.getPartido(id);
        if (!m || v !== true || m.estado !== 'programado') return false;
        m.sinCancha = true;
      });
    } else {
      var manana = SO.dias[SO.dias.indexOf(SO.hoy) + 1];
      var ms = SO.partidosDe({ fecha: manana, estado: 'programado', fase: 'grupos' });
      [2, 5].forEach(function (k) { if (ms[k]) ms[k].sinCancha = true; });
    }
    return hubo;
  }
  SO.demo.activa = aplicarDemo(SO.demo.leer());

  /* ---------- Colores de la sede ----------
     La identidad general es azul + lima (escudo). Cada edición puede vestirse con el color del club que la recibe:
     de UN color se derivan los fondos, placas y tarjetas. La lima, el escudo y el tablero no cambian nunca. */
  function hexRgb(h) { return [1, 3, 5].map(function (i) { return parseInt(h.substr(i, 2), 16); }); }
  function rgbHex(c) { return '#' + c.map(function (v) { return ('0' + Math.round(v).toString(16)).slice(-2); }).join(''); }
  function oscurecer(c, k) { return c.map(function (v) { return v * (1 - k); }); }
  function contrasteBlanco(c) {
    var l = c.map(function (v) { v /= 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); });
    return 1.05 / (.2126 * l[0] + .7152 * l[1] + .0722 * l[2] + .05);
  }
  SO.sede = {
    presets: [
      { id: 'general', nombre: 'Sur Open', nota: 'Identidad general', color: '#0E1B3D' },
      { id: 'cai', nombre: 'Independiente', nota: '2da Edición', color: '#C1121F' }
    ],
    /** 'general' | 'cai' | '#rrggbb' */
    actual: function () { var v = SO.sede.memoria || SO.demo.leer().sede; return v === 'cai' || /^#[0-9a-f]{6}$/i.test(v || '') ? v : 'general'; },
    aplicar: function () {
      if (!root.document) return;
      var v = SO.sede.actual(), st = root.document.documentElement.style, vars = {};
      if (v !== 'general') {
        var c = hexRgb(v === 'cai' ? SO.sede.presets[1].color : v);
        while (contrasteBlanco(c) < 6) c = oscurecer(c, .04); // el texto blanco siempre se tiene que leer
        vars = { '500': 0, '600': .14, '700': .28, '800': .44, '900': .62, '950': .76 };
        Object.keys(vars).forEach(function (k) { st.setProperty('--sede-' + k, rgbHex(oscurecer(c, vars[k]))); });
        st.setProperty('--placa', rgbHex(oscurecer(c, .36)));
        st.setProperty('--sombra-rgb', oscurecer(c, .78).map(Math.round).join(', '));
      } else {
        ['sede-500', 'sede-600', 'sede-700', 'sede-800', 'sede-900', 'sede-950', 'placa', 'sombra-rgb'].forEach(function (k) { st.removeProperty('--' + k); });
      }
      root.document.documentElement.setAttribute('data-sede', v.charAt(0) === '#' ? 'otra' : v);
    },
    elegir: function (v) { SO.sede.memoria = v; var d = SO.demo.leer(); d.sede = v; SO.demo.guardar(d); SO.sede.aplicar(); }
  };
  SO.sede.aplicar();
  armarSemisMixto(); // deja las semis de Mixto según las tablas (ya con lo cargado en el panel)

})(typeof window !== 'undefined' ? window : globalThis);
