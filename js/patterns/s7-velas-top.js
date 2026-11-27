/* Sección 7 — Velas con mejor estadística (Bulkowski). Archivo autónomo: registra su sección. */
(function (TE) {
  'use strict';
  var G = TE.gen, R = TE.rules, C = TE.patronesComunes;

  TE.registrarSeccion({ n: 7, titulo: 'Velas con mejor estadística', practica: true });

  // ---------- constructores (orientación alcista) ----------
  // Three Line Strike: tres bajistas escalonadas y una 4.ª alcista que las envuelve
  function patronTLS(rng, ctx) {
    var R0 = ctx.R, o = ctx.P, velas = [];
    for (var k = 0; k < 3; k++) {
      var c = o - R0 * rng.rango(0.8, 1.2);
      velas.push({ o: o, c: c, h: o + R0 * rng.rango(0.03, 0.15), l: c - R0 * rng.rango(0.02, 0.1) });
      o = c;
    }
    var o4 = velas[2].c - R0 * rng.rango(0.08, 0.25), c4 = velas[0].o + R0 * rng.rango(0.1, 0.4);
    velas.push({ o: o4, l: o4 - R0 * rng.rango(0.02, 0.1), c: c4, h: c4 + R0 * rng.rango(0.03, 0.15) });
    return { velas: velas, gaps: [3] };
  }
  // Bebé abandonado: doji aislado por dos gaps completos (mechas incluidas)
  function patronBebe(rng, ctx) {
    var R0 = ctx.R, b1 = R0 * rng.rango(1.5, 2.0);
    var v1 = G.vela({ o: ctx.P, dir: 'down', rango: b1 + R0 * rng.rango(0.05, 0.2), cuerpo: b1, mechaSup: R0 * rng.rango(0.03, 0.12), mechaInf: R0 * rng.rango(0.02, 0.08) });
    var h2 = v1.l - R0 * rng.rango(0.18, 0.4), o2 = h2 - R0 * rng.rango(0.1, 0.25);
    var v2 = { o: o2, c: o2, h: h2, l: o2 - R0 * rng.rango(0.1, 0.3) };
    var l3 = h2 + R0 * rng.rango(0.18, 0.4), o3 = l3 + R0 * rng.rango(0, 0.04), c3 = o3 + R0 * rng.rango(1.2, 1.8);
    return { velas: [v1, v2, { o: o3, l: l3, c: c3, h: c3 + R0 * rng.rango(0.03, 0.12) }], gaps: [1, 2] };
  }
  // Two Black Gapping en orientación alcista (se refleja): gap respecto a la vela previa y dos velas a favor
  function patronDosGap(rng, ctx) {
    var R0 = ctx.R, u = ctx.ultima;
    var o1 = u.h + R0 * rng.rango(0.25, 0.5), c1 = o1 + R0 * rng.rango(0.7, 1.1);
    var c2 = c1 + R0 * rng.rango(0.7, 1.1);
    return {
      velas: [{ o: o1, l: o1 - R0 * rng.rango(0, 0.04), c: c1, h: c1 + R0 * rng.rango(0.03, 0.15) },
        { o: c1, l: c1 - R0 * rng.rango(0.02, 0.1), c: c2, h: c2 + R0 * rng.rango(0.03, 0.15) }],
      gaps: [0]
    };
  }

  // ---------- validadores (orientación alcista) ----------
  function vTLS(ej) {
    var i0 = ej.patron[0], c = ej.candles, v = [c[i0], c[i0 + 1], c[i0 + 2]], v4 = c[i0 + 3], sig = c[ej.iConfirmacion];
    return [
      R.regla('Aparece tras una caída', R.tendenciaBajista(c, i0, 10)),
      R.regla('Tres velas bajistas seguidas', v.every(R.bajista)),
      R.regla('Cada una con un mínimo más bajo', v[1].l < v[0].l && v[2].l < v[1].l),
      R.regla('Cierran cerca de su mínimo', v.every(function (x) { return R.mechaInf(x) <= 0.25 * R.rango(x); })),
      R.regla('La 4.ª, alcista, abre por debajo del cierre de la 3.ª', R.alcista(v4) && v4.o < v[2].c),
      R.regla('La 4.ª cierra sobre la apertura de la 1.ª (envuelve las tres)', v4.c > v[0].o),
      R.regla('Confirmación: la siguiente cierra sobre el máximo de la 4.ª', sig && sig.c > v4.h, 'conf', !sig),
      R.regla('Sin cierre bajo el mínimo de la 4.ª', R.cierraMas(c, i0 + 4, v4.l, 'abajo') < 0, 'conf', !sig)
    ];
  }
  function vBebe(ej) {
    var i0 = ej.patron[0], c = ej.candles, v1 = c[i0], v2 = c[i0 + 1], v3 = c[i0 + 2], sig = c[ej.iConfirmacion];
    return [
      R.regla('Aparece tras una caída', R.tendenciaBajista(c, i0, 10)),
      R.regla('Vela 1 bajista y larga', R.bajista(v1) && R.cuerpo(v1) >= 1.5 * R.mediaCuerpos(c, i0, 10)),
      R.regla('Vela 2 es un doji', R.cuerpo(v2) <= 0.1 * R.rango(v2)),
      R.regla('Gap a la baja: el máximo del doji queda bajo el mínimo de la 1.ª', R.gapAbajo(v1, v2)),
      R.regla('Vela 3 alcista con gap al alza: su mínimo queda sobre el máximo del doji', R.alcista(v3) && R.gapArriba(v2, v3)),
      R.regla('La vela siguiente sigue por encima del máximo de la 3', sig && sig.c > v3.h, 'conf', !sig),
      R.regla('Sin cierre bajo el mínimo del doji', R.cierraMas(c, i0 + 3, v2.l, 'abajo') < 0, 'conf', !sig)
    ];
  }
  function vDosGap(ej) {
    var i0 = ej.patron[0], c = ej.candles, prev = c[i0 - 1], v1 = c[i0], v2 = c[i0 + 1], sig = c[ej.iConfirmacion];
    return [
      R.regla('Tras un suelo en tendencia bajista', R.tendenciaBajista(c, i0, 10)),
      R.regla('Gap al alza: el mínimo de la 1.ª queda sobre el máximo de la vela previa', R.gapArriba(prev, v1)),
      R.regla('Dos velas alcistas seguidas', R.alcista(v1) && R.alcista(v2)),
      R.regla('Máximos más altos', v2.h > v1.h),
      R.regla('Confirmación: cierre sobre el máximo de la 2.ª', sig && sig.c > v2.h, 'conf', !sig),
      R.regla('Sin cierre que rellene el gap', R.cierraMas(c, i0 + 2, prev.h, 'abajo') < 0, 'conf', !sig)
    ];
  }

  // ---------- dibujos ----------
  function dibujoTLS(ej, velas) {
    var i0 = ej.patron[0], out = [];
    for (var k = 0; k < 4; k++) out.push({ tipo: 'punto', i: i0 + k, precio: velas[i0 + k].l, texto: String(k + 1), paso: 2 });
    out.push({ tipo: 'nivel', precio: velas[i0].o, desde: i0, hasta: i0 + 4, etiqueta: 'Apertura vela 1', etiquetaCorta: 'Apertura 1', color: 'estructura', estilo: 'punteada', paso: 2 });
    return out;
  }
  function dibujoBebe(ej, velas) {
    var i0 = ej.patron[0], v1 = velas[i0], v2 = velas[i0 + 1], v3 = velas[i0 + 2];
    return [
      { tipo: 'zona', desde: i0, hasta: i0 + 1, pMin: v2.h, pMax: v1.l, color: 'estructura', etiqueta: 'Gaps', paso: 2 },
      { tipo: 'zona', desde: i0 + 1, hasta: i0 + 2, pMin: v2.h, pMax: v3.l, color: 'estructura', paso: 2 },
      { tipo: 'marca', i: i0 + 1, lado: 'abajo', texto: 'Isla', color: 'resaltar', paso: 2 }
    ];
  }
  function dibujoDosGap(ej, velas) {
    var i0 = ej.patron[0], prev = velas[i0 - 1], iExt = i0 - 1;
    for (var i = Math.max(0, i0 - 8); i < i0; i++) if (velas[i].l < velas[iExt].l) iExt = i;
    return [
      { tipo: 'zona', desde: i0 - 1, hasta: i0, pMin: prev.h, pMax: velas[i0].l, color: 'estructura', etiqueta: 'Gap', paso: 2 },
      { tipo: 'marca', i: iExt, lado: 'abajo', texto: 'Suelo', textoEspejo: 'Techo', color: 'resaltar', paso: 1 }
    ].concat(C.puntos(ej, velas, 2));
  }

  var FUENTE_ERROR = 'Fiarse solo del dato: es una frecuencia histórica en acciones de EE. UU., no una garantía';

  // ---------------------------------------------------------------- 50. Three Line Strike Alcista
  TE.registrar({
    id: 'three-line-strike-alcista', seccion: 7, orden: 1,
    nombre: 'Three Line Strike Alcista', nombreEn: 'Three Line Strike (Bulkowski: «bearish»)',
    tipo: 'Reversión', sesgo: 'alcista', velas: 4, fuerza: 'alta',
    datos: { tipo: 'vela', pct: 84, resultado: 'Giro alcista', top: 1 },
    resumen: 'Tres velas bajistas escalonadas y una cuarta alcista que las envuelve a todas.',
    queEs: 'Tras una caída aparecen tres velas bajistas seguidas, cada una con un mínimo más bajo y cerrando cerca de su mínimo: parece que la caída no tiene fin. Entonces la cuarta vela abre todavía más abajo, pero se da la vuelta y cierra por encima de la apertura de la primera, borrando de un golpe las tres. Bulkowski la clasifica como «bearish» por su nombre clásico, pero en sus datos lo que más se repite es el giro al alza. ' + C.NOTA_GAP,
    reglas: ['Aparece después de una caída', 'Tres velas bajistas seguidas, cada una con un mínimo más bajo y cierre cerca de su mínimo', 'La 4.ª vela es alcista y abre por debajo del cierre de la 3.ª', 'La 4.ª cierra por encima de la apertura de la 1.ª: envuelve las tres'],
    contexto: 'Necesita una caída previa clara.',
    confirmacion: 'La vela siguiente cierra por encima del máximo de la 4.ª vela.',
    invalidacion: 'Un cierre por debajo del mínimo de la 4.ª vela.',
    objetivo: 'Sin objetivo medido: la resistencia previa o una relación 2:1 sobre el riesgo.',
    direccion: { flecha: '↑', texto: 'En el estudio de Bulkowski suele girar al alza, pese a su nombre.' },
    errores: [
      'Fiarse del nombre clásico, que sugiere continuación bajista: los datos dicen giro',
      'Aceptar una 4.ª vela que no supera la apertura de la 1.ª',
      FUENTE_ERROR
    ],
    relacionados: ['three-line-strike-bajista', 'envolvente-alcista', 'three-outside-up'],
    pasos: [
      '1. Contexto: el precio viene cayendo.',
      '2. Formación: tres bajistas escalonadas y una 4.ª vela alcista que las envuelve a todas.',
      '3. Confirmación: la vela siguiente cierra por encima del máximo de la 4.ª.',
      '4. Resultado: el precio gira al alza; el stop va bajo el mínimo de la 4.ª.'
    ],
    pasosFalla: [
      '3. Sin confirmación: la vela siguiente no supera el máximo de la 4.ª.',
      '4. Falla: cierre bajo el mínimo de la 4.ª vela: se sale.'
    ],
    build: function (rng, opts) {
      return G.ejemploVelas(rng, opts, { n: 4, previa: 'baja', sesgo: 'alcista', patron: patronTLS, niveles: function (pv) { return { confirmar: pv[3].h, invalidacion: pv[3].l }; }, dibujo: dibujoTLS });
    },
    validar: vTLS
  });

  // ---------------------------------------------------------------- 51. Three Line Strike Bajista
  TE.registrar({
    id: 'three-line-strike-bajista', seccion: 7, orden: 2,
    nombre: 'Three Line Strike Bajista', nombreEn: 'Three Line Strike (Bulkowski: «bullish»)',
    tipo: 'Reversión', sesgo: 'bajista', velas: 4, fuerza: 'media',
    datos: { tipo: 'vela', pct: 65, resultado: 'Giro bajista', top: 2 },
    resumen: 'Tres velas alcistas escalonadas y una cuarta bajista que las borra a todas.',
    queEs: 'Es el espejo del Three Line Strike Alcista. Tras una subida aparecen tres velas alcistas seguidas, cada una con un máximo más alto. La cuarta abre por encima del cierre de la tercera, pero cae y cierra por debajo de la apertura de la primera, deshaciendo todo el avance. Su nombre clásico sugiere continuación alcista; en los datos de Bulkowski predomina el giro a la baja. ' + C.NOTA_GAP,
    reglas: ['Aparece después de una subida', 'Tres velas alcistas seguidas, cada una con un máximo más alto y cierre cerca de su máximo', 'La 4.ª vela es bajista y abre por encima del cierre de la 3.ª', 'La 4.ª cierra por debajo de la apertura de la 1.ª: envuelve las tres'],
    contexto: 'Necesita una subida previa clara.',
    confirmacion: 'La vela siguiente cierra por debajo del mínimo de la 4.ª vela.',
    invalidacion: 'Un cierre por encima del máximo de la 4.ª vela.',
    objetivo: 'Sin objetivo medido: el soporte previo o una relación 2:1 sobre el riesgo.',
    direccion: { flecha: '↓', texto: 'En el estudio de Bulkowski suele girar a la baja, pese a su nombre.' },
    errores: [
      'Fiarse del nombre clásico, que sugiere continuación alcista: los datos dicen giro',
      'Aceptar una 4.ª vela que no pierde la apertura de la 1.ª',
      FUENTE_ERROR
    ],
    relacionados: ['three-line-strike-alcista', 'envolvente-bajista', 'three-outside-down'],
    pasos: [
      '1. Contexto: el precio viene subiendo.',
      '2. Formación: tres alcistas escalonadas y una 4.ª vela bajista que las envuelve a todas.',
      '3. Confirmación: la vela siguiente cierra por debajo del mínimo de la 4.ª.',
      '4. Resultado: el precio gira a la baja; el stop va sobre el máximo de la 4.ª.'
    ],
    pasosFalla: [
      '3. Sin confirmación: la vela siguiente no pierde el mínimo de la 4.ª.',
      '4. Falla: cierre sobre el máximo de la 4.ª vela: se sale.'
    ],
    build: function (rng, opts) {
      return G.ejemploVelas(rng, opts, { n: 4, previa: 'baja', sesgo: 'bajista', patron: patronTLS, niveles: function (pv) { return { confirmar: pv[3].h, invalidacion: pv[3].l }; }, dibujo: dibujoTLS });
    },
    validar: function (ej) {
      return R.validarComo(ej, vTLS, ['Aparece tras una subida', 'Tres velas alcistas seguidas', 'Cada una con un máximo más alto', 'Cierran cerca de su máximo',
        'La 4.ª, bajista, abre por encima del cierre de la 3.ª', 'La 4.ª cierra bajo la apertura de la 1.ª (envuelve las tres)',
        'Confirmación: la siguiente cierra bajo el mínimo de la 4.ª', 'Sin cierre sobre el máximo de la 4.ª']);
    }
  });

  // ---------------------------------------------------------------- 52. Bebé Abandonado Alcista
  TE.registrar({
    id: 'bebe-abandonado-alcista', seccion: 7, orden: 3,
    nombre: 'Bebé Abandonado Alcista', nombreEn: 'Bullish Abandoned Baby',
    tipo: 'Reversión', sesgo: 'alcista', velas: 3, fuerza: 'alta',
    datos: { tipo: 'vela', pct: 70, resultado: 'Giro alcista', top: 8 },
    resumen: 'Un doji aislado entre dos gaps completos: la caída se queda «abandonada» en una isla.',
    queEs: 'Es una versión extrema de la Estrella Doji de la Mañana. Tras una vela bajista larga, el precio abre con un gap a la baja y forma un doji que queda completamente aislado: ni su mecha toca la vela anterior. Después llega otro gap, ahora al alza, y una vela alcista. El doji queda solo en una «isla» y los vendedores, atrapados abajo. Es muy raro y casi solo aparece en acciones, porque necesita dos gaps completos. ' + C.NOTA_GAP,
    reglas: ['Aparece después de una caída', 'Vela 1: bajista y larga', 'Vela 2: doji aislado con gap a la baja (su máximo queda bajo el mínimo de la 1.ª, mechas incluidas)', 'Vela 3: alcista con gap al alza (su mínimo queda sobre el máximo del doji)'],
    contexto: 'Necesita una caída previa. Muy raro: casi solo en acciones.',
    confirmacion: 'La propia vela 3, que deja al doji aislado.',
    invalidacion: 'Un cierre por debajo del mínimo del doji.',
    objetivo: 'Sin objetivo medido: la resistencia previa o una relación 2:1 sobre el riesgo.',
    direccion: { flecha: '↑', texto: 'Suele girar al alza mientras el precio no vuelva bajo la isla.' },
    errores: [
      'Aceptar gaps que solo separan los cuerpos: aquí ni las mechas se tocan',
      'Buscarlo en cripto o forex, donde casi no hay gaps',
      'Confundirlo con la Estrella Doji de la Mañana, que no exige gaps completos'
    ],
    relacionados: ['bebe-abandonado-bajista', 'estrella-doji-manana', 'estrella-manana'],
    pasos: [
      '1. Contexto: el precio viene cayendo.',
      '2. Formación: vela bajista larga, doji aislado por un gap a la baja y vela alcista tras un gap al alza.',
      '3. Continuación: la vela siguiente sigue por encima del máximo de la vela 3.',
      '4. Resultado: el precio gira al alza; el stop va bajo el mínimo del doji.'
    ],
    pasosFalla: [
      '3. Primer aviso: la vela siguiente no consigue seguir subiendo.',
      '4. Falla: cierre bajo el mínimo del doji. La isla no aguantó: se sale.'
    ],
    build: function (rng, opts) {
      return G.ejemploVelas(rng, opts, { n: 3, previa: 'baja', sesgo: 'alcista', patron: patronBebe, niveles: function (pv) { return { confirmar: pv[2].h, invalidacion: pv[1].l }; }, dibujo: dibujoBebe });
    },
    validar: vBebe
  });

  // ---------------------------------------------------------------- 53. Bebé Abandonado Bajista
  TE.registrar({
    id: 'bebe-abandonado-bajista', seccion: 7, orden: 4,
    nombre: 'Bebé Abandonado Bajista', nombreEn: 'Bearish Abandoned Baby',
    tipo: 'Reversión', sesgo: 'bajista', velas: 3, fuerza: 'alta',
    resumen: 'Un doji aislado en lo alto entre dos gaps completos: la subida se queda en una isla.',
    queEs: 'Es el espejo del Bebé Abandonado Alcista. Tras una vela alcista larga, el precio abre con un gap al alza y forma un doji completamente aislado. Después llega un gap a la baja y una vela bajista. El doji queda solo en una isla en lo alto y los compradores, atrapados arriba. Es muy raro y casi solo aparece en acciones. ' + C.NOTA_GAP,
    reglas: ['Aparece después de una subida', 'Vela 1: alcista y larga', 'Vela 2: doji aislado con gap al alza (su mínimo queda sobre el máximo de la 1.ª, mechas incluidas)', 'Vela 3: bajista con gap a la baja (su máximo queda bajo el mínimo del doji)'],
    contexto: 'Necesita una subida previa. Muy raro: casi solo en acciones.',
    confirmacion: 'La propia vela 3, que deja al doji aislado.',
    invalidacion: 'Un cierre por encima del máximo del doji.',
    objetivo: 'Sin objetivo medido: el soporte previo o una relación 2:1 sobre el riesgo.',
    direccion: { flecha: '↓', texto: 'Suele girar a la baja mientras el precio no vuelva sobre la isla.' },
    errores: [
      'Aceptar gaps que solo separan los cuerpos: aquí ni las mechas se tocan',
      'Buscarlo en cripto o forex, donde casi no hay gaps',
      'Confundirlo con la Estrella Doji de la Tarde, que no exige gaps completos'
    ],
    relacionados: ['bebe-abandonado-alcista', 'estrella-doji-tarde', 'estrella-tarde'],
    pasos: [
      '1. Contexto: el precio viene subiendo.',
      '2. Formación: vela alcista larga, doji aislado por un gap al alza y vela bajista tras un gap a la baja.',
      '3. Continuación: la vela siguiente sigue por debajo del mínimo de la vela 3.',
      '4. Resultado: el precio gira a la baja; el stop va sobre el máximo del doji.'
    ],
    pasosFalla: [
      '3. Primer aviso: la vela siguiente no consigue seguir cayendo.',
      '4. Falla: cierre sobre el máximo del doji. La isla no aguantó: se sale.'
    ],
    build: function (rng, opts) {
      return G.ejemploVelas(rng, opts, { n: 3, previa: 'baja', sesgo: 'bajista', patron: patronBebe, niveles: function (pv) { return { confirmar: pv[2].h, invalidacion: pv[1].l }; }, dibujo: dibujoBebe });
    },
    validar: function (ej) {
      return R.validarComo(ej, vBebe, ['Aparece tras una subida', 'Vela 1 alcista y larga', 'Vela 2 es un doji', 'Gap al alza: el mínimo del doji queda sobre el máximo de la 1.ª',
        'Vela 3 bajista con gap a la baja: su máximo queda bajo el mínimo del doji', 'La vela siguiente sigue por debajo del mínimo de la 3', 'Sin cierre sobre el máximo del doji']);
    }
  });

  // ---------------------------------------------------------------- 54. Dos Velas Negras con Gap
  TE.registrar({
    id: 'dos-velas-negras-gap', seccion: 7, orden: 5,
    nombre: 'Dos Velas Negras con Gap', nombreEn: 'Two Black Gapping',
    tipo: 'Continuación', sesgo: 'bajista', velas: 2, fuerza: 'media',
    datos: { tipo: 'vela', pct: 68, resultado: 'Continuación bajista', top: 9 },
    resumen: 'Tras un techo, un gap a la baja y dos velas bajistas seguidas con mínimos más bajos.',
    queEs: 'Después de un techo marcado en una tendencia alcista, el precio abre con un gap a la baja respecto a la vela anterior y forma dos velas bajistas seguidas, cada una con un mínimo más bajo. El hueco muestra que los vendedores entraron de golpe; las dos velas siguientes, que no hubo rebote. La vela previa al gap sirve de contexto: mientras el gap no se rellene, la presión vendedora sigue. ' + C.NOTA_GAP,
    reglas: ['Aparece tras un techo marcado en una tendencia alcista', 'Gap a la baja: el máximo de la 1.ª vela queda bajo el mínimo de la vela previa', 'Dos velas bajistas seguidas', 'Cada una con un mínimo más bajo'],
    contexto: 'Necesita un techo previo visible; la vela anterior al gap es el contexto.',
    confirmacion: 'Un cierre por debajo del mínimo de la 2.ª vela.',
    invalidacion: 'Un cierre que rellena el gap (por encima del mínimo de la vela previa).',
    objetivo: 'Sin objetivo medido: el siguiente soporte o una relación 2:1 sobre el riesgo.',
    direccion: { flecha: '↓', texto: 'Suele seguir cayendo mientras el gap no se rellene.' },
    errores: [
      'Ignorar el gap: sin hueco respecto a la vela previa no es este patrón',
      'Buscarlo sin un techo previo claro',
      FUENTE_ERROR
    ],
    relacionados: ['kicker-bajista', 'tasuki-gap-bajista', 'tres-cuervos-negros'],
    pasos: [
      '1. Contexto: el precio sube y marca un techo.',
      '2. Formación: gap a la baja y dos velas bajistas seguidas con mínimos más bajos.',
      '3. Confirmación: una vela cierra por debajo del mínimo de la 2.ª.',
      '4. Resultado: la caída continúa; el stop va sobre el gap.'
    ],
    pasosFalla: [
      '3. Sin confirmación: el precio no pierde el mínimo de la 2.ª vela.',
      '4. Falla: un cierre rellena el gap: se sale.'
    ],
    build: function (rng, opts) {
      return G.ejemploVelas(rng, opts, {
        n: 2, previa: 'baja', sesgo: 'bajista', patronDespues: true, patron: patronDosGap,
        niveles: function (pv, ctx) { return { confirmar: pv[1].h, invalidacion: G.r2(ctx.ultima.h) }; }, dibujo: dibujoDosGap
      });
    },
    validar: function (ej) {
      return R.validarComo(ej, vDosGap, ['Tras un techo en tendencia alcista', 'Gap a la baja: el máximo de la 1.ª queda bajo el mínimo de la vela previa', 'Dos velas bajistas seguidas',
        'Mínimos más bajos', 'Confirmación: cierre bajo el mínimo de la 2.ª', 'Sin cierre que rellene el gap']);
    }
  });
})(globalThis.TE = globalThis.TE || {});
