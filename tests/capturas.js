/* tests/capturas.js — (dev) PNG de cada gráfico a 390 px y 1280 px para revisión visual,
   capturas de páginas reales (file://) y registro de errores de consola.
   Usa playwright-core con el Edge (o Chrome) instalado en el sistema: no descarga navegadores.
   Uso: node tests/capturas.js [semilla=3] [idPatron] */
'use strict';
const fs = require('fs');
const path = require('path');
const { pathToFileURL } = require('url');
const { chromium } = require('playwright-core');

const RAIZ = path.join(__dirname, '..');
const OUT = path.join(__dirname, 'out');
const html = fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8');
[...html.matchAll(/<script\s+src="([^"]+)"/g)].forEach(m => require(path.join(RAIZ, m[1])));
const TE = globalThis.TE;

const SEMILLA = Number(process.argv[2]) || 3;
const SOLO = process.argv[3] || null;
// ancho real del gráfico dentro de la página: viewport − márgenes (16·2) − padding tarjeta − borde
const ANCHOS = { 390: 390 - 32 - 20 - 2, 1280: 1080 - 32 - 28 - 2 };
const FUENTES = '<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Inter:wght@400;600;700&display=swap">';

async function lanzar() {
  for (const channel of ['msedge', 'chrome']) {
    try { return await chromium.launch({ channel, headless: true }); } catch (e) { /* probar el siguiente */ }
  }
  throw new Error('No encontré Edge ni Chrome instalados.');
}

