# Pitch Manager

Juego de gestión de fútbol en el navegador. Los partidos se narran en texto, jugada a jugada, sin gráficos. Es JavaScript sin dependencias ni compilación.

**Juega aquí:** https://warcrymaster.github.io/pitch-manager/

## Cómo jugar

Sirve la carpeta con cualquier servidor estático y abre `index.html`:

```
python -m http.server 5179 --bind 127.0.0.1
```

Luego entra en http://127.0.0.1:5179. Las partidas se guardan solas en el navegador (IndexedDB) y se pueden descargar o importar como `.json`.

## Qué incluye

- **Clubes:** 55 federaciones UEFA con dos divisiones cada una (1.476 clubes de nombre inventado), copa nacional, ascensos y descensos.
- **Europa:** Liga de Campeones, Liga Europa y Liga Conferencia con rondas previas, fase de liga de 36 equipos, play-off y eliminatorias. También la Supercopa de Europa. Las plazas dependen del ranking UEFA, que se recalcula cada temporada.
- **Selecciones:** las 211 del mundo, en un ciclo de cuatro años:
  - Mundial de 48 con las clasificaciones de las seis confederaciones y las repescas.
  - Eurocopa, Copa América, Copa África, Copa de Asia, Copa Oro y Copa de Oceanía, con sus fases de clasificación.
  - Liga de Naciones y amistosos.
  - Ranking FIFA calculado con un sistema Elo.
- **Historial:** clasificaciones, resultados, eliminatorias y goleadores de todas las temporadas jugadas, con un selector de temporada en Competiciones y Torneos.
- **Gestión:** alineación y tácticas (también durante el partido), cambios, fichajes y negociación de contratos, ofertas de la IA, finanzas, objetivos de la junta y destitución, cantera, progresión y retirada de jugadores, palmarés y premios.

## Equipos reales o inventados

Al crear la partida se elige entre:

- **Equipos inventados:** nombres generados en el idioma de cada país.
- **Equipos reales:** los clubes de verdad de las 55 ligas, según la composición aproximada de la temporada 2025/26. Están 1.456 de los 1.476 huecos; los que faltan (algunas segundas divisiones pequeñas) siguen con nombre inventado.

La lista de clubes reales se puede descargar desde la pantalla de inicio, editar y volver a cargar. Columnas: `pais;division;nombre;abreviatura`, del club más fuerte al más débil dentro de cada división. Los datos incluidos están en `js/realclubs.js`.

## Jugadores reales

Al crear la partida se elige entre jugadores inventados y reales. Con «Jugadores reales» se usa la base incluida, de unos 2.400 futbolistas con las plantillas aproximadas de la temporada 2025/26:

- Premier League, LaLiga, Serie A, Bundesliga y Ligue 1 completas.
- Los grandes de Portugal, Países Bajos, Turquía, Bélgica y Escocia.
- Las figuras que juegan fuera de Europa (Arabia Saudí, MLS, Brasil, Argentina, México…), en ligas no simuladas pero disponibles para sus selecciones y para ficharlas.

Las medias son estimaciones y puede faltar algún traspaso reciente. El resto de clubes se completa con jugadores generados. Los datos están en `js/real/`, con una línea `Nombre/POS/NAC/año de nacimiento/media` por jugador.

También se puede cargar un archivo propio en CSV o JSON, que sustituye a la base incluida. Se reconocen directamente:

- Las bases de datos de EA Sports FC / FIFA en CSV (`long_name`, `player_positions`, `overall`, `potential`, `age`, `club_name`, `league_name`, `nationality_name`).
- Las exportaciones de Transfermarkt (`players.csv`). Como no traen media, se estima a partir del valor de mercado y la edad.
- La plantilla propia del juego, con estas columnas (separadas por `;`, `,` o tabulador):

```
nombre;apellido;nacionalidad;edad;posicion;media;potencial;club;pais;division
```

- `nacionalidad` y `pais`: código FIFA (ESP, ENG, ARG…) o el nombre del país.
- `posicion`: POR, DFC, LD, LI, MCD, MC, MCO, ED, EI o DC (también se aceptan GK, CB, ST…).
- `media` y `potencial`: valores de 1 a 99.
- `division`: 1 o 2.

Los clubes importados sustituyen a los inventados de su país, por orden de nivel, y las plantillas incompletas se rellenan con jugadores generados. Los jugadores sin club europeo juegan en ligas no simuladas y siguen disponibles para su selección. En la pantalla de inicio hay un botón para descargar la plantilla CSV.

## Cómo se juega un partido

Hay un solo motor (`js/engine.js`) para los partidos que ves, los tuyos simulados y los del resto del mundo.

- **Posiciones:** los 22 jugadores tienen un sitio en un campo de 105 × 68 metros según su formación. Cada equipo se mueve como un bloque que sigue al balón: se abre al atacar, se junta al defender, marca y presiona.
- **Decisiones:** quien lleva el balón valora pase, pase al hueco, centro, regate, conducción, tiro o despeje, según los compañeros y rivales que tiene alrededor. Sus atributos influyen en lo que ve, lo que elige y si le sale.
- **Consecuencias:** las faltas, los córners, los fueras de juego, las pérdidas y los goles salen de esas acciones. En un tiro se calcula a qué punto de la portería va el balón y si el portero llega.
- **Narración:** el motor anota cada acción y `js/narr.js` la cuenta. No añade nada que no haya pasado, y el resultado es el mismo con narración o sin ella.

Las constantes del motor (`N.ENGK`) están ajustadas a las medias del fútbol real. Por partido, sumando los dos equipos: unos 2,7 goles, 25 tiros, 950 pases con un 80 % de acierto, 10 córners, 22 faltas y 4 fueras de juego.


## Estructura

| Archivo | Contenido |
|---|---|
| `js/names.js` | Nombres por región |
| `js/data.js` | Países, selecciones, atributos, formaciones y tácticas |
| `js/core.js` | Generación del mundo, jugadores, alineaciones y fuerza de los equipos |
| `js/comps.js` | Calendario, ligas, copas, UEFA y torneos de selecciones |
| `js/engine.js` | Motor de partido, único para todos los partidos |
| `js/narr.js` | Narración: convierte en frases las acciones del motor |
| `js/pool.js`, `js/worker.js` | Reparto de los partidos entre los núcleos del procesador |
| `js/season.js` | Avance diario, finanzas, mercado, junta y final de temporada |
| `js/history.js` | Archivo de temporadas pasadas |
| `js/realclubs.js` | Clubes reales por país y división |
| `js/real/*.js` | Base de jugadores reales |
| `js/import.js` | Equipos reales e importación de jugadores y clubes |
| `js/store.js` | Guardado (IndexedDB con localStorage como respaldo) |
| `js/ui.js` | Interfaz |

## Versión

El pie de la pantalla muestra siempre la versión publicada y su fecha. El número está en `index.html` y lo sube solo `.githooks/pre-commit` en cada commit. En una copia nueva del repositorio hay que activarlo una vez:

```
git config core.hooksPath .githooks
```
