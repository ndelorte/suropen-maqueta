# Sur Open: guía de componentes

Guía para quien arma una página nueva de la maqueta. La fuente de verdad visual es `css/styles.css`; la de datos, `js/data.js`. **No redefinas componentes**: si te falta algo muy específico, creá `css/<pagina>.css` y agregalo después de `styles.css`.

Reglas: funciona con `file://`, así que nada de `fetch()`, ES modules ni build. Scripts clásicos en este orden: `data.js` → `ui.js` → `js/<pagina>.js`. Mobile-first: 375 px tiene que verse impecable. "Hoy" es siempre `SO.hoy` (`'2026-12-04'`) y la hora `SO.ahora` (`'19:35'`); nunca uses `Date.now()`.

## 1. Plantilla mínima

```html
<!DOCTYPE html>
<html lang="es-AR">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">
  <title>Cuadros · Sur Open</title>
  <meta name="theme-color" content="#0E1B3D">
  <link rel="icon" href="assets/ig/logo.jpg">
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Archivo:ital,wdth,wght@0,62..125,100..900;1,62..125,100..900&display=swap">
  <link rel="stylesheet" href="css/styles.css">
  <!-- opcional: <link rel="stylesheet" href="css/categoria.css"> -->
</head>
<body data-page="categoria">           <!-- inicio | categoria | fixture | ranking | inscripcion | panel -->
  <div id="site-header"></div>           <!-- ui.js inyecta header + menú mobile -->
  <main id="main" class="main">
    <div id="hero"></div>                <!-- SO.ui.pageHero(...) -->
    <section class="section">
      <div class="container"> ... </div>
    </section>
  </main>
  <div id="site-footer"></div>           <!-- ui.js inyecta footer (con "Maqueta · datos de prueba") -->
  <script src="js/data.js"></script>
  <script src="js/ui.js"></script>
  <script src="js/categoria.js"></script>
</body>
</html>
```

- `data-page` marca el link activo del nav. "Cuadros" = `categoria`. Sin `data-page`, se deduce del nombre del archivo (`jugador.html` marca "Cuadros").
- El botón flotante de WhatsApp se inyecta solo. Para sacarlo: `<body data-no-wa>`. En `body.theme-panel` no aparece.
- Cualquier `<a href="#" data-simulado="descripción">` muestra un toast "Maqueta: acá se abriría…". Usalo para acciones simuladas (descargar, WhatsApp, pagar).
- Panel admin: `<body class="theme-panel" data-page="panel">` y **sin** `#site-header`/`#site-footer` (usa su propio layout, ver §4).

## 2. Tokens (custom properties en `:root`)

| Token | Valor | Uso |
|---|---|---|
| `--sede-500` … `--sede-950` | azules del escudo | Color de la **sede**: fondo, footer, franjas. Por defecto, azul (identidad general) |
| `--placa` | `#16295A` | Placas y tarjetas sólidas; también cambia con la sede |
| `--sombra-rgb` | `5, 11, 30` | Tinte de sombras y velos: `rgba(var(--sombra-rgb), .5)` |
| `--azul` | `#2450B8` | Acento sobre fondo claro (panel y `.claro`) |
| `--alerta` / `--estrella` | `#B3261E` / `#F0623A` | Errores y conflictos / punto de "en vivo" |
| `--marino` (+ `-950`, `-900`, `-700`, `-500`, `-200`) | `#0E1B3D` | Escudo: scoreboard TV, panel admin, avatar |
| `--lima` | `#D7F23A` | En vivo, CTA principal, ganador, clasificados y la franja de la próxima edición |
| `--polvo` | `#C4622D` | Polvo de ladrillo: WO, número de cancha |
| `--fg`, `--fg-soft`, `--fg-mute` | blanco 100 / 86 / 72 % | Texto (sobre el color de la sede, siempre blanco) |
| `--surface`, `--surface-2`, `--surface-solid` | translúcido | Fondo de tarjetas sobre el color de la sede |
| `--line`, `--line-strong` | blanco 22 % / 90 % | Filetes (el "filete blanco fino" del afiche es `--line-strong`) |
| `--s-1` … `--s-9` | 4 · 8 · 12 · 16 · 24 · 32 · 48 · 64 · 96 px | Espaciado |
| `--r-xs/sm/md/pill` | 2 · 4 · 8 · 999 px | Radios: placas casi rectas, pills redondas |
| `--gutter`, `--maxw`, `--header-h` | 20→32 px, 1200 px, 64→72 px | Layout |

