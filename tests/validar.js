/* tests/validar.js — valida todos los patrones con muchas semillas.
   Uso: node tests/validar.js [semillas=200] [idPatron]
   Carga los mismos scripts que index.html, en el mismo orden. */
'use strict';
const fs = require('fs');
const path = require('path');

const RAIZ = path.join(__dirname, '..');
const html = fs.readFileSync(path.join(RAIZ, 'index.html'), 'utf8');
const scripts = [...html.matchAll(/<script\s+src="([^"]+)"/g)].map(m => m[1]);
scripts.forEach(src => require(path.join(RAIZ, src)));
const TE = globalThis.TE;

const SEMILLAS = Number(process.argv[2]) || 200;
const SOLO = process.argv[3] || null;
const EPS = 0.006;
const CAMPOS = ['id', 'seccion', 'orden', 'nombre', 'nombreEn', 'tipo', 'sesgo', 'fuerza', 'resumen', 'queEs',
  'reglas', 'contexto', 'confirmacion', 'invalidacion', 'objetivo', 'direccion', 'errores', 'relacionados', 'pasos'];

const dec2 = x => Math.abs(x * 100 - Math.round(x * 100)) < 1e-6;
const enLinea = (r, i) => r.a[0] === r.de[0] ? r.de[1] : r.de[1] + (r.a[1] - r.de[1]) * (i - r.de[0]) / (r.a[0] - r.de[0]);