(async () => {
  fs.mkdirSync(OUT, { recursive: true });
  const browser = await lanzar();
  const page = await browser.newPage();
  const lista = TE.ordenados().filter(p => p.tipo !== 'Herramienta' && (!SOLO || p.id === SOLO));
  const herramientas = TE.ordenados().filter(p => p.tipo === 'Herramienta' && (!SOLO || p.id === SOLO));
  const ruta = p => (p.tipo === 'Herramienta' ? '#/herramienta/' : '#/patron/') + p.id;

  for (const p of lista) {
    for (const [vista, ancho] of Object.entries(ANCHOS)) {
      for (const esc of vista === '390' ? ['funciona', 'falla'] : ['funciona']) {
        const ej = TE.ejemplo(p, SEMILLA, { escenario: esc });
        const svg = TE.chartSVG(ej, { ancho });
        await page.setViewportSize({ width: ancho + 20, height: 700 });
        await page.setContent(`<!doctype html><html><head>${FUENTES}<style>body{margin:10px;background:#0B1017}svg{display:block}</style></head><body>${svg}</body></html>`);
        await page.evaluate(() => document.fonts && document.fonts.ready);
        const nombre = `${String(p.seccion)}${String(p.orden).padStart(2, '0')}-${p.id}${esc === 'falla' ? '-falla' : ''}-${vista}.png`;
        await page.locator('svg').screenshot({ path: path.join(OUT, nombre) });
      }
    }
  }
  console.log(`Gráficos: ${lista.length} patrones → ${OUT}`);

  // hojas de contacto: 4 patrones por hoja, «funciona | falla» a ancho móvil, para revisar de un vistazo
  const POR_HOJA = 4, AM = ANCHOS[390];
  for (let h = 0; h * POR_HOJA < lista.length; h++) {
    const grupo = lista.slice(h * POR_HOJA, (h + 1) * POR_HOJA);
    const filas = grupo.map(p => {
      const celdas = ['funciona', 'falla'].map(esc => `<div><p>${p.seccion}.${p.orden} ${p.nombre} · ${esc}</p>${TE.chartSVG(TE.ejemplo(p, SEMILLA, { escenario: esc }), { ancho: AM })}</div>`).join('');
      return `<div class="fila">${celdas}</div>`;
    }).join('');
    await page.setViewportSize({ width: 2 * AM + 40, height: 900 });
    await page.setContent(`<!doctype html><html><head>${FUENTES}<style>body{margin:8px;background:#0B1017;color:#9AA8BC;font:12px Inter,sans-serif}.fila{display:flex;gap:12px;margin-bottom:8px}p{margin:2px 0 4px}svg{display:block}</style></head><body>${filas}</body></html>`);
    await page.evaluate(() => document.fonts && document.fonts.ready);
    await page.screenshot({ path: path.join(OUT, `hoja-${String(h + 1).padStart(2, '0')}.png`), fullPage: true });
  }

  // páginas reales por file:// + errores de consola
  const errores = [], avisos = [];
  const url = pathToFileURL(path.join(RAIZ, 'index.html')).href;
  const rutas = ['#/ruta', '#/biblioteca', '#/practica'].concat(TE.ordenados().map(ruta));
  const movil = [];
  for (const [w, h] of [[320, 640], [360, 740], [390, 844], [1280, 900]]) {
    const ctx = await browser.newContext({ viewport: { width: w, height: h }, hasTouch: w < 640, isMobile: w < 640 });
    const pg = await ctx.newPage();
    pg.on('console', m => {
      if (m.type() !== 'error') return;
      const loc = (m.location() && m.location().url) || '';
      // un recurso externo (Google Fonts) que no carga por red no es un error de la web
      if (/Failed to load resource/.test(m.text()) && /^https?:/.test(loc)) avisos.push(`${w}px: no cargó ${loc}`);
      else errores.push(`${w}px ${pg.url().split('#')[1] || ''}: ${m.text()} ${loc}`);
    });
    pg.on('pageerror', e => errores.push(`${w}px ${pg.url().split('#')[1] || ''}: ${e.message}`));
    for (const r of rutas) {
      await pg.goto(url + r);
      await pg.waitForTimeout(150);
      if (w >= 640) continue;
      // revisión móvil: scroll horizontal y objetivos táctiles pequeños
      const res = await pg.evaluate(() => {
        const ancho = document.documentElement.clientWidth;
        const fuera = [...document.querySelectorAll('body *')].filter(el => el instanceof HTMLElement &&
          !el.closest('.pestanas') && getComputedStyle(el).position !== 'fixed' &&
          el.getBoundingClientRect().right > ancho + 1).slice(0, 3).map(el => el.tagName.toLowerCase() + '.' + el.className);
        const peque = [...document.querySelectorAll('a, button')].filter(el => {
          const b = el.getBoundingClientRect();
          return b.width > 0 && (b.height < 32 || b.width < 32);
        }).map(el => `«${(el.textContent || '').trim().slice(0, 18)}» ${Math.round(el.getBoundingClientRect().width)}×${Math.round(el.getBoundingClientRect().height)}`);
        return { scroll: document.documentElement.scrollWidth > ancho, fuera, peque };
      });
      if (res.scroll || res.fuera.length) movil.push(`${w}px ${r}: desborda en horizontal (${res.fuera.join(', ')})`);
      if (res.peque.length) movil.push(`${w}px ${r}: objetivos táctiles pequeños: ${res.peque.slice(0, 4).join(', ')}`);
    }
    if (w !== 390 && w !== 1280 && w !== 320) { await ctx.close(); continue; }
    // ruta, buscador y práctica (respondiendo una pregunta)
    await pg.goto(url + '#/ruta'); await pg.waitForTimeout(300);
    await pg.screenshot({ path: path.join(OUT, `pagina-ruta-${w}.png`), fullPage: true });
    await pg.goto(url + '#/biblioteca'); await pg.waitForTimeout(200);
    await pg.fill('#f-q', 'hammer'); await pg.waitForTimeout(200);
    const encontrados = await pg.locator('#resultados .tarjeta-patron .nombre').allTextContents();
    if (!encontrados.includes('Martillo')) errores.push(`${w}px: el buscador con «hammer» no encuentra Martillo (${encontrados.join(', ')})`);
    await pg.screenshot({ path: path.join(OUT, `pagina-buscador-${w}.png`) });
    await pg.click('#f-limpiar');
    await pg.selectOption('#f-orden', 'desempeno'); await pg.waitForTimeout(200);
    const primero = await pg.locator('#resultados .tarjeta-patron .nombre').first().textContent();
    if (!/Three Line Strike Alcista/.test(primero)) errores.push(`${w}px: el orden por robustez no empieza por el n.º 1 del top 10 (${primero})`);
    await pg.screenshot({ path: path.join(OUT, `pagina-robustez-${w}.png`), fullPage: true });
    await pg.selectOption('#f-orden', ''); await pg.waitForTimeout(100);
    await pg.goto(url + '#/practica'); await pg.waitForTimeout(300);
    await pg.screenshot({ path: path.join(OUT, `pagina-practica-${w}.png`), fullPage: true });
    await pg.locator('[data-r1]').first().click();
    await pg.locator('[data-r2]').first().click(); await pg.waitForTimeout(300);
    if (!(await pg.locator('.feedback').count())) errores.push(`${w}px: la práctica no muestra la explicación tras responder`);
    await pg.screenshot({ path: path.join(OUT, `pagina-practica-respondida-${w}.png`), fullPage: true });
    await pg.goto(url + '#/biblioteca'); await pg.waitForTimeout(300);
    await pg.screenshot({ path: path.join(OUT, `pagina-biblioteca-${w}.png`), fullPage: true });
    // herramientas (sección 10): se usan de verdad y se comprueba el resultado
    for (const h of herramientas) {
      await pg.goto(url + '#/herramienta/' + h.id); await pg.waitForTimeout(300);
      if (h.id === 'calculadora-posicion') {
        await pg.click('#hc-reset'); await pg.waitForTimeout(100);
        const t = (await pg.locator('#hc-res').textContent()).replace(/\s+/g, ' ');
        if (!/Cantidad\s*2(?![\d,.])/.test(t) || !/1 : 2,00/.test(t)) errores.push(`${w}px: la calculadora no da cantidad 2 y R:R 1 : 2 con los valores de ejemplo (${t.slice(0, 120)})`);
        await pg.screenshot({ path: path.join(OUT, `pagina-herramienta-${h.id}-${w}.png`), fullPage: true });
        await pg.fill('#hc-stop', '100'); await pg.waitForTimeout(100);
        if (!(await pg.locator('#hc-res .h-error').count())) errores.push(`${w}px: la calculadora no avisa con entrada = stop`);
        await pg.fill('#hc-stop', '99,9'); await pg.fill('#hc-objetivo', ''); await pg.waitForTimeout(100);
        if (!(await pg.locator('#hc-res .h-aviso').count())) errores.push(`${w}px: la calculadora no avisa del apalancamiento con un stop muy cercano`);
        await pg.screenshot({ path: path.join(OUT, `pagina-herramienta-${h.id}-aviso-${w}.png`), fullPage: true });
        await pg.click('#hc-reset');
      } else if (h.id === 'simulador-expectativa') {
        await pg.click('#hs-reset'); await pg.waitForTimeout(300);
        const t = (await pg.locator('#hs-res').textContent()).replace(/\s+/g, ' ');
        if (!/\+0,40 R/.test(t)) errores.push(`${w}px: el simulador no muestra +0,40 R con 40 % y R:R 2,5 (${t.slice(0, 120)})`);
        const nCurvas = await pg.locator('#hs-res svg.h-curvas path').count();
        if (nCurvas < 200) errores.push(`${w}px: el simulador dibuja ${nCurvas} trazos (se esperaban 200 curvas + 3 percentiles)`);
        await pg.screenshot({ path: path.join(OUT, `pagina-herramienta-${h.id}-${w}.png`), fullPage: true });
        const antes = await pg.locator('#hs-res svg.h-curvas').innerHTML();
        await pg.click('#hs-otra'); await pg.waitForTimeout(200);
        if (antes === await pg.locator('#hs-res svg.h-curvas').innerHTML()) errores.push(`${w}px: «Otra simulación» no cambia las curvas`);
        await pg.fill('#hs-acierto', '30'); await pg.fill('#hs-rr', '1,5'); await pg.waitForTimeout(400);
        if (!(await pg.locator('#hs-res .h-expectativa.neg').count())) errores.push(`${w}px: con 30 % y R:R 1,5 la expectativa debería salir negativa`);
        await pg.screenshot({ path: path.join(OUT, `pagina-herramienta-${h.id}-negativa-${w}.png`), fullPage: true });
        await pg.click('#hs-reset');
      }
    }
    if (SOLO && herramientas.length) { await ctx.close(); continue; }
    const det = SOLO || 'hch';
    await pg.goto(url + '#/patron/' + det); await pg.waitForTimeout(300);
    await pg.screenshot({ path: path.join(OUT, `pagina-detalle-${det}-${w}.png`), fullPage: true });
    // sección 9: dos gráficos sincronizados (multi-temporalidad) y semáforo de confluencia (5/5 y 2/5)
    if (!SOLO) {
      await pg.goto(url + '#/patron/multi-temporalidad'); await pg.waitForTimeout(300);
      if (!(await pg.locator('#lienzo-mayor svg').count())) errores.push(`${w}px: multi-temporalidad no dibuja el gráfico del marco mayor`);
      await pg.screenshot({ path: path.join(OUT, `pagina-detalle-multi-temporalidad-${w}.png`), fullPage: true });
      const semaforos = [];
      for (const vez of [0, 1]) {
        if (vez) { await pg.click('#b-otro'); await pg.waitForTimeout(300); }
        else { await pg.goto(url + '#/patron/confluencia'); await pg.waitForTimeout(300); }
        semaforos.push(((await pg.locator('#semaforo').textContent()) || '').replace(/\s+/g, ' ').trim());
        await pg.screenshot({ path: path.join(OUT, `pagina-detalle-confluencia-${vez}-${w}.png`), fullPage: true });
      }
      if (!semaforos.some(t => /5\s*\/\s*5/.test(t)) || !semaforos.some(t => /2\s*\/\s*5/.test(t)))
        errores.push(`${w}px: el semáforo de confluencia no alterna 5/5 y 2/5 (${semaforos.join(' | ')})`);
      await pg.goto(url + '#/ruta'); await pg.waitForTimeout(100);
      await pg.goto(url + '#/patron/' + det); await pg.waitForTimeout(300);
    }
    // reproducir: pulsar ▶ y capturar a mitad de animación
    await pg.click('#b-play'); await pg.waitForTimeout(900);
    await pg.locator('#det-grafico').screenshot({ path: path.join(OUT, `pagina-reproducir-${det}-${w}.png`) });
    // zoom: pellizco con dos dedos (móvil) o Ctrl + rueda (escritorio), botones y pantalla completa
    await pg.goto(url + '#/ruta'); await pg.waitForTimeout(100);   // forzar un detalle nuevo (paso 4, sin reproducir)
    await pg.goto(url + '#/patron/' + det); await pg.waitForTimeout(300);
    const velasDe = () => pg.locator('#lienzo .te-vela').count();
    const total = await velasDe();
    const caja = await pg.locator('#lienzo svg').boundingBox();
    const yMedio = caja.y + caja.height / 2, xMedio = caja.x + caja.width * 0.45;
    if (w < 640) {
      await pg.evaluate(({ xm, ym }) => {
        const lz = document.getElementById('lienzo');
        const ev = (tipo, id, x) => lz.dispatchEvent(new PointerEvent(tipo, { pointerId: id, clientX: x, clientY: ym, pointerType: 'touch', isPrimary: id === 1, bubbles: true }));
        ev('pointerdown', 1, xm - 20); ev('pointerdown', 2, xm + 20);
        ev('pointermove', 1, xm - 70); ev('pointermove', 2, xm + 70);
        ev('pointerup', 1, xm - 70); ev('pointerup', 2, xm + 70);
      }, { xm: xMedio, ym: yMedio });
    } else {
      await pg.mouse.move(xMedio, yMedio);
      await pg.keyboard.down('Control'); await pg.mouse.wheel(0, -250); await pg.keyboard.up('Control');
    }
    await pg.waitForTimeout(250);
    const conZoom = await velasDe();
    if (!(conZoom < total) || !(await pg.locator('#lienzo svg[data-zoom]').count())) errores.push(`${w}px: el ${w < 640 ? 'pellizco' : 'Ctrl + rueda'} no hace zoom (${total} → ${conZoom} velas)`);
    await pg.locator('#det-grafico').screenshot({ path: path.join(OUT, `pagina-zoom-${w}.png`) });
    await pg.click('#d-zreset'); await pg.waitForTimeout(150);
    if (await velasDe() !== total) errores.push(`${w}px: ⟲ no vuelve a la vista completa`);
    await pg.click('#d-zmas'); await pg.waitForTimeout(150);
    if (!(await velasDe() < total)) errores.push(`${w}px: el botón + no acerca`);
    const altoAntes = (await pg.locator('#lienzo svg').boundingBox()).height;
    await pg.click('#d-zexp'); await pg.waitForTimeout(300);
    const expandido = await pg.locator('#det-grafico.expandido').count();
    const altoDespues = (await pg.locator('#lienzo svg').boundingBox()).height;
    if (!expandido || !(altoDespues > altoAntes)) errores.push(`${w}px: pantalla completa no agranda el gráfico (${Math.round(altoAntes)} → ${Math.round(altoDespues)} px)`);
    await pg.screenshot({ path: path.join(OUT, `pagina-expandido-${w}.png`) });
    await pg.keyboard.press('Escape'); await pg.waitForTimeout(200);
    if (await pg.locator('#det-grafico.expandido').count()) errores.push(`${w}px: Esc no sale de pantalla completa`);
    // práctica: el gráfico también hace zoom
    await pg.goto(url + '#/practica'); await pg.waitForTimeout(300);
    const pTotal = await pg.locator('#p-lienzo .te-vela').count();
    await pg.click('#p-zmas'); await pg.waitForTimeout(150);
    if (!(await pg.locator('#p-lienzo .te-vela').count() < pTotal)) errores.push(`${w}px: el zoom de la práctica no acerca`);
    // TE.app.refrescar(): un patrón registrado tarde (como el contenido de pago tras el login) aparece sin recargar
    await pg.goto(url + '#/biblioteca'); await pg.waitForTimeout(200);
    const antes = await pg.locator('.tarjeta-patron').count();
    const despues = await pg.evaluate(() => {
      const base = TE.porId('martillo');
      TE.registrarSeccion({ n: 99, titulo: 'Prueba de refresco', practica: false });
      TE.registrar(Object.assign({}, base, { id: 'prueba-refresco', seccion: 99, orden: 1, nombre: 'Patrón de prueba' }));
      TE.app.refrescar();
      return document.querySelectorAll('.tarjeta-patron').length;
    });
    if (despues !== antes + 1) errores.push(`${w}px: TE.app.refrescar() no muestra el patrón nuevo (${antes} → ${despues})`);
    await ctx.close();
  }
  await browser.close();
  if (avisos.length) console.log(`Avisos de red (${avisos.length}): ${[...new Set(avisos)].join(' · ')}`);
  console.log(movil.length ? `Revisión móvil (${movil.length}):\n  ` + movil.join('\n  ') : 'Revisión móvil (320/360/390 px): sin scroll horizontal ni objetivos táctiles pequeños.');
  console.log(errores.length ? `Errores de consola (${errores.length}):\n  ` + errores.join('\n  ') : 'Consola del navegador: sin errores en ninguna vista.');
  process.exit(errores.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