`body.theme-panel` redefine los semánticos (`--fg`, `--surface`, `--line`…), así que los componentes se adaptan solos.

**Tipografía:** Archivo, con fallback Helvetica/Arial. La versión ancha, itálica y black es **exclusiva del logotipo** (`.lockup`, `.semipro`, nombre en la ficha del jugador), igual que en el afiche. Todo lo demás va en ancho normal: títulos en minúscula, peso 700 y tracking -.02em; texto 400; etiquetas chicas 500, nunca menores a .75rem ni en mayúsculas. Mayúsculas sólo en el logotipo, las placas y los apellidos del tablero. Números con `.tnum`.

### Colores de la sede

La identidad general es **azul + lima**. El rojo es sólo la "piel" de la edición jugada en Independiente. `SO.sede` (js/data.js) deriva todos los tonos de un único color y oscurece los muy claros para que el texto blanco se lea.

- `SO.sede.elegir('general' | 'cai' | '#rrggbb')` guarda y aplica. `SO.sede.actual()` devuelve el valor. Al cambiar se dispara el evento `so:sede`.
- `SO.ui.selectorSede()` dibuja el selector (está en `propuesta.html` y en Panel → Contenido → Colores de la sede).
- No uses colores fijos para fondos: usá `--sede-*`, `--placa` y `--sombra-rgb`.

### Secciones claras

`<section class="section claro">` pasa la sección a fondo claro: redefine los semánticos y reutiliza las variantes del panel. Las piezas oscuras adentro (tablero, placa, tarjeta de categoría, `.edi`) conservan el texto blanco; para otras, agregá `.oscuro`.

### Páginas nuevas

`css/secciones.css` reúne sus estilos. `circuito.html` (ediciones, campeones, convocatoria a clubes), `sponsors.html` (para marcas) y `propuesta.html` (recorrido para la organización, fuera del menú y con `noindex`). Formularios simulados: `<form data-form="Mensaje de confirmación">`.

## 3. Componentes (clases + snippet)

### Lockup y títulos
```html
<span class="lockup lockup--lg"><span class="lockup__sur">SUR</span><span class="lockup__open">OPEN</span></span>
<span class="semipro">Torneo <span>Semi</span><em>PRO</em></span>
<div class="section-head"><h2>Grupo A</h2><a class="section-head__link" href="fixture.html">Ver fixture</a></div>
<h3 class="title-rule">Partidos de la zona</h3>
```
Tamaños del lockup: por defecto `--fs-mega`, y `.lockup--lg`, `--md` y `--sm`. Otros: `.h-display`, `.h-1`, `.h-2`, `.h-3`, `.lead`, `.small`, `.xsmall`, `.muted`, `.name`. También están `SO.ui.lockup(cls)` y `SO.ui.semipro()`.

### Layout / utilidades
`.container` (`--narrow`) · `.section` (`--tight`, `--dark`, `--marino`) · `.grid-2` `.grid-3` `.grid-4` `.grid-auto` (todas pasan a una columna en mobile) · `.stack` `.stack-sm` `.stack-lg` · `.row` `.row--between` · `.card` `.card--solid` · `.divider` · `.scroll-x` · `.text-center` · `.mt-0/2/4/6` `.mb-4` · `.hide-mobile` `.hide-desktop` · `.visually-hidden` · `.empty` (estado vacío) · `.chip` (`--lima`, `--marino`, `--polvo`, `--outline`) · `.stats > .stat > .stat__value + .stat__label`.

### Hero interior
```js
SO.ui.mount('#hero', SO.ui.pageHero({
  crumbs: [['Inicio', 'index.html'], ['Cuadros']],
  titulo: '<em>Caballeros</em> <span>Semi Pro</span>',   // HTML: <em> = itálica black, <span> = light
  sub: ['4 grupos de 4', '30/11 al 12/12'],
  acciones: '<button class="btn btn--light" id="compartir">Compartir cuadro</button>',
  art: true                                                // escudo SVG de fondo (false para sacarlo)
}));
```
Clases: `.page-hero`, `__crumbs`, `__title`, `__sub`, `__actions`, `__art`.