function revisarEjemplo(p, ej, esc, err) {
  const c = ej.candles, N = c.length;
  if (!ej.valido) err('el generador no encontró un ejemplo válido');
  // 1. OHLC coherentes, 2 decimales
  c.forEach((v, i) => {
    ['o', 'h', 'l', 'c'].forEach(k => {
      if (!Number.isFinite(v[k]) || v[k] <= 0) err(`vela ${i}: ${k} no válido (${v[k]})`);
      else if (!dec2(v[k])) err(`vela ${i}: ${k} con más de 2 decimales`);
    });
    if (v.h < Math.max(v.o, v.c) - 1e-9) err(`vela ${i}: máximo < cuerpo`);
    if (v.l > Math.min(v.o, v.c) + 1e-9) err(`vela ${i}: mínimo > cuerpo`);
  });
  // 2. apertura = cierre anterior salvo gaps declarados
  const gaps = new Set(ej.gaps || []);
  for (let i = 1; i < N; i++) if (!gaps.has(i) && Math.abs(c[i].o - c[i - 1].c) > 1e-9) err(`vela ${i}: apertura ≠ cierre anterior sin gap declarado`);
  // 3. tamaño
  const [mn, mx] = ej.tipoEjemplo === 'formacion' ? [45, 65] : ej.tipoEjemplo === 'contexto' ? [60, 80] : [30, 40];
  if (N < mn || N > mx) err(`tamaño ${N} fuera de ${mn}–${mx}`);
  // indicadores: calculados sobre historial + visibles (≥ 260 velas), recalculados aquí y comparados
  if (ej.indic) {
    const cierres = (ej.cierresHist || []).concat(c.map(v => v.c));
    if (cierres.length < 260) err(`solo ${cierres.length} velas para las medias (mínimo 260)`);
    const n0 = cierres.length - N, cerca = (a, b, tol) => a == null ? b == null : Math.abs(a - b) <= tol;
    [20, 50, 200].forEach(n => {
      const e = TE.ind.ema(cierres, n).slice(n0), arr = ej.indic['ema' + n];
      if (!arr || arr.length !== N || arr.some((x, i) => !cerca(x, e[i], 0.02))) err(`EMA ${n} no coincide con la recalculada`);
    });
    const r = TE.ind.rsi(cierres, 14).slice(n0);
    if (!ej.indic.rsi || ej.indic.rsi.some((x, i) => !cerca(x, r[i], 0.2) || (x != null && (x < 0 || x > 100)))) err('RSI no coincide o se sale de 0–100');
    if (!ej.indic.vol || ej.indic.vol.length !== N || ej.indic.vol.some(x => !(x > 0) || x !== Math.round(x))) err('volumen no válido');
  }
  // multi-temporalidad: cada vela del marco mayor agrega 4 del menor (apertura 1.ª, máx., mín., cierre 4.ª)
  if (ej.marcoMayor) {
    const M = ej.marcoMayor.candles, k = Math.floor(N / 4);
    for (let j = 0; j < k; j++) {
      const g = c.slice(N - 4 * (j + 1), N - 4 * j), h = M[M.length - 1 - j];
      const ok = h && h.o === g[0].o && h.c === g[3].c && h.h === Math.max(...g.map(v => v.h)) && h.l === Math.min(...g.map(v => v.l));
      if (!ok) { err(`marco mayor: la vela ${M.length - 1 - j} no es la agregación de 4 velas`); break; }
    }
  }
  // 4. validar()
  p.validar(ej).forEach(r => {
    if (!r.ok && (esc === 'funciona' || r.fase !== 'conf')) err(`regla ✗: ${r.regla}`);
  });
  // 5. líneas de la formación: ninguna vela las cruza antes de la ruptura; extremos = pivotes
  (ej.restricciones || []).forEach((r, k) => {
    for (let i = r.desde; i <= r.hasta; i++) {
      const y = enLinea(r, i);
      if (r.tipo === 'techo' && c[i].h > y + EPS) err(`línea ${k}: la vela ${i} la cruza por arriba`);
      if (r.tipo === 'piso' && c[i].l < y - EPS) err(`línea ${k}: la vela ${i} la cruza por abajo`);
    }
    [r.de, r.a].forEach(pt => {
      const v = c[pt[0]], ext = r.tipo === 'techo' ? v.h : v.l;
      if (Math.abs(ext - pt[1]) > EPS) err(`línea ${k}: no toca el pivote de la vela ${pt[0]}`);
    });
  });
  // 6. la ruptura es un CIERRE más allá de la línea
  if (ej.ruptura) {
    const r = ej.restricciones[ej.ruptura.linea], i = ej.ruptura.i;
    const y = enLinea(r, i), y0 = enLinea(r, i - 1);
    const ok = ej.ruptura.dir === 'arriba' ? (c[i].c > y && c[i - 1].c <= y0) : (c[i].c < y && c[i - 1].c >= y0);
    if (!ok) err('la ruptura no es un cierre más allá de la línea');
  }
  // 7. invalidación / objetivo
  const dInv = ej.precioInvalidacion < ej.precioObjetivo ? 'abajo' : 'arriba';
  const desde = ej.patron[1] + 1;
  const cierraInv = c.slice(desde).some(v => dInv === 'abajo' ? v.c < ej.precioInvalidacion - 0.005 : v.c > ej.precioInvalidacion + 0.005);
  if (esc === 'falla' && !cierraInv) err('en «falla» el precio no alcanza la invalidación');
  if (esc === 'funciona') {
    if (cierraInv) err('en «funciona» hay un cierre más allá de la invalidación');
    const llega = c.slice(ej.iConfirmacion).some(v => dInv === 'abajo' ? v.h >= ej.precioObjetivo - 0.005 : v.l <= ej.precioObjetivo + 0.005);
    if (!llega) err('en «funciona» el precio no llega al objetivo');
  }
  // 8. anotaciones: índices válidos, líneas que tocan pivotes, flecha coherente con el sesgo
  (ej.annotations || []).forEach(a => {
    const idxs = [];
    if (a.de) idxs.push(a.de[0]); if (a.a) idxs.push(a.a[0]);
    if (a.i != null) idxs.push(a.i); if (a.indices) idxs.push(...a.indices); if (a.puntos) idxs.push(...a.puntos.map(q => q[0]));
    if (a.desde != null) idxs.push(a.desde, a.hasta);
    idxs.forEach(i => { if (!(i >= 0 && i < N)) err(`anotación ${a.tipo}: índice ${i} fuera del gráfico`); });
    if (!(a.paso >= 1 && a.paso <= 4)) err(`anotación ${a.tipo}: paso no válido`);
    if (a.tipo === 'linea' && a.panel !== 'rsi') {   // las del panel RSI unen valores del RSI, no velas
      [a.de, a.a].forEach(pt => {
        const v = c[pt[0]];
        if (v && Math.abs(v.h - pt[1]) > EPS && Math.abs(v.l - pt[1]) > EPS) err(`línea «${a.etiqueta || ''}» no toca el pivote de la vela ${pt[0]}`);
      });
    }
    if (a.tipo === 'flecha' && esc === 'funciona') {
      const sube = a.a[1] > a.de[1];
      // manda la orientación del ejemplo concreto (los neutrales y los que alternan cambian con la semilla)
      const esperado = ej.sesgoEjemplo ? ej.sesgoEjemplo === 'alcista' : p.sesgo === 'alcista';
      if (p.sesgo !== 'neutral' && !p.alterna && ej.sesgoEjemplo && ej.sesgoEjemplo !== p.sesgo) err(`el ejemplo es ${ej.sesgoEjemplo} pero el patrón es ${p.sesgo}`);
      if (sube !== esperado) err('la flecha de objetivo no coincide con el sesgo');
    }
  });
  if ((ej.pasoDeVela || []).length !== N) err('pasoDeVela no cubre todas las velas');
  // 9. R:R: caja en el paso 3 con entrada = cierre de confirmación, stop = invalidación y objetivo
  const cajas = (ej.annotations || []).filter(a => a.tipo === 'rr');
  // velas en «funciona» y formaciones siempre tienen entrada; en contexto, cuando la lección la define
  if ((ej.tipoEjemplo === 'velas' && esc === 'funciona') || (ej.tipoEjemplo === 'formacion' && ej.ruptura)) {
    if (ej.precioEntrada == null) err('falta la entrada (cierre de confirmación)');
  }
  const debe = ej.precioEntrada != null;
  if (debe && cajas.length !== 1) err(`la caja R:R debería aparecer una vez (hay ${cajas.length})`);
  if (!debe && cajas.length) err('caja R:R sin entrada (no hubo confirmación)');
  cajas.forEach(a => {
    if (a.paso !== 3) err('la caja R:R no está en el paso 3');
    if (!(a.hasta >= a.i && a.hasta < N)) err('la caja R:R se sale del gráfico');
    if (Math.abs(a.entrada - c[a.i].c) > 0.006 || Math.abs(a.entrada - ej.precioEntrada) > 0.006) err('la entrada del R:R no es el cierre de confirmación');
    if (Math.abs(a.stop - ej.precioInvalidacion) > 0.006) err('el stop del R:R no es la invalidación');
    if (Math.abs(a.objetivo - ej.precioObjetivo) > 0.006) err('el objetivo del R:R no es el del ejemplo');
    if (!((a.objetivo - a.entrada) * (a.entrada - a.stop) > 0)) err('objetivo y stop no quedan a lados opuestos de la entrada');
  });
}

