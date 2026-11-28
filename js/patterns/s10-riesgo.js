/* Sección 10 — Gestión de riesgo: dos herramientas (no son patrones: no tienen gráfico de velas).
   Los cálculos son funciones puras en TE.riesgo (las prueba tests/validar.js).
   Cada herramienta trae su vista: app.js llama a p.montar(contenedor) en #/herramienta/<id>. */
(function (TE) {
  'use strict';

  TE.registrarSeccion({ n: 10, titulo: 'Gestión de riesgo', practica: false });

  // ---------- números ----------
  // Acepta «1,5» y «1.5». Con miles: true, «10.000» y «10.000,50» se leen como miles (solo para el capital:
  // en un precio, «1.234» puede ser un precio de forex).
  function leerNumero(s, miles) {
    var t = String(s == null ? '' : s).trim().replace(/\s/g, '');
    if (t === '') return null;
    if (t.indexOf(',') >= 0) t = t.replace(/\./g, '').replace(',', '.');
    else if (miles && /^\d{1,3}(\.\d{3})+$/.test(t)) t = t.replace(/\./g, '');
    return /^[-+]?(\d+\.?\d*|\.\d+)$/.test(t) ? parseFloat(t) : NaN;
  }
  function fmt(x, dec) {
    if (x == null || !isFinite(x)) return '—';
    var d = dec == null ? (Math.abs(x) >= 100 ? 2 : Math.abs(x) >= 1 ? 2 : 6) : dec;
    var s = Math.abs(x).toFixed(d);
    if (dec == null) s = s.replace(/(\.\d*?)0+$/, '$1').replace(/\.$/, '');
    var partes = s.split('.'), ent = partes[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return (x < 0 ? '−' : '') + ent + (partes[1] ? ',' + partes[1] : '');
  }

  // ---------- 74. Calculadora de tamaño de posición ----------
  // cantidad = (capital × riesgo %) / |entrada − stop|
  function posicion(d) {
    var capital = d.capital, riesgoPct = d.riesgoPct, e = d.entrada, s = d.stop, o = d.objetivo == null ? null : d.objetivo;
    var err = null;
    if (!(capital > 0)) err = 'Escribe un capital mayor que 0.';
    else if (!(riesgoPct > 0 && riesgoPct <= 100)) err = 'El riesgo por operación debe estar entre 0 y 100 %.';
    else if (!(e > 0)) err = 'Escribe el precio de entrada (mayor que 0).';
    else if (!(s > 0)) err = 'Escribe el precio del stop (mayor que 0).';
    else if (e === s) err = 'El stop no puede estar en el mismo precio que la entrada.';
    else if (o != null && (!(o > 0) || (o - e) * (e - s) <= 0)) err = 'El objetivo debe quedar al otro lado de la entrada: por encima si el stop está debajo (compra) y al revés (venta).';
    if (err) return { ok: false, error: err };
    var dist = Math.abs(e - s), riesgo = capital * riesgoPct / 100, cantidad = riesgo / dist, valor = cantidad * e;
    var r = {
      ok: true, lado: e > s ? 'compra' : 'venta', distancia: dist, distanciaPct: dist / e * 100,
      riesgo: riesgo, cantidad: cantidad, valor: valor, perdidaMax: cantidad * dist, apalancamiento: valor / capital,
      enteras: Math.floor(cantidad + 1e-9)
    };
    r.perdidaEnteras = r.enteras * dist;
    if (o != null) { r.rr = Math.abs(o - e) / dist; r.ganancia = cantidad * Math.abs(o - e); }
    return r;
  }

  // ---------- 75. Simulador de expectativa (Monte Carlo) ----------
  function percentil(ordenado, q) {
    var i = (ordenado.length - 1) * q, a = Math.floor(i), b = Math.ceil(i);
    return ordenado[a] + (ordenado[b] - ordenado[a]) * (i - a);
  }
  var LIM = { operaciones: 1000, simulaciones: 1000 };
  function expectativa(aciertoPct, rr) { var p = aciertoPct / 100; return p * rr - (1 - p) * 1; }
  // Cada operación arriesga riesgoPct del capital ACTUAL: gana riesgo × R:R o pierde el riesgo.
  function simular(d) {
    var err = null;
    if (!(d.acierto >= 0 && d.acierto <= 100)) err = 'El % de acierto debe estar entre 0 y 100.';
    else if (!(d.rr > 0)) err = 'El R:R promedio debe ser mayor que 0.';
    else if (!(d.riesgoPct > 0 && d.riesgoPct < 100)) err = 'El riesgo por operación debe estar entre 0 y 100 % (sin incluir 100).';
    else if (!(d.operaciones >= 1 && d.operaciones <= LIM.operaciones && d.operaciones % 1 === 0)) err = 'El n.º de operaciones debe ser un entero entre 1 y ' + LIM.operaciones + '.';
    else if (!(d.simulaciones >= 1 && d.simulaciones <= LIM.simulaciones && d.simulaciones % 1 === 0)) err = 'El n.º de simulaciones debe ser un entero entre 1 y ' + LIM.simulaciones + '.';
    if (err) return { ok: false, error: err };
    var p = d.acierto / 100, R = d.rr, r = d.riesgoPct / 100, n = d.operaciones, m = d.simulaciones;
    var rng = TE.gen.crearRng((d.semilla >>> 0) || 1);
    var curvas = [], finales = [], dds = [], rachas = [];
    for (var k = 0; k < m; k++) {
      var c = 100, pico = 100, dd = 0, racha = 0, rachaMax = 0, curva = [100];
      for (var t = 0; t < n; t++) {
        if (rng.next() < p) { c *= 1 + r * R; racha = 0; }
        else { c *= 1 - r; racha++; if (racha > rachaMax) rachaMax = racha; }
        if (c > pico) pico = c;
        if (1 - c / pico > dd) dd = 1 - c / pico;
        curva.push(c);
      }
      curvas.push(curva); finales.push(c); dds.push(dd * 100); rachas.push(rachaMax);
    }
    var p5 = [], p50 = [], p95 = [], col = new Array(m);
    for (var j = 0; j <= n; j++) {
      for (k = 0; k < m; k++) col[k] = curvas[k][j];
      col.sort(function (a, b) { return a - b; });
      p5.push(percentil(col, 0.05)); p50.push(percentil(col, 0.5)); p95.push(percentil(col, 0.95));
    }
    var ord = function (a) { return a.slice().sort(function (x, y) { return x - y; }); };
    var fO = ord(finales), dO = ord(dds), rO = ord(rachas);
    return {
      ok: true, n: n, m: m, semilla: (d.semilla >>> 0) || 1,
      expectativa: expectativa(d.acierto, R), curvas: curvas, p5: p5, p50: p50, p95: p95,
      finalMediana: percentil(fO, 0.5), finalPeor5: percentil(fO, 0.05), finalMejor5: percentil(fO, 0.95),
      ddTipico: percentil(dO, 0.5), ddPeor5: percentil(dO, 0.95),
      rachaTipica: percentil(rO, 0.5), rachaPeor5: percentil(rO, 0.95),
      pctGanan: finales.filter(function (x) { return x > 100; }).length / m * 100
    };
  }

  TE.riesgo = { posicion: posicion, simular: simular, expectativa: expectativa, leerNumero: leerNumero, fmt: fmt, percentil: percentil, LIM: LIM };

  // ---------- vistas (solo en el navegador) ----------
  function esc(s) { return TE.ui ? TE.ui.esc(s) : String(s); }
  function campo(id, etiqueta, valor, ayuda, ph) {
    return '<label class="h-campo" for="' + id + '"><span class="h-etq">' + esc(etiqueta) + '</span>' +
      '<input id="' + id + '" type="text" inputmode="decimal" autocomplete="off" spellcheck="false" value="' + esc(valor) + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : '') + '>' +
      (ayuda ? '<span class="h-ayuda">' + esc(ayuda) + '</span>' : '') + '</label>';
  }
  function dato(etq, valor, nota, clase) {
    return '<div class="h-dato' + (clase ? ' ' + clase : '') + '"><span class="h-etq">' + esc(etq) + '</span><b>' + valor + '</b>' + (nota ? '<span class="h-nota">' + nota + '</span>' : '') + '</div>';
  }
  function prefs(clave, def) { var v = TE.storage ? TE.storage.pref(clave, null) : null; return Object.assign({}, def, v || {}); }
  function guardar(clave, v) { if (TE.storage) TE.storage.setPref(clave, v); }

  // dibujo de entrada / stop / objetivo (como la caja R:R de los gráficos)
  function barraRR(d, r) {
    var W = 120, H = 170, precios = [d.entrada, d.stop].concat(d.objetivo != null ? [d.objetivo] : []);
    var lo = Math.min.apply(null, precios), hi = Math.max.apply(null, precios), pad = (hi - lo) * 0.12 || 1;
    var y = function (v) { return 8 + (hi + pad - v) / (hi - lo + 2 * pad) * (H - 16); };
    var caja = function (a, b, color) { var y0 = Math.min(y(a), y(b)); return '<rect x="8" y="' + y0.toFixed(1) + '" width="44" height="' + Math.max(1, Math.abs(y(a) - y(b))).toFixed(1) + '" fill="' + color + '" fill-opacity="0.28" stroke="' + color + '" stroke-opacity="0.7"/>'; };
    var linea = function (v, color, txt) {
      return '<line x1="4" x2="56" y1="' + y(v).toFixed(1) + '" y2="' + y(v).toFixed(1) + '" stroke="' + color + '" stroke-width="2"/>' +
        '<text x="62" y="' + (y(v) + 4).toFixed(1) + '" fill="' + color + '" font-size="12" font-weight="600">' + txt + '</text>';
    };
    return '<svg class="h-barra" viewBox="0 0 ' + W + ' ' + H + '" width="' + W + '" height="' + H + '" role="img" aria-label="Entrada, stop y objetivo">' +
      caja(d.entrada, d.stop, '#F87171') + (d.objetivo != null ? caja(d.entrada, d.objetivo, '#4ADE80') : '') +
      linea(d.stop, '#F87171', 'Stop') + (d.objetivo != null ? linea(d.objetivo, '#4ADE80', 'Objetivo') : '') + linea(d.entrada, '#E2E8F0', 'Entrada') + '</svg>';
  }

  function montarCalculadora(el) {
    var DEF = { capital: '1.000', riesgo: '1', entrada: '100', stop: '95', objetivo: '110' };
    var v = prefs('herr:calculadora', DEF);
    el.innerHTML =
      '<section class="tarjeta herramienta" aria-label="Calculadora">' +
      '<div class="h-form">' +
      campo('hc-capital', 'Capital', v.capital, 'Lo que tienes en la cuenta.') +
      campo('hc-riesgo', 'Riesgo por operación (%)', v.riesgo, 'Lo habitual: 0,5–2 %.') +
      campo('hc-entrada', 'Precio de entrada', v.entrada) +
      campo('hc-stop', 'Stop (invalidación)', v.stop) +
      campo('hc-objetivo', 'Objetivo (opcional)', v.objetivo, 'Para calcular el R:R.', 'Sin objetivo') +
      '<button class="boton" id="hc-reset" type="button">Valores de ejemplo</button>' +
      '</div><div class="h-res" id="hc-res" aria-live="polite"></div></section>';
    var ids = ['capital', 'riesgo', 'entrada', 'stop', 'objetivo'];
    function calcular() {
      var raw = {}; ids.forEach(function (k) { raw[k] = document.getElementById('hc-' + k).value; });
      guardar('herr:calculadora', raw);
      var d = {
        capital: TE.riesgo.leerNumero(raw.capital, true), riesgoPct: TE.riesgo.leerNumero(raw.riesgo),
        entrada: TE.riesgo.leerNumero(raw.entrada), stop: TE.riesgo.leerNumero(raw.stop), objetivo: TE.riesgo.leerNumero(raw.objetivo)
      };
      var r = posicion(d), $r = document.getElementById('hc-res');
      if (!r.ok) { $r.innerHTML = '<p class="h-error" role="alert">' + esc(r.error) + '</p>'; return; }
      var f = fmt;
      $r.innerHTML =
        '<div class="h-resumen">' + barraRR(d, r) + '<div class="h-datos">' +
        dato('Cantidad', f(r.cantidad), r.lado === 'compra' ? 'Compra (stop por debajo)' : 'Venta (stop por encima)', 'grande') +
        dato('Valor de la posición', f(r.valor), f(r.apalancamiento * 100, 0) + ' % de tu capital') +
        dato('Pérdida máxima', f(r.perdidaMax), 'si toca el stop (' + f(d.riesgoPct) + ' % del capital)', 'neg') +
        (r.rr != null ? dato('R:R', '1 : ' + f(r.rr, 2), 'ganancia potencial ' + f(r.ganancia), r.rr >= 2 ? 'pos' : '') : '') +
        '</div></div>' +
        (r.apalancamiento > 1 ? '<p class="h-aviso">La posición vale ' + f(r.apalancamiento, 1) + ' veces tu capital: sin apalancamiento no podrías abrirla. Baja el % de riesgo o descarta la operación.</p>' : '') +
        (r.enteras >= 1 && Math.abs(r.enteras - r.cantidad) > 1e-9 ? '<p class="h-nota-p">Si solo puedes operar unidades enteras: <b>' + f(r.enteras, 0) + '</b> (pérdida máxima ' + f(r.perdidaEnteras) + '). Redondea siempre hacia abajo.</p>' : '') +
        (r.cantidad < 1 ? '<p class="h-nota-p">La cantidad es menor que 1: solo se puede si tu bróker permite fracciones (p. ej. cripto); si no, el stop está demasiado lejos para tu riesgo.</p>' : '') +
        (r.rr != null && r.rr < 1 ? '<p class="h-aviso">Con un R:R menor que 1 necesitas acertar más de la mitad de las veces para no perder.</p>' : '') +
        '<div class="h-formula"><p class="h-etq">Fórmula</p>' +
        '<p><b>Cantidad</b> = (capital × riesgo %) / |entrada − stop|</p>' +
        '<p>= (' + f(d.capital) + ' × ' + f(d.riesgoPct) + ' %) / |' + f(d.entrada) + ' − ' + f(d.stop) + '| = ' + f(r.riesgo) + ' / ' + f(r.distancia) + ' = <b>' + f(r.cantidad) + '</b></p>' +
        (r.rr != null ? '<p><b>R:R</b> = |objetivo − entrada| / |entrada − stop| = ' + f(Math.abs(d.objetivo - d.entrada)) + ' / ' + f(r.distancia) + ' = <b>' + f(r.rr, 2) + '</b></p>' : '') +
        '</div>';
    }
    ids.forEach(function (k) { document.getElementById('hc-' + k).addEventListener('input', calcular); });
    document.getElementById('hc-reset').onclick = function () { ids.forEach(function (k) { document.getElementById('hc-' + k).value = DEF[k]; }); calcular(); };
    calcular();
  }

  // gráfico de curvas de capital (SVG propio)
  function curvasSVG(res, W) {
    var H = W < 520 ? 240 : 300, X0 = 6, X1 = W - 50, Y0 = 10, Y1 = H - 24, n = res.n;
    var lo = Math.min(100, Math.min.apply(null, res.p5)), hi = Math.max(100, Math.max.apply(null, res.p95));
    var pad = (hi - lo) * 0.06 || 5; lo = Math.max(0, lo - pad); hi += pad;
    var x = function (t) { return X0 + t / n * (X1 - X0); }, y = function (v) { return Y1 - (v - lo) / (hi - lo) * (Y1 - Y0); };
    var paso = Math.max(1, Math.ceil(n / 300));   // como mucho 300 puntos por curva
    var ruta = function (arr) {
      var s = '';
      for (var t = 0; t <= n; t += paso) s += (s ? ' L' : 'M') + x(t).toFixed(1) + ' ' + y(arr[t]).toFixed(1);
      if ((n % paso) !== 0) s += ' L' + x(n).toFixed(1) + ' ' + y(arr[n]).toFixed(1);
      return s;
    };
    var marcas = [], k, ticks = 4;
    for (k = 0; k <= ticks; k++) {
      var v = lo + (hi - lo) * k / ticks;
      marcas.push('<line x1="' + X0 + '" x2="' + X1 + '" y1="' + y(v).toFixed(1) + '" y2="' + y(v).toFixed(1) + '" stroke="#1E2A38"/>' +
        '<text x="' + (X1 + 6) + '" y="' + (y(v) + 4).toFixed(1) + '" fill="#8494A8" font-size="11">' + fmt(v, 0) + ' %</text>');
    }
    [0, Math.round(n / 2), n].forEach(function (t) {
      marcas.push('<text x="' + x(t).toFixed(1) + '" y="' + (H - 6) + '" fill="#8494A8" font-size="11" text-anchor="' + (t === 0 ? 'start' : t === n ? 'end' : 'middle') + '">' + t + '</text>');
    });
    var finas = res.curvas.slice(0, 200).map(function (c) { return '<path d="' + ruta(c) + '"/>'; }).join('');
    return '<svg class="h-curvas" viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Curvas de capital de las simulaciones">' +
      '<defs><clipPath id="h-clip"><rect x="' + X0 + '" y="' + Y0 + '" width="' + (X1 - X0) + '" height="' + (Y1 - Y0) + '"/></clipPath></defs>' +
      marcas.join('') +
      '<line x1="' + X0 + '" x2="' + X1 + '" y1="' + y(100).toFixed(1) + '" y2="' + y(100).toFixed(1) + '" stroke="#94A3B8" stroke-dasharray="4 4"/>' +
      '<g clip-path="url(#h-clip)"><g fill="none" stroke="#60A5FA" stroke-opacity="' + (res.m > 100 ? 0.1 : 0.2) + '" stroke-width="1">' + finas + '</g>' +
      '<path d="' + ruta(res.p95) + '" fill="none" stroke="#C4B5FD" stroke-width="1.6" stroke-dasharray="5 4"/>' +
      '<path d="' + ruta(res.p5) + '" fill="none" stroke="#F87171" stroke-width="2" stroke-dasharray="5 4"/>' +
      '<path d="' + ruta(res.p50) + '" fill="none" stroke="#4ADE80" stroke-width="2.6"/></g></svg>';
  }

  function montarSimulador(el) {
    var DEF = { acierto: '40', rr: '2,5', riesgo: '1', operaciones: '100', simulaciones: '200' };
    var v = prefs('herr:simulador', DEF), semilla = TE.storage ? TE.storage.pref('herr:simulador:semilla', 1) : 1;
    el.innerHTML =
      '<section class="tarjeta herramienta" aria-label="Simulador">' +
      '<div class="h-form">' +
      campo('hs-acierto', '% de acierto', v.acierto) +
      campo('hs-rr', 'R:R promedio', v.rr, 'Lo que ganas, en R, cuando aciertas.') +
      campo('hs-riesgo', 'Riesgo por operación (%)', v.riesgo) +
      campo('hs-operaciones', 'N.º de operaciones', v.operaciones, 'Máximo ' + LIM.operaciones + '.') +
      campo('hs-simulaciones', 'N.º de simulaciones', v.simulaciones, 'Máximo ' + LIM.simulaciones + '.') +
      '<div class="h-botones"><button class="boton primario" id="hs-otra" type="button">Otra simulación</button>' +
      '<button class="boton" id="hs-reset" type="button">Valores de ejemplo</button></div>' +
      '</div><div class="h-res" id="hs-res" aria-live="polite"></div></section>';
    var ids = ['acierto', 'rr', 'riesgo', 'operaciones', 'simulaciones'], timer = null;
    function calcular() {
      var raw = {}; ids.forEach(function (k) { raw[k] = document.getElementById('hs-' + k).value; });
      guardar('herr:simulador', raw);
      var L = TE.riesgo.leerNumero;
      var d = { acierto: L(raw.acierto), rr: L(raw.rr), riesgoPct: L(raw.riesgo), operaciones: L(raw.operaciones), simulaciones: L(raw.simulaciones), semilla: semilla };
      var r = simular(d), $r = document.getElementById('hs-res');
      if (!r.ok) { $r.innerHTML = '<p class="h-error" role="alert">' + esc(r.error) + '</p>'; return; }
      var f = fmt, p = d.acierto / 100, E = r.expectativa, signo = E > 1e-12 ? '+' : E < -1e-12 ? '−' : '';
      var W = Math.max(300, Math.min(1000, Math.round(($r.clientWidth || 360))));
      $r.innerHTML =
        '<div class="h-expectativa ' + (E > 1e-12 ? 'pos' : E < -1e-12 ? 'neg' : '') + '">' +
        '<p class="h-etq">Expectativa por operación</p><p class="h-grande">' + signo + f(Math.abs(E), 2) + ' R</p>' +
        '<p class="h-formula-l">= acierto × R:R − fallo × 1 = ' + f(p, 2) + ' × ' + f(d.rr) + ' − ' + f(1 - p, 2) + ' × 1</p>' +
        '<p class="h-nota-p">' + (E > 1e-12 ? 'Positiva: a largo plazo el sistema gana, aunque pierda muchas operaciones.' : E < -1e-12 ? 'Negativa: ninguna gestión del dinero la arregla; hay que mejorar el acierto o el R:R.' : 'Cero: a largo plazo ni gana ni pierde (antes de comisiones).') + '</p></div>' +
        curvasSVG(r, W) +
        '<p class="h-leyenda"><span class="l-med">Mediana</span><span class="l-p5">Peor 5 %</span><span class="l-p95">Mejor 5 %</span><span class="l-sim">Cada simulación</span><span class="l-base">Capital inicial (100 %)</span></p>' +
        '<div class="h-datos">' +
        dato('Capital final típico (mediana)', f(r.finalMediana, 1) + ' %', 'de 100 % al empezar', r.finalMediana >= 100 ? 'pos' : 'neg') +
        dato('Peor 5 %', f(r.finalPeor5, 1) + ' %', '1 de cada 20 simulaciones acaba peor', r.finalPeor5 >= 100 ? 'pos' : 'neg') +
        dato('Drawdown máximo típico', '−' + f(r.ddTipico, 1) + ' %', 'caída típica desde un máximo; en el peor 5 %: −' + f(r.ddPeor5, 1) + ' %', 'neg') +
        dato('Racha perdedora típica', f(r.rachaTipica, 0) + ' seguidas', 'la más larga de cada simulación; en el peor 5 %: ' + f(r.rachaPeor5, 0)) +
        dato('Simulaciones con ganancia', f(r.pctGanan, 0) + ' %', 'de ' + r.m + ', con ' + r.n + ' operaciones cada una') +
        '</div>' +
        '<p class="h-nota-p">Semilla ' + r.semilla + ': los mismos datos dan siempre las mismas curvas. Cada operación arriesga el ' + f(d.riesgoPct) + ' % del capital del momento (interés compuesto); no incluye comisiones ni deslizamiento.</p>';
    }
    function programar() { clearTimeout(timer); timer = setTimeout(calcular, 180); }
    ids.forEach(function (k) { document.getElementById('hs-' + k).addEventListener('input', programar); });
    document.getElementById('hs-otra').onclick = function () { semilla = semilla % 999999 + 1; if (TE.storage) TE.storage.setPref('herr:simulador:semilla', semilla); calcular(); };
    document.getElementById('hs-reset').onclick = function () { ids.forEach(function (k) { document.getElementById('hs-' + k).value = DEF[k]; }); calcular(); };
    calcular();
  }

  // miniaturas para la Biblioteca y la Ruta (en lugar del gráfico de velas)
  var MINI_CALC = '<svg viewBox="0 0 120 72" class="te-mini" aria-hidden="true"><rect width="120" height="72" rx="8" fill="#111821"/>' +
    '<rect x="40" y="10" width="40" height="52" rx="6" fill="none" stroke="#60A5FA" stroke-width="2"/><rect x="46" y="16" width="28" height="10" rx="2" fill="#4ADE80" fill-opacity="0.5"/>' +
    '<g fill="#94A3B8"><circle cx="50" cy="35" r="2.6"/><circle cx="60" cy="35" r="2.6"/><circle cx="70" cy="35" r="2.6"/><circle cx="50" cy="44" r="2.6"/><circle cx="60" cy="44" r="2.6"/><circle cx="70" cy="44" r="2.6"/><circle cx="50" cy="53" r="2.6"/><circle cx="60" cy="53" r="2.6"/></g><circle cx="70" cy="53" r="2.6" fill="#F87171"/></svg>';
  var MINI_SIM = '<svg viewBox="0 0 120 72" class="te-mini" aria-hidden="true"><rect width="120" height="72" rx="8" fill="#111821"/>' +
    '<g fill="none" stroke="#60A5FA" stroke-opacity="0.35" stroke-width="1.2"><path d="M8 46 L28 40 L44 44 L62 30 L80 34 L96 20 L112 14"/><path d="M8 46 L26 50 L42 42 L60 48 L78 40 L94 44 L112 36"/><path d="M8 46 L30 36 L48 38 L64 22 L82 26 L98 12 L112 8"/></g>' +
    '<path d="M8 46 L28 44 L46 40 L64 36 L82 32 L98 28 L112 24" fill="none" stroke="#4ADE80" stroke-width="2.4"/>' +
    '<path d="M8 46 L30 52 L50 54 L70 56 L90 54 L112 56" fill="none" stroke="#F87171" stroke-width="1.8" stroke-dasharray="4 3"/></svg>';

  TE.registrar({
    id: 'calculadora-posicion', seccion: 10, orden: 1,
    nombre: 'Calculadora de tamaño de posición', nombreEn: 'Position Size Calculator',
    tipo: 'Herramienta', sesgo: 'neutral', velas: null, miniatura: MINI_CALC, montar: montarCalculadora,
    resumen: 'Cuánto comprar para que, si salta el stop, pierdas solo el % de capital que decidiste.',
    queEs: 'El tamaño de la posición no se elige «a ojo»: sale del riesgo. Primero decides cuánto estás dispuesto a perder si la operación sale mal (un % fijo del capital, por ejemplo el 1 %) y dónde va el stop según el patrón. La distancia entre la entrada y el stop dice cuánto pierdes por unidad; dividiendo el riesgo entre esa distancia obtienes la cantidad. Así, un stop lejano implica una posición pequeña y uno cercano, una más grande, pero la pérdida máxima es siempre la misma.',
    reglas: [
      'Decide el riesgo por operación como % del capital (lo habitual: 0,5–2 %) y no lo cambies por intuición',
      'El stop lo pone el patrón (su invalidación), no el dinero que quieres ganar',
      'Cantidad = (capital × riesgo %) / |entrada − stop|',
      'Si la posición supera tu capital, baja el riesgo o descarta la operación',
      'Con objetivo, mira el R:R antes de entrar: idealmente 1 : 2 o más'
    ],
    errores: [
      'Elegir la cantidad primero y poner el stop donde «quepa»',
      'Subir el riesgo tras varias pérdidas para recuperar',
      'Olvidar comisiones y deslizamiento: la pérdida real puede ser algo mayor',
      'Redondear la cantidad hacia arriba'
    ],
    relacionados: ['simulador-expectativa', 'confluencia']
  });

  TE.registrar({
    id: 'simulador-expectativa', seccion: 10, orden: 2,
    nombre: 'Simulador de expectativa', nombreEn: 'Expectancy Simulator',
    tipo: 'Herramienta', sesgo: 'neutral', velas: null, miniatura: MINI_SIM, montar: montarSimulador,
    resumen: 'Con tu % de acierto y tu R:R, simula cientos de secuencias de operaciones: mediana, peor 5 %, drawdown y rachas.',
    queEs: 'Un sistema no se juzga por una operación, sino por su expectativa: lo que gana de media por operación, medido en R (1 R = lo que arriesgas). Expectativa = acierto × R:R − fallo × 1. Con un 40 % de acierto y un R:R de 2,5, la expectativa es 0,4 × 2,5 − 0,6 × 1 = +0,4 R por operación: se gana a largo plazo aunque se pierdan 6 de cada 10. El simulador repite muchas secuencias al azar (Monte Carlo, con semilla para que sean reproducibles) y muestra lo que más asusta: las rachas perdedoras y las caídas (drawdown) que aparecen incluso con expectativa positiva.',
    reglas: [
      'Expectativa = acierto × R:R − fallo × 1 (en R por operación)',
      'Positiva: el sistema gana a largo plazo; negativa: ningún tamaño de posición la arregla',
      'Las rachas perdedoras largas son normales con un acierto bajo: el simulador muestra la típica',
      'Más riesgo por operación = curvas más dispersas y drawdowns más profundos, aunque la expectativa en R sea la misma'
    ],
    errores: [
      'Mirar solo el % de acierto: un 40 % con buen R:R gana más que un 60 % con mal R:R',
      'Abandonar un sistema con expectativa positiva tras una racha perdedora normal',
      'Usar datos de acierto y R:R de pocas operaciones: el resultado será engañoso',
      'Arriesgar mucho por operación: el drawdown puede ser insoportable'
    ],
    relacionados: ['calculadora-posicion', 'confluencia']
  });
})(globalThis.TE = globalThis.TE || {});