### Botones
```html
<a class="btn btn--primary" href="inscripcion.html">Inscribirme</a>   <!-- lima: UN solo CTA principal por vista -->
<button class="btn btn--ghost">Ver cuadros</button>
```
Variantes: `--primary` (lima), `--light` (blanco con texto del color de la sede), `--ghost` (borde blanco), `--dark` (marino), `--red`, `--wa` (WhatsApp), `--link`. Tamaños: `--sm`, `--lg`, `--block`, `--icon`. Contenedor: `.btn-row`. Íconos: `SO.ui.icon('download')`.

### Pills de categoría / tabs / selector de día
```js
SO.ui.categoriaPills('caballeros-semipro')                         // links a categoria.html?c=slug
SO.ui.categoriaPills(activo, { href: SO.ui.url.ranking, todas: true, todasLabel: 'Todas' })
```
HTML: `.pills > a.pill.is-active` (también vale `[aria-selected=true]` o `[aria-current=page]`), más `.pill--sm` y `.pill__count`. En mobile scrollean en horizontal.
Tabs subrayadas: `.tabs > button.tab.is-active`.
Selector de día (fixture):
```html
<nav class="daybar"><a class="day is-today is-active" href="?d=2026-12-04"><span class="day__dow">vie</span><span class="day__num">4</span><span class="day__tag">Hoy</span></a></nav>
```

### Pill de estado
`SO.ui.statusPill(partido)` o `SO.ui.statusPill('en_juego'|'finalizado'|'programado'|'wo')`.
HTML: `<span class="status status--live">En juego</span>` (punto naranja pulsante sobre lima), `--done`, `--sched`, `--wo`. Punto suelto: `<span class="live-dot"></span>`.

### Tarjeta de partido
```js
SO.ui.matchCard(partido, { compact: false, categoria: true, foot: true, link: true })
```
Genera `.match` (`--live`, `--compact`) con `.match__meta`, `.match__rows > .match__row (.is-winner | .is-loser | .is-tbd)`, `.match__name`, `.match__sets > .set (.is-won, .is-stb, --points, --wo)` y `.match__foot`. Para listas: `.match-list`. Los partidos de llave sin jugadores muestran la etiqueta ("1° Grupo A") y el provisorio "(hoy: Catz A.)".

### Scoreboard TV
```js
SO.ui.scoreboard(partido)                    // marcador marino, sets, puntos en lima, punto de saque
SO.ui.scoreboardIdle(nroCancha, proximoONull) // cancha sin partido en juego
```
Contenedor: `.scoreboard-grid` (1 columna en mobile, 2 en tablet y 4 en desktop).

### Tabla de zona / posiciones
```js
SO.ui.tablaZona('caballeros-semipro', 'A', { titulo: true })
```
`.table-wrap > table.table.table--zona`. `tr.is-qualified` lleva la barra lima y `tr.is-live` el badge "En juego". Después viene la leyenda `.table-legend`. Columnas: #, Jugador, PJ, G, P, Sets, Games. En ≤420 px se ocultan los avatares.

### Tabla de ranking (sin helper: armala con estas clases)
```html
<div class="table-wrap"><table class="table table--ranking">
  <thead><tr><th>#</th><th class="col-name">Jugador</th><th>1ra Ed.</th><th>2da Ed.</th><th>Total</th></tr></thead>
  <tbody>
    <tr class="is-masters is-top1"><td class="col-pos">1</td><td class="col-name"><span class="table__player">…</span></td>
        <td>1000</td><td class="col-live">85</td><td class="col-strong">1085</td></tr>
    <tr class="is-masters is-cutoff">…8°…</tr>   <!-- línea punteada lima: corte del Masters -->
  </tbody></table></div>
```
Variación: `<span class="trend trend--up">▲2</span>`, `trend--down`, `trend--same`. Datos: `SO.ranking(cat)`.