let totalFallos = 0, totalEjemplos = 0, avisos = [];
const lista = TE.ordenados().filter(p => !SOLO || p.id === SOLO);

// catálogo: orden único y recuento por sección. Las secciones 7–10 llegan por fases (prompt-nuevos-patrones.md).
const ESPERADO = { 1: 7, 2: 13, 3: 10, 4: 6, 5: 9, 6: 4, 7: 5, 8: 8, 9: 11, 10: 2 };
const PLANIFICADOS = ['three-line-strike-alcista', 'three-line-strike-bajista', 'bebe-abandonado-alcista', 'bebe-abandonado-bajista', 'dos-velas-negras-gap',
  'bump-and-run-fondo', 'bump-and-run-techo', 'taza-con-asa', 'fondo-redondeado', 'rectangulo-alcista', 'rectangulo-bajista', 'doble-piso-variantes', 'doble-techo-variantes',
  'estructura-mercado', 'bos-choch', 'filtro-media-200', 'pullback-media', 'ruptura-retesteo', 'falsa-ruptura', 'volumen-ruptura', 'divergencia-rsi', 'fibonacci-retroceso',
  'multi-temporalidad', 'confluencia', 'calculadora-posicion', 'simulador-expectativa'];
// Datos de Bulkowski: SOLO los de prompt-nuevos-patrones.md. [puesto, de, fallos|null] en formaciones.
const DATOS = {
  'martillo-invertido': { tipo: 'vela', pct: 65 }, 'tres-cuervos-negros': { tipo: 'vela', pct: 78, top: 3 }, 'estrella-tarde': { tipo: 'vela', pct: 72, top: 4 },
  'tasuki-gap-alcista': { tipo: 'vela', pct: 57, top: 5 }, 'three-line-strike-alcista': { tipo: 'vela', pct: 84, top: 1 }, 'three-line-strike-bajista': { tipo: 'vela', pct: 65, top: 2 },
  'bebe-abandonado-alcista': { tipo: 'vela', pct: 70, top: 8 }, 'dos-velas-negras-gap': { tipo: 'vela', pct: 68, top: 9 },
  'hch': { tipo: 'formacion', r: [[9, 36, 10]] }, 'hch-invertido': { tipo: 'formacion', r: [[13, 39, 10]] },
  'triple-piso': { tipo: 'formacion', r: [[12, 39, 16]] }, 'triple-techo': { tipo: 'formacion', r: [[24, 36, 23]] },
  'triangulo-ascendente': { tipo: 'formacion', r: [[16, 39, 27]] }, 'triangulo-descendente': { tipo: 'formacion', r: [[15, 36, 18]] },
  'triangulo-simetrico': { tipo: 'formacion', r: [[36, 39, null], [34, 36, null]] },
  'bump-and-run-fondo': { tipo: 'formacion', r: [[1, 39, 6]] }, 'bump-and-run-techo': { tipo: 'formacion', r: [[3, 36, 1]] },
  'taza-con-asa': { tipo: 'formacion', r: [[3, 39, 2]] }, 'fondo-redondeado': { tipo: 'formacion', r: [[7, 39, 1]] },
  'rectangulo-alcista': { tipo: 'formacion', r: [[4, 39, 23], [8, 39, 18]] }, 'rectangulo-bajista': { tipo: 'formacion', r: [[14, 36, 20]] },
  'doble-piso': { tipo: 'enlace' }, 'doble-techo': { tipo: 'enlace' },
  'doble-piso-variantes': { tipo: 'formacion', r: [[5, 39, null], [17, 39, null], [20, 39, null], [26, 39, null], [11, 39, 5]] },
  'doble-techo-variantes': { tipo: 'formacion', r: [[10, 36, null], [12, 36, null], [16, 36, null], [19, 36, null], [8, 36, 2]] }
};
const completo = true;   // los 49 base siempre están: un relacionado inexistente y no planificado es un error
if (!SOLO) {
  const errCat = [];
  const claves = new Set(), ids = new Set();
  TE.patterns.forEach(p => {
    const k = p.seccion + '.' + p.orden;
    if (claves.has(k)) errCat.push(`orden repetido ${k}`); claves.add(k);
    if (ids.has(p.id)) errCat.push(`id repetido ${p.id}`); ids.add(p.id);
    if (!['Reversión', 'Continuación', 'Ruptura', 'Nivel', 'Contexto', 'Herramienta'].includes(p.tipo)) errCat.push(`${p.id}: tipo no válido`);
    // datos: solo los autorizados y con los valores exactos
    const esp = DATOS[p.id];
    if (p.datos && !esp) errCat.push(`${p.id}: tiene datos que no están en prompt-nuevos-patrones.md`);
    if (esp && !p.datos) errCat.push(`${p.id}: le falta su dato`);
    if (p.datos && esp) {
      const d = p.datos;
      if (d.tipo !== esp.tipo) errCat.push(`${p.id}: tipo de dato distinto`);
      if (esp.tipo === 'vela' && (d.pct !== esp.pct || (d.top || null) !== (esp.top || null))) errCat.push(`${p.id}: % o puesto del top 10 no coinciden`);
      if (esp.tipo === 'formacion') {
        const r = (d.rankings || []).map(x => [x.puesto, x.de, x.fallos == null ? null : x.fallos]);
        if (JSON.stringify(r) !== JSON.stringify(esp.r)) errCat.push(`${p.id}: puestos no coinciden (${JSON.stringify(r)})`);
      }
      if (esp.tipo === 'enlace' && !PLANIFICADOS.includes(d.id) && !TE.porId(d.id)) errCat.push(`${p.id}: enlace a «${d.id}», que no existe`);
    }
    if (!['alcista', 'bajista', 'neutral'].includes(p.sesgo)) errCat.push(`${p.id}: sesgo no válido`);
    if (!['baja', 'media', 'alta'].includes(p.fuerza)) errCat.push(`${p.id}: fuerza no válida`);
    if (!['↑', '↓', '↔'].includes(p.direccion && p.direccion.flecha)) errCat.push(`${p.id}: flecha no válida`);
  });
  const secciones = [...new Set(TE.patterns.map(p => p.seccion))].sort((a, b) => a - b);
  secciones.forEach(s => {
    const n = TE.patterns.filter(p => p.seccion === s).length;
    if (n !== ESPERADO[s]) errCat.push(`sección ${s}: ${n} patrones (se esperaban ${ESPERADO[s]})`);
    if (!TE.secciones.some(x => x.n === s)) errCat.push(`sección ${s}: no está registrada en TE.secciones`);
  });
  [1, 2, 3, 4, 5, 6].forEach(s => { if (!secciones.includes(s)) errCat.push(`falta la sección base ${s}`); });
  const conDato = TE.patterns.filter(p => p.datos).length;
  if (errCat.length) { console.log('✗ Catálogo:\n    ' + errCat.join('\n    ')); totalFallos += errCat.length; }
  else console.log(`✓ Catálogo: ${TE.patterns.length} patrones en ${secciones.length} secciones (${secciones.join(', ')}), recuento correcto; ${conDato} con dato de Bulkowski, todos coinciden con el prompt`);
}
const t0 = Date.now();

