/* Sección 3 — Secuencias de velas. Los bajistas se construyen como espejo del alcista. */
(function (TE) {
  'use strict';
  var G = TE.gen, R = TE.rules, C = TE.patronesComunes;

  // ---------- constructores (orientación alcista) ----------
  // Estrella: doji = true -> la vela 2 es un doji (apertura = cierre)
  function patronEstrella(rng, ctx, doji) {
    var R0 = ctx.R;
    var b1 = R0 * rng.rango(1.5, 2.1);
    var v1 = G.vela({ o: ctx.P, dir: 'down', rango: b1 + R0 * rng.rango(0.06, 0.3), cuerpo: b1, mechaSup: R0 * rng.rango(0.02, 0.15), mechaInf: R0 * rng.rango(0.02, 0.15) });
    var b2 = doji ? 0 : R0 * rng.rango(0.12, 0.3);
    var top2 = v1.c - R0 * rng.rango(0.1, 0.22);
    var up2 = rng.chance(0.5);
    var o2 = up2 ? top2 - b2 : top2, c2 = up2 ? top2 : top2 - b2;
    var v2 = { o: o2, c: c2, h: top2 + R0 * (doji ? rng.rango(0.15, 0.3) : rng.rango(0.06, 0.2)), l: Math.min(o2, c2) - R0 * (doji ? rng.rango(0.15, 0.35) : rng.rango(0.1, 0.35)) };
    var gap3 = rng.chance(0.5);
    var o3 = gap3 ? top2 + R0 * rng.rango(0.04, 0.12) : c2;
    var c3 = (v1.o + v1.c) / 2 + b1 * rng.rango(0.12, 0.38);
    var v3 = { o: o3, c: c3, h: c3 + R0 * rng.rango(0.02, 0.15), l: Math.min(o3, c3) - R0 * rng.rango(0.02, 0.12) };
    return { velas: [v1, v2, v3], gaps: gap3 ? [1, 2] : [1] };
  }
  function dibujoEstrella(ej, velas) {
    var i0 = ej.patron[0], v1 = velas[i0];
    return C.puntos(ej, velas, 3).concat([
      { tipo: 'nivel', precio: G.r2((v1.o + v1.c) / 2), desde: i0, hasta: i0 + 3, etiqueta: '50 % vela 1', color: 'estructura', estilo: 'punteada', paso: 2 }
    ]);
  }
  var nivelesEstrella = function (pv) { return { confirmar: pv[2].c, invalidacion: pv[1].l, pisoConf: pv[2].l }; };

  function patronSoldados(rng, ctx) {
    var R0 = ctx.R, velas = [], o = ctx.P;
    for (var k = 0; k < 3; k++) {
      var b = R0 * rng.rango(1.2, 1.7), c = o + b;
      velas.push({ o: o, c: c, h: c + R0 * rng.rango(0.02, 0.15), l: o - R0 * rng.rango(0.02, 0.15) });
      o = c;
    }
    return { velas: velas };
  }

  // ---------- validadores (orientación alcista) ----------
  function vEstrella(ej, doji) {
    var i0 = ej.patron[0], c = ej.candles, v1 = c[i0], v2 = c[i0 + 1], v3 = c[i0 + 2], sig = c[ej.iConfirmacion];
    return [
      R.regla('Aparece tras una caída', R.tendenciaBajista(c, i0, 10)),
      R.regla('Vela 1 bajista y larga', R.bajista(v1) && R.cuerpo(v1) >= 1.5 * R.mediaCuerpos(c, i0, 10)),
      doji ? R.regla('Vela 2 es un doji (cuerpo ≤ 10 % de su rango)', R.cuerpo(v2) <= 0.1 * R.rango(v2))
        : R.regla('Vela 2 de cuerpo pequeño', R.cuerpo(v2) <= 0.35 * R.cuerpo(v1)),
      R.regla('Vela 2 por debajo del cuerpo de la 1 (gap)', R.gapCuerposAbajo(v1, v2)),
      R.regla('Vela 3 alcista, cierra sobre el 50 % de la vela 1', R.alcista(v3) && v3.c > R.medioCuerpo(v1)),
      R.regla('Confirmación: la siguiente sube sin perder el mínimo de la 3', sig && sig.c > v3.c && sig.l >= v3.l - R.EPS, 'conf', !sig),
      R.regla('Sin cierre bajo el mínimo de la vela 2', R.cierraMas(c, i0 + 3, v2.l, 'abajo') < 0, 'conf', !sig)
    ];
  }
  function textosEstrellaTarde(doji) {
    return ['Aparece tras una subida', 'Vela 1 alcista y larga', doji ? 'Vela 2 es un doji (cuerpo ≤ 10 % de su rango)' : 'Vela 2 de cuerpo pequeño',
      'Vela 2 por encima del cuerpo de la 1 (gap)', 'Vela 3 bajista, cierra bajo el 50 % de la vela 1',
      'Confirmación: la siguiente cae sin superar el máximo de la 3', 'Sin cierre sobre el máximo de la vela 2'];
  }
  function vSoldados(ej) {
    var i0 = ej.patron[0], c = ej.candles, v = [c[i0], c[i0 + 1], c[i0 + 2]], sig = c[ej.iConfirmacion];
    var media = R.mediaCuerpos(c, i0, 10), m3 = R.medioCuerpo(v[2]);
    var abreDentro = [1, 2].every(function (k) { return v[k].o >= R.cuerpoMin(v[k - 1]) - R.EPS && v[k].o <= R.cuerpoMax(v[k - 1]) + R.EPS; });
    return [
      R.regla('Aparece tras una caída o lateralidad', !R.tendenciaAlcista(c, i0, 10)),
      R.regla('Tres velas alcistas largas seguidas', v.every(function (x) { return R.alcista(x) && R.cuerpo(x) >= 1.2 * media; })),
      R.regla('Cada una abre dentro del cuerpo de la anterior', abreDentro),
      R.regla('Cierres crecientes', v[1].c > v[0].c && v[2].c > v[1].c),
      R.regla('Cierran cerca del máximo (mechas cortas)', v.every(function (x) { return R.mechaSup(x) <= 0.2 * R.rango(x); })),
      R.regla('Confirmación: la siguiente no pierde el 50 % de la 3.ª', sig && sig.c > m3 && sig.l >= m3 - R.EPS, 'conf', !sig),
      R.regla('Sin cierre bajo la apertura de la 1.ª', R.cierraMas(c, i0 + 3, v[0].o, 'abajo') < 0, 'conf', !sig)
    ];
  }

  var NOTA = C.NOTA_GAP;

  function estrella(def, doji, sesgo) {
    def.build = function (rng, opts) {
      return G.ejemploVelas(rng, opts, {
        n: 3, previa: 'baja', sesgo: sesgo, patron: function (r, ctx) { return patronEstrella(r, ctx, doji); },
        niveles: nivelesEstrella, dibujo: dibujoEstrella
      });
    };
    def.validar = sesgo === 'alcista' ? function (ej) { return vEstrella(ej, doji); }
      : function (ej) { return R.validarComo(ej, function (e) { return vEstrella(e, doji); }, textosEstrellaTarde(doji)); };
    return TE.registrar(def);
  }

  // ---------------------------------------------------------------- 21. Estrella de la Mañana
  estrella({
    id: 'estrella-manana', seccion: 3, orden: 1,
    nombre: 'Estrella de la Mañana', nombreEn: 'Morning Star',
    tipo: 'Reversión', sesgo: 'alcista', velas: 3, fuerza: 'alta',
    resumen: 'Tres velas al final de una caída: bajista larga, vela pequeña abajo y alcista larga que recupera.',
    queEs: 'Es una secuencia de tres velas que marca el paso del control de los vendedores a los compradores. Primero una vela bajista larga confirma la caída. Después aparece una vela pequeña separada hacia abajo: el mercado duda. Por último una vela alcista larga cierra por encima de la mitad del cuerpo de la primera, y eso muestra que los compradores tomaron el control. ' + NOTA,
    reglas: ['Aparece después de una caída', 'Vela 1: bajista y larga', 'Vela 2: cuerpo pequeño, por debajo del cuerpo de la 1 (con gap)', 'Vela 3: alcista y larga, cierra por encima del 50 % del cuerpo de la vela 1'],
    contexto: 'Necesita una tendencia bajista previa clara.',
    confirmacion: 'La propia vela 3, más una vela siguiente que no pierde el mínimo de la vela 3.',
    invalidacion: 'Un cierre por debajo del mínimo de la vela 2 (la «estrella»).',
    objetivo: 'Sin objetivo medido: la resistencia previa o una relación 2:1 sobre el riesgo (entrada − mínimo de la vela 2).',
    direccion: { flecha: '↑', texto: 'Suele girar al alza mientras el precio se mantenga sobre el mínimo de la estrella.' },
    errores: ['Aceptar una vela 3 que no llega a la mitad del cuerpo de la vela 1', 'Que la vela 2 tenga un cuerpo grande: debe ser pequeña (indecisión)', 'Buscarla sin caída previa'],
    relacionados: ['estrella-tarde', 'estrella-doji-manana', 'envolvente-alcista'],
    pasos: [
      '1. Contexto: el precio viene cayendo.',
      '2. Formación: bajista larga, estrella pequeña abajo y alcista larga que cierra sobre el 50 % de la vela 1.',
      '3. Confirmación: la vela siguiente sube y no pierde el mínimo de la vela 3.',
      '4. Resultado: el precio gira al alza; el stop va bajo el mínimo de la estrella.'
    ],
    pasosFalla: [
      '3. Sin confirmación: la vela siguiente no consigue seguir subiendo.',
      '4. Falla: el precio cierra bajo el mínimo de la estrella (vela 2). Señal invalidada: se sale.'
    ]
  }, false, 'alcista');

  // ---------------------------------------------------------------- 22. Estrella de la Tarde
  estrella({
    id: 'estrella-tarde', seccion: 3, orden: 2,
    datos: { tipo: 'vela', pct: 72, resultado: 'Giro bajista', top: 4 },
    nombre: 'Estrella de la Tarde', nombreEn: 'Evening Star',
    tipo: 'Reversión', sesgo: 'bajista', velas: 3, fuerza: 'alta',
    resumen: 'Tres velas al final de una subida: alcista larga, vela pequeña arriba y bajista larga que cae.',
    queEs: 'Es el espejo de la Estrella de la Mañana. Una vela alcista larga continúa la subida; después aparece una vela pequeña separada hacia arriba, señal de duda; por último una vela bajista larga cierra por debajo de la mitad del cuerpo de la primera. El control pasa de los compradores a los vendedores. ' + NOTA,
    reglas: ['Aparece después de una subida', 'Vela 1: alcista y larga', 'Vela 2: cuerpo pequeño, por encima del cuerpo de la 1 (con gap)', 'Vela 3: bajista y larga, cierra por debajo del 50 % del cuerpo de la vela 1'],
    contexto: 'Necesita una tendencia alcista previa clara.',
    confirmacion: 'La propia vela 3, más una vela siguiente que no supera el máximo de la vela 3.',
    invalidacion: 'Un cierre por encima del máximo de la vela 2 (la «estrella»).',
    objetivo: 'Sin objetivo medido: el soporte previo o una relación 2:1 sobre el riesgo (máximo de la vela 2 − entrada).',
    direccion: { flecha: '↓', texto: 'Suele girar a la baja mientras el precio se mantenga bajo el máximo de la estrella.' },
    errores: ['Aceptar una vela 3 que no llega a la mitad del cuerpo de la vela 1', 'Que la vela 2 tenga un cuerpo grande', 'Buscarla sin subida previa'],
    relacionados: ['estrella-manana', 'estrella-doji-tarde', 'envolvente-bajista'],
    pasos: [
      '1. Contexto: el precio viene subiendo.',
      '2. Formación: alcista larga, estrella pequeña arriba y bajista larga que cierra bajo el 50 % de la vela 1.',
      '3. Confirmación: la vela siguiente cae y no supera el máximo de la vela 3.',
      '4. Resultado: el precio gira a la baja; el stop va sobre el máximo de la estrella.'
    ],
    pasosFalla: [
      '3. Sin confirmación: la vela siguiente no consigue seguir cayendo.',
      '4. Falla: el precio cierra sobre el máximo de la estrella. Señal invalidada: se sale.'
    ]
  }, false, 'bajista');

  // ---------------------------------------------------------------- 23. Estrella Doji de la Mañana
  estrella({
    id: 'estrella-doji-manana', seccion: 3, orden: 3,
    nombre: 'Estrella Doji de la Mañana', nombreEn: 'Morning Doji Star',
    tipo: 'Reversión', sesgo: 'alcista', velas: 3, fuerza: 'alta',
    resumen: 'Como la Estrella de la Mañana, pero la vela del medio es un doji: indecisión máxima.',
    queEs: 'Es una Estrella de la Mañana en la que la vela central es un doji: abre y cierra prácticamente al mismo precio. Ese doji separado hacia abajo marca el punto de máxima indecisión, justo cuando la caída se agota. Si la tercera vela recupera con fuerza, la señal se considera más fuerte que la estrella normal. ' + NOTA,
    reglas: ['Aparece después de una caída', 'Vela 1: bajista y larga', 'Vela 2: doji, por debajo del cuerpo de la 1 (con gap)', 'Vela 3: alcista y larga, cierra por encima del 50 % del cuerpo de la vela 1'],
    contexto: 'Necesita una tendencia bajista previa clara.',
    confirmacion: 'La propia vela 3, más una vela siguiente que no pierde el mínimo de la vela 3.',
    invalidacion: 'Un cierre por debajo del mínimo del doji.',
    objetivo: 'Sin objetivo medido: la resistencia previa o una relación 2:1 sobre el riesgo.',
    direccion: { flecha: '↑', texto: 'Suele girar al alza mientras el precio no pierda el mínimo del doji.' },
    errores: ['Llamar doji a una vela con cuerpo visible', 'Olvidar que la vela 3 debe cerrar sobre la mitad de la vela 1', 'Buscarla sin caída previa'],
    relacionados: ['estrella-manana', 'estrella-doji-tarde', 'doji-libelula'],
    pasos: [
      '1. Contexto: el precio viene cayendo.',
      '2. Formación: bajista larga, doji separado abajo y alcista larga que cierra sobre el 50 % de la vela 1.',
      '3. Confirmación: la vela siguiente sube y no pierde el mínimo de la vela 3.',
      '4. Resultado: el precio gira al alza; el stop va bajo el mínimo del doji.'
    ],
    pasosFalla: [
      '3. Sin confirmación: la vela siguiente no consigue seguir subiendo.',
      '4. Falla: el precio cierra bajo el mínimo del doji. Señal invalidada: se sale.'
    ]
  }, true, 'alcista');

  // ---------------------------------------------------------------- 24. Estrella Doji de la Tarde
  estrella({
    id: 'estrella-doji-tarde', seccion: 3, orden: 4,
    nombre: 'Estrella Doji de la Tarde', nombreEn: 'Evening Doji Star',
    tipo: 'Reversión', sesgo: 'bajista', velas: 3, fuerza: 'alta',
    resumen: 'Como la Estrella de la Tarde, pero la vela del medio es un doji: indecisión en lo alto.',
    queEs: 'Es una Estrella de la Tarde cuya vela central es un doji. Tras una subida, ese doji separado hacia arriba muestra que compradores y vendedores quedaron empatados justo en lo alto. La tercera vela, bajista y larga, confirma que los vendedores ganaron el pulso. ' + NOTA,
    reglas: ['Aparece después de una subida', 'Vela 1: alcista y larga', 'Vela 2: doji, por encima del cuerpo de la 1 (con gap)', 'Vela 3: bajista y larga, cierra por debajo del 50 % del cuerpo de la vela 1'],
    contexto: 'Necesita una tendencia alcista previa clara.',
    confirmacion: 'La propia vela 3, más una vela siguiente que no supera el máximo de la vela 3.',
    invalidacion: 'Un cierre por encima del máximo del doji.',
    objetivo: 'Sin objetivo medido: el soporte previo o una relación 2:1 sobre el riesgo.',
    direccion: { flecha: '↓', texto: 'Suele girar a la baja mientras el precio no supere el máximo del doji.' },
    errores: ['Llamar doji a una vela con cuerpo visible', 'Olvidar que la vela 3 debe cerrar bajo la mitad de la vela 1', 'Buscarla sin subida previa'],
    relacionados: ['estrella-tarde', 'estrella-doji-manana', 'doji-lapida'],
    pasos: [
      '1. Contexto: el precio viene subiendo.',
      '2. Formación: alcista larga, doji separado arriba y bajista larga que cierra bajo el 50 % de la vela 1.',
      '3. Confirmación: la vela siguiente cae y no supera el máximo de la vela 3.',
      '4. Resultado: el precio gira a la baja; el stop va sobre el máximo del doji.'
    ],
    pasosFalla: [
      '3. Sin confirmación: la vela siguiente no consigue seguir cayendo.',
      '4. Falla: el precio cierra sobre el máximo del doji. Señal invalidada: se sale.'
    ]
  }, true, 'bajista');

  // ---------------------------------------------------------------- 25. Tres Soldados Blancos
  var nivelesSoldados = function (pv) { var m = (pv[2].o + pv[2].c) / 2; return { confirmar: m, pisoConf: m, invalidacion: pv[0].o }; };
  TE.registrar({
    id: 'tres-soldados-blancos', seccion: 3, orden: 5,
    nombre: 'Tres Soldados Blancos', nombreEn: 'Three White Soldiers',
    tipo: 'Reversión', sesgo: 'alcista', velas: 3, fuerza: 'alta',
    resumen: 'Tres velas alcistas largas seguidas, cada una cerrando más arriba y cerca de su máximo.',
    queEs: 'Son tres velas alcistas largas consecutivas que avanzan como soldados en fila. Cada una abre dentro del cuerpo de la anterior (o en su cierre) y cierra cerca de su máximo, con cierres cada vez más altos y mechas cortas. Tras una caída o una lateralidad, muestran que los compradores tomaron el control de forma sostenida, no en un solo arrebato.',
    reglas: ['Aparece tras una caída o una lateralidad', 'Tres velas alcistas largas seguidas', 'Cada una abre dentro del cuerpo de la anterior', 'Cierres crecientes, cada uno cerca del máximo', 'Mechas cortas'],
    contexto: 'Funciona como giro tras una caída o como salida de una lateralidad.',
    confirmacion: 'La vela siguiente no pierde el 50 % del cuerpo de la 3.ª vela.',
    invalidacion: 'Un cierre por debajo de la apertura de la 1.ª vela.',
    objetivo: 'Sin objetivo medido: la resistencia previa; tras un avance así es normal una pausa.',
    direccion: { flecha: '↑', texto: 'Suele seguir subiendo, aunque tras tres velas fuertes es normal una pausa.' },
    errores: [
      'Aceptar velas que se encogen o con mechas superiores largas: es debilidad',
      'Comprar en el máximo de la 3.ª vela sin esperar un respiro',
      'Buscarlo en mitad de una subida ya extendida'
    ],
    relacionados: ['tres-cuervos-negros', 'marubozu-alcista', 'three-outside-up'],
    pasos: [
      '1. Contexto: el precio viene cayendo.',
      '2. Formación: tres velas alcistas largas, cada una abre en el cuerpo de la anterior y cierra más arriba.',
      '3. Confirmación: la vela siguiente no pierde el 50 % de la 3.ª.',
      '4. Resultado: la subida continúa; el stop va bajo la apertura de la 1.ª vela.'
    ],
    pasosFalla: [
      '3. Sin confirmación: la vela siguiente pierde el 50 % de la 3.ª vela.',
      '4. Falla: cierre bajo la apertura de la 1.ª vela. Todo el avance se perdió: se sale.'
    ],
    build: function (rng, opts) {
      return G.ejemploVelas(rng, opts, { n: 3, previa: 'baja', sesgo: 'alcista', patron: patronSoldados, niveles: nivelesSoldados, dibujo: function (ej, v) { return C.puntos(ej, v, 3); } });
    },
    validar: vSoldados
  });

  // ---------------------------------------------------------------- 26. Tres Cuervos Negros
  TE.registrar({
    id: 'tres-cuervos-negros', seccion: 3, orden: 6,
    datos: { tipo: 'vela', pct: 78, resultado: 'Giro bajista', top: 3 },
    nombre: 'Tres Cuervos Negros', nombreEn: 'Three Black Crows',
    tipo: 'Reversión', sesgo: 'bajista', velas: 3, fuerza: 'alta',
    resumen: 'Tres velas bajistas largas seguidas, cada una cerrando más abajo y cerca de su mínimo.',
    queEs: 'Es el espejo de los Tres Soldados Blancos. Tras una subida aparecen tres velas bajistas largas consecutivas; cada una abre dentro del cuerpo de la anterior y cierra cerca de su mínimo, con cierres cada vez más bajos. Los vendedores toman el control de forma sostenida.',
    reglas: ['Aparece tras una subida o una lateralidad', 'Tres velas bajistas largas seguidas', 'Cada una abre dentro del cuerpo de la anterior', 'Cierres decrecientes, cada uno cerca del mínimo', 'Mechas cortas'],
    contexto: 'Funciona como giro tras una subida o como ruptura de una lateralidad.',
    confirmacion: 'La vela siguiente no recupera el 50 % del cuerpo de la 3.ª vela.',
    invalidacion: 'Un cierre por encima de la apertura de la 1.ª vela.',
    objetivo: 'Sin objetivo medido: el soporte previo; tras una caída así es normal un rebote.',
    direccion: { flecha: '↓', texto: 'Suele seguir cayendo, aunque tras tres velas fuertes es normal un rebote.' },
    errores: [
      'Aceptar velas que se encogen o con mechas inferiores largas: es debilidad',
      'Vender en el mínimo de la 3.ª vela sin esperar un rebote',
      'Buscarlo en mitad de una caída ya extendida'
    ],
    relacionados: ['tres-soldados-blancos', 'marubozu-bajista', 'three-outside-down'],
    pasos: [
      '1. Contexto: el precio viene subiendo.',
      '2. Formación: tres velas bajistas largas, cada una abre en el cuerpo de la anterior y cierra más abajo.',
      '3. Confirmación: la vela siguiente no recupera el 50 % de la 3.ª.',
      '4. Resultado: la caída continúa; el stop va sobre la apertura de la 1.ª vela.'
    ],
    pasosFalla: [
      '3. Sin confirmación: la vela siguiente recupera el 50 % de la 3.ª vela.',
      '4. Falla: cierre sobre la apertura de la 1.ª vela: se sale.'
    ],
    build: function (rng, opts) {
      return G.ejemploVelas(rng, opts, { n: 3, previa: 'baja', sesgo: 'bajista', patron: patronSoldados, niveles: nivelesSoldados, dibujo: function (ej, v) { return C.puntos(ej, v, 3); } });
    },
    validar: function (ej) {
      return R.validarComo(ej, vSoldados, ['Aparece tras una subida o lateralidad', 'Tres velas bajistas largas seguidas', 'Cada una abre dentro del cuerpo de la anterior',
        'Cierres decrecientes', 'Cierran cerca del mínimo (mechas cortas)', 'Confirmación: la siguiente no recupera el 50 % de la 3.ª', 'Sin cierre sobre la apertura de la 1.ª']);
    }
  });

  // ---------- three inside / three outside (orientación alcista) ----------
  function patronInside(rng, ctx) {
    var R0 = ctx.R, b1 = R0 * rng.rango(1.5, 2.0);
    var v1 = G.vela({ o: ctx.P, dir: 'down', rango: b1 + R0 * rng.rango(0.06, 0.25), cuerpo: b1, mechaSup: R0 * rng.rango(0.03, 0.12), mechaInf: R0 * rng.rango(0.03, 0.12) });
    var c2 = v1.c + b1 * rng.rango(0.25, 0.45);
    var v2 = { o: v1.c, c: c2, h: c2 + R0 * rng.rango(0.02, 0.1), l: v1.c - R0 * rng.rango(0.02, 0.1) };
    var c3 = v1.h + R0 * rng.rango(0.05, 0.35);
    var v3 = { o: c2, c: c3, h: c3 + R0 * rng.rango(0.02, 0.12), l: c2 - R0 * rng.rango(0.02, 0.1) };
    return { velas: [v1, v2, v3] };
  }
  function patronOutside(rng, ctx) {
    var R0 = ctx.R, b1 = R0 * rng.rango(0.6, 1.0);
    var v1 = G.vela({ o: ctx.P, dir: 'down', rango: b1 + R0 * rng.rango(0.06, 0.25), cuerpo: b1, mechaSup: R0 * rng.rango(0.03, 0.12), mechaInf: R0 * rng.rango(0.03, 0.12) });
    var c2 = v1.o + R0 * rng.rango(0.2, 0.6);
    var v2 = { o: v1.c, c: c2, h: c2 + R0 * rng.rango(0.02, 0.12), l: v1.c - R0 * rng.rango(0.02, 0.15) };
    var c3 = c2 + R0 * rng.rango(0.5, 1.0);
    var v3 = { o: c2, c: c3, h: c3 + R0 * rng.rango(0.02, 0.12), l: c2 - R0 * rng.rango(0.02, 0.1) };
    return { velas: [v1, v2, v3] };
  }
  function vInside(ej) {
    var i0 = ej.patron[0], c = ej.candles, v1 = c[i0], v2 = c[i0 + 1], v3 = c[i0 + 2], sig = c[ej.iConfirmacion];
    return [
      R.regla('Aparece tras una caída', R.tendenciaBajista(c, i0, 10)),
      R.regla('Vela 1 bajista y larga', R.bajista(v1) && R.cuerpo(v1) >= 1.5 * R.mediaCuerpos(c, i0, 10)),
      R.regla('Vela 2 alcista y pequeña, dentro del cuerpo de la 1 (harami)', R.alcista(v2) && R.contiene(v1, v2)),
      R.regla('Vela 3 alcista, cierra sobre la apertura de la 1', R.alcista(v3) && v3.c > v1.o),
      R.regla('Versión estricta: la vela 3 cierra sobre el máximo de la 1', v3.c > v1.h),
      R.regla('La vela siguiente sigue por encima del máximo de la 3', sig && sig.c > v3.h, 'conf', !sig),
      R.regla('Sin cierre bajo el mínimo de la vela 1', R.cierraMas(c, i0 + 3, v1.l, 'abajo') < 0, 'conf', !sig)
    ];
  }
  function vOutside(ej) {
    var i0 = ej.patron[0], c = ej.candles, v1 = c[i0], v2 = c[i0 + 1], v3 = c[i0 + 2], sig = c[ej.iConfirmacion];
    return [
      R.regla('Aparece tras una caída', R.tendenciaBajista(c, i0, 10)),
      R.regla('Vela 1 bajista', R.bajista(v1)),
      R.regla('Vela 2 alcista que envuelve el cuerpo de la 1', R.alcista(v2) && R.envuelve(v2, v1)),
      R.regla('Vela 3 alcista, cierra sobre el cierre de la 2', R.alcista(v3) && v3.c > v2.c),
      R.regla('La vela siguiente sigue por encima del máximo de la 3', sig && sig.c > v3.h, 'conf', !sig),
      R.regla('Sin cierre bajo el mínimo de la vela 2', R.cierraMas(c, i0 + 3, v2.l, 'abajo') < 0, 'conf', !sig)
    ];
  }
  function dibujoInside(ej, velas) {
    var v1 = velas[ej.patron[0]];
    return C.puntos(ej, velas, 3).concat([{ tipo: 'nivel', precio: v1.o, desde: ej.patron[0], hasta: ej.patron[0] + 3, etiqueta: 'Apertura vela 1', etiquetaCorta: 'Apertura 1', color: 'estructura', estilo: 'punteada', paso: 2 }]);
  }

  // ---------------------------------------------------------------- 27. Three Inside Up
  TE.registrar({
    id: 'three-inside-up', seccion: 3, orden: 7,
    nombre: 'Three Inside Up', nombreEn: 'Tres Interior Alcista',
    tipo: 'Reversión', sesgo: 'alcista', velas: 3, fuerza: 'media',
    resumen: 'Un Harami Alcista que se confirma con una tercera vela que supera la apertura de la primera.',
    queEs: 'Es un Harami Alcista con su confirmación incluida. Primero, una vela bajista larga; después, una vela alcista pequeña dentro de su cuerpo (la caída se frena); por último, una tercera vela alcista que cierra por encima de la apertura de la primera. Esa tercera vela convierte la simple pausa en un giro. En la versión estricta, cierra incluso sobre el máximo de la vela 1.',
    reglas: ['Aparece después de una caída', 'Vela 1 bajista y larga', 'Vela 2 alcista y pequeña, dentro del cuerpo de la 1 (harami)', 'Vela 3 alcista que cierra sobre la apertura de la 1 (estricta: sobre su máximo)'],
    contexto: 'Necesita una caída previa.',
    confirmacion: 'La propia vela 3 al cerrar sobre la apertura de la vela 1.',
    invalidacion: 'Un cierre por debajo del mínimo de la vela 1.',
    objetivo: 'Sin objetivo medido: la resistencia previa o una relación 2:1 sobre el riesgo.',
    direccion: { flecha: '↑', texto: 'Suele girar al alza: la tercera vela ya confirmó el harami.' },
    errores: ['Dar por buena una vela 3 que no supera la apertura de la 1', 'Confundirlo con el Three Outside Up, donde la vela 2 envuelve', 'Buscarlo sin caída previa'],
    relacionados: ['three-inside-down', 'harami-alcista', 'three-outside-up'],
    pasos: [
      '1. Contexto: el precio viene cayendo.',
      '2. Formación: bajista larga, harami alcista dentro y una tercera vela que cierra sobre la apertura de la 1.',
      '3. Continuación: la vela siguiente sigue por encima del máximo de la vela 3.',
      '4. Resultado: el precio gira al alza; el stop va bajo el mínimo de la vela 1.'
    ],
    pasosFalla: [
      '3. Primer aviso: la vela siguiente no consigue seguir subiendo.',
      '4. Falla: cierre bajo el mínimo de la vela 1: se sale.'
    ],
    build: function (rng, opts) {
      return G.ejemploVelas(rng, opts, { n: 3, previa: 'baja', sesgo: 'alcista', patron: patronInside, niveles: function (pv) { return { confirmar: pv[2].h, invalidacion: pv[0].l }; }, dibujo: dibujoInside });
    },
    validar: vInside
  });

  // ---------------------------------------------------------------- 28. Three Inside Down
  TE.registrar({
    id: 'three-inside-down', seccion: 3, orden: 8,
    nombre: 'Three Inside Down', nombreEn: 'Tres Interior Bajista',
    tipo: 'Reversión', sesgo: 'bajista', velas: 3, fuerza: 'media',
    resumen: 'Un Harami Bajista que se confirma con una tercera vela que pierde la apertura de la primera.',
    queEs: 'Es el espejo del Three Inside Up: un Harami Bajista con su confirmación. Una vela alcista larga, después una bajista pequeña dentro de su cuerpo y, por último, una tercera vela bajista que cierra por debajo de la apertura de la primera. La pausa de la subida se convierte en un giro.',
    reglas: ['Aparece después de una subida', 'Vela 1 alcista y larga', 'Vela 2 bajista y pequeña, dentro del cuerpo de la 1 (harami)', 'Vela 3 bajista que cierra bajo la apertura de la 1 (estricta: bajo su mínimo)'],
    contexto: 'Necesita una subida previa.',
    confirmacion: 'La propia vela 3 al cerrar bajo la apertura de la vela 1.',
    invalidacion: 'Un cierre por encima del máximo de la vela 1.',
    objetivo: 'Sin objetivo medido: el soporte previo o una relación 2:1 sobre el riesgo.',
    direccion: { flecha: '↓', texto: 'Suele girar a la baja: la tercera vela ya confirmó el harami.' },
    errores: ['Dar por buena una vela 3 que no pierde la apertura de la 1', 'Confundirlo con el Three Outside Down', 'Buscarlo sin subida previa'],
    relacionados: ['three-inside-up', 'harami-bajista', 'three-outside-down'],
    pasos: [
      '1. Contexto: el precio viene subiendo.',
      '2. Formación: alcista larga, harami bajista dentro y una tercera vela que cierra bajo la apertura de la 1.',
      '3. Continuación: la vela siguiente sigue por debajo del mínimo de la vela 3.',
      '4. Resultado: el precio gira a la baja; el stop va sobre el máximo de la vela 1.'
    ],
    pasosFalla: [
      '3. Primer aviso: la vela siguiente no consigue seguir cayendo.',
      '4. Falla: cierre sobre el máximo de la vela 1: se sale.'
    ],
    build: function (rng, opts) {
      return G.ejemploVelas(rng, opts, { n: 3, previa: 'baja', sesgo: 'bajista', patron: patronInside, niveles: function (pv) { return { confirmar: pv[2].h, invalidacion: pv[0].l }; }, dibujo: dibujoInside });
    },
    validar: function (ej) {
      return R.validarComo(ej, vInside, ['Aparece tras una subida', 'Vela 1 alcista y larga', 'Vela 2 bajista y pequeña, dentro del cuerpo de la 1 (harami)',
        'Vela 3 bajista, cierra bajo la apertura de la 1', 'Versión estricta: la vela 3 cierra bajo el mínimo de la 1', 'La vela siguiente sigue por debajo del mínimo de la 3', 'Sin cierre sobre el máximo de la vela 1']);
    }
  });

  // ---------------------------------------------------------------- 29. Three Outside Up
  TE.registrar({
    id: 'three-outside-up', seccion: 3, orden: 9,
    nombre: 'Three Outside Up', nombreEn: 'Tres Exterior Alcista',
    tipo: 'Reversión', sesgo: 'alcista', velas: 3, fuerza: 'alta',
    resumen: 'Una Envolvente Alcista seguida de una tercera vela que cierra todavía más arriba.',
    queEs: 'Es una Envolvente Alcista con su confirmación incluida. Una vela bajista; después, una alcista que envuelve por completo su cuerpo; y por último, otra vela alcista que cierra por encima del cierre de la segunda. La tercera vela demuestra que la envolvente no fue un arrebato aislado.',
    reglas: ['Aparece después de una caída', 'Vela 1 bajista', 'Vela 2 alcista que envuelve el cuerpo de la 1', 'Vela 3 alcista que cierra por encima del cierre de la 2'],
    contexto: 'Necesita una caída previa.',
    confirmacion: 'La propia vela 3 al cerrar sobre el cierre de la vela 2.',
    invalidacion: 'Un cierre por debajo del mínimo de la vela 2.',
    objetivo: 'Sin objetivo medido: la resistencia previa o una relación 2:1 sobre el riesgo.',
    direccion: { flecha: '↑', texto: 'Suele girar al alza: la tercera vela confirma la envolvente.' },
    errores: ['Aceptar una vela 3 que cierra por debajo del cierre de la 2', 'Confundirlo con el Three Inside Up', 'Buscarlo sin caída previa'],
    relacionados: ['three-outside-down', 'envolvente-alcista', 'three-inside-up'],
    pasos: [
      '1. Contexto: el precio viene cayendo.',
      '2. Formación: vela bajista, envolvente alcista y una tercera vela que cierra todavía más arriba.',
      '3. Continuación: la vela siguiente sigue por encima del máximo de la vela 3.',
      '4. Resultado: el precio gira al alza; el stop va bajo el mínimo de la vela 2.'
    ],
    pasosFalla: [
      '3. Primer aviso: la vela siguiente no consigue seguir subiendo.',
      '4. Falla: cierre bajo el mínimo de la vela 2: se sale.'
    ],
    build: function (rng, opts) {
      return G.ejemploVelas(rng, opts, { n: 3, previa: 'baja', sesgo: 'alcista', patron: patronOutside, niveles: function (pv) { return { confirmar: pv[2].h, invalidacion: pv[1].l }; }, dibujo: function (ej, v) { return C.puntos(ej, v, 3); } });
    },
    validar: vOutside
  });

  // ---------------------------------------------------------------- 30. Three Outside Down
  TE.registrar({
    id: 'three-outside-down', seccion: 3, orden: 10,
    nombre: 'Three Outside Down', nombreEn: 'Tres Exterior Bajista',
    tipo: 'Reversión', sesgo: 'bajista', velas: 3, fuerza: 'alta',
    resumen: 'Una Envolvente Bajista seguida de una tercera vela que cierra todavía más abajo.',
    queEs: 'Es el espejo del Three Outside Up: una Envolvente Bajista con su confirmación. Una vela alcista; después, una bajista que envuelve su cuerpo; y por último, otra vela bajista que cierra por debajo del cierre de la segunda. Los vendedores siguen empujando tras la envolvente.',
    reglas: ['Aparece después de una subida', 'Vela 1 alcista', 'Vela 2 bajista que envuelve el cuerpo de la 1', 'Vela 3 bajista que cierra por debajo del cierre de la 2'],
    contexto: 'Necesita una subida previa.',
    confirmacion: 'La propia vela 3 al cerrar bajo el cierre de la vela 2.',
    invalidacion: 'Un cierre por encima del máximo de la vela 2.',
    objetivo: 'Sin objetivo medido: el soporte previo o una relación 2:1 sobre el riesgo.',
    direccion: { flecha: '↓', texto: 'Suele girar a la baja: la tercera vela confirma la envolvente.' },
    errores: ['Aceptar una vela 3 que cierra por encima del cierre de la 2', 'Confundirlo con el Three Inside Down', 'Buscarlo sin subida previa'],
    relacionados: ['three-outside-up', 'envolvente-bajista', 'three-inside-down'],
    pasos: [
      '1. Contexto: el precio viene subiendo.',
      '2. Formación: vela alcista, envolvente bajista y una tercera vela que cierra todavía más abajo.',
      '3. Continuación: la vela siguiente sigue por debajo del mínimo de la vela 3.',
      '4. Resultado: el precio gira a la baja; el stop va sobre el máximo de la vela 2.'
    ],
    pasosFalla: [
      '3. Primer aviso: la vela siguiente no consigue seguir cayendo.',
      '4. Falla: cierre sobre el máximo de la vela 2: se sale.'
    ],
    build: function (rng, opts) {
      return G.ejemploVelas(rng, opts, { n: 3, previa: 'baja', sesgo: 'bajista', patron: patronOutside, niveles: function (pv) { return { confirmar: pv[2].h, invalidacion: pv[1].l }; }, dibujo: function (ej, v) { return C.puntos(ej, v, 3); } });
    },
    validar: function (ej) {
      return R.validarComo(ej, vOutside, ['Aparece tras una subida', 'Vela 1 alcista', 'Vela 2 bajista que envuelve el cuerpo de la 1', 'Vela 3 bajista, cierra bajo el cierre de la 2',
        'La vela siguiente sigue por debajo del mínimo de la 3', 'Sin cierre sobre el máximo de la vela 2']);
    }
  });
})(globalThis.TE = globalThis.TE || {});