### Llave / bracket
```js
SO.ui.bracket('caballeros-semipro')   // cuartos → semis → final, con conectores
SO.ui.bracket('mixto-semipro')        // semis → final
SO.ui.bracket('damas-semipro')        // sólo final
```
Estructura: `.bracket-wrap > .bracket > .bracket__round > .bracket__title + .bracket__body > .bracket__pair > .bracket__match (.is-final) > .bracket__team (.is-winner) + .bracket__info`. En mobile scrollea en horizontal. Los nombres provisorios (según la tabla actual) llevan `.is-provisional`, que agrega "· hoy".

### Tarjeta de categoría
`SO.ui.catCard(categoria)` genera un renglón `a.cat-row` (`__t` título, `__f` formato, `__n` avance, `__v` en juego, `__p` premio). Va dentro de `.cat-list`.

### Avatar con iniciales
```js
SO.ui.avatar(jugadorOSlug, { size: 'sm'|'md'|'lg'|'xl', link: true, tono: 'polvo'|'sede' })
```
`.avatar` (marino), con `--sm` 28 · default 40 · `--md` 48 · `--lg` 88 · `--xl` 140 (aro lima). Si `jugador.foto` existe, muestra la foto. Para superponer varios: `.avatar-stack`.

### Formularios
```html
<form class="form">
  <ol class="steps"><li class="step is-done">Categoría</li><li class="step is-current">Datos</li><li class="step">Confirmación</li></ol>
  <div class="field"><label class="label" for="n">Nombre <span class="req">*</span></label>
    <input class="input" id="n" placeholder="Tu nombre"><span class="hint">Como figura en tu DNI</span></div>
  <div class="field is-error"><label class="label">Email</label><input class="input"><span class="field__error">Revisá el email.</span></div>
  <select class="select">…</select>  <textarea class="textarea"></textarea>
  <label class="check"><input type="checkbox"> Acepto el reglamento</label>
  <div class="choice-grid"><label class="choice"><input type="radio" name="cat"><span class="choice__box"><strong>Single</strong><span>Semi Pro</span></span></label></div>
  <div class="num-stepper"><button type="button" aria-label="Restar">−</button><input type="number" value="6"><button type="button" aria-label="Sumar">+</button></div>
  <input class="input set-input" inputmode="numeric">   <!-- carga de sets -->
</form>
```
También existe `.field--row`, que pone dos campos lado a lado.

### Modal
```js
const el = SO.ui.modal.open({ titulo: 'Compartir cuadro', html: '…', pie: '<button class="btn btn--primary">Descargar imagen</button>', ancho: true });
SO.ui.modal.close();          // también cierra con Esc, el fondo o la ✕
SO.ui.modal.el();             // modal abierto o null
```
En mobile es una hoja que sube desde abajo y en desktop queda centrado. `ancho: true` usa `.modal--wide` (880 px).

### Toast
`SO.ui.toast('Resultado guardado', 'ok'|'error'|'info', ms)`. Genera `.toasts > .toast (--error, --info)`.

### Placa "para Instagram" (4:5)
```js
SO.ui.mount('#placa', '<div class="placa-frame">' + SO.ui.placaCuadros('caballeros-semipro', { titulo: 'Cuadros', posiciones: false }) + '</div>');
```
`.placa` escala con su ancho (unidades `cqw`). Partes: `.placa__inner`, `__head`, `__logo`, `__brand`, `__title`, `__sub`, `__body` (`--one` para una sola zona), `__group h4 + ol > li (.is-q)`, `__foot`. Con `.placa--foco` usa el fondo con gradiente en vez del liso. Con `posiciones: true` muestra el récord G-P y resalta a los clasificados.

### Fotos con tratamiento
```html
<a class="photo" href="…"><img src="assets/ig/saque.jpg" alt="…"><span class="photo__caption">Fase de grupos</span></a>
```
`.photo` muestra la foto a color con un degradé abajo para el epígrafe. El contenedor necesita alto: `aspect-ratio`, alto fijo o `img {position:absolute; inset:0}`.

### Logo
`SO.ui.logoImg(40)` (el JPG real, circular) · `SO.ui.logoSVG(200)` (escudo recreado en SVG para tamaños grandes).

