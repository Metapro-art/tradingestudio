/* Sección 9 — Contexto y confluencia. Sin estadística propia: su valor es filtrar señales.
   Usan ejemploLargo (historial de ≥ 260 velas para las medias; se muestran las últimas 60–80). */
(function (TE) {
  'use strict';
  var G = TE.gen, R = TE.rules, r2 = G.r2;

  TE.registrarSeccion({ n: 9, titulo: 'Contexto y confluencia', practica: false });

  // ---------- utilidades ----------
  var C9 = TE.contexto = {};
  // pivotes con índices visibles -> absolutos
  C9.abs = function (ctx, arr) { return arr.map(function (q) { var o = { i: ctx.abs(q.i), p: r2(q.p) }; if (q.tipo) o.tipo = q.tipo; return o; }); };
  C9.historial = function (rng, ctx, pIni, pFin, hastaVis) { return G.zigzag(rng, 0, ctx.abs(hastaVis), pIni, pFin, ctx.R); };
  C9.generar = function (rng, ctx, piv, limites) { return G.porPivotes(rng, piv, { vol: ctx.R * 0.4, mecha: ctx.R * 0.35, limites: limites }); };
  // continúa una serie desde su último cierre con pivotes absolutos
  C9.continuar = function (rng, ctx, velas, piv, limites) {
    var base = velas.length;
    var rel = piv.map(function (q) { return { i: q.i - base, p: q.p, tipo: q.tipo }; });
    var lim = limites ? function (k) { return limites(k + base); } : null;
    return velas.concat(G.porPivotes(rng, rel, { c0: velas[base - 1].c, vol: ctx.R * 0.4, mecha: ctx.R * 0.35, limites: lim }));
  };
  // resultado según el escenario (orientación alcista): llega al objetivo o cierra bajo la invalidación
  C9.resultado = function (rng, ctx, velas, inv, obj) {
    var e = velas.length, fin = ctx.T - 1, R0 = ctx.R;
    if (ctx.esc === 'funciona') {
      return C9.continuar(rng, ctx, velas, [{ i: fin, p: obj + R0 * rng.rango(0.3, 0.6), tipo: 'max' }], function () { return { min: inv + 0.011 }; });
    }
    var k = Math.min(fin - 1, e + rng.entero(3, 6));
    return C9.continuar(rng, ctx, velas, [{ i: k, p: inv - R0 * rng.rango(1, 1.5), tipo: 'min' }, { i: fin, p: inv - R0 * rng.rango(0.3, 0.7), tipo: 'pasa' }],
      function () { return { max: obj - R0 * 0.5 }; });
  };
  // añade una vela explícita {o (se re-encadena), c, h, l}
  C9.vela = function (velas, c, h, l) { var o = velas[velas.length - 1].c; velas.push({ o: o, c: c, h: Math.max(h, o, c), l: Math.min(l, o, c) }); return velas; };
  C9.ema = function (velas, n) { return TE.ind.ema(velas.map(function (v) { return v.c; }), n); };
  C9.paridad = function (o) { return ((o && o.seed) || 0) % 2 === 1; };
  // validador para lecciones que alternan orientación: en los ejemplos reflejados se valida el espejo
  C9.validarAmbos = function (vAlc, textosEspejo) {
    return function (ej) { return ej.sesgoEjemplo === 'bajista' ? R.validarComo(ej, vAlc, textosEspejo) : vAlc(ej); };
  };
  function leccion(def, cfg, validar) {
    def.build = function (rng, opts) { return G.ejemploLargo(rng, opts, cfg); };
    def.validar = validar;
    return TE.registrar(def);
  }
  C9.leccion = leccion;
  var SIN_IND = { ema: [], vol: false };

  // ---------- 63. Estructura de mercado ----------
  var VAR_EST = ['alcista', 'bajista', 'lateral'];
  var NOM_EST = { alcista: 'estructura alcista (HH / HL)', bajista: 'estructura bajista (LH / LL)', lateral: 'lateral: sin secuencia' };
  var ESP_EST = { HH: 'LL', LL: 'HH', HL: 'LH', LH: 'HL' };
  var TIT_EST = { HH: 'HH: máximo más alto que el anterior', HL: 'HL: mínimo más alto que el anterior', LH: 'LH: máximo más bajo que el anterior', LL: 'LL: mínimo más bajo que el anterior' };
  function varianteEst(o) { return VAR_EST[((o && o.seed) || 0) % 3]; }
  function formaEstructura(rng, ctx) {
    var R0 = ctx.R, P = ctx.P, variante = varianteEst(ctx.opts), lateral = variante === 'lateral';
    var amp = R0 * rng.rango(3, 3.8), paso = lateral ? 0 : R0 * rng.rango(1.5, 2.1);
    var ruido = function () { return lateral ? R0 * rng.rango(-0.35, 0.35) : 0; };
    var piv = C9.historial(rng, ctx, lateral ? P + amp / 2 + R0 * rng.rango(-3, 3) : P - R0 * rng.rango(10, 14), P + R0 * 0.5, 0);
    var vis = [], i = 3;
    for (var k = 0; k < 7; k++) {
      var esMax = k % 2 === 1, j = Math.floor((k + 1) / 2);
      vis.push({ i: i, p: esMax ? P + amp + (j - 1) * paso + ruido() : P + j * paso + ruido(), tipo: esMax ? 'max' : 'min' });
      i += rng.entero(6, 8);
    }
    var ult = vis[6], iC = ult.i + 2;
    var velas = C9.generar(rng, ctx, piv.concat(C9.abs(ctx, vis.concat([{ i: iC, p: ult.p + R0 * rng.rango(1.1, 1.5), tipo: 'pasa' }]))));
    var minimos = vis.filter(function (q) { return q.tipo === 'min'; }).map(function (q) { return r2(q.p); });
    var maximos = vis.filter(function (q) { return q.tipo === 'max'; }).map(function (q) { return r2(q.p); });
    var inv = lateral ? Math.min.apply(null, minimos) : r2(ult.p);
    var obj = lateral ? Math.min.apply(null, maximos) - R0 * 0.2 : Math.max.apply(null, maximos) + R0 * rng.rango(1.2, 1.8);
    velas = C9.resultado(rng, ctx, velas, inv, obj);
    return {
      velas: velas, iInicio: 3, patronFin: ult.i, iConfirmacion: iC, invalidacion: inv, objetivo: obj,
      claves: { variante: variante, pivotes: vis.map(function (q) { return { i: q.i, tipo: q.tipo }; }) }, variante: NOM_EST[variante]
    };
  }
  function dibujoEstructura(ej, velas, f) {
    var piv = f.claves.pivotes, out = [], prevMax = null, prevMin = null;
    var precio = function (q) { return q.tipo === 'max' ? velas[q.i].h : velas[q.i].l; };
    piv.forEach(function (q, k) {
      var p = precio(q), t = null;
      if (k > 0) out.push({ tipo: 'linea', de: [piv[k - 1].i, precio(piv[k - 1])], a: [q.i, p], color: 'estructura', paso: 2 });
      if (q.tipo === 'max') { if (prevMax != null) t = p > prevMax ? 'HH' : 'LH'; prevMax = p; }
      else { if (prevMin != null) t = p > prevMin ? 'HL' : 'LL'; prevMin = p; }
      if (t) out.push({ tipo: 'punto', i: q.i, precio: p, texto: t, textoEspejo: ESP_EST[t], titulo: TIT_EST[t], tituloEspejo: TIT_EST[ESP_EST[t]], paso: 2 });
    });
    return out;
  }
  function vEstructura(ej) {
    var c = ej.candles, k = ej.claves, piv = k.pivotes, iC = ej.iConfirmacion, ult = piv[piv.length - 1];
    var altos = piv.filter(function (q) { return q.tipo === 'max'; }).map(function (q) { return c[q.i].h; });
    var bajos = piv.filter(function (q) { return q.tipo === 'min'; }).map(function (q) { return c[q.i].l; });
    var crece = function (a) { return a.every(function (x, j) { return j === 0 || x > a[j - 1]; }); };
    var decrece = function (a) { return a.every(function (x, j) { return j === 0 || x < a[j - 1]; }); };
    var reglas;
    if (k.variante === 'lateral') {
      var alto = Math.min.apply(null, altos) - Math.max.apply(null, bajos);
      reglas = [
        R.regla('Máximos a un nivel parecido', Math.max.apply(null, altos) - Math.min.apply(null, altos) < alto * 0.35),
        R.regla('Mínimos a un nivel parecido', Math.max.apply(null, bajos) - Math.min.apply(null, bajos) < alto * 0.35),
        R.regla('Sin secuencia: ni HH/HL ni LH/LL seguidos', !crece(altos) && !decrece(altos) && !crece(bajos) && !decrece(bajos))
      ];
    } else {
      reglas = [R.regla('Máximos crecientes (HH)', crece(altos)), R.regla('Mínimos crecientes (HL)', crece(bajos))];
    }
    reglas.push(R.regla('Entrada: rebote confirmado tras el último mínimo', c[iC].c > c[ult.i].h));
    reglas.push(R.regla(k.variante === 'lateral' ? 'Sin cierre bajo el rango' : 'La estructura sigue: sin cierre bajo el último HL',
      R.cierraMas(c, ult.i + 1, ej.precioInvalidacion, 'abajo') < 0, 'conf', !c[iC + 1]));
    return reglas;
  }

  leccion({
    id: 'estructura-mercado', seccion: 9, orden: 1,
    nombre: 'Estructura de mercado', nombreEn: 'Market Structure',
    tipo: 'Contexto', sesgo: 'neutral', velas: null, fuerza: 'alta',
    resumen: 'La tendencia se lee en los pivotes: máximos y mínimos crecientes, decrecientes o sin secuencia.',
    queEs: 'Antes de cualquier patrón hay que saber en qué estructura está el precio. Une los máximos y mínimos relevantes (pivotes) y compáralos con los anteriores. Si cada máximo y cada mínimo es más alto (HH = máximo más alto, HL = mínimo más alto), la estructura es alcista. Si cada uno es más bajo (LH = máximo más bajo, LL = mínimo más bajo), es bajista. Si no hay secuencia, el mercado está lateral. «Otro ejemplo» alterna los tres casos y el gráfico indica cuál ves.',
    reglas: ['Alcista: máximos y mínimos crecientes (HH / HL)', 'Bajista: máximos y mínimos decrecientes (LH / LL)', 'Lateral: máximos y mínimos sin secuencia, dentro de un rango', 'Se compara cada pivote con el anterior de su mismo tipo'],
    contexto: 'Es el primer filtro: opera a favor de la estructura (o en los extremos del rango si es lateral).',
    confirmacion: 'En alcista: un rebote que confirma el último HL. En lateral: un rebote en el piso del rango.',
    invalidacion: 'Alcista: cierre bajo el último HL (la estructura se rompe). Lateral: cierre bajo el rango.',
    objetivo: 'Alcista: un nuevo máximo por encima del último HH. Lateral: el techo del rango.',
    direccion: { flecha: '↔', texto: 'Sigue la estructura: alcista con HH/HL, bajista con LH/LL; en lateral, de un extremo al otro.' },
    errores: ['Contar como pivote cualquier vela pequeña: solo valen los giros claros', 'Comprar en estructura bajista porque «ya bajó mucho»', 'Ignorar que perder el último HL cambia la lectura'],
    relacionados: ['bos-choch', 'confluencia', 'ruptura-alcista-tendencia'],
    pasos: [
      '1. Contexto: el precio viene de una tendencia o de un rango.',
      '2. Formación: se marcan los pivotes y se etiquetan (HH, HL, LH, LL) frente al anterior.',
      '3. Confirmación: rebote tras el último mínimo (HL o piso del rango): entrada a favor.',
      '4. Resultado: la estructura continúa hacia un nuevo máximo o hacia el otro extremo del rango.'
    ],
    pasosFalla: [
      '3. Entrada: rebote tras el último mínimo.',
      '4. Falla: cierre bajo el último HL (o bajo el rango). La estructura se rompió: se sale.'
    ]
  }, { forma: formaEstructura, dibujo: dibujoEstructura, mostrar: SIN_IND, espejar: function (o) { return varianteEst(o) === 'bajista'; } },
  C9.validarAmbos(vEstructura, ['Máximos decrecientes (LH)', 'Mínimos decrecientes (LL)', 'Entrada: rechazo confirmado tras el último máximo',
    'La estructura sigue: sin cierre sobre el último LH']));

  // ---------- 64. BOS y CHoCH (orientación alcista: tendencia bajista con BOS y CHoCH al alza) ----------
  function formaBos(rng, ctx) {
    var R0 = ctx.R, P = ctx.P, n = function (a, b) { return R0 * rng.rango(a, b); };
    var H0 = P + n(12.5, 13.5), L1 = P + n(7.5, 8.5), H1 = L1 + n(2.3, 2.8), L2 = L1 - n(2.2, 2.8), H2 = L2 + n(1.8, 2.3), L3 = L2 - n(0.9, 1.4);
    var g = function () { return rng.entero(6, 8); };
    var iH0 = 3, iL1 = iH0 + g(), iH1 = iL1 + g(), iL2 = iH1 + g(), iH2 = iL2 + g(), iL3 = iH2 + g(), iCh = iL3 + rng.entero(5, 7);
    var piv = C9.historial(rng, ctx, P - n(1, 3), H0 - n(2, 3), 0);
    var vis = [{ i: iH0, p: H0, tipo: 'max' }, { i: iL1, p: L1, tipo: 'min' }, { i: iH1, p: H1, tipo: 'max' }, { i: iL2, p: L2, tipo: 'min' },
      { i: iH2, p: H2, tipo: 'max' }, { i: iL3, p: L3, tipo: 'min' }, { i: iCh - 1, p: H2 - n(0.3, 0.6), tipo: 'pasa' }];
    var h2 = r2(H2), a0 = ctx.abs(iH2 + 1), a1 = ctx.abs(iCh - 1);
    var velas = C9.generar(rng, ctx, piv.concat(C9.abs(ctx, vis)), function (ai) { return ai >= a0 && ai <= a1 ? { max: h2 - 0.011 } : {}; });
    var c = h2 + n(0.4, 0.8);
    C9.vela(velas, c, c + n(0.05, 0.2), velas[velas.length - 1].c - n(0.05, 0.15));   // CHoCH: cierre sobre el último máximo relevante
    velas = C9.resultado(rng, ctx, velas, r2(L3), r2(H0));
    return { velas: velas, iInicio: iH0, patronFin: iCh - 1, iConfirmacion: iCh, invalidacion: r2(L3), objetivo: r2(H0),
      claves: { H0: iH0, L1: iL1, H1: iH1, L2: iL2, H2: iH2, L3: iL3, CH: iCh } };
  }
  function bosEn(c, desde, hasta, nivel) { for (var i = desde; i <= hasta; i++) if (c[i].c < nivel) return i; return -1; }
  function dibujoBos(ej, velas, f) {
    var k = f.claves, out = [];
    [[k.L1, bosEn(velas, k.H1 + 1, k.L2, velas[k.L1].l)], [k.L2, bosEn(velas, k.H2 + 1, k.L3, velas[k.L2].l)]].forEach(function (par) {
      if (par[1] < 0) return;
      out.push({ tipo: 'nivel', precio: velas[par[0]].l, desde: par[0], hasta: par[1], color: 'estructura', estilo: 'punteada', paso: 2 });
      out.push({ tipo: 'marca', i: par[1], lado: 'abajo', texto: 'BOS', color: 'estructura', paso: 2 });
    });
    out.push({ tipo: 'nivel', precio: velas[k.H2].h, desde: k.H2, hasta: k.CH, color: 'resaltar', estilo: 'punteada', paso: 2 });
    out.push({ tipo: 'marca', i: k.CH, lado: 'arriba', texto: 'CHoCH', color: 'resaltar', paso: 3 });
    return out;
  }
  function vBos(ej) {
    var c = ej.candles, k = ej.claves, ch = k.CH;
    var limpio = true;
    for (var i = k.H2 + 1; i < ch; i++) if (c[i].c > c[k.H2].h) limpio = false;
    return [
      R.regla('Tendencia previa bajista: máximos y mínimos decrecientes', c[k.H0].h > c[k.H1].h && c[k.H1].h > c[k.H2].h && c[k.L1].l > c[k.L2].l && c[k.L2].l > c[k.L3].l),
      R.regla('BOS: cierres que rompen el último mínimo a favor de la tendencia', bosEn(c, k.H1 + 1, k.L2, c[k.L1].l) >= 0 && bosEn(c, k.H2 + 1, k.L3, c[k.L2].l) >= 0),
      R.regla('CHoCH: primer cierre por encima del último máximo relevante', limpio && c[ch].c > c[k.H2].h),
      R.regla('Sin cierre bajo el último mínimo (LL)', R.cierraMas(c, ch + 1, c[k.L3].l, 'abajo') < 0, 'conf', !c[ch + 1])
    ];
  }
  leccion({
    id: 'bos-choch', seccion: 9, orden: 2,
    nombre: 'Ruptura de estructura (BOS) y cambio de carácter (CHoCH)', nombreEn: 'Break of Structure / Change of Character',
    tipo: 'Contexto', sesgo: 'neutral', velas: null, fuerza: 'media',
    resumen: 'BOS: romper a favor de la tendencia (continuación). CHoCH: romper en contra (primer aviso de giro).',
    queEs: 'Son dos lecturas de la estructura. Un BOS (break of structure) ocurre cuando el precio cierra más allá del último mínimo en una tendencia bajista (o del último máximo en una alcista): la tendencia continúa. Un CHoCH (change of character) es lo contrario: en tendencia bajista, el precio cierra por encima del último máximo relevante (el que originó el último mínimo). No confirma un giro por sí solo, pero es el primer aviso de que el carácter del mercado cambió.',
    reglas: ['BOS: cierre más allá del último pivote a favor de la tendencia → continuación', 'CHoCH: cierre más allá del último pivote relevante en contra de la tendencia → primer aviso de cambio', 'Cuenta el cierre, no la mecha'],
    contexto: 'Sirve para saber si una tendencia sigue sana o empieza a fallar.',
    confirmacion: 'El cierre que produce el CHoCH (en este ejemplo, la entrada a favor del posible giro).',
    invalidacion: 'Un cierre más allá del último extremo de la tendencia previa (aquí, bajo el último mínimo).',
    objetivo: 'El origen de la tendencia previa (el primer máximo), como referencia.',
    direccion: { flecha: '↔', texto: 'Tras un BOS, la tendencia suele seguir; tras un CHoCH, aumenta la probabilidad de giro.' },
    errores: ['Tomar un CHoCH como giro seguro: es solo el primer aviso', 'Contar una mecha como ruptura: cuenta el cierre', 'Elegir un máximo menor (no relevante) para el CHoCH'],
    relacionados: ['estructura-mercado', 'ruptura-retesteo', 'falsa-ruptura'],
    pasos: [
      '1. Contexto: el precio empieza a caer desde un máximo.',
      '2. Formación: cada caída rompe el mínimo anterior con un cierre (BOS): la tendencia bajista sigue.',
      '3. Confirmación: un cierre por encima del último máximo relevante (CHoCH): primer aviso de cambio.',
      '4. Resultado: el precio gira y sube hacia el origen de la caída.'
    ],
    pasosFalla: [
      '3. CHoCH: un cierre por encima del último máximo relevante.',
      '4. Falla: el precio vuelve a caer y cierra bajo el último mínimo: la tendencia bajista sigue.'
    ]
  }, { forma: formaBos, dibujo: dibujoBos, mostrar: SIN_IND, espejar: C9.paridad },
  C9.validarAmbos(vBos, ['Tendencia previa alcista: máximos y mínimos crecientes', 'BOS: cierres que rompen el último máximo a favor de la tendencia',
    'CHoCH: primer cierre por debajo del último mínimo relevante', 'Sin cierre sobre el último máximo (HH)']));

  // ---------- 65. Filtro de tendencia con medias (orientación alcista: cruce dorado) ----------
  function formaFiltro(rng, ctx) {
    var R0 = ctx.R, P = ctx.P, N = ctx.nVis, n = function (a, b) { return R0 * rng.rango(a, b); };
    var b = rng.entero(5, 8), s = R0 * rng.rango(0.45, 0.52), alto = P + n(15, 18);
    var iCaida = ctx.nHist - rng.entero(100, 120);
    var piv = G.zigzag(rng, 0, iCaida, alto + n(-1, 1), alto, R0)
      .concat(G.zigzag(rng, iCaida, ctx.abs(b) - 1, alto, P + n(1, 2), R0).slice(1))
      .concat([{ i: ctx.abs(b), p: r2(P), tipo: 'min' }])
      .concat(G.zigzag(rng, ctx.abs(b), ctx.T - 1, P, P + s * (N - 1 - b), R0, 1.2).slice(1));
    var velas = C9.generar(rng, ctx, piv);
    var e50 = C9.ema(velas, 50), e200 = C9.ema(velas, 200), iX = -1;
    for (var i = b + 1; i < N; i++) { var a = ctx.abs(i); if (e50[a - 1] <= e200[a - 1] && e50[a] > e200[a]) { iX = i; break; } }
    if (iX < b + 8 || iX > N - 12) iX = Math.min(Math.max(iX, b + 8), N - 12);   // fuera de rango: validar() falla y se reintenta
    velas = velas.slice(0, ctx.abs(iX) + 1);
    var entrada = velas[velas.length - 1].c, inv = r2(e200[ctx.abs(iX)]);
    var obj = entrada + Math.max(entrada - inv, R0) * rng.rango(1.0, 1.3);
    velas = C9.resultado(rng, ctx, velas, inv, obj);
    return { velas: velas, iInicio: b, patronFin: iX - 1, iConfirmacion: iX, invalidacion: inv, objetivo: obj, claves: { b: b, X: iX } };
  }
  function dibujoFiltro(ej, velas, f) {
    var k = f.claves;
    return [
      { tipo: 'marca', i: k.b, lado: 'abajo', texto: 'Suelo', textoEspejo: 'Techo', color: 'neutral', paso: 1 },
      { tipo: 'marca', i: k.X, lado: 'arriba', texto: 'Cruce dorado', textoEspejo: 'Cruce de la muerte', textoCorta: 'Cruce', color: 'resaltar', paso: 3 },
      { tipo: 'medida', i: k.X, pDesde: velas[k.b].l, pHasta: velas[k.X].c, etiqueta: 'Lo que ya subió', etiquetaEspejo: 'Lo que ya cayó', etiquetaCorta: 'Tarde', paso: 3 }
    ];
  }
  function vFiltro(ej) {
    var c = ej.candles, k = ej.claves, e50 = ej.indic.ema50, e200 = ej.indic.ema200, X = k.X;
    return [
      R.regla('Antes: precio y EMA 50 por debajo de la EMA 200', c[k.b].c < e200[k.b] && e50[k.b] < e200[k.b]),
      R.regla('Cruce dorado: la EMA 50 cruza por encima de la EMA 200', e50[X - 1] <= e200[X - 1] && e50[X] > e200[X]),
      R.regla('Con el filtro a favor: precio sobre la EMA 200 y EMA 50 > EMA 200', c[X].c > e200[X] && e50[X] > e200[X]),
      R.regla('El cruce llega tarde: el precio ya recorrió mucho desde el suelo', c[X].c - c[k.b].l >= 5 * ej.R),
      R.regla('Sin cierre bajo la EMA 200 de la entrada', R.cierraMas(c, X + 1, ej.precioInvalidacion, 'abajo') < 0, 'conf', !c[X + 1])
    ];
  }
  leccion({
    id: 'filtro-media-200', seccion: 9, orden: 3,
    nombre: 'Filtro de tendencia con medias (EMA 50 / 200)', nombreEn: 'Trend Filter: 50 / 200 EMA',
    tipo: 'Contexto', sesgo: 'neutral', velas: null, fuerza: 'media',
    resumen: 'Solo compras con el precio sobre la EMA 200; solo ventas por debajo. El cruce es una señal lenta.',
    queEs: 'La EMA 200 (media móvil exponencial de 200 velas) resume la tendencia de fondo. Una regla sencilla filtra muchas malas operaciones: busca compras solo con el precio por encima de la EMA 200, mejor aún si la EMA 50 también está por encima; y ventas solo con el precio por debajo. Cuando la EMA 50 cruza a la EMA 200 hacia arriba se habla de «cruce dorado»; hacia abajo, de «cruce de la muerte». Son señales lentas de cambio de tendencia: cuando llegan, el precio ya recorrió buena parte del movimiento.',
    reglas: ['Compras: precio sobre la EMA 200 (mejor si la EMA 50 > EMA 200)', 'Ventas: precio bajo la EMA 200 (mejor si la EMA 50 < EMA 200)', 'Cruce dorado / de la muerte = cambio lento de tendencia, no un punto de entrada exacto'],
    contexto: 'Es un filtro para cualquier patrón: decide qué dirección operar.',
    confirmacion: 'Precio del lado correcto de la EMA 200 y EMA 50 alineada (aquí, el cruce dorado).',
    invalidacion: 'Un cierre de vuelta al otro lado de la EMA 200.',
    objetivo: 'Sin objetivo propio: el filtro dice la dirección; el objetivo lo pone el patrón que operes.',
    direccion: { flecha: '↔', texto: 'Opera a favor del lado de la EMA 200 en el que está el precio.' },
    errores: ['Usar el cruce como entrada exacta: llega tarde y el R:R suele ser malo', 'Comprar patrones alcistas con el precio bajo la EMA 200', 'Cambiar de opinión con cada toque a la media'],
    relacionados: ['pullback-media', 'confluencia', 'estructura-mercado'],
    pasos: [
      '1. Contexto: el precio cae bajo la EMA 200 y marca un suelo.',
      '2. Formación: el precio sube y la EMA 50 se acerca a la EMA 200.',
      '3. Confirmación: cruce dorado (EMA 50 sobre EMA 200). Fíjate en cuánto subió ya el precio: llega tarde.',
      '4. Resultado: la tendencia alcista sigue; el filtro ahora favorece las compras.'
    ],
    pasosFalla: [
      '3. Cruce dorado, con el precio ya lejos del suelo.',
      '4. Falla: el precio vuelve bajo la EMA 200. Por eso el cruce no sirve como entrada exacta.'
    ]
  }, { forma: formaFiltro, dibujo: dibujoFiltro, mostrar: { ema: [50, 200], vol: false }, espejar: C9.paridad },
  C9.validarAmbos(vFiltro, ['Antes: precio y EMA 50 por encima de la EMA 200', 'Cruce de la muerte: la EMA 50 cruza por debajo de la EMA 200',
    'Con el filtro a favor: precio bajo la EMA 200 y EMA 50 < EMA 200', 'El cruce llega tarde: el precio ya recorrió mucho desde el techo',
    'Sin cierre sobre la EMA 200 de la entrada']));

  // ---------- 66. Pullback a la media (orientación alcista) ----------
  function formaPullback(rng, ctx) {
    var R0 = ctx.R, P = ctx.P, n = function (a, b) { return R0 * rng.rango(a, b); };
    var s = R0 * rng.rango(0.22, 0.3), iSH = rng.entero(36, 44);
    var piv = G.zigzag(rng, 0, ctx.abs(0), P - s * ctx.nHist * 0.9, P, R0, 1.5)
      .concat(G.zigzag(rng, ctx.abs(0), ctx.abs(iSH), P, P + s * iSH, R0, 1.2).slice(1));
    piv[piv.length - 1].tipo = 'max';
    var velas = C9.generar(rng, ctx, piv), aSH = ctx.abs(iSH);
    // retroceso hasta cerca de la EMA 20
    var m = rng.entero(4, 6), iPB = iSH + m + 1;
    var e20 = C9.ema(velas, 20);
    velas = C9.continuar(rng, ctx, velas, [{ i: ctx.abs(iPB - 1), p: e20[aSH] + s * 0.4 * m + n(0.3, 0.6), tipo: 'pasa' }]);
    e20 = C9.ema(velas, 20);
    var e50 = C9.ema(velas, 50), a = velas.length - 1, z20 = e20[a], z50 = e50[a];
    // vela de rechazo: la mecha entra en la zona EMA 20–50 y cierra arriba
    var bajo = z20 - (z20 - z50) * rng.rango(0.15, 0.35), oR = velas[a].c, cR = Math.max(oR, z20) + n(0.1, 0.3);
    C9.vela(velas, cR, cR + n(0.05, 0.15), bajo);
    var hR = velas[velas.length - 1].h, cC = hR + n(0.2, 0.5);
    C9.vela(velas, cC, cC + n(0.05, 0.2), Math.max(bajo + R0 * 0.3, cR - n(0.05, 0.15)));   // confirmación
    var inv = r2(bajo), obj = cC + 2 * Math.max(cC - inv, R0);
    velas = C9.resultado(rng, ctx, velas, inv, obj);
    return { velas: velas, iInicio: iSH, patronFin: iPB, iConfirmacion: iPB + 1, invalidacion: inv, objetivo: obj, claves: { SH: iSH, PB: iPB } };
  }
  function vPullback(ej) {
    var c = ej.candles, k = ej.claves, e20 = ej.indic.ema20, e50 = ej.indic.ema50, e200 = ej.indic.ema200, pb = k.PB, v = c[pb], iC = ej.iConfirmacion, tol = ej.R * 0.15;
    return [
      R.regla('Tendencia alcista: precio sobre la EMA 200 y EMA 50 > EMA 200', c[k.SH].c > e200[k.SH] && e50[k.SH] > e200[k.SH]),
      R.regla('Retroceso hasta la zona de la EMA 20 / 50', v.l <= e20[pb] + tol && v.l >= e50[pb] - tol),
      R.regla('Vela de rechazo: mecha inferior larga y cierre sobre la EMA 20', R.mechaInf(v) >= R.cuerpo(v) && v.c > e20[pb]),
      R.regla('Confirmación: la siguiente cierra sobre el máximo de la vela de rechazo', c[iC].c > v.h),
      R.regla('Sin cierre bajo el mínimo del retroceso', R.cierraMas(c, iC + 1, ej.precioInvalidacion, 'abajo') < 0, 'conf', !c[iC + 1])
    ];
  }
  leccion({
    id: 'pullback-media', seccion: 9, orden: 4, alterna: true,
    nombre: 'Pullback a la media', nombreEn: 'Pullback to the Moving Average',
    tipo: 'Contexto', sesgo: 'alcista', velas: null, fuerza: 'alta',
    resumen: 'En tendencia alcista sobre la EMA 200, un retroceso a la EMA 20/50 con vela de rechazo es una entrada a favor.',
    queEs: 'En una tendencia sana el precio no sube en línea recta: retrocede de vez en cuando hacia sus medias. Si la tendencia es alcista (precio sobre la EMA 200), esos retrocesos hasta la zona de la EMA 20 o la EMA 50 son oportunidades de entrar a favor, a mejor precio. La clave es esperar una vela de rechazo (un martillo, una envolvente…) y que la siguiente confirme. «Otro ejemplo» alterna con la versión bajista: rebotes hasta la media en una tendencia bajista.',
    reglas: ['Tendencia alcista: precio sobre la EMA 200 (mejor si la EMA 50 está sobre la EMA 200)', 'Retroceso hasta la zona de la EMA 20 / EMA 50', 'Vela de rechazo (martillo, envolvente…) y confirmación al alza'],
    contexto: 'Solo a favor de la tendencia de fondo: con el precio sobre la EMA 200.',
    confirmacion: 'La vela siguiente a la de rechazo cierra por encima de su máximo.',
    invalidacion: 'Un cierre bajo el mínimo del retroceso (el stop). Si además cierra bajo la EMA 50 con la estructura rota, la idea queda anulada.',
    objetivo: 'El máximo previo y más allá; aquí, una relación 2:1 sobre el riesgo.',
    direccion: { flecha: '↑', texto: 'Suele retomar la tendencia tras el rechazo en la media (en la versión bajista, a la baja).' },
    errores: ['Comprar el retroceso sin vela de rechazo', 'Buscar pullbacks con el precio bajo la EMA 200 (tendencia en contra)', 'Poner el stop justo en la media en vez de bajo el mínimo del retroceso'],
    relacionados: ['filtro-media-200', 'confluencia', 'fibonacci-retroceso'],
    pasos: [
      '1. Contexto: tendencia alcista sobre la EMA 200.',
      '2. Formación: retroceso hasta la zona de la EMA 20 / 50 y vela de rechazo.',
      '3. Confirmación: la vela siguiente cierra sobre el máximo de la de rechazo: entrada.',
      '4. Resultado: la tendencia sigue; el stop va bajo el mínimo del retroceso.'
    ],
    pasosFalla: [
      '3. Entrada tras la vela de confirmación.',
      '4. Falla: cierre bajo el mínimo del retroceso: se sale.'
    ]
  }, {
    forma: formaPullback, mostrar: { ema: [20, 50, 200], vol: true }, espejar: C9.paridad,
    dibujo: function (ej, velas, f) { return [{ tipo: 'marca', i: f.claves.PB, lado: 'abajo', texto: 'Rechazo en la media', textoCorta: 'Rechazo', color: 'resaltar', paso: 2 }]; }
  }, C9.validarAmbos(vPullback, ['Tendencia bajista: precio bajo la EMA 200 y EMA 50 < EMA 200', 'Rebote hasta la zona de la EMA 20 / 50',
    'Vela de rechazo: mecha superior larga y cierre bajo la EMA 20', 'Confirmación: la siguiente cierra bajo el mínimo de la vela de rechazo', 'Sin cierre sobre el máximo del rebote']));

  // ---------- nivel con toques (para retesteo, volumen en la ruptura) ----------
  // Devuelve { velas hasta iB-1, toques, Lv, iT1, iTn } con el nivel como techo (orientación alcista)
  function nivelConToques(rng, ctx, n3) {
    var R0 = ctx.R, P = ctx.P, n = function (a, b) { return R0 * rng.rango(a, b); };
    var Lv = r2(P + n(3, 4)), toques = [], vis = [{ i: 3, p: P, tipo: 'min' }], i = rng.entero(9, 12);
    var nT = n3 ? 3 : 2;
    for (var k = 0; k < nT; k++) {
      vis.push({ i: i, p: Lv, tipo: 'max' }); toques.push(i);
      i += rng.entero(4, 6);
      if (k < nT - 1) { vis.push({ i: i, p: Lv - n(1.8, 2.8), tipo: 'min' }); i += rng.entero(4, 6); }
    }
    var iB = i + rng.entero(1, 2);
    vis.push({ i: iB - 1, p: Lv - n(0.3, 0.6), tipo: 'pasa' });
    var a0 = ctx.abs(toques[0]), a1 = ctx.abs(iB - 1);
    var velas = C9.generar(rng, ctx, C9.historial(rng, ctx, P - n(6, 10), P + n(0.5, 1.5), 0).concat(C9.abs(ctx, vis)),
      function (ai) { return ai >= a0 && ai <= a1 ? { max: Lv - 0.011 } : {}; });
    return { velas: velas, Lv: Lv, toques: toques, iB: iB, restriccion: { tipo: 'techo', de: [toques[0], Lv], a: [toques[nT - 1], Lv], desde: toques[0], hasta: iB - 1 } };
  }
  function puntosToques(velas, toques) {
    return toques.map(function (t, k) { return { tipo: 'punto', i: t, precio: velas[t].h, texto: String(k + 1), paso: 2 }; });
  }

  // ---------- 67. Ruptura y retesteo (orientación alcista) ----------
  function formaRetesteo(rng, ctx) {
    var R0 = ctx.R, n = function (a, b) { return R0 * rng.rango(a, b); };
    var b = nivelConToques(rng, ctx, rng.chance(0.5)), velas = b.velas, Lv = b.Lv, iB = b.iB;
    var cB = Lv + n(0.6, 1.0);
    C9.vela(velas, cB, cB + n(0.05, 0.25), velas[velas.length - 1].c - n(0.05, 0.2));   // ruptura
    var iRt = iB + rng.entero(3, 4), aB = ctx.abs(iB);
    velas = C9.continuar(rng, ctx, velas, [{ i: aB + 1, p: cB + n(0.3, 0.6), tipo: 'max' }, { i: ctx.abs(iRt), p: Lv, tipo: 'min' }],
      function (ai) { return ai > aB && ai < ctx.abs(iRt) ? { min: Lv + 0.011 } : {}; });
    var hRt = velas[velas.length - 1].h, cC = hRt + n(0.15, 0.4);
    C9.vela(velas, cC, cC + n(0.05, 0.2), Math.max(Lv + R0 * 0.05, velas[velas.length - 1].c - n(0.05, 0.15)));   // confirmación
    var obj = cC + 2 * Math.max(cC - Lv, R0);
    velas = C9.resultado(rng, ctx, velas, Lv, obj);
    var pv = {}; pv[iB] = 2.4;
    return { velas: velas, iInicio: b.toques[0], patronFin: iB, iConfirmacion: iRt + 1, invalidacion: Lv, objetivo: obj,
      restricciones: [b.restriccion], ruptura: { i: iB, linea: 0, dir: 'arriba' }, picosVol: pv, claves: { RT: iRt, toques: b.toques } };
  }
  function vRetesteo(ej) {
    var c = ej.candles, r = ej.restricciones[0], iB = ej.ruptura.i, iRt = ej.claves.RT, iC = ej.iConfirmacion, Lv = r.de[1];
    return [
      R.regla('Nivel con al menos 2 toques antes de la ruptura', R.toques(c, r).n >= 2),
      R.regla('Ruptura: cierre por encima del nivel', R.rupturaPorCierre(c, r, iB, 'arriba')),
      R.regla('Retesteo: vuelve al nivel desde arriba y cierra por encima', Math.abs(c[iRt].l - Lv) <= 0.012 && c[iRt].c > Lv),
      R.regla('Confirmación: la siguiente cierra sobre el máximo del retesteo', c[iC].c > c[iRt].h),
      R.regla('Sin cierre bajo el nivel', R.cierraMas(c, iC + 1, ej.precioInvalidacion, 'abajo') < 0, 'conf', !c[iC + 1])
    ];
  }
  leccion({
    id: 'ruptura-retesteo', seccion: 9, orden: 5,
    nombre: 'Ruptura y retesteo', nombreEn: 'Break and Retest',
    tipo: 'Contexto', sesgo: 'neutral', velas: null, fuerza: 'alta',
    resumen: 'Un nivel roto cambia de papel: la resistencia pasa a soporte. Se entra en el retesteo confirmado.',
    queEs: 'Cuando el precio rompe un nivel importante con un cierre, ese nivel suele cambiar de papel: la resistencia rota pasa a actuar como soporte (y al revés). Muchas veces el precio vuelve a tocarlo desde el otro lado antes de seguir: es el retesteo. Entrar ahí, con una vela de confirmación, da un stop corto justo al otro lado del nivel. «Otro ejemplo» alterna la versión alcista y la bajista.',
    reglas: ['Nivel claro con al menos 2 toques previos', 'Ruptura con un CIERRE más allá del nivel', 'Retesteo: el precio vuelve al nivel desde el otro lado y lo respeta', 'Entrada con vela de confirmación; stop al otro lado del nivel'],
    contexto: 'Funciona mejor a favor de la tendencia y con volumen en la ruptura.',
    confirmacion: 'Tras el retesteo, una vela cierra por encima del máximo de la vela que tocó el nivel.',
    invalidacion: 'Un cierre de vuelta al otro lado del nivel: el cambio de papel falló.',
    objetivo: 'El siguiente nivel; aquí, una relación 2:1 sobre el riesgo.',
    direccion: { flecha: '↔', texto: 'Suele seguir en la dirección de la ruptura si el retesteo aguanta.' },
    errores: ['Perseguir el precio justo tras la ruptura en vez de esperar el retesteo', 'Entrar en el retesteo sin vela de confirmación', 'Poner el stop lejos del nivel'],
    relacionados: ['falsa-ruptura', 'volumen-ruptura', 'rebote-soporte'],
    pasos: [
      '1. Contexto: el precio choca varias veces con un nivel.',
      '2. Formación: una vela cierra más allá del nivel (ruptura), con volumen.',
      '3. Confirmación: retesteo del nivel desde el otro lado y vela de confirmación: entrada.',
      '4. Resultado: el precio sigue en la dirección de la ruptura; el stop va al otro lado del nivel.'
    ],
    pasosFalla: [
      '3. Retesteo y entrada con vela de confirmación.',
      '4. Falla: un cierre vuelve al otro lado del nivel: se sale.'
    ]
  }, {
    forma: formaRetesteo, mostrar: { ema: [], vol: true }, espejar: C9.paridad,
    dibujo: function (ej, velas, f) {
      var k = f.claves;
      return [
        { tipo: 'nivel', precio: f.invalidacion, desde: k.toques[0], hasta: velas.length - 1, color: 'estructura', etiqueta: 'Resistencia → soporte', etiquetaEspejo: 'Soporte → resistencia', etiquetaCorta: 'Nivel', paso: 2 },
        { tipo: 'marca', i: f.ruptura.i, lado: 'abajo', texto: 'Ruptura', paso: 2 },
        { tipo: 'marca', i: k.RT, lado: 'abajo', texto: 'Retesteo', paso: 3 },
        { tipo: 'marca', i: f.ruptura.i, panel: 'vol', texto: 'Volumen alto', color: 'confirmacion', paso: 2 }
      ].concat(puntosToques(velas, k.toques));
    }
  }, C9.validarAmbos(vRetesteo, ['Nivel con al menos 2 toques antes de la ruptura', 'Ruptura: cierre por debajo del nivel',
    'Retesteo: vuelve al nivel desde abajo y cierra por debajo', 'Confirmación: la siguiente cierra bajo el mínimo del retesteo', 'Sin cierre sobre el nivel']));

  // ---------- 68. Falsa ruptura (orientación alcista: barrido bajo el soporte) ----------
  function formaFalsa(rng, ctx) {
    var R0 = ctx.R, P = ctx.P, n = function (a, b) { return R0 * rng.rango(a, b); };
    var S = r2(P), Rr = r2(P + n(2.8, 3.6)), conCierre = rng.chance(0.5);
    var vis = [], i = rng.entero(5, 7), sop = [], res = [];
    ['R', 'S', 'R', 'S', 'R'].forEach(function (t) {
      vis.push({ i: i, p: t === 'R' ? Rr : S, tipo: t === 'R' ? 'max' : 'min' });
      (t === 'R' ? res : sop).push(i);
      i += rng.entero(5, 7);
    });
    var iS = i + rng.entero(0, 1);
    vis.push({ i: iS - 1, p: S + n(0.3, 0.6), tipo: 'pasa' });
    var a0 = ctx.abs(res[0]), a1 = ctx.abs(iS - 1);
    var velas = C9.generar(rng, ctx, C9.historial(rng, ctx, P + n(4, 7), P + n(1, 2), 0).concat(C9.abs(ctx, vis)),
      function (ai) { return ai >= a0 && ai <= a1 ? { max: Rr - 0.011, min: ai >= ctx.abs(sop[0]) ? S + 0.011 : -Infinity } : {}; });
    // barrido: perfora el soporte con una mecha (cierra dentro) o con un solo cierre fuera
    var lS = S - n(0.5, 0.9), cS = conCierre ? S - n(0.1, 0.3) : S + n(0.2, 0.5);
    C9.vela(velas, cS, Math.max(velas[velas.length - 1].c, cS) + n(0.05, 0.2), lS);
    var iV = iS;
    if (conCierre) { iV = iS + 1; var cV = S + n(0.3, 0.6); C9.vela(velas, cV, cV + n(0.05, 0.15), cS - n(0.05, 0.15)); }
    var cC = velas[velas.length - 1].h + n(0.1, 0.3);
    C9.vela(velas, cC, cC + n(0.05, 0.2), Math.max(S + R0 * 0.05, velas[velas.length - 1].c - n(0.05, 0.15)));   // confirmación
    var obj = Rr - n(0.1, 0.2);
    velas = C9.resultado(rng, ctx, velas, S, obj);
    var pv = {}; pv[iS] = 2.0;
    return {
      velas: velas, iInicio: res[0], patronFin: iV, iConfirmacion: iV + 1, invalidacion: S, objetivo: obj, picosVol: pv,
      restricciones: [{ tipo: 'piso', de: [sop[0], S], a: [sop[sop.length - 1], S], desde: sop[0], hasta: iS - 1 },
        { tipo: 'techo', de: [res[0], Rr], a: [res[res.length - 1], Rr], desde: res[0], hasta: iS - 1 }],
      claves: { S: iS, V: iV, inicio: res[0] }, variante: conCierre ? 'barrido con un cierre fuera del rango' : 'barrido solo con la mecha'
    };
  }
  function vFalsa(ej) {
    var c = ej.candles, k = ej.claves, piso = ej.restricciones[0], techo = ej.restricciones[1], S = piso.de[1], iC = ej.iConfirmacion;
    return [
      R.regla('Rango con soporte y resistencia (≥ 2 toques en cada uno)', R.toques(c, piso).n >= 2 && R.toques(c, techo).n >= 2),
      R.regla('El precio perfora el soporte (con una mecha o un solo cierre)', c[k.S].l < S - 2 * R.EPS),
      R.regla('Vuelve a cerrar dentro del rango', c[k.V].c > S),
      R.regla('Confirmación: la siguiente cierra a favor', c[iC].c > c[iC - 1].h),
      R.regla('Sin nuevo cierre fuera del rango', R.cierraMas(c, iC + 1, S, 'abajo') < 0, 'conf', !c[iC + 1])
    ];
  }
  leccion({
    id: 'falsa-ruptura', seccion: 9, orden: 6,
    nombre: 'Falsa ruptura (trampa)', nombreEn: 'False Breakout / Stop Hunt',
    tipo: 'Contexto', sesgo: 'neutral', velas: null, fuerza: 'media',
    resumen: 'El precio perfora un nivel con una mecha o un solo cierre y vuelve dentro: giro hacia el lado contrario.',
    queEs: 'Justo debajo de un soporte (o encima de una resistencia) se acumulan órdenes de stop. A veces el precio perfora el nivel solo para activarlas (un «barrido») y enseguida vuelve a cerrar dentro del rango. Quien vendió la ruptura queda atrapado y el precio suele girar con fuerza hacia el otro lado. La perforación puede ser solo una mecha o un único cierre fuera. «Otro ejemplo» alterna la versión alcista y la bajista; el gráfico indica qué tipo de barrido ves.',
    reglas: ['Rango claro con soporte y resistencia', 'El precio perfora el nivel con una mecha o con un solo cierre', 'Vuelve a cerrar dentro del rango', 'La vela siguiente confirma a favor del giro'],
    contexto: 'Aparece en los extremos de un rango o de un nivel muy visible.',
    confirmacion: 'Cierre de vuelta dentro del rango y una vela siguiente a favor.',
    invalidacion: 'Un nuevo cierre fuera del rango.',
    objetivo: 'El otro extremo del rango.',
    direccion: { flecha: '↔', texto: 'Suele girar hacia el lado contrario de la perforación y cruzar el rango.' },
    errores: ['Vender la ruptura sin esperar el cierre: puede ser un barrido', 'Entrar en el giro sin que el precio haya vuelto a cerrar dentro', 'Ignorar una segunda perforación con cierre: la idea queda invalidada'],
    relacionados: ['ruptura-retesteo', 'rebote-soporte', 'pinza-inferior'],
    pasos: [
      '1. Contexto: el precio oscila entre soporte y resistencia.',
      '2. Formación: perfora el soporte (mecha o un cierre) y vuelve a cerrar dentro.',
      '3. Confirmación: la vela siguiente cierra a favor del giro: entrada.',
      '4. Resultado: el precio cruza el rango hacia la resistencia.'
    ],
    pasosFalla: [
      '3. Entrada tras la vuelta al rango.',
      '4. Falla: nuevo cierre fuera del rango. Era una ruptura de verdad: se sale.'
    ]
  }, {
    forma: formaFalsa, mostrar: { ema: [], vol: true }, espejar: C9.paridad,
    dibujo: function (ej, velas, f) {
      var k = f.claves, pi = f.restricciones[0], te = f.restricciones[1];
      return [
        { tipo: 'zona', desde: k.inicio, hasta: k.S, pMin: pi.de[1], pMax: te.de[1], color: 'estructura', etiqueta: 'Rango', paso: 2 },
        { tipo: 'marca', i: k.S, lado: 'abajo', texto: 'Barrido', color: 'resaltar', paso: 2 }
      ];
    }
  }, C9.validarAmbos(vFalsa, ['Rango con soporte y resistencia (≥ 2 toques en cada uno)', 'El precio perfora la resistencia (con una mecha o un solo cierre)',
    'Vuelve a cerrar dentro del rango', 'Confirmación: la siguiente cierra a favor', 'Sin nuevo cierre fuera del rango']));

  // ---------- 69. Volumen en la ruptura (orientación alcista; el escenario cambia el volumen) ----------
  function formaVolumen(rng, ctx) {
    var R0 = ctx.R, n = function (a, b) { return R0 * rng.rango(a, b); }, fuerte = ctx.esc === 'funciona';
    var b = nivelConToques(rng, ctx, true), velas = b.velas, Lv = b.Lv, iB = b.iB;
    var cB = Lv + (fuerte ? n(0.8, 1.2) : n(0.25, 0.45));
    C9.vela(velas, cB, cB + n(0.05, 0.2), velas[velas.length - 1].c - n(0.05, 0.15));
    var obj = cB + 2 * Math.max(cB - Lv, R0 * 0.8);
    velas = C9.resultado(rng, ctx, velas, Lv, obj);
    var pv = {}; pv[iB] = fuerte ? 2.6 : 0.45;
    return { velas: velas, iInicio: b.toques[0], patronFin: iB - 1, iConfirmacion: iB, invalidacion: Lv, objetivo: obj, picosVol: pv,
      restricciones: [b.restriccion], ruptura: { i: iB, linea: 0, dir: 'arriba' }, claves: { toques: b.toques } };
  }
  function mediaVol(vol, i) { var s = 0; for (var k = i - 20; k < i; k++) s += vol[k]; return s / 20; }
  function vVolumen(ej) {
    var c = ej.candles, r = ej.restricciones[0], iB = ej.ruptura.i, vol = ej.indic.vol;
    return [
      R.regla('Nivel con al menos 2 toques', R.toques(c, r).n >= 2),
      R.regla('Ruptura: cierre por encima del nivel', R.rupturaPorCierre(c, r, iB, 'arriba')),
      R.regla('Volumen de la ruptura > 1,5× su media de 20 velas', vol[iB] > 1.5 * mediaVol(vol, iB), 'conf'),
      R.regla('Sin volver a cerrar bajo el nivel', R.cierraMas(c, iB + 1, ej.precioInvalidacion, 'abajo') < 0, 'conf', !c[iB + 1])
    ];
  }
  leccion({
    id: 'volumen-ruptura', seccion: 9, orden: 7,
    nombre: 'Volumen en la ruptura', nombreEn: 'Breakout Volume',
    tipo: 'Contexto', sesgo: 'neutral', velas: null, fuerza: 'media',
    resumen: 'Una ruptura con volumen claramente mayor que su media suele ser más fiable que una con volumen bajo.',
    queEs: 'El volumen mide cuánta gente participa en un movimiento. Una ruptura acompañada de un volumen claramente mayor que el promedio de las últimas 20 velas indica que hay convicción detrás. Una ruptura con volumen bajo es más sospechosa: puede ser un movimiento sin apoyo que vuelve al rango. Es una regla clásica: úsala como filtro, no como garantía. El botón «Escenario» muestra los dos casos: ruptura con volumen alto (funciona) y con volumen bajo (falla).',
    reglas: ['Ruptura con un CIERRE más allá del nivel', 'Volumen de la vela de ruptura claramente mayor que su media de 20 velas (aquí, más de 1,5×)', 'Volumen bajo en la ruptura = más riesgo de ruptura falsa'],
    contexto: 'Se aplica a cualquier ruptura: niveles, triángulos, rectángulos, directrices.',
    confirmacion: 'Cierre más allá del nivel con volumen por encima de la media.',
    invalidacion: 'Un cierre de vuelta dentro del nivel.',
    objetivo: 'El del patrón que se rompe; aquí, una relación 2:1 sobre el riesgo.',
    direccion: { flecha: '↔', texto: 'La ruptura con volumen alto tiene más probabilidades de seguir; con volumen bajo, más de fallar.' },
    errores: ['Tomar el volumen como garantía: es solo un filtro', 'Comparar con un volumen puntual en vez de con la media de 20 velas', 'Olvidar que en forex al contado el volumen no es centralizado (se usa el de ticks)'],
    relacionados: ['ruptura-retesteo', 'falsa-ruptura', 'confluencia'],
    pasos: [
      '1. Contexto: el precio choca varias veces con una resistencia.',
      '2. Formación: el precio se comprime bajo el nivel, con volumen bajo.',
      '3. Confirmación: ruptura con cierre y volumen alto (más de 1,5× su media).',
      '4. Resultado: la ruptura sigue adelante hacia el objetivo.'
    ],
    pasosFalla: [
      '3. Ruptura con cierre, pero con volumen bajo: aviso.',
      '4. Falla: el precio vuelve a cerrar bajo el nivel: ruptura falsa.'
    ]
  }, {
    forma: formaVolumen, mostrar: { ema: [], vol: true },
    dibujo: function (ej, velas, f) {
      var alto = ej.escenario === 'funciona';
      return [
        { tipo: 'nivel', precio: f.invalidacion, desde: f.claves.toques[0], hasta: velas.length - 1, color: 'estructura', etiqueta: 'Resistencia', paso: 2 },
        { tipo: 'marca', i: f.ruptura.i, panel: 'vol', texto: alto ? 'Volumen alto' : 'Volumen bajo', color: alto ? 'confirmacion' : 'invalidacion', paso: 3 }
      ].concat(puntosToques(velas, f.claves.toques));
    }
  }, vVolumen);

  // ---------- 70. Divergencia RSI (orientación alcista: mínimo más bajo en el precio, más alto en el RSI) ----------
  function formaDivergencia(rng, ctx) {
    var R0 = ctx.R, P = ctx.P, n = function (a, b) { return R0 * rng.rango(a, b); };
    var iA = rng.entero(14, 18), iL1 = iA + rng.entero(5, 6), iH = iL1 + rng.entero(5, 6), iL2 = iH + rng.entero(9, 11), iC = iL2 + rng.entero(5, 7);
    var pH = P + n(2.6, 3.2), pL2 = P - n(0.5, 0.9);
    var vis = [{ i: iA, p: P + n(5, 6), tipo: 'max' }, { i: iL1, p: P, tipo: 'min' }, { i: iH, p: pH, tipo: 'max' },
      { i: iH + 4, p: pH - n(1.6, 2.0), tipo: 'pasa' }, { i: iL2, p: pL2, tipo: 'min' }, { i: iC - 1, p: pH - n(0.3, 0.6), tipo: 'pasa' }];
    var a0 = ctx.abs(iH + 1), a1 = ctx.abs(iC - 1), h = r2(pH);
    var velas = C9.generar(rng, ctx, C9.historial(rng, ctx, P + n(14, 18), P + n(7, 9), 0).concat(C9.abs(ctx, vis)),
      function (ai) { return ai >= a0 && ai <= a1 ? { max: h - 0.011 } : {}; });
    var cC = h + n(0.3, 0.7);
    C9.vela(velas, cC, cC + n(0.05, 0.2), velas[velas.length - 1].c - n(0.05, 0.2));   // ruptura de estructura
    var inv = r2(pL2), obj = cC + 2 * Math.max(cC - inv, R0);
    velas = C9.resultado(rng, ctx, velas, inv, obj);
    return { velas: velas, iInicio: iA, patronFin: iC - 1, iConfirmacion: iC, invalidacion: inv, objetivo: obj, claves: { L1: iL1, H: iH, L2: iL2 } };
  }
  function vDivergencia(ej) {
    var c = ej.candles, k = ej.claves, rs = ej.indic.rsi, iC = ej.iConfirmacion;
    return [
      R.regla('Tendencia bajista previa', R.tendenciaBajista(c, k.L1, 10)),
      R.regla('Precio: el mínimo 2 es más bajo que el mínimo 1', c[k.L2].l < c[k.L1].l),
      R.regla('RSI: el mínimo 2 es más alto que el mínimo 1 (divergencia)', rs[k.L2] > rs[k.L1] + 2),
      R.regla('Confirmación: cierre sobre el máximo intermedio (ruptura de estructura)', c[iC].c > c[k.H].h),
      R.regla('Sin cierre bajo el mínimo 2', R.cierraMas(c, iC + 1, ej.precioInvalidacion, 'abajo') < 0, 'conf', !c[iC + 1])
    ];
  }
  leccion({
    id: 'divergencia-rsi', seccion: 9, orden: 8,
    nombre: 'Divergencia RSI', nombreEn: 'RSI Divergence',
    tipo: 'Contexto', sesgo: 'neutral', velas: null, fuerza: 'media',
    resumen: 'El precio marca un mínimo más bajo pero el RSI uno más alto: la caída pierde fuerza.',
    queEs: 'El RSI(14) mide la fuerza de las últimas subidas frente a las bajadas, de 0 a 100. Hay divergencia alcista cuando el precio hace un mínimo más bajo pero el RSI hace un mínimo más alto: el precio baja, pero con menos fuerza que antes. Funciona mejor sobre un soporte. Es un aviso, no una señal: necesita confirmación con una vela o con una ruptura de estructura. La divergencia bajista es el espejo en resistencia; «Otro ejemplo» alterna ambas.',
    reglas: ['Alcista: precio con mínimo más bajo y RSI con mínimo más alto', 'Bajista: precio con máximo más alto y RSI con máximo más bajo', 'Idealmente sobre un soporte (o bajo una resistencia)', 'Necesita confirmación: vela o ruptura de estructura'],
    contexto: 'Aparece al final de un tramo: avisa de que el movimiento se agota.',
    confirmacion: 'Un cierre por encima del máximo intermedio entre los dos mínimos (ruptura de estructura).',
    invalidacion: 'Un cierre por debajo del segundo mínimo.',
    objetivo: 'Sin objetivo propio; aquí, una relación 2:1 sobre el riesgo.',
    direccion: { flecha: '↔', texto: 'Puede anticipar un giro, pero solo tras la confirmación.' },
    errores: ['Entrar solo por la divergencia, sin confirmación: una tendencia fuerte puede tener varias seguidas', 'Comparar pivotes que no son mínimos (o máximos) claros', 'Usar divergencias en contra de una tendencia muy fuerte sin nivel que la respalde'],
    relacionados: ['estructura-mercado', 'bos-choch', 'doble-piso'],
    pasos: [
      '1. Contexto: el precio viene cayendo.',
      '2. Formación: mínimo 1 con caída rápida (RSI muy bajo) y mínimo 2 más bajo, pero con el RSI más alto.',
      '3. Confirmación: cierre sobre el máximo intermedio: entrada.',
      '4. Resultado: el precio gira; el stop va bajo el segundo mínimo.'
    ],
    pasosFalla: [
      '3. Entrada tras la ruptura del máximo intermedio.',
      '4. Falla: cierre bajo el segundo mínimo. La tendencia siguió: se sale.'
    ]
  }, {
    forma: formaDivergencia, mostrar: { ema: [], vol: false, rsi: true }, espejar: C9.paridad,
    dibujo: function (ej, velas, f) {
      var k = f.claves, rs = ej.indic.rsi;
      return [
        { tipo: 'linea', de: [k.L1, velas[k.L1].l], a: [k.L2, velas[k.L2].l], color: 'invalidacion', etiqueta: 'Precio: mínimo más bajo', etiquetaEspejo: 'Precio: máximo más alto', etiquetaCorta: 'Precio ↓', etiquetaCortaEspejo: 'Precio ↑', paso: 2 },
        { tipo: 'linea', panel: 'rsi', de: [k.L1, r2(rs[k.L1])], a: [k.L2, r2(rs[k.L2])], color: 'confirmacion', etiqueta: 'RSI: mínimo más alto', etiquetaEspejo: 'RSI: máximo más bajo', etiquetaCorta: 'RSI ↑', etiquetaCortaEspejo: 'RSI ↓', paso: 2 },
        { tipo: 'nivel', precio: velas[k.H].h, desde: k.H, hasta: f.iConfirmacion, color: 'estructura', estilo: 'punteada', paso: 2 }
      ];
    }
  }, C9.validarAmbos(vDivergencia, ['Tendencia alcista previa', 'Precio: el máximo 2 es más alto que el máximo 1', 'RSI: el máximo 2 es más bajo que el máximo 1 (divergencia)',
    'Confirmación: cierre bajo el mínimo intermedio (ruptura de estructura)', 'Sin cierre sobre el máximo 2']));

  // ---------- 71. Retroceso de Fibonacci (orientación alcista) ----------
  var FIB = [0.382, 0.5, 0.618];
  function formaFib(rng, ctx) {
    var R0 = ctx.R, P = ctx.P, n = function (a, b) { return R0 * rng.rango(a, b); };
    var iA = rng.entero(12, 16), iB = iA + rng.entero(10, 13), iCp = iB + rng.entero(6, 8), iC = iCp + 1;
    var pA = P, pB = P + n(6, 8), L = function (f) { return pB - (pB - pA) * f; };
    var pC = L(0.5) - (L(0.5) - L(0.618)) * rng.rango(0.2, 0.8);
    var vis = [{ i: iA, p: pA, tipo: 'min' }, { i: iB, p: pB, tipo: 'max' }, { i: iCp, p: pC, tipo: 'min' }];
    var velas = C9.generar(rng, ctx, C9.historial(rng, ctx, P + n(-3, 3), P + n(1, 2), 0).concat(C9.abs(ctx, vis)));
    var cC = velas[velas.length - 1].h + n(0.15, 0.4);
    C9.vela(velas, cC, cC + n(0.05, 0.2), velas[velas.length - 1].c - n(0.05, 0.15));   // vela de confirmación
    var inv = r2(L(0.786)), obj = r2(pB + (pB - pA) * 0.272);   // extensión del 127,2 %: con el stop en el 78,6 % el máximo del impulso daría un R:R menor que 1
    velas = C9.resultado(rng, ctx, velas, inv, obj);
    return { velas: velas, iInicio: iA, patronFin: iCp, iConfirmacion: iC, invalidacion: inv, objetivo: obj, claves: { A: iA, B: iB, C: iCp } };
  }
  function vFib(ej) {
    var c = ej.candles, k = ej.claves, iC = ej.iConfirmacion, A = c[k.A].l, B = c[k.B].h, C = c[k.C].l, tol = ej.R * 0.1;
    var L = function (f) { return B - (B - A) * f; }, dentro = true;
    for (var i = k.B; i <= k.C; i++) if (c[i].c < L(0.786)) dentro = false;
    return [
      R.regla('Impulso claro: del mínimo al máximo', B - A >= 4 * ej.R),
      R.regla('El retroceso llega a la zona 50–61,8 %', C <= L(0.5) + tol && C >= L(0.618) - tol),
      R.regla('Sin cerrar más allá del 78,6 % antes de la entrada', dentro),
      R.regla('Vela de confirmación', R.alcista(c[iC]) && c[iC].c > c[k.C].h),
      R.regla('Sin cierre más allá del 78,6 %', R.cierraMas(c, iC + 1, ej.precioInvalidacion, 'abajo') < 0, 'conf', !c[iC + 1])
    ];
  }
  leccion({
    id: 'fibonacci-retroceso', seccion: 9, orden: 9,
    nombre: 'Retroceso de Fibonacci', nombreEn: 'Fibonacci Retracement',
    tipo: 'Contexto', sesgo: 'neutral', velas: null, fuerza: 'media',
    resumen: 'Se mide el impulso y se vigilan los retrocesos del 38,2 / 50 / 61,8 %; la mejor zona es 50–61,8 %.',
    queEs: 'Tras un impulso (de un mínimo a un máximo), el precio suele retroceder una parte antes de seguir. Los niveles de Fibonacci dividen ese impulso en porcentajes: 38,2 %, 50 % y 61,8 % son los más vigilados. La zona entre 50 % y 61,8 % es la preferida para entrar a favor de la tendencia, siempre con una vela de confirmación y con la estructura a favor. Si el precio cierra más allá del 78,6 %, el retroceso es demasiado profundo y la idea pierde validez.',
    reglas: ['Medir el impulso del mínimo al máximo (en tendencia alcista)', 'Vigilar 38,2 / 50 / 61,8 %; mejor zona: 50–61,8 %', 'Entrar con vela de confirmación y la estructura a favor', 'Fibonacci no es un nivel mágico: suma valor con otras confluencias'],
    contexto: 'Solo tiene sentido dentro de una tendencia, sobre un impulso claro.',
    confirmacion: 'Una vela que cierra por encima del máximo de la vela que tocó la zona.',
    invalidacion: 'Un cierre más allá del 78,6 % (o del origen del impulso).',
    objetivo: 'El máximo del impulso es el primer objetivo; aquí se usa la extensión del 127,2 % para que el R:R compense el stop en el 78,6 %.',
    direccion: { flecha: '↔', texto: 'Suele retomar la dirección del impulso si la zona 50–61,8 % aguanta con confirmación.' },
    errores: ['Medir desde puntos que no son el mínimo y el máximo del impulso', 'Entrar en un nivel sin vela de confirmación', 'Usar Fibonacci en mercados laterales sin impulso claro'],
    relacionados: ['pullback-media', 'confluencia', 'estructura-mercado'],
    pasos: [
      '1. Contexto: el precio se mueve antes del impulso.',
      '2. Formación: impulso del mínimo al máximo y retroceso hasta la zona 50–61,8 %.',
      '3. Confirmación: vela que cierra sobre el máximo de la vela que tocó la zona: entrada.',
      '4. Resultado: el precio retoma la subida, supera el máximo del impulso y llega a la extensión del 127,2 %.'
    ],
    pasosFalla: [
      '3. Entrada tras la vela de confirmación en la zona.',
      '4. Falla: cierre más allá del 78,6 %: el retroceso era más profundo: se sale.'
    ]
  }, {
    forma: formaFib, mostrar: { ema: [], vol: false }, etiquetaInvalidacion: '78,6 % · invalidación',
    dibujo: function (ej, velas, f) {
      var k = f.claves, A = velas[k.A].l, B = velas[k.B].h, hasta = Math.min(velas.length - 1, f.iConfirmacion + 8);
      var L = function (x) { return r2(B - (B - A) * x); };
      return [
        { tipo: 'linea', de: [k.A, A], a: [k.B, B], color: 'estructura', estilo: 'punteada', etiqueta: 'Impulso', paso: 2 },
        { tipo: 'zona', desde: k.B, hasta: hasta, pMin: L(0.618), pMax: L(0.5), color: 'confirmacion', paso: 2 },   // sin etiqueta: la delimitan los niveles 50 % y 61,8 %
        { tipo: 'nivel', precio: B, desde: k.B, hasta: hasta, color: 'neutral', estilo: 'punteada', etiqueta: '0 %', paso: 2 },
        { tipo: 'nivel', precio: A, desde: k.A, hasta: hasta, color: 'neutral', estilo: 'punteada', etiqueta: '100 %', paso: 2 }
      ].concat(FIB.map(function (x) {
        return { tipo: 'nivel', precio: L(x), desde: k.B, hasta: hasta, color: 'estructura', estilo: 'punteada', etiqueta: (x * 100).toFixed(1).replace('.0', '').replace('.', ',') + ' %', paso: 2 };
      }));
    }
  }, vFib);

  // ---------- 72. Análisis multi-temporalidad (orientación alcista) ----------
  function formaMulti(rng, ctx) {
    var R0 = ctx.R, P = ctx.P, n = function (a, b) { return R0 * rng.rango(a, b); };
    var iSH = rng.entero(18, 22), il1 = iSH + rng.entero(5, 6), iLH = il1 + rng.entero(4, 5), iPB = iLH + rng.entero(6, 7), iC = iPB + rng.entero(5, 6);
    var pSH = P + n(6, 8), pLH = pSH - n(1.0, 1.4), pPB = pSH - n(3.8, 4.6);
    var vis = [{ i: iSH, p: pSH, tipo: 'max' }, { i: il1, p: pSH - n(2.2, 2.8), tipo: 'min' }, { i: iLH, p: pLH, tipo: 'max' },
      { i: iPB, p: pPB, tipo: 'min' }, { i: iC - 1, p: pLH - n(0.3, 0.6), tipo: 'pasa' }];
    var a0 = ctx.abs(iLH + 1), a1 = ctx.abs(iC - 1), lh = r2(pLH);
    var velas = C9.generar(rng, ctx, G.zigzag(rng, 0, ctx.abs(0), P - n(26, 32), P, R0, 3).concat(C9.abs(ctx, vis)),
      function (ai) { return ai >= a0 && ai <= a1 ? { max: lh - 0.011 } : {}; });
    var cC = lh + n(0.3, 0.6);
    C9.vela(velas, cC, cC + n(0.05, 0.2), velas[velas.length - 1].c - n(0.05, 0.2));
    var inv = r2(pPB), obj = cC + 2 * (cC - inv);
    velas = C9.resultado(rng, ctx, velas, inv, obj);
    return { velas: velas, iInicio: iSH, patronFin: iC - 1, iConfirmacion: iC, invalidacion: inv, objetivo: obj, claves: { SH: iSH, l1: il1, LH: iLH, PB: iPB } };
  }
  // marco mayor: cada 4 velas del menor = 1 (apertura de la 1.ª, máximo y mínimo del grupo, cierre de la 4.ª), alineado al final
  function marcoMayor(ej, f, full) {
    var T = full.length, nH = ej.nHistorial, grupos = [];
    for (var fin = T - 1; fin - 3 >= 0 && grupos.length < 40; fin -= 4) grupos.unshift([fin - 3, fin]);
    var velasM = grupos.map(function (g) {
      var s = full.slice(g[0], g[1] + 1);
      return { o: s[0].o, c: s[3].c, h: Math.max.apply(null, s.map(function (v) { return v.h; })), l: Math.min.apply(null, s.map(function (v) { return v.l; })) };
    });
    var pasoM = grupos.map(function (g) { var p = 1; for (var a = g[0]; a <= g[1]; a++) if (a >= nH) p = Math.max(p, ej.pasoDeVela[a - nH]); return p; });
    var idxM = function (iVis) { var a = iVis + nH; for (var k = 0; k < grupos.length; k++) if (a >= grupos[k][0] && a <= grupos[k][1]) return k; return grupos.length - 1; };
    var kIni = idxM(0), kC = idxM(ej.iConfirmacion), M = velasM.length, tramo = velasM.slice(kIni);
    ej.marcoMayor = {
      candles: velasM, pasoDeVela: pasoM, iConfirmacion: kC, precioObjetivo: ej.precioObjetivo, precioInvalidacion: ej.precioInvalidacion,
      annotations: [
        { tipo: 'zona', desde: kIni, hasta: M - 1, pMin: Math.min.apply(null, tramo.map(function (v) { return v.l; })), pMax: Math.max.apply(null, tramo.map(function (v) { return v.h; })),
          color: 'neutral', etiqueta: 'Tramo del marco menor', etiquetaCorta: 'Marco menor', paso: 1 },
        { tipo: 'nivel', precio: ej.precioInvalidacion, desde: kIni, hasta: M - 1, color: 'resaltar', estilo: 'punteada', etiqueta: 'Zona de entrada', paso: 3 },
        { tipo: 'marca', i: kC, lado: 'abajo', texto: 'Entrada', color: 'confirmacion', paso: 3 }
      ]
    };
  }
  function vMulti(ej) {
    var c = ej.candles, k = ej.claves, iC = ej.iConfirmacion, M = ej.marcoMayor.candles;
    var previos = M.slice(0, M.length - Math.ceil(c.length / 4)).slice(-12);
    return [
      R.regla('Marco mayor alcista: la tendencia de fondo sube', R.pendiente(M, M.length, M.length) > 0.001),
      R.regla('Marco mayor: el retroceso no rompe el mínimo anterior', c[k.PB].l > Math.min.apply(null, previos.map(function (v) { return v.l; }))),
      R.regla('Marco menor: retroceso con máximos y mínimos más bajos', c[k.LH].h < c[k.SH].h && c[k.PB].l < c[k.l1].l),
      R.regla('Entrada en el menor: cierre sobre su último máximo (LH)', c[iC].c > c[k.LH].h),
      R.regla('Sin cierre bajo el mínimo del retroceso', R.cierraMas(c, iC + 1, ej.precioInvalidacion, 'abajo') < 0, 'conf', !c[iC + 1])
    ];
  }
  leccion({
    id: 'multi-temporalidad', seccion: 9, orden: 10,
    nombre: 'Análisis multi-temporalidad', nombreEn: 'Multiple Time Frame Analysis',
    tipo: 'Contexto', sesgo: 'neutral', velas: null, fuerza: 'alta',
    resumen: 'La dirección la marca el marco mayor; la entrada, el menor. Aquí, cada 4 velas del menor forman 1 del mayor.',
    queEs: 'El mismo mercado se ve distinto según el marco temporal. En el marco mayor (aquí, cada 4 velas agregadas en 1) se lee la tendencia de fondo; en el menor se busca el momento de entrar. La regla es sencilla: opera solo en la dirección del mayor y usa el menor para entrar con un stop más corto, por ejemplo cuando un retroceso del menor termina y rompe su último máximo. Los dos gráficos muestran el mismo tramo, con la zona de entrada sincronizada.',
    reglas: ['Marco mayor: define la dirección (tendencia de fondo)', 'Marco menor: define la entrada (fin de un retroceso, ruptura de su estructura)', 'Solo se opera en la dirección del mayor', 'Vela del mayor = apertura de la 1.ª, máximo y mínimo del grupo y cierre de la 4.ª'],
    contexto: 'Sirve con cualquier patrón: primero el mayor, después el menor.',
    confirmacion: 'En el marco menor, un cierre sobre su último máximo (fin del retroceso).',
    invalidacion: 'Un cierre bajo el mínimo del retroceso del marco menor.',
    objetivo: 'Un nuevo máximo del marco mayor; aquí, una relación 2:1 sobre el riesgo.',
    direccion: { flecha: '↔', texto: 'A favor del marco mayor; el menor solo decide cuándo entrar.' },
    errores: ['Operar el menor en contra del mayor', 'Mirar solo un marco y confundir un retroceso con un cambio de tendencia', 'Usar marcos demasiado distintos (o casi iguales)'],
    relacionados: ['estructura-mercado', 'pullback-media', 'confluencia'],
    pasos: [
      '1. Contexto: el marco mayor está en tendencia alcista.',
      '2. Formación: en el menor, el precio retrocede con máximos y mínimos más bajos.',
      '3. Confirmación: el menor cierra sobre su último máximo: entrada a favor del mayor.',
      '4. Resultado: el precio retoma la tendencia del mayor hacia un nuevo máximo.'
    ],
    pasosFalla: [
      '3. Entrada en el menor a favor del mayor.',
      '4. Falla: cierre bajo el mínimo del retroceso: se sale con una pérdida pequeña.'
    ]
  }, {
    forma: formaMulti, mostrar: { ema: [], vol: false }, extra: marcoMayor,
    dibujo: function (ej, velas, f) {
      var k = f.claves;
      return [
        { tipo: 'linea', de: [k.SH, velas[k.SH].h], a: [k.LH, velas[k.LH].h], extender: f.iConfirmacion, color: 'estructura', etiqueta: 'Retroceso (marco menor)', etiquetaCorta: 'Retroceso', paso: 2 },
        { tipo: 'nivel', precio: velas[k.LH].h, desde: k.LH, hasta: f.iConfirmacion, color: 'resaltar', estilo: 'punteada', etiqueta: 'Último máximo', paso: 2 }
      ];
    }
  }, vMulti);

  // ---------- 73. Checklist de confluencia (orientación alcista; alterna caso 5/5 y 2/5) ----------
  function formaConfluencia(rng, ctx) {
    var R0 = ctx.R, P = ctx.P, n = function (a, b) { return R0 * rng.rango(a, b); }, cinco = !C9.paridad(ctx.opts);
    var velas, nivel, iRt, iIni;
    if (cinco) {
      // tendencia alcista: resistencia rota que se retestea como soporte
      var Lv = r2(P + n(0.8, 1.2)), iT1 = rng.entero(9, 11), iD1 = iT1 + rng.entero(3, 4), iT2 = iD1 + rng.entero(3, 4), iD2 = iT2 + rng.entero(3, 4), iB = iD2 + rng.entero(2, 3);
      var a0 = ctx.abs(iT1), a1 = ctx.abs(iB - 1);
      velas = C9.generar(rng, ctx, G.zigzag(rng, 0, ctx.abs(0), P - n(24, 30), P - n(1, 2), R0, 2).concat(C9.abs(ctx, [
        { i: iT1, p: Lv, tipo: 'max' }, { i: iD1, p: Lv - n(1.4, 2), tipo: 'min' }, { i: iT2, p: Lv, tipo: 'max' }, { i: iD2, p: Lv - n(1, 1.5), tipo: 'min' }, { i: iB - 1, p: Lv - n(0.3, 0.5), tipo: 'pasa' }])),
        function (ai) { return ai >= a0 && ai <= a1 ? { max: Lv - 0.011 } : {}; });
      var cB = Lv + n(0.6, 1.0);
      C9.vela(velas, cB, cB + n(0.05, 0.2), velas[velas.length - 1].c - n(0.05, 0.2));
      var iSH = iB + rng.entero(4, 5), aB = ctx.abs(iB);
      iRt = iSH + rng.entero(4, 5);
      velas = C9.continuar(rng, ctx, velas, [{ i: ctx.abs(iSH), p: Lv + n(2.5, 3.2), tipo: 'max' }, { i: ctx.abs(iRt), p: Lv, tipo: 'min' }],
        function (ai) { return ai > aB && ai < ctx.abs(iRt) ? { min: Lv + 0.011 } : {}; });
      nivel = Lv; iIni = iT1;
    } else {
      // tendencia bajista: soporte ya tocado, sin volumen y con poco recorrido hasta el objetivo
      var Sv = r2(P), iS1 = rng.entero(10, 12), iB1 = iS1 + rng.entero(4, 5), iS2 = iB1 + rng.entero(4, 5), iB2 = iS2 + rng.entero(4, 5);
      iRt = iB2 + rng.entero(4, 6);
      var b0 = ctx.abs(iS1), b1 = ctx.abs(iRt);
      velas = C9.generar(rng, ctx, G.zigzag(rng, 0, ctx.abs(0), P + n(24, 30), P + n(5, 7), R0, 2).concat(C9.abs(ctx, [
        { i: iS1, p: Sv, tipo: 'min' }, { i: iB1, p: Sv + n(2, 2.6), tipo: 'max' }, { i: iS2, p: Sv, tipo: 'min' }, { i: iB2, p: Sv + n(1.6, 2.1), tipo: 'max' }, { i: iRt, p: Sv, tipo: 'min' }])),
        function (ai) { return ai > b0 && ai < b1 ? { min: Sv + 0.011 } : {}; });
      nivel = Sv; iIni = iS1;
    }
    var cC = velas[velas.length - 1].h + n(0.15, 0.35);
    C9.vela(velas, cC, cC + n(0.05, 0.15), Math.max(nivel + R0 * 0.05, velas[velas.length - 1].c - n(0.05, 0.12)));   // vela de confirmación
    var inv = r2(nivel - n(0.3, 0.5)), obj = cC + (cC - inv) * (cinco ? rng.rango(2.3, 2.8) : rng.rango(1.0, 1.4));
    velas = C9.resultado(rng, ctx, velas, inv, obj);
    var pv = {}; pv[iRt + 1] = cinco ? 2.4 : 0.5;
    return { velas: velas, iInicio: iIni, patronFin: iRt, iConfirmacion: iRt + 1, invalidacion: inv, objetivo: obj, picosVol: pv,
      claves: { RT: iRt, nivel: nivel, esperado: cinco ? 5 : 2, inicio: iIni }, variante: cinco ? 'caso 5/5, todo a favor' : 'caso 2/5, casi todo en contra' };
  }
  // los 5 puntos, calculados sobre el ejemplo visible
  function puntosConfluencia(ej) {
    var c = ej.candles, iC = ej.iConfirmacion, k = ej.claves, ind = ej.indic, v = c[iC], s = 0;
    for (var i = iC - 20; i < iC; i++) s += ind.vol[i];
    var rr = (ej.precioObjetivo - ej.precioEntrada) / (ej.precioEntrada - ej.precioInvalidacion);
    return [
      { punto: 'Tendencia mayor a favor (precio sobre la EMA 200 y EMA 50 > EMA 200)', ok: v.c > ind.ema200[iC] && ind.ema50[iC] > ind.ema200[iC] },
      { punto: 'Nivel clave: el precio apoya en un soporte o en un retesteo', ok: Math.abs(c[k.RT].l - k.nivel) <= 0.012 },
      { punto: 'Vela de confirmación (alcista, cierra sobre el máximo anterior)', ok: R.alcista(v) && v.c > c[iC - 1].h },
      { punto: 'Volumen acorde (más de 1,3× su media de 20 velas)', ok: ind.vol[iC] > 1.3 * s / 20 },
      { punto: 'R:R de al menos 1 : 2', ok: rr >= 2 }
    ];
  }
  function vConfluencia(ej) {
    var pts = puntosConfluencia(ej), nOk = pts.filter(function (x) { return x.ok; }).length, k = ej.claves, c = ej.candles, iC = ej.iConfirmacion;
    return [
      R.regla('Caso ' + k.esperado + '/5: el ejemplo cumple exactamente ' + k.esperado + ' puntos', nOk === k.esperado),
      R.regla('Hay un nivel clave tocado', pts[1].ok),
      R.regla('Hay una vela de confirmación', pts[2].ok),
      R.regla('Sin cierre bajo el stop', R.cierraMas(c, iC + 1, ej.precioInvalidacion, 'abajo') < 0, 'conf', !c[iC + 1])
    ];
  }
  leccion({
    id: 'confluencia', seccion: 9, orden: 11,
    nombre: 'Checklist de confluencia', nombreEn: 'Confluence Checklist',
    tipo: 'Contexto', sesgo: 'neutral', velas: null, fuerza: 'alta',
    resumen: 'Cinco puntos antes de entrar: tendencia, nivel, vela, volumen y R:R. Semáforo: 5/5 verde, 3–4 amarillo, ≤ 2 rojo.',
    queEs: 'Ningún patrón funciona siempre. Lo que más sube la probabilidad es que varias razones independientes apunten en la misma dirección: eso es la confluencia. Antes de entrar, repasa cinco puntos: tendencia mayor a favor (estructura o EMA 200), un nivel clave (soporte, resistencia o retesteo), una vela de confirmación, un volumen acorde y un R:R de al menos 1:2. El semáforo resume: 5/5 verde, 3–4 amarillo (con cautela), 2 o menos rojo (mejor no entrar). «Otro ejemplo» alterna un caso 5/5 y uno 2/5, calculados sobre el gráfico.',
    reglas: ['1. Tendencia mayor a favor (estructura / EMA 200)', '2. Nivel clave (soporte, resistencia, retesteo)', '3. Vela de confirmación', '4. Volumen acorde', '5. R:R de al menos 1:2', 'Semáforo: 5/5 verde · 3–4 amarillo · ≤ 2 rojo'],
    contexto: 'Se aplica antes de cada operación, sea cual sea el patrón.',
    confirmacion: 'La vela de confirmación en el nivel; el semáforo dice si merece la pena.',
    invalidacion: 'Un cierre bajo el stop (al otro lado del nivel).',
    objetivo: 'El que dé un R:R de al menos 1:2; si no llega, el punto 5 falla.',
    direccion: { flecha: '↔', texto: 'Cuantos más puntos a favor, más probabilidades; con 2 o menos, mejor no entrar.' },
    errores: ['Entrar con 2/5 porque «la vela es muy buena»', 'Contar dos veces la misma razón (dos indicadores que dicen lo mismo)', 'Olvidar el R:R: una buena señal con mal R:R no compensa'],
    relacionados: ['filtro-media-200', 'ruptura-retesteo', 'volumen-ruptura'],
    pasos: [
      '1. Contexto: se mira la tendencia mayor y dónde está el precio.',
      '2. Formación: el precio llega a un nivel clave.',
      '3. Confirmación: vela de confirmación; se cuentan los 5 puntos (semáforo).',
      '4. Resultado: con 5/5 el precio sigue a favor; con 2/5, aunque a veces salga bien, no compensa el riesgo.'
    ],
    pasosFalla: [
      '3. Entrada tras la vela de confirmación; el semáforo indica la calidad.',
      '4. Falla: cierre bajo el stop. Con pocos puntos a favor, esto pasa más a menudo.'
    ]
  }, {
    forma: formaConfluencia, mostrar: { ema: [50, 200], vol: true },
    extra: function (ej) { ej.confluencia = puntosConfluencia(ej); },
    dibujo: function (ej, velas, f) {
      return [{ tipo: 'nivel', precio: f.claves.nivel, desde: f.claves.inicio, hasta: velas.length - 1, color: 'estructura', etiqueta: 'Nivel clave', paso: 2 }];
    }
  }, vConfluencia);
})(globalThis.TE = globalThis.TE || {});
