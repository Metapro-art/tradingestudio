# TradingEstudio — reglas del proyecto

Web estática para estudiar patrones de trading con gráficos de velas dibujados. Especificaciones: `prompt-tradingestudio.md` (base, 49 patrones) y `prompt-nuevos-patrones.md` (secciones 7–10, datos, R:R); ambas solo locales, en `.gitignore`.
Hablar en español, directo y sin relleno.

## Repos y publicación
- `origin` = `Metapro-art/tradingestudio` (público, GitHub Pages en https://metapro-art.github.io/tradingestudio/). `main` sigue a `origin/main`: cada `git push` publica la web.
- Decisión del usuario (27-11-2026): **nada de hosting privado por ahora**; todo se publica en la web pública por defecto. La sección 0 de `prompt-nuevos-patrones.md` (repo privado y bloqueo del público) queda sin efecto mientras el usuario no diga lo contrario.
- El repo privado `Metapro-art/tradingestudio-privado` existe pero no se usa.
- Para probar en el celular en la misma wifi: `npx serve -l 3000` y dar la URL con la IP local del PC (por http en la red local el service worker no se activa; es normal).

## Decisiones técnicas (no cambiar sin preguntar)
- HTML + CSS + JS puro. Sin frameworks, sin build, sin librerías de gráficos (motor SVG propio).
- Debe funcionar con doble clic (file://) y en GitHub Pages:
  - nada de `fetch()` ni `<script type="module">`; scripts clásicos en el orden de `index.html`;
  - cada JS es una IIFE: `(function (TE) { ... })(globalThis.TE = globalThis.TE || {});`
  - rutas SIEMPRE relativas (`css/styles.css`, nunca `/css/...`).
- Router por hash: `#/ruta`, `#/biblioteca`, `#/patron/<id>`, `#/herramienta/<id>`, `#/practica`. Los enlaces se arman con `enlace(p)` en `app.js` (`TE.ui.enlace`): herramientas → `#/herramienta/`, el resto → `#/patron/`.
- `localStorage` siempre con try/catch (`js/storage.js`).
- **Tema oscuro en toda la web** («nada de blanco»; decisión del usuario del 27-11-2026, sustituye los colores claros de la sección 9 del prompt). Variables en `:root` de `css/styles.css`; el gráfico usa `TEMAS.oscuro` en `js/chart.js` (fondo `#111821` = `--superficie`).
- Mobile-first: sin scroll horizontal a 320/360/390 px y objetivos táctiles ≥ 40 px (lo comprueba `tests/capturas.js`). Pie: «Contenido educativo. No es asesoría financiera.»
- `.nojekyll` en la raíz. Node solo para tests (devDependencies locales; nada global).

## Arquitectura
- `js/gen.js`: PRNG `mulberry32`, `vela`, `tramo`, `porPivotes`, `espejo`, plantillas `ejemploVelas` / `ejemploFormacion` y `construir` (= `TE.ejemplo(p, seed, opts)`, reintenta de forma determinista hasta cumplir `validar()`).
- Los patrones se construyen en orientación ALCISTA y los bajistas se obtienen con `espejo()` (invierte precios, lados de marcas y colores de dirección; la invalidación usa el color semántico `invalidacion`, que no se invierte).
- Zoom de gráficos (detalle y práctica): `TE.chartSVG(ej, { ventana: [a, b] })` dibuja solo esas velas, ajusta la escala de precios a lo visible y descarta anotaciones fuera. `app.js` → `zoomable(lienzo, api)`: pellizco con dos dedos (`.lienzo` tiene `touch-action: pan-y`, así el pellizco llega a la web y no hace zoom de página), un dedo desplaza con zoom activo, Ctrl + rueda / trackpad, ratón arrastra; botones − + ⟲ (íconos SVG, no caracteres Unicode) y pantalla completa en el detalle (clase `.expandido` + Fullscreen API). Mínimo 12 velas. `tests/capturas.js` simula el pellizco con PointerEvents.
- `js/chart.js`: `TE.chartSVG(ej, { mini, paso, nVelas, ocultarDibujo, ancho, alto, ventana })` → string SVG, función pura. Etiquetas en pastilla con colocación por candidatas (evita otras etiquetas y velas). `etiquetaCorta` se usa en anchos < 520 px.
- `js/rules.js`: medidas de velas y helpers de líneas para `validar()`. `regla(texto, ok, fase, pendiente)`: `fase: 'conf'` = depende de lo que pasa después del patrón.
- `js/patterns/sN-*.js`: un `TE.registrar({...})` por patrón (modelo de datos en la sección 5 del prompt). `s1` define `TE.secciones`, `TE.patterns`, `TE.porId`, `TE.ordenados`.
- Ejemplo: `{ candles, annotations, patron, iConfirmacion, precioInvalidacion, precioObjetivo, pasoDeVela, gaps, restricciones, ruptura, claves, corte }`.

## Calidad (antes de decir «listo»)
1. `node tests/validar.js` → 200 semillas × 2 escenarios por patrón, cero fallos.
2. `node tests/capturas.js` → PNG en `tests/out/` (390 y 1280 px) + páginas reales por file:// + errores de consola. Mirar los PNG y corregir solapes, líneas que no tocan pivotes, etc.
3. Consola sin errores; funciona con doble clic y en Pages.

## Estado
- Fase 0 ✓ · Fase 1 ✓ (6 pilotos: martillo, envolvente-bajista, estrella-manana, hch, triangulo-simetrico, ruptura-alcista-tendencia; Biblioteca + Detalle).
- Fase 2 ✓: repo público `Metapro-art/tradingestudio`, Pages desde `main` / raíz. Cada push a `main` republica la web.
- Fase 3 ✓: los 49 patrones (7 + 13 + 10 + 6 + 9 + 4) con validadores; `tests/validar.js` también comprueba el catálogo (órdenes, ids, recuento por sección y que existan los relacionados). `tests/capturas.js` genera hojas de contacto `hoja-NN.png` (4 patrones × funciona/falla a ancho móvil) para la revisión visual.
- Fase 4 ✓: Ruta (`#/ruta`, inicio) con progreso por sección y camino en zigzag; Biblioteca con buscador ES/EN sin tildes y filtros (sección, tipo, sesgo, velas) guardados en prefs; Práctica (`js/practice.js`): gráfico sin dibujo cortado tras el patrón, 4 opciones (relacionados → misma sección → mismas velas), dirección ↑ ↓ ↔, revelado con explicación, aciertos/racha/mejor racha, filtro por secciones, repaso de errores (cada fallo suma, cada acierto resta) y reto diario de 5 preguntas con semilla AAAAMMDD (estado en `storage.reto`).
- `app.js` expone `TE.ui` (esc, tarjeta, mini) para `practice.js`.
- App instalable (PWA): `manifest.webmanifest` + `sw.js` (primero la red, caché como respaldo sin conexión) + íconos en `icons/` (regenerar con `node tests/iconos.js` desde `icons/icon.svg`). `app.js` añade el manifest y registra el SW SOLO por http(s); en file:// no se activa nada. Botón «Instalar app» en la cabecera: en Android siempre visible (usa el diálogo nativo si Chrome lo ofrece; si no, muestra instrucciones), en escritorio solo si el navegador ofrece instalar; se oculta si ya está instalada.
- **Si añades un archivo a la web, añádelo a `ARCHIVOS` en `sw.js`** (validar.js falla si falta).
- Pares espejo: el bajista reutiliza el constructor alcista (`sesgo: 'bajista'` o `espejar: true`) y valida con `R.validarComo(ej, validadorAlcista, textosBajistas)`.

## Nuevos patrones (prompt-nuevos-patrones.md) — fases A·B·C·D
- Numeración 50–75. Cada sección nueva en su archivo IIFE (`s7-velas-top.js`, `s8-formaciones-top.js`, `s9-contexto.js`, `s10-riesgo.js`) que se registra sola con `TE.registrarSeccion({ n, titulo, practica })`; así se podrán servir desde Firebase sin reescribirlos. `TE.app.refrescar()` vuelve a dibujar la vista actual si llegan patrones tarde.
- Tipos nuevos: `Contexto`, `Herramienta`. Quiz: solo secciones con `practica !== false` (`TE.seccionesPractica()`): entran 7 y 8; 9 y 10 no.
- Campo `datos` (caja «Lo que dicen los datos», fuente y aclaración fijas en `app.js`): `{ tipo: 'vela', pct, resultado, top }`, `{ tipo: 'formacion', rankings: [{ puesto, de, fallos, sentido }], nota }` o `{ tipo: 'enlace', id, texto }`. **Solo datos del prompt**: `tests/validar.js` tiene la tabla `DATOS` y falla si un patrón trae un dato que no está ahí o no coincide.
- R:R: las plantillas añaden la anotación `rr` (paso 3) con entrada = cierre de confirmación/ruptura, stop = invalidación y objetivo; `ej.precioEntrada`. En velas solo si hubo confirmación (funciona); en formaciones en ambos escenarios. El detalle muestra «Entrada · Stop · Objetivo → R:R 1 : x».
- Biblioteca: «Ordenar: Ruta · Robustez (desempeño | menos fallos)»; en robustez, velas por puesto en el top 10 y formaciones por puesto o por fallos, con fuente y aclaración visibles.
- `ejemploVelas` acepta `patronDespues: true` (el patrón se construye tras el contexto y recibe `ctx.ultima`, p. ej. para medir un gap contra la vela previa).
- Fase B ✓: sección 8 (`s8-formaciones-top.js`): Bump-and-Run fondo/techo, Taza con Asa, Fondo Redondeado, Rectángulo alcista (alterna tendencia previa alcista/bajista con la semilla) y bajista, Doble Piso/Techo «Adán y Eva» (la semilla rota las 4 combinaciones; `ej.variante` se muestra sobre el gráfico; validador comprueba la forma de cada mínimo).
  - Anotación `curva` (`puntos: [[i, precio], …]`, Catmull-Rom) para arcos de taza/fondo. `validarComo` acepta textos como función (reglas que dependen de la variante).
  - `practica: false` en un patrón lo saca del quiz: las lecciones Adán y Eva no entran (serían ambiguas frente al Doble Piso/Techo).
- Fase C ✓: sección 9 (`s9-contexto.js`, `practica: false`, tipo `Contexto`, sin datos de Bulkowski), 11 lecciones.
  - Indicadores: `TE.ind = { ema, sma, rsi }` en `rules.js` (RSI de Wilder). `G.ejemploLargo(rng, opts, cfg)` genera historial (200–225 velas) + parte visible (64–76) y guarda `ej.indic` (ema20/50/200, rsi, vol, volMedia) recortado a lo visible; `ej.mostrar = { ema: [...], vol, rsi }` decide qué se dibuja. `validar.js` recalcula EMA/RSI desde `cierresHist` + velas y comprueba que coincidan.
  - `cfg.forma(rng, ctx)` devuelve `{ velas, iInicio, patronFin, iConfirmacion, invalidacion, objetivo, restricciones?, ruptura?, picosVol?, claves, variante? }` (índices visibles); además `cfg.dibujo`, `cfg.extra(ej, f, full)`, `cfg.espejar` (bool o función de opts). Utilidades en `TE.contexto` (C9): `historial`, `generar`, `continuar`, `resultado`, `vela`, `paridad`, `validarAmbos`.
  - Lecciones que alternan orientación con la semilla (`espejar: C9.paridad`) validan con `C9.validarAmbos(vAlcista, textosEspejo)`; `alterna: true` en un patrón con sesgo permite un `sesgoEjemplo` distinto (pullback-media).
  - Paneles: anotaciones con `panel: 'vol'` (marcas) o `panel: 'rsi'` (líneas sobre valores del RSI). Una EMA lejana extiende la escala como mucho un 35 % del rango; si queda fuera, la leyenda lleva ↑/↓. Las leyendas de los paneles son cajas fijas (las etiquetas las evitan).
  - `ej.marcoMayor` (multi-temporalidad): velas agregadas de 4 en 4 alineadas al final, con sus anotaciones; el detalle dibuja dos gráficos (`#lienzo-mayor` + `#lienzo`). `ej.confluencia = [{ punto, ok }]` (calculado sobre el gráfico) → semáforo en el detalle desde el paso 3 (5 verde, 3–4 amarillo, ≤ 2 rojo).
  - Fibonacci: stop en el 78,6 % y objetivo en la extensión del 127,2 % (con el máximo del impulso el R:R quedaba < 1). Multi-temporalidad: objetivo 2:1.
  - `tests/capturas.js` captura también el detalle de multi-temporalidad y de confluencia (comprueba que el semáforo alterna 5/5 y 2/5).
- Fase D ✓: sección 10 «Gestión de riesgo» (`s10-riesgo.js`, `practica: false`), tipo `Herramienta`: `calculadora-posicion` y `simulador-expectativa`.
  - Cálculos puros en `TE.riesgo` (`posicion`, `simular` con semilla, `expectativa`, `leerNumero` acepta «1,5» y miles «10.000» solo en el capital, `fmt` en español). `validar.js` prueba los cálculos (ejemplo 1.000 / 1 % / 100 / 95 / 110 → cantidad 2, R:R 2; 40 % y R:R 2,5 → +0,4 R; casos 0 % y 100 %; errores de entrada; tiempo del caso 1000 × 1000).
  - Una herramienta no tiene `build`/`validar`: trae `montar(contenedor)` (su formulario y resultados) y `miniatura` (SVG para Biblioteca/Relacionados). `vistaHerramienta` en `app.js` pone cabecera, Qué es, Cómo usarla, Errores, Relacionados, «Marcar como estudiado» y la navegación de la ruta. Entradas guardadas en prefs `herr:calculadora` / `herr:simulador` (+ semilla).
  - En la Ruta, los nodos de herramienta llevan la clase `.herramienta` (círculo discontinuo). `capturas.js` usa las dos herramientas de verdad (valores de ejemplo, errores, aviso de apalancamiento, «Otra simulación», expectativa negativa) y no las incluye en los PNG de gráficos.
- Estado: Fases A, B, C y D ✓ (75 de 75). El prompt de nuevos patrones queda completo.