## 4. Panel admin (`body.theme-panel`)

```html
<body class="theme-panel" data-page="panel">
<div class="panel-layout">
  <aside class="panel-sidebar">
    <a class="panel-sidebar__brand" href="index.html"><img src="assets/ig/logo.jpg" alt=""><span><span class="lockup lockup--sm"><span class="lockup__sur">SUR</span><span class="lockup__open">OPEN</span></span><small>Panel organizador</small></span></a>
    <nav class="panel-nav"><a class="is-active" href="#resumen">…Resumen</a><a href="#inscripciones">Inscripciones <span class="panel-nav__badge">9</span></a></nav>
    <div class="panel-sidebar__foot">…</div>
  </aside>
  <div class="panel-main">
    <header class="panel-topbar"><h1>Resumen</h1><div class="panel-topbar__user"><span class="avatar avatar--sm">BB</span> Betina</div></header>
    <div class="panel-content">
      <section class="panel-section is-active" id="resumen">
        <div class="kpis"><div class="kpi kpi--accent"><span class="kpi__label">Partidos jugados</span><span class="kpi__value">35/63</span><span class="kpi__delta">+8 hoy</span><span class="kpi__bar"><i style="width:56%"></i></span></div></div>
        <div class="panel-card"><div class="panel-card__head"><h2 class="panel-card__title">Inscripciones</h2></div>
          <div class="table-wrap"><table class="data-table">…<td class="actions"><button class="btn btn--sm btn--dark">Aprobar</button></td></table></div></div>
      </section>
    </div>
  </div>
</div>
```
En mobile, la sidebar queda arriba con la nav scrolleable en horizontal; desde 1000 px pasa a una columna fija de 248 px. Badges: `.badge` (`--ok`, `--warn`, `--danger`, `--info`, `--live`, `--dot`). Lista arrastrable: `.drag-list > .drag-item (.is-dragging, .is-over) > .drag-item__handle`. Los componentes públicos (`.btn`, `.pill`, `.input`, `.match`, `.table`, `.modal`, `.status`) se adaptan solos al tema.

## 5. Datos: `window.SO` (js/data.js)

### Constantes
- `SO.hoy = '2026-12-04'`, `SO.ahora = '19:35'`.
- `SO.dias`: los 13 ISO entre `'2026-11-30'` y `'2026-12-12'`.
- `SO.fases`: `[{clave:'grupos'|'cuartos'|'semis'|'final', nombre, desde, hasta}]`.
- `SO.torneo`: `{nombre, tipo, lema, edicion:2, edicionTexto, inicio, fin, sede:{nombre, club, clubCorto, localidad, superficie, canchas:4, direccion, mapsUrl}, organizan:[…], instagram:{handle,url}, premios:[{titulo, monto, montoTexto}], premiosExtra, proximaEdicion:{numero:3, texto, fechas:'Marzo 2027', cupos}, ediciones:[{numero, texto, fechas, clave:'ed1'|'ed2'}]}`.