lista.forEach(p => {
  const fallos = [];
  const err = (seed, esc) => msg => fallos.push(`[${esc} #${seed}] ${msg}`);
  CAMPOS.forEach(k => { if (p[k] == null || p[k] === '') fallos.push(`falta el campo «${k}»`); });
  if (!Array.isArray(p.pasos) || p.pasos.length !== 4) fallos.push('pasos debe tener 4 elementos');
  (p.relacionados || []).forEach(id => {
    if (TE.porId(id)) return;
    if (PLANIFICADOS.includes(id)) avisos.push(`${p.id}: relacionado «${id}» llega en otra fase`);
    else fallos.push(`relacionado «${id}» no existe`);
  });
  let intentos = 0;
  for (const esc of ['funciona', 'falla']) {
    for (let s = 1; s <= SEMILLAS; s++) {
      totalEjemplos++;
      let ej;
      try { ej = TE.ejemplo(p, s, { escenario: esc }); } catch (e) { fallos.push(`[${esc} #${s}] excepción: ${e.message}`); continue; }
      intentos += ej.intentos;
      revisarEjemplo(p, ej, esc, err(s, esc));
      if (s <= 5) {
        // determinismo, práctica y render
        const ej2 = TE.ejemplo(p, s, { escenario: esc });
        if (JSON.stringify(ej2.candles) !== JSON.stringify(ej.candles)) fallos.push(`[${esc} #${s}] la misma semilla no da el mismo gráfico`);
        const pr = TE.ejemplo(p, s, { escenario: esc, conResultado: false });
        if (pr.candles.length !== ej.corte) fallos.push(`[${esc} #${s}] práctica: no termina justo tras el patrón`);
        if (pr.patron[1] !== pr.candles.length - 1) fallos.push(`[${esc} #${s}] práctica: el patrón no queda en el borde derecho`);
        try {
          [1, 2, 3, 4].forEach(k => TE.chartSVG(ej, { paso: k, ancho: 390 }));
          TE.chartSVG(ej, { mini: true, sesgo: p.sesgo });
          // zoom: con una ventana de 15 velas se dibujan solo esas (± 1 en cada borde)
          const zsvg = TE.chartSVG(ej, { ancho: 390, ventana: [5, 20] });
          const nz = (zsvg.match(/class="te-vela[" ]/g) || []).length;
          if (nz < 14 || nz > 18 || !/data-zoom="1"/.test(zsvg)) fallos.push(`[${esc} #${s}] zoom: ${nz} velas dibujadas con una ventana de 15`);
          TE.chartSVG(pr, { ocultarDibujo: true });
        } catch (e) { fallos.push(`[${esc} #${s}] chartSVG lanzó: ${e.message}`); }
      }
    }
  }
  totalFallos += fallos.length;
  const media = (intentos / (2 * SEMILLAS)).toFixed(2);
  console.log(`${fallos.length ? '✗' : '✓'} ${String(p.seccion)}.${String(p.orden).padStart(2, '0')} ${p.id.padEnd(28)} fallos: ${fallos.length}  intentos medios: ${media}`);
  fallos.slice(0, 8).forEach(f => console.log('    ' + f));
  if (fallos.length > 8) console.log(`    … y ${fallos.length - 8} más`);
});