### Formas de los objetos
```js
// Categoría
{ slug: 'caballeros-semipro', nombre: 'Single Caballeros Semi Pro', corto: 'Caballeros Semi Pro',
  linea1: 'Single Caballeros', linea2: 'Semi Pro', tipo: 'single'|'dobles',
  formato: '4 grupos de 4 · pasan 2 por grupo a cuartos de final', grupos: ['A','B','C','D'], premio: '$250.000'|null }
// slugs: caballeros-semipro, caballeros-amateur, damas-semipro (grupo 'U' = "Zona única"), mixto-semipro

// Jugador
{ slug: 'catz-agustin', nombre: 'Agustín', apellido: 'Catz', genero: 'M'|'F', edad: 27, mano: 'Diestro'|'Zurdo'|'Diestra'|'Zurda',
  reves: 'A dos manos'|'A una mano', club: 'Independiente', desde: 2012, nivel: 9.0,
  categoria: 'caballeros-semipro',              // principal
  categorias: ['caballeros-semipro','mixto-semipro'], foto: null|'assets/ig/…' }

// Pareja (sólo mixto)
{ id: 'mx-a1', categoria: 'mixto-semipro', grupo: 'A', jugadores: ['lista-fiorella','centurion-facundo'] }

// Grupo
{ categoria: 'caballeros-semipro', grupo: 'A', nombre: 'Grupo A', participantes: ['catz-agustin', …] }  // ids = slug o id de pareja

// Partido (grupos y llaves comparten forma)
{ id: 'cs-a-r11', categoria, fase: 'grupos'|'cuartos'|'semis'|'final', grupo: 'A'|null, ronda: 1..3|null,
  a: 'catz-agustin'|'mx-a1'|null, b: …,                     // null en llaves todavía sin definir
  fecha: '2026-12-04', hora: '18:30', cancha: 1..4,
  estado: 'finalizado'|'en_juego'|'programado',
  sets: [[6,3],[4,6],[10,7]],                               // [gamesA, gamesB]; 3er set = super tie-break
  superTiebreak: true|false, ganador: 'a'|'b'|null, wo: false, duracion: 95|null,   // minutos
  vivo: null | { saque: 'a'|'b', puntos: ['40','30']|null, setActual: 2, superTiebreak: bool },
  // sólo llaves:
  aRef: {grupo:'A',pos:1} | {mejorSegundo:true, excluir:['A']} | {ganador:'cs-qf1'}, bRef, aLabel: '1° Grupo A', bLabel,
  aProvisorio: 'catz-agustin'|null, bProvisorio, siguiente: 'cs-sf1'|null }

// Fila de tabla (SO.tablaGrupo)
{ pos, id, participante, pj, g, p, sf, sc, gf, gc, difSets, difGames, puntos, wo, pendientes, enJuego, clasifica }

// Fila de ranking (SO.ranking)
{ pos, id, participante, ed1, ed1Ronda: 'campeon'|'finalista'|'semis'|'cuartos'|'grupos'|null, ed2, ed2Victorias,
  ed2Ronda: 'grupos', ed2EnVivo: true, total, posAnterior, variacion, masters: pos<=8 }

// Participante (SO.participante)
{ id, tipo: 'jugador'|'pareja', jugadores: [Jugador…], nombre: 'Catz, Agustín' | 'Lista, Fiorella / Centurión, Facundo',
  nombreCorto: 'Catz A.' | 'Lista / Centurión' }

// Inscripción (panel)
{ id: 'ins-301', fecha, nombre, apellido, categoria, edad, club, telefono, email, pago: 'pagado'|'pendiente',
  estado: 'pendiente', companero: null|'Nombre Apellido' }
```
Otros arrays: `SO.jugadores` (50), `SO.parejas` (9), `SO.grupos` (14), `SO.partidos` (63 de grupos + 18 de llaves), `SO.llaves[cat].rondas[{nombre, fase, partidos}]`, `SO.puntosRonda[{ronda, clave, puntos, extra?}]`, `SO.edicion1[cat][id] = clave de ronda`, `SO.campeonesEd1[cat] = id`, `SO.sponsors[{nombre, bajada?, handle, url, rol, rubro, foto?}]`, `SO.galeria[{src, alt, titulo}]`, `SO.inscripciones` (9).

### Helpers de datos
| Firma | Devuelve |
|---|---|
| `SO.getCategoria(slug)` / `SO.getJugador(slug)` / `SO.getPareja(id)` / `SO.getPartido(id)` | objeto o `null` |
| `SO.getGrupo(cat, grupo)` / `SO.gruposDe(cat)` | grupo / array de grupos |
| `SO.participante(id)` | Participante (ver arriba) |
| `SO.jugadoresDe(id)` | array de Jugador (1 o 2) |
| `SO.partidosDe({categoria, grupo, fase, fecha, cancha, estado, jugador})` | partidos ordenados por fecha+hora+cancha. `estado` acepta string o array. `jugador` = slug (incluye sus partidos de dobles) |
| `SO.ladoDe(partido, slugOId)` | `'a'`, `'b'` o `null` |
| `SO.resultado(partido, desde?)` | `"6-3 4-6 10-7"`, `"WO"` o `""`. Con `desde='b'` invierte la perspectiva |
| `SO.tablaGrupo(cat, grupo)` | filas ordenadas, **calculadas desde los partidos finalizados**. Desempate: G, dif. sets, dif. games, entre sí |
| `SO.grupoCerrado(cat, grupo)` | bool |
| `SO.llave(cat)` | `{rondas}` con `aProvisorio`/`bProvisorio` resueltos |
| `SO.resolverRef(cat, ref)` | id provisorio o `null` |
| `SO.enJuego()` / `SO.ultimosResultados(n, filtro?)` / `SO.proximos(n, filtro?)` | partidos |
| `SO.estadoTorneo()` | `{dia:5, totalDias:13, fase, totalGrupos:63, jugados, enJuego, programados, hoy, jugadores}` |
| `SO.diaTorneo(iso?)` / `SO.faseActual()` | número de día / fase |
| `SO.ranking(cat)` | filas de ranking. La 2da Edición se calcula en vivo: 60 por jugar la fase de grupos + 25 por victoria |
| `SO.nombreRonda(clave)` | `'Campeón'`, … o `'No participó'` |
| `SO.nombre(j)` / `SO.nombreCorto(j)` / `SO.iniciales(j)` | `"Catz, Agustín"` / `"Catz A."` / `"AC"` |
| `SO.money(250000)` | `"$250.000"` |
| `SO.slugify(txt)`, `SO.isoToDate(iso)`, `SO.dateToIso(d)` | utilidades |
| `SO.fmt.fecha(iso)` | `"viernes 4 de diciembre"` |
| `SO.fmt.fechaCorta(iso)` / `diaMes` / `diaMesTexto` | `"vie 4/12"` / `"4/12"` / `"4 dic"` |
| `SO.fmt.diaSemana(iso)` / `diaSemanaCorto` | `"viernes"` / `"vie"` |
| `SO.fmt.relativa(iso)` | `"Hoy"`, `"Mañana"`, `"Ayer"` o `"sáb 5/12"` |
| `SO.fmt.duracion(min)` / `SO.fmt.instancia(partido)` | `"1 h 35 min"` / `"Grupo A"`, `"Zona única"`, `"Semifinal"`… |

Si cargás un resultado en el panel, mutá el partido (`estado='finalizado'`, `sets`, `ganador`) y volvé a llamar a `SO.tablaGrupo`. La tabla se recalcula sola.

### Helpers de UI (`SO.ui`), todos devuelven strings HTML salvo que se indique otra cosa
`esc(s)` · `qs(name)` (query string) · `$(sel)` · `$$(sel)` · `mount(selOEl, html)` · `url.categoria(slug)` · `url.jugador(slug)` · `url.fixture(fecha)` (usa `?d=`) · `url.ranking(slug)` (usa `?c=`) · `url.inscripcion()` · `icon(name)` (arrow, arrow-left, close, pin, calendar, clock, share, download, trophy, ball, court, users, list, grid, edit, check, lock, image, instagram, menu, star, whatsapp) · `logoSVG(size)` · `logoImg(size, cls)` · `lockup(cls)` · `semipro()` · `statusPill(x)` · `avatar(j, o)` · `nombreParticipante(id, {corto, link})` · `matchCard(m, o)` · `scoreboard(m)` · `scoreboardIdle(cancha, prox)` · `tablaZona(cat, g, o)` · `bracket(cat)` · `categoriaPills(activo, o)` · `catCard(c)` · `placaCuadros(cat, o)` · `pageHero(o)` · `modal.open/close/el` · `toast(msg, tipo, ms)` (devuelve el elemento) · `headerHTML(activa)` / `footerHTML()` / `fabHTML()` (los usa ui.js solo).

Parámetros de URL acordados: `categoria.html?c=<slug>`, `jugador.html?j=<slug>`, `fixture.html?d=<YYYY-MM-DD>`, `ranking.html?c=<slug>`.

## Qué evitar

Para que el sitio no se vea como una plantilla: sin degradés de fondo, grano, brillos ni marcas de agua; sin etiquetas en mayúsculas sobre los títulos; sin filetes debajo de cada título; botones con esquinas de 6px (las pills son sólo para filtros). Los encabezados internos llevan una foto real del torneo (`pageHero({ foto, foco })`).