// app instalable: el service worker guarda todos los archivos de la web y el manifest es válido
if (!SOLO) {
  const errA = [];
  const sw = fs.readFileSync(path.join(RAIZ, 'sw.js'), 'utf8');
  const enSW = new Set([...sw.matchAll(/'\.\/([^']*)'/g)].map(m => m[1]));
  const necesarios = scripts.concat(['css/styles.css', 'index.html', 'manifest.webmanifest']);
  necesarios.forEach(f => { if (!enSW.has(f)) errA.push(`sw.js no guarda «${f}»`); });
  enSW.forEach(f => { if (f && !fs.existsSync(path.join(RAIZ, f))) errA.push(`sw.js lista «${f}», que no existe`); });
  let man = null;
  try { man = JSON.parse(fs.readFileSync(path.join(RAIZ, 'manifest.webmanifest'), 'utf8')); } catch (e) { errA.push('manifest.webmanifest no es JSON válido'); }
  if (man) {
    ['name', 'short_name', 'start_url', 'display', 'icons'].forEach(k => { if (!man[k]) errA.push(`el manifest no tiene «${k}»`); });
    const tam = (man.icons || []).map(i => i.sizes);
    if (!tam.includes('192x192') || !tam.includes('512x512')) errA.push('faltan íconos de 192 o 512 px en el manifest');
    if (!(man.icons || []).some(i => /maskable/.test(i.purpose || ''))) errA.push('falta un ícono maskable');
    (man.icons || []).forEach(i => { if (!fs.existsSync(path.join(RAIZ, i.src))) errA.push(`ícono «${i.src}» no existe`); });
    if (/^\//.test(man.start_url || '') || /^\//.test(man.scope || '')) errA.push('el manifest usa rutas absolutas');
  }
  if (errA.length) { console.log('✗ App instalable:\n    ' + errA.join('\n    ')); totalFallos += errA.length; }
  else console.log(`✓ App instalable: manifest válido y el service worker guarda los ${enSW.size} archivos de la web`);
}

// práctica: opciones (4 distintas, incluye la correcta) y reto diario determinista
if (!SOLO && TE.practica && TE.practica._opcionesPara) {
  const errP = [];
  TE.ordenados().forEach(p => {
    for (let s = 1; s <= 20; s++) {
      const ops = TE.practica._opcionesPara(p, TE.gen.crearRng(s).next);
      if (ops.length !== 4 || new Set(ops).size !== 4 || !ops.includes(p.id)) { errP.push(`${p.id}: opciones no válidas (${ops.join(', ')})`); break; }
    }
  });
  const r1 = JSON.stringify(TE.practica._preguntasReto(20261127)), r2 = JSON.stringify(TE.practica._preguntasReto(20261127));
  const r3 = JSON.stringify(TE.practica._preguntasReto(20261128));
  const reto = TE.practica._preguntasReto(20261127);
  if (r1 !== r2) errP.push('el reto diario no es igual todo el día');
  if (r1 === r3) errP.push('el reto diario no cambia de un día a otro');
  if (reto.length !== 5 || new Set(reto.map(x => x.id)).size !== 5) errP.push('el reto diario no tiene 5 patrones distintos');
  if (errP.length) { console.log('✗ Práctica:\n    ' + errP.slice(0, 6).join('\n    ')); totalFallos += errP.length; }
  else console.log('✓ Práctica: 4 opciones distintas para cada patrón; reto diario de 5 patrones, igual todo el día y distinto cada día');
}

console.log(`\nPatrones: ${lista.length}${SOLO ? '' : ' / 75'} · ejemplos revisados: ${totalEjemplos} · fallos: ${totalFallos} · ${((Date.now() - t0) / 1000).toFixed(1)} s`);
if (avisos.length) console.log(`Avisos (${avisos.length}): ${[...new Set(avisos)].slice(0, 6).join(' · ')}${avisos.length > 6 ? ' …' : ''}`);
process.exit(totalFallos ? 1 : 0);
