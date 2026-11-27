/* Sección 2 — Señales de dos velas. Los bajistas se construyen como espejo del alcista. */
(function (TE) {
  'use strict';
  var G = TE.gen, R = TE.rules, C = TE.patronesComunes;

  // ---------- constructores (orientación alcista) ----------
  function patronHarami(rng, ctx) {
    var R0 = ctx.R, b1 = R0 * rng.rango(1.4, 2.0);
    var v1 = G.vela({ o: ctx.P, dir: 'down', rango: b1 + R0 * rng.rango(0.1, 0.4), cuerpo: b1, mechaSup: R0 * rng.rango(0.03, 0.2), mechaInf: R0 * rng.rango(0.03, 0.2) });
    var b2 = b1 * rng.rango(0.2, 0.42), c2 = v1.c + b2;
    return { velas: [v1, { o: v1.c, c: c2, h: c2 + R0 * rng.rango(0.03, 0.2), l: v1.c - R0 * rng.rango(0.02, 0.15) }] };
  }
  function patronPenetrante(rng, ctx) {
    var R0 = ctx.R, b1 = R0 * rng.rango(1.5, 2.0);
    var v1 = G.vela({ o: ctx.P, dir: 'down', rango: b1 + R0 * rng.rango(0.1, 0.3), cuerpo: b1, mechaSup: R0 * rng.rango(0.03, 0.15), mechaInf: R0 * rng.rango(0.05, 0.15) });
    var o2 = v1.l - R0 * rng.rango(0.06, 0.25);
    var c2 = (v1.o + v1.c) / 2 + b1 * rng.rango(0.1, 0.38);
    return { velas: [v1, { o: o2, c: c2, h: c2 + R0 * rng.rango(0.02, 0.12), l: o2 - R0 * rng.rango(0, 0.08) }], gaps: [1] };
  }
  function patronPinza(rng, ctx) {
    var R0 = ctx.R, b1 = R0 * rng.rango(0.7, 1.1);
    var o1 = ctx.P, c1 = o1 - b1;
    var v1 = { o: o1, c: c1, h: o1 + R0 * rng.rango(0.03, 0.2), l: c1 - R0 * rng.rango(0.3, 0.6) };
    var c2 = c1 + R0 * rng.rango(0.6, 1.1);
    return { velas: [v1, { o: c1, c: c2, h: c2 + R0 * rng.rango(0.03, 0.15), l: v1.l + R0 * rng.rango(-0.03, 0.03) }] };
  }

  // ---------- validadores (orientación alcista) ----------
  function vHarami(ej) {
    var i0 = ej.patron[0], c = ej.candles, v1 = c[i0], v2 = c[i0 + 1], sig = c[ej.iConfirmacion];
    return [
      R.regla('Aparece tras una caída', R.tendenciaBajista(c, i0, 10)),
      R.regla('Vela 1 bajista y grande', R.bajista(v1) && R.cuerpo(v1) >= 1.5 * R.mediaCuerpos(c, i0, 10)),
      R.regla('Vela 2 pequeña (cuerpo ≤ 50 % de la 1)', R.cuerpo(v2) <= 0.5 * R.cuerpo(v1)),
      R.regla('El cuerpo de la vela 2 queda dentro del cuerpo de la 1', R.contiene(v1, v2)),
      R.regla('Confirmación: cierre sobre el máximo de la vela 2', sig && sig.c > v2.h, 'conf', !sig),
      R.regla('Sin cierre bajo el mínimo de la vela 1', R.cierraMas(c, i0 + 2, v1.l, 'abajo') < 0, 'conf', !sig)
    ];
  }
  function vPenetrante(ej) {
    var i0 = ej.patron[0], c = ej.candles, v1 = c[i0], v2 = c[i0 + 1], sig = c[ej.iConfirmacion];
    return [
      R.regla('Aparece tras una caída', R.tendenciaBajista(c, i0, 10)),
      R.regla('Vela 1 bajista y larga', R.bajista(v1) && R.cuerpo(v1) >= 1.5 * R.mediaCuerpos(c, i0, 10)),
      R.regla('Vela 2 abre por debajo del cierre de la 1', v2.o < v1.c),
      R.regla('Vela 2 cierra sobre el 50 % del cuerpo de la 1', R.alcista(v2) && v2.c > R.medioCuerpo(v1)),
      R.regla('Vela 2 no supera la apertura de la 1', v2.c < v1.o),
      R.regla('Confirmación: la siguiente cierra al alza', sig && R.alcista(sig) && sig.c > v2.c, 'conf', !sig),
      R.regla('Sin cierre bajo el mínimo de la vela 2', R.cierraMas(c, i0 + 2, v2.l, 'abajo') < 0, 'conf', !sig)
    ];
  }
  function vPinza(ej) {
    var i0 = ej.patron[0], c = ej.candles, v1 = c[i0], v2 = c[i0 + 1], sig = c[ej.iConfirmacion];
    var media = (R.rango(v1) + R.rango(v2)) / 2;
    return [
      R.regla('Aparece tras una caída', R.tendenciaBajista(c, i0, 10)),
      R.regla('Vela 1 bajista', R.bajista(v1)),
      R.regla('Vela 2 alcista', R.alcista(v2)),
      R.regla('Mínimos casi idénticos', Math.abs(v1.l - v2.l) <= media * 0.1),
      R.regla('Confirmación: cierre sobre el máximo de las dos', sig && sig.c > Math.max(v1.h, v2.h), 'conf', !sig),
      R.regla('Sin cierre bajo el mínimo común', R.cierraMas(c, i0 + 2, Math.min(v1.l, v2.l), 'abajo') < 0, 'conf', !sig)
    ];
  }
  C.vHarami = vHarami;

  function zonaCuerpo1(ej, velas) {
    var v1 = velas[ej.patron[0]];
    return [{ tipo: 'zona', desde: ej.patron[0], hasta: ej.patron[0] + 1, pMin: Math.min(v1.o, v1.c), pMax: Math.max(v1.o, v1.c), color: 'estructura', etiqueta: 'Cuerpo vela 1', paso: 2 }];
  }
  function nivel50(ej, velas) {
    var v1 = velas[ej.patron[0]];
    return [{ tipo: 'nivel', precio: G.r2((v1.o + v1.c) / 2), desde: ej.patron[0], hasta: ej.patron[0] + 2, etiqueta: '50 % vela 1', color: 'estructura', estilo: 'punteada', paso: 2 }];
  }

  // ---------------------------------------------------------------- 8. Envolvente Bajista
  TE.registrar({
    id: 'envolvente-bajista', seccion: 2, orden: 1,
    nombre: 'Envolvente Bajista', nombreEn: 'Bearish Engulfing',
    tipo: 'Reversión', sesgo: 'bajista', velas: 2, fuerza: 'alta',
    resumen: 'Tras una subida, una vela roja cuyo cuerpo cubre por completo el cuerpo verde anterior.',
    queEs: 'Son dos velas al final de una subida. La primera es alcista; la segunda es bajista y su cuerpo cubre por completo el cuerpo de la primera. En una sola sesión los vendedores borran todo lo que ganaron los compradores y algo más. Cuanto más grande sea la segunda vela respecto a la primera, más clara es la señal.',
    reglas: ['Aparece después de una subida', 'Vela 1 alcista', 'Vela 2 bajista', 'El cuerpo de la vela 2 cubre todo el cuerpo de la vela 1 (las mechas no cuentan)'],
    contexto: 'Necesita una tendencia alcista previa; en mitad de un rango pierde valor.',
    confirmacion: 'Una vela posterior cierra por debajo del mínimo de la vela 2.',
    invalidacion: 'Un cierre por encima del máximo de la vela 2.',
    objetivo: 'Sin objetivo medido: el soporte más cercano o una relación 2:1 sobre el riesgo (máximo de la vela 2 − entrada).',
    direccion: { flecha: '↓', texto: 'Suele girar a la baja si el precio cierra bajo el mínimo de la vela envolvente.' },
    errores: [
      'Contar las mechas: lo que debe quedar cubierto es el CUERPO de la vela 1',
      'Operarla en mitad de un rango lateral, sin subida previa',
      'Confundirla con la Nube Oscura, donde la vela 2 solo llega a la mitad del cuerpo'
    ],
    relacionados: ['envolvente-alcista', 'nube-oscura', 'harami-bajista'],
    pasos: [
      '1. Contexto: el precio viene subiendo apoyado en una directriz alcista.',
      '2. Formación: una vela roja cubre por completo el cuerpo de la vela verde anterior.',
      '3. Confirmación: la vela siguiente cierra por debajo del mínimo de la vela envolvente.',
      '4. Resultado: el precio gira a la baja; el stop va sobre el máximo de la vela 2.'
    ],
    pasosFalla: [
      '3. Sin confirmación: no hay cierre bajo el mínimo de la vela envolvente.',
      '4. Falla: el precio cierra sobre el máximo de la vela 2. Señal invalidada: se sale.'
    ],
    build: function (rng, opts) {
      return G.ejemploVelas(rng, opts, {
        n: 2, previa: 'baja', sesgo: 'bajista', patron: C.patronEnvolvente,
        niveles: function (pv) { return { confirmar: pv[1].h, invalidacion: pv[1].l }; },
        dibujo: function (ej, velas) { return C.puntos(ej, velas, 2).concat(C.directrizPrevia(ej, velas, 'Directriz bajista', 'Directriz alcista')); }
      });
    },
    validar: function (ej) {
      return R.validarComo(ej, C.vEnvolvente, ['Aparece tras una subida', 'Vela 1 alcista', 'Vela 2 bajista', 'El cuerpo de la vela 2 cubre todo el cuerpo de la 1',
        'Confirmación: cierre bajo el mínimo de la vela 2', 'Sin cierre sobre el máximo de la vela 2']);
    }
  });

  // ---------------------------------------------------------------- 9. Harami Alcista
  TE.registrar({
    id: 'harami-alcista', seccion: 2, orden: 2,
    nombre: 'Harami Alcista', nombreEn: 'Bullish Harami',
    tipo: 'Reversión', sesgo: 'alcista', velas: 2, fuerza: 'baja',
    resumen: 'Una vela bajista grande seguida de una pequeña cuyo cuerpo cabe dentro: la caída pierde fuerza.',
    queEs: '«Harami» significa «embarazada» en japonés: la segunda vela cabe dentro de la primera. Tras una caída aparece una vela bajista grande y, después, una vela pequeña (mejor si es alcista) cuyo cuerpo queda dentro del cuerpo de la anterior. No es todavía un giro: indica que la presión vendedora se frenó. Por eso se espera confirmación antes de actuar.',
    reglas: ['Aparece después de una caída', 'Vela 1 bajista y grande', 'Vela 2 pequeña, mejor alcista', 'El cuerpo de la vela 2 queda DENTRO del cuerpo de la vela 1'],
    contexto: 'Necesita una caída previa. Es lo contrario de una envolvente: aquí la vela grande va primero.',
    confirmacion: 'Un cierre por encima del máximo de la vela 2. Es más fuerte si además supera la apertura de la vela 1.',
    invalidacion: 'Un cierre por debajo del mínimo de la vela 1.',
    objetivo: 'Sin objetivo medido: la resistencia más cercana; la apertura de la vela 1 suele ser el primer obstáculo.',
    direccion: { flecha: '↑', texto: 'Puede girar al alza, pero primero solo indica pérdida de fuerza: espera la confirmación.' },
    errores: [
      'Tomarlo como giro hecho: solo muestra que la caída se frena',
      'Confundirlo con la Envolvente: en el harami la vela pequeña va segunda',
      'Comparar mechas en vez de cuerpos'
    ],
    relacionados: ['harami-bajista', 'envolvente-alcista', 'three-inside-up'],
    pasos: [
      '1. Contexto: el precio viene cayendo.',
      '2. Formación: vela bajista grande y, dentro de su cuerpo, una vela pequeña alcista.',
      '3. Confirmación: una vela cierra por encima del máximo de la vela 2.',
      '4. Resultado: el precio gira al alza; el stop va bajo el mínimo de la vela 1.'
    ],
    pasosFalla: [
      '3. Sin confirmación: el precio no supera el máximo de la vela pequeña.',
      '4. Falla: cierre bajo el mínimo de la vela 1. La caída continúa: se sale.'
    ],
    build: function (rng, opts) {
      return G.ejemploVelas(rng, opts, {
        n: 2, previa: 'baja', sesgo: 'alcista', patron: patronHarami,
        niveles: function (pv) { return { confirmar: pv[1].h, invalidacion: pv[0].l }; },
        dibujo: function (ej, velas) { return zonaCuerpo1(ej, velas).concat(C.puntos(ej, velas, 2)); }
      });
    },
    validar: vHarami
  });

  // ---------------------------------------------------------------- 10. Harami Bajista
  TE.registrar({
    id: 'harami-bajista', seccion: 2, orden: 3,
    nombre: 'Harami Bajista', nombreEn: 'Bearish Harami',
    tipo: 'Reversión', sesgo: 'bajista', velas: 2, fuerza: 'baja',
    resumen: 'Una vela alcista grande seguida de una pequeña cuyo cuerpo cabe dentro: la subida pierde fuerza.',
    queEs: 'Es el espejo del Harami Alcista. Tras una subida aparece una vela alcista grande y, después, una vela pequeña (mejor bajista) cuyo cuerpo queda dentro del cuerpo de la primera. Los compradores ya no consiguen avanzar como antes. No es un giro confirmado: es un aviso de que la subida se está frenando.',
    reglas: ['Aparece después de una subida', 'Vela 1 alcista y grande', 'Vela 2 pequeña, mejor bajista', 'El cuerpo de la vela 2 queda DENTRO del cuerpo de la vela 1'],
    contexto: 'Necesita una subida previa.',
    confirmacion: 'Un cierre por debajo del mínimo de la vela 2. Es más fuerte si además pierde la apertura de la vela 1.',
    invalidacion: 'Un cierre por encima del máximo de la vela 1.',
    objetivo: 'Sin objetivo medido: el soporte más cercano; la apertura de la vela 1 suele ser el primer obstáculo.',
    direccion: { flecha: '↓', texto: 'Puede girar a la baja, pero primero solo indica pérdida de fuerza: espera la confirmación.' },
    errores: [
      'Tomarlo como giro hecho: solo muestra que la subida se frena',
      'Confundirlo con la Envolvente Bajista: aquí la vela pequeña va segunda',
      'Comparar mechas en vez de cuerpos'
    ],
    relacionados: ['harami-alcista', 'envolvente-bajista', 'three-inside-down'],
    pasos: [
      '1. Contexto: el precio viene subiendo.',
      '2. Formación: vela alcista grande y, dentro de su cuerpo, una vela pequeña bajista.',
      '3. Confirmación: una vela cierra por debajo del mínimo de la vela 2.',
      '4. Resultado: el precio gira a la baja; el stop va sobre el máximo de la vela 1.'
    ],
    pasosFalla: [
      '3. Sin confirmación: el precio no pierde el mínimo de la vela pequeña.',
      '4. Falla: cierre sobre el máximo de la vela 1. La subida continúa: se sale.'
    ],
    build: function (rng, opts) {
      return G.ejemploVelas(rng, opts, {
        n: 2, previa: 'baja', sesgo: 'bajista', patron: patronHarami,
        niveles: function (pv) { return { confirmar: pv[1].h, invalidacion: pv[0].l }; },
        dibujo: function (ej, velas) { return zonaCuerpo1(ej, velas).concat(C.puntos(ej, velas, 2)); }
      });
    },
    validar: function (ej) {
      return R.validarComo(ej, vHarami, ['Aparece tras una subida', 'Vela 1 alcista y grande', 'Vela 2 pequeña (cuerpo ≤ 50 % de la 1)',
        'El cuerpo de la vela 2 queda dentro del cuerpo de la 1', 'Confirmación: cierre bajo el mínimo de la vela 2', 'Sin cierre sobre el máximo de la vela 1']);
    }
  });

  // ---------------------------------------------------------------- 11. Línea Penetrante
  TE.registrar({
    id: 'linea-penetrante', seccion: 2, orden: 4,
    nombre: 'Línea Penetrante', nombreEn: 'Piercing Line',
    tipo: 'Reversión', sesgo: 'alcista', velas: 2, fuerza: 'media',
    resumen: 'Tras una vela bajista larga, otra abre más abajo y cierra por encima de la mitad de su cuerpo.',
    queEs: 'Tras una caída aparece una vela bajista larga. La siguiente abre todavía más abajo (en la versión clásica, por debajo de su mínimo, con gap), pero los compradores reaccionan y la cierran por encima de la mitad del cuerpo anterior, sin llegar a su apertura. Si la superara, sería una Envolvente Alcista. ' + C.NOTA_GAP,
    reglas: ['Aparece después de una caída', 'Vela 1 bajista y larga', 'Vela 2 abre por debajo del cierre de la 1 (clásico: bajo su mínimo, con gap)', 'Vela 2 cierra por encima del 50 % del cuerpo de la 1', 'Vela 2 NO supera la apertura de la 1'],
    contexto: 'Necesita una caída previa clara.',
    confirmacion: 'La vela siguiente cierra al alza.',
    invalidacion: 'Un cierre por debajo del mínimo de la vela 2.',
    objetivo: 'Sin objetivo medido: la apertura de la vela 1 y después la resistencia más cercana.',
    direccion: { flecha: '↑', texto: 'Suele girar al alza si la vela siguiente también cierra al alza.' },
    errores: [
      'Aceptar un cierre por debajo de la mitad del cuerpo de la vela 1',
      'Confundirla con la Envolvente Alcista, que sí supera la apertura de la 1',
      'Esperar un gap en cripto o forex, donde casi no existen'
    ],
    relacionados: ['nube-oscura', 'envolvente-alcista', 'harami-alcista'],
    pasos: [
      '1. Contexto: el precio viene cayendo.',
      '2. Formación: vela bajista larga y otra que abre más abajo pero cierra sobre la mitad de su cuerpo.',
      '3. Confirmación: la vela siguiente cierra al alza.',
      '4. Resultado: el precio gira al alza; el stop va bajo el mínimo de la vela 2.'
    ],
    pasosFalla: [
      '3. Sin confirmación: la vela siguiente no consigue seguir subiendo.',
      '4. Falla: cierre bajo el mínimo de la vela 2: se sale.'
    ],
    build: function (rng, opts) {
      return G.ejemploVelas(rng, opts, {
        n: 2, previa: 'baja', sesgo: 'alcista', patron: patronPenetrante,
        niveles: function (pv) { return { confirmar: pv[1].c, invalidacion: pv[1].l }; },
        dibujo: function (ej, velas) { return nivel50(ej, velas).concat(C.puntos(ej, velas, 2)); }
      });
    },
    validar: vPenetrante
  });

  // ---------------------------------------------------------------- 12. Nube Oscura
  TE.registrar({
    id: 'nube-oscura', seccion: 2, orden: 5,
    nombre: 'Nube Oscura', nombreEn: 'Dark Cloud Cover',
    tipo: 'Reversión', sesgo: 'bajista', velas: 2, fuerza: 'media',
    resumen: 'Tras una vela alcista larga, otra abre más arriba y cierra por debajo de la mitad de su cuerpo.',
    queEs: 'Es el espejo de la Línea Penetrante. Tras una subida aparece una vela alcista larga. La siguiente abre aún más arriba, pero los vendedores la tumban y la cierran por debajo de la mitad del cuerpo anterior, sin llegar a su apertura: una «nube» que tapa la subida. Si perforara la apertura, sería una Envolvente Bajista. ' + C.NOTA_GAP,
    reglas: ['Aparece después de una subida', 'Vela 1 alcista y larga', 'Vela 2 abre por encima del cierre de la 1', 'Vela 2 cierra por debajo del 50 % del cuerpo de la 1', 'Vela 2 NO perfora la apertura de la 1'],
    contexto: 'Necesita una subida previa clara.',
    confirmacion: 'La vela siguiente cierra a la baja.',
    invalidacion: 'Un cierre por encima del máximo de la vela 2.',
    objetivo: 'Sin objetivo medido: la apertura de la vela 1 y después el soporte más cercano.',
    direccion: { flecha: '↓', texto: 'Suele girar a la baja si la vela siguiente también cierra a la baja.' },
    errores: [
      'Aceptar un cierre por encima de la mitad del cuerpo de la vela 1',
      'Confundirla con la Envolvente Bajista, que sí perfora la apertura de la 1',
      'Operarla sin subida previa'
    ],
    relacionados: ['linea-penetrante', 'envolvente-bajista', 'harami-bajista'],
    pasos: [
      '1. Contexto: el precio viene subiendo.',
      '2. Formación: vela alcista larga y otra que abre más arriba pero cierra bajo la mitad de su cuerpo.',
      '3. Confirmación: la vela siguiente cierra a la baja.',
      '4. Resultado: el precio gira a la baja; el stop va sobre el máximo de la vela 2.'
    ],
    pasosFalla: [
      '3. Sin confirmación: la vela siguiente no sigue cayendo.',
      '4. Falla: cierre sobre el máximo de la vela 2: se sale.'
    ],
    build: function (rng, opts) {
      return G.ejemploVelas(rng, opts, {
        n: 2, previa: 'baja', sesgo: 'bajista', patron: patronPenetrante,
        niveles: function (pv) { return { confirmar: pv[1].c, invalidacion: pv[1].l }; },
        dibujo: function (ej, velas) { return nivel50(ej, velas).concat(C.puntos(ej, velas, 2)); }
      });
    },
    validar: function (ej) {
      return R.validarComo(ej, vPenetrante, ['Aparece tras una subida', 'Vela 1 alcista y larga', 'Vela 2 abre por encima del cierre de la 1',
        'Vela 2 cierra bajo el 50 % del cuerpo de la 1', 'Vela 2 no perfora la apertura de la 1', 'Confirmación: la siguiente cierra a la baja', 'Sin cierre sobre el máximo de la vela 2']);
    }
  });

  // ---------------------------------------------------------------- 13. Pinza Inferior
  TE.registrar({
    id: 'pinza-inferior', seccion: 2, orden: 6,
    nombre: 'Pinza Inferior', nombreEn: 'Tweezer Bottom',
    tipo: 'Reversión', sesgo: 'alcista', velas: 2, fuerza: 'media',
    resumen: 'Dos velas seguidas con el mismo mínimo tras una caída: el precio rebota dos veces en el mismo nivel.',
    queEs: 'Son dos velas consecutivas que marcan prácticamente el mismo mínimo, como las puntas de una pinza. La primera es bajista y la segunda alcista. Que el precio no pueda perforar el mismo nivel dos veces seguidas indica que ahí hay compradores defendiendo. Ese mínimo común se convierte en la referencia del patrón.',
    reglas: ['Aparece después de una caída', 'Dos velas seguidas con mínimos casi idénticos', 'Vela 1 bajista', 'Vela 2 alcista'],
    contexto: 'Necesita una caída previa; mejor si el mínimo coincide con un soporte.',
    confirmacion: 'Un cierre por encima del máximo de las dos velas.',
    invalidacion: 'Un cierre por debajo del mínimo común.',
    objetivo: 'Sin objetivo medido: la resistencia más cercana o una relación 2:1 sobre el riesgo.',
    direccion: { flecha: '↑', texto: 'Suele girar al alza si el precio supera el máximo de las dos velas.' },
    errores: [
      'Aceptar mínimos que no coinciden casi exactamente',
      'Buscarla en mitad de un rango sin caída previa',
      'Comprar antes de que se supere el máximo de las dos velas'
    ],
    relacionados: ['pinza-superior', 'doble-piso', 'martillo'],
    pasos: [
      '1. Contexto: el precio viene cayendo.',
      '2. Formación: dos velas seguidas marcan el mismo mínimo; la segunda cierra al alza.',
      '3. Confirmación: una vela cierra por encima del máximo de las dos.',
      '4. Resultado: el precio gira al alza; el stop va bajo el mínimo común.'
    ],
    pasosFalla: [
      '3. Sin confirmación: el precio no supera el máximo de las dos velas.',
      '4. Falla: cierre bajo el mínimo común. El soporte cede: se sale.'
    ],
    build: function (rng, opts) {
      return G.ejemploVelas(rng, opts, {
        n: 2, previa: 'baja', sesgo: 'alcista', patron: patronPinza, pasoInvalidacion: 2,
        etiquetaInvalidacion: 'Mínimo común · invalidación', etiquetaInvalidacionEspejo: 'Máximo común · invalidación', etiquetaInvalidacionCorta: 'Invalidación',
        niveles: function (pv) { return { confirmar: Math.max(pv[0].h, pv[1].h), invalidacion: Math.min(pv[0].l, pv[1].l) }; },
        dibujo: function (ej, velas) { return C.puntos(ej, velas, 2); }
      });
    },
    validar: vPinza
  });

  // ---------------------------------------------------------------- 14. Pinza Superior
  TE.registrar({
    id: 'pinza-superior', seccion: 2, orden: 7,
    nombre: 'Pinza Superior', nombreEn: 'Tweezer Top',
    tipo: 'Reversión', sesgo: 'bajista', velas: 2, fuerza: 'media',
    resumen: 'Dos velas seguidas con el mismo máximo tras una subida: el precio choca dos veces con el mismo techo.',
    queEs: 'Es el espejo de la Pinza Inferior. Tras una subida, dos velas consecutivas marcan prácticamente el mismo máximo: la primera alcista y la segunda bajista. El precio choca dos veces seguidas contra el mismo nivel y no puede superarlo, señal de que ahí aparecen vendedores.',
    reglas: ['Aparece después de una subida', 'Dos velas seguidas con máximos casi idénticos', 'Vela 1 alcista', 'Vela 2 bajista'],
    contexto: 'Necesita una subida previa; mejor si el máximo coincide con una resistencia.',
    confirmacion: 'Un cierre por debajo del mínimo de las dos velas.',
    invalidacion: 'Un cierre por encima del máximo común.',
    objetivo: 'Sin objetivo medido: el soporte más cercano o una relación 2:1 sobre el riesgo.',
    direccion: { flecha: '↓', texto: 'Suele girar a la baja si el precio pierde el mínimo de las dos velas.' },
    errores: [
      'Aceptar máximos que no coinciden casi exactamente',
      'Buscarla sin subida previa',
      'Vender antes de que se pierda el mínimo de las dos velas'
    ],
    relacionados: ['pinza-inferior', 'doble-techo', 'estrella-fugaz'],
    pasos: [
      '1. Contexto: el precio viene subiendo.',
      '2. Formación: dos velas seguidas marcan el mismo máximo; la segunda cierra a la baja.',
      '3. Confirmación: una vela cierra por debajo del mínimo de las dos.',
      '4. Resultado: el precio gira a la baja; el stop va sobre el máximo común.'
    ],
    pasosFalla: [
      '3. Sin confirmación: el precio no pierde el mínimo de las dos velas.',
      '4. Falla: cierre sobre el máximo común. La resistencia cede: se sale.'
    ],
    build: function (rng, opts) {
      return G.ejemploVelas(rng, opts, {
        n: 2, previa: 'baja', sesgo: 'bajista', patron: patronPinza, pasoInvalidacion: 2,
        etiquetaInvalidacion: 'Mínimo común · invalidación', etiquetaInvalidacionEspejo: 'Máximo común · invalidación', etiquetaInvalidacionCorta: 'Invalidación',
        niveles: function (pv) { return { confirmar: Math.max(pv[0].h, pv[1].h), invalidacion: Math.min(pv[0].l, pv[1].l) }; },
        dibujo: function (ej, velas) { return C.puntos(ej, velas, 2); }
      });
    },
    validar: function (ej) {
      return R.validarComo(ej, vPinza, ['Aparece tras una subida', 'Vela 1 alcista', 'Vela 2 bajista', 'Máximos casi idénticos',
        'Confirmación: cierre bajo el mínimo de las dos', 'Sin cierre sobre el máximo común']);
    }
  });

  // ---------- cinturón, marubozu y kicker (orientación alcista) ----------
  function patronCinturon(rng, ctx) {
    var R0 = ctx.R, o = ctx.P - R0 * rng.rango(0.15, 0.4), b = R0 * rng.rango(1.6, 2.2);
    return { velas: [{ o: o, l: o, c: o + b, h: o + b + R0 * rng.rango(0.03, 0.2) }], gaps: [0] };
  }
  function patronMarubozu(rng, ctx) {
    var R0 = ctx.R, o = ctx.P, b = R0 * rng.rango(1.8, 2.5);
    return { velas: [{ o: o, l: o - b * rng.rango(0, 0.02), c: o + b, h: o + b + b * rng.rango(0, 0.02) }] };
  }
  function patronKicker(rng, ctx) {
    var R0 = ctx.R, b1 = R0 * rng.rango(0.8, 1.3);
    var v1 = G.vela({ o: ctx.P, dir: 'down', rango: b1 + R0 * rng.rango(0.06, 0.3), cuerpo: b1, mechaSup: R0 * rng.rango(0.03, 0.15), mechaInf: R0 * rng.rango(0.03, 0.15) });
    var o2 = v1.o + R0 * rng.rango(0.25, 0.55), c2 = o2 + R0 * rng.rango(1.3, 2.0);
    var l2 = Math.max(o2 - R0 * 0.04, v1.o + R0 * 0.12);
    return { velas: [v1, { o: o2, l: Math.min(l2, o2), c: c2, h: c2 + R0 * rng.rango(0.02, 0.15) }], gaps: [1] };
  }
  var mitad = function (v) { return (v.o + v.c) / 2; };

  function vCinturon(ej) {
    var i0 = ej.patron[0], c = ej.candles, v = c[i0], sig = c[ej.iConfirmacion], rg = R.rango(v), m = mitad(v);
    return [
      R.regla('Aparece tras una caída', R.tendenciaBajista(c, i0, 10)),
      R.regla('Vela alcista y larga', R.alcista(v) && R.cuerpo(v) >= 1.5 * R.mediaCuerpos(c, i0, 10)),
      R.regla('Abre en su mínimo (sin mecha inferior)', R.mechaInf(v) <= rg * 0.03),
      R.regla('Cierra cerca del máximo', R.mechaSup(v) <= rg * 0.15),
      R.regla('Confirmación: la siguiente se mantiene sobre el 50 % del cuerpo', sig && sig.c > m && sig.l >= m - R.EPS, 'conf', !sig),
      R.regla('Sin cierre bajo su apertura', R.cierraMas(c, i0 + 1, v.o, 'abajo') < 0, 'conf', !sig)
    ];
  }
  function vMarubozu(ej) {
    var i0 = ej.patron[0], c = ej.candles, v = c[i0], sig = c[ej.iConfirmacion], rg = R.rango(v), m = mitad(v);
    return [
      R.regla('Aparece en tendencia alcista', R.tendenciaAlcista(c, i0, 10)),
      R.regla('Vela alcista y larga', R.alcista(v) && R.cuerpo(v) >= 1.5 * R.mediaCuerpos(c, i0, 10)),
      R.regla('Sin mecha inferior: apertura = mínimo', R.mechaInf(v) <= rg * 0.03),
      R.regla('Sin mecha superior: cierre = máximo', R.mechaSup(v) <= rg * 0.03),
      R.regla('Confirmación: la siguiente no pierde el 50 % del cuerpo', sig && sig.c > m, 'conf', !sig),
      R.regla('Sin cierre bajo el 50 % del cuerpo', R.cierraMas(c, i0 + 1, m, 'abajo') < 0, 'conf', !sig)
    ];
  }
  function vKicker(ej) {
    var i0 = ej.patron[0], c = ej.candles, v1 = c[i0], v2 = c[i0 + 1], sig = c[ej.iConfirmacion];
    return [
      R.regla('Vela 1 bajista', R.bajista(v1)),
      R.regla('Vela 2 alcista', R.alcista(v2)),
      R.regla('Vela 2 abre con gap por encima de la apertura de la 1', v2.o > v1.o + R.EPS),
      R.regla('Los cuerpos no se tocan', R.cuerpoMin(v2) > R.cuerpoMax(v1) + R.EPS),
      R.regla('Confirmación: la siguiente no cierra el gap', sig && sig.l > v1.o, 'conf', !sig),
      R.regla('Sin cierre dentro del cuerpo de la vela 1', R.cierraMas(c, i0 + 2, v1.o, 'abajo') < 0, 'conf', !sig)
    ];
  }
  function dibujoCinturon(ej, velas) {
    var v = velas[ej.patron[0]];
    return [{ tipo: 'nivel', precio: G.r2(mitad(v)), desde: ej.patron[0], hasta: ej.patron[0] + 2, etiqueta: '50 % cuerpo', color: 'estructura', estilo: 'punteada', paso: 2 }];
  }
  function dibujoKicker(ej, velas) {
    var v1 = velas[ej.patron[0]], v2 = velas[ej.patron[0] + 1];
    return [{ tipo: 'zona', desde: ej.patron[0], hasta: ej.patron[0] + 2, pMin: v1.o, pMax: R.cuerpoMin(v2), color: 'estructura', etiqueta: 'Gap', paso: 2 }].concat(C.puntos(ej, velas, 2));
  }
  var nivelesCinturon = function (pv) { var m = mitad(pv[0]); return { confirmar: m, pisoConf: m, invalidacion: pv[0].o }; };
  var nivelesMarubozu = function (pv) { var m = mitad(pv[0]); return { confirmar: m, pisoConf: m, invalidacion: m }; };
  var nivelesKicker = function (pv) { return { confirmar: pv[1].c, pisoConf: pv[0].o, invalidacion: pv[0].o }; };

  // ---------------------------------------------------------------- 15. Cinturón Alcista
  TE.registrar({
    id: 'cinturon-alcista', seccion: 2, orden: 8,
    nombre: 'Cinturón Alcista', nombreEn: 'Bullish Belt Hold',
    tipo: 'Reversión', sesgo: 'alcista', velas: 1, fuerza: 'media',
    resumen: 'Tras una caída, una vela alcista larga que abre en su mínimo y cierra cerca del máximo.',
    queEs: 'Es una sola vela alcista larga que aparece después de una caída; la vela bajista previa sirve de contexto. Abre justo en su mínimo, a menudo con gap a la baja, y desde ahí los compradores no dejan que el precio vuelva a bajar: no hay mecha inferior. Cierra cerca del máximo, lo que muestra dominio comprador desde el primer momento. ' + C.NOTA_GAP,
    reglas: ['Aparece después de una caída', 'Vela alcista larga', 'Abre en su mínimo: sin mecha inferior (a menudo con gap a la baja)', 'Cierra cerca del máximo'],
    contexto: 'Necesita una caída previa; la vela bajista anterior es el contexto del patrón.',
    confirmacion: 'La vela siguiente se mantiene por encima del 50 % de su cuerpo.',
    invalidacion: 'Un cierre por debajo de su apertura (su mínimo).',
    objetivo: 'Sin objetivo medido: la resistencia más cercana o una relación 2:1 sobre el riesgo.',
    direccion: { flecha: '↑', texto: 'Suele girar al alza si el precio se mantiene sobre la mitad de la vela.' },
    errores: [
      'Aceptar una mecha inferior visible: debe abrir en el mínimo',
      'Confundirlo con el Marubozu, que tampoco tiene mecha superior',
      'Ignorar el contexto: sin caída previa no es un giro'
    ],
    relacionados: ['cinturon-bajista', 'marubozu-alcista', 'envolvente-alcista'],
    pasos: [
      '1. Contexto: el precio viene cayendo.',
      '2. Formación: abre en su mínimo (aquí con gap a la baja) y cierra cerca del máximo.',
      '3. Confirmación: la vela siguiente se mantiene sobre el 50 % de su cuerpo.',
      '4. Resultado: el precio gira al alza; el stop va bajo su apertura.'
    ],
    pasosFalla: [
      '3. Sin confirmación: la vela siguiente pierde el 50 % del cuerpo.',
      '4. Falla: cierre bajo la apertura del cinturón: se sale.'
    ],
    build: function (rng, opts) {
      return G.ejemploVelas(rng, opts, { n: 1, previa: 'baja', sesgo: 'alcista', patron: patronCinturon, niveles: nivelesCinturon, dibujo: dibujoCinturon });
    },
    validar: vCinturon
  });

  // ---------------------------------------------------------------- 16. Cinturón Bajista
  TE.registrar({
    id: 'cinturon-bajista', seccion: 2, orden: 9,
    nombre: 'Cinturón Bajista', nombreEn: 'Bearish Belt Hold',
    tipo: 'Reversión', sesgo: 'bajista', velas: 1, fuerza: 'media',
    resumen: 'Tras una subida, una vela bajista larga que abre en su máximo y cierra cerca del mínimo.',
    queEs: 'Es el espejo del Cinturón Alcista: tras una subida, una sola vela bajista larga abre justo en su máximo (a menudo con gap al alza) y no deja mecha superior; desde la apertura mandan los vendedores. Cierra cerca del mínimo. La vela alcista previa es el contexto. ' + C.NOTA_GAP,
    reglas: ['Aparece después de una subida', 'Vela bajista larga', 'Abre en su máximo: sin mecha superior (a menudo con gap al alza)', 'Cierra cerca del mínimo'],
    contexto: 'Necesita una subida previa.',
    confirmacion: 'La vela siguiente se mantiene por debajo del 50 % de su cuerpo.',
    invalidacion: 'Un cierre por encima de su apertura (su máximo).',
    objetivo: 'Sin objetivo medido: el soporte más cercano o una relación 2:1 sobre el riesgo.',
    direccion: { flecha: '↓', texto: 'Suele girar a la baja si el precio se mantiene bajo la mitad de la vela.' },
    errores: [
      'Aceptar una mecha superior visible: debe abrir en el máximo',
      'Confundirlo con el Marubozu Bajista',
      'Ignorar el contexto: sin subida previa no es un giro'
    ],
    relacionados: ['cinturon-alcista', 'marubozu-bajista', 'envolvente-bajista'],
    pasos: [
      '1. Contexto: el precio viene subiendo.',
      '2. Formación: abre en su máximo (aquí con gap al alza) y cierra cerca del mínimo.',
      '3. Confirmación: la vela siguiente se mantiene bajo el 50 % de su cuerpo.',
      '4. Resultado: el precio gira a la baja; el stop va sobre su apertura.'
    ],
    pasosFalla: [
      '3. Sin confirmación: la vela siguiente recupera el 50 % del cuerpo.',
      '4. Falla: cierre sobre la apertura del cinturón: se sale.'
    ],
    build: function (rng, opts) {
      return G.ejemploVelas(rng, opts, { n: 1, previa: 'baja', sesgo: 'bajista', patron: patronCinturon, niveles: nivelesCinturon, dibujo: dibujoCinturon });
    },
    validar: function (ej) {
      return R.validarComo(ej, vCinturon, ['Aparece tras una subida', 'Vela bajista y larga', 'Abre en su máximo (sin mecha superior)', 'Cierra cerca del mínimo',
        'Confirmación: la siguiente se mantiene bajo el 50 % del cuerpo', 'Sin cierre sobre su apertura']);
    }
  });

  // ---------------------------------------------------------------- 17. Marubozu Alcista
  TE.registrar({
    id: 'marubozu-alcista', seccion: 2, orden: 10,
    nombre: 'Marubozu Alcista', nombreEn: 'Bullish Marubozu',
    tipo: 'Continuación', sesgo: 'alcista', velas: 1, fuerza: 'media',
    resumen: 'Vela verde larga sin mechas: los compradores mandaron de principio a fin.',
    queEs: '«Marubozu» significa «calvo»: una vela sin mechas. Abre en su mínimo y cierra en su máximo, así que los compradores controlaron toda la sesión sin ceder nada. Dentro de una tendencia alcista indica que la subida sigue con fuerza; tras una caída puede anunciar un giro. Su mitad funciona como referencia: mientras el precio no la pierda, la fuerza sigue ahí.',
    reglas: ['Vela alcista larga', 'Sin mechas, o casi: apertura = mínimo y cierre = máximo', 'En tendencia alcista = continuación; tras una caída = posible giro'],
    contexto: 'En este ejemplo aparece dentro de una tendencia alcista (continuación).',
    confirmacion: 'La vela siguiente no pierde el 50 % del cuerpo del marubozu.',
    invalidacion: 'Un cierre por debajo del 50 % del cuerpo.',
    objetivo: 'Sin objetivo medido: la siguiente resistencia; en continuación se suele seguir la tendencia.',
    direccion: { flecha: '↑', texto: 'Suele seguir subiendo mientras el precio se mantenga sobre la mitad de la vela.' },
    errores: [
      'Comprar en el máximo sin esperar: a menudo hay un retroceso antes de seguir',
      'Aceptar mechas largas: entonces ya no es un marubozu',
      'Olvidar el contexto: no significa lo mismo tras una subida que tras una caída'
    ],
    relacionados: ['marubozu-bajista', 'cinturon-alcista', 'tres-soldados-blancos'],
    pasos: [
      '1. Contexto: el precio viene subiendo.',
      '2. Formación: una vela verde larga sin mechas; su mitad queda como referencia.',
      '3. Confirmación: la vela siguiente no pierde el 50 % del cuerpo.',
      '4. Resultado: la subida continúa; el stop va bajo la mitad del marubozu.'
    ],
    pasosFalla: [
      '3. Primer aviso: la vela siguiente no consigue seguir subiendo.',
      '4. Falla: cierre bajo el 50 % del cuerpo. La fuerza se agotó: se sale.'
    ],
    build: function (rng, opts) {
      return G.ejemploVelas(rng, opts, {
        n: 1, previa: 'sube', sesgo: 'alcista', patron: patronMarubozu, niveles: nivelesMarubozu, pasoInvalidacion: 2, textoSinConfirmacion: 'Sin continuación',
        etiquetaInvalidacion: '50 % · invalidación', etiquetaInvalidacionCorta: 'Invalidación'
      });
    },
    validar: vMarubozu
  });

  // ---------------------------------------------------------------- 18. Marubozu Bajista
  TE.registrar({
    id: 'marubozu-bajista', seccion: 2, orden: 11,
    nombre: 'Marubozu Bajista', nombreEn: 'Bearish Marubozu',
    tipo: 'Continuación', sesgo: 'bajista', velas: 1, fuerza: 'media',
    resumen: 'Vela roja larga sin mechas: los vendedores mandaron de principio a fin.',
    queEs: 'Es el espejo del Marubozu Alcista: una vela roja larga que abre en su máximo y cierra en su mínimo, sin mechas. Los vendedores controlaron toda la sesión. En una tendencia bajista indica que la caída sigue con fuerza; tras una subida puede anunciar un giro. Su mitad es la referencia: mientras el precio no la recupere, la presión vendedora sigue.',
    reglas: ['Vela bajista larga', 'Sin mechas, o casi: apertura = máximo y cierre = mínimo', 'En tendencia bajista = continuación; tras una subida = posible giro'],
    contexto: 'En este ejemplo aparece dentro de una tendencia bajista (continuación).',
    confirmacion: 'La vela siguiente no recupera el 50 % del cuerpo del marubozu.',
    invalidacion: 'Un cierre por encima del 50 % del cuerpo.',
    objetivo: 'Sin objetivo medido: el siguiente soporte; en continuación se suele seguir la tendencia.',
    direccion: { flecha: '↓', texto: 'Suele seguir cayendo mientras el precio se mantenga bajo la mitad de la vela.' },
    errores: [
      'Vender en el mínimo sin esperar: a menudo hay un rebote antes de seguir',
      'Aceptar mechas largas',
      'Olvidar el contexto'
    ],
    relacionados: ['marubozu-alcista', 'cinturon-bajista', 'tres-cuervos-negros'],
    pasos: [
      '1. Contexto: el precio viene cayendo.',
      '2. Formación: una vela roja larga sin mechas; su mitad queda como referencia.',
      '3. Confirmación: la vela siguiente no recupera el 50 % del cuerpo.',
      '4. Resultado: la caída continúa; el stop va sobre la mitad del marubozu.'
    ],
    pasosFalla: [
      '3. Primer aviso: la vela siguiente no consigue seguir cayendo.',
      '4. Falla: cierre sobre el 50 % del cuerpo. La fuerza se agotó: se sale.'
    ],
    build: function (rng, opts) {
      return G.ejemploVelas(rng, opts, {
        n: 1, previa: 'sube', sesgo: 'bajista', patron: patronMarubozu, niveles: nivelesMarubozu, pasoInvalidacion: 2, textoSinConfirmacion: 'Sin continuación',
        etiquetaInvalidacion: '50 % · invalidación', etiquetaInvalidacionCorta: 'Invalidación'
      });
    },
    validar: function (ej) {
      return R.validarComo(ej, vMarubozu, ['Aparece en tendencia bajista', 'Vela bajista y larga', 'Sin mecha superior: apertura = máximo', 'Sin mecha inferior: cierre = mínimo',
        'Confirmación: la siguiente no recupera el 50 % del cuerpo', 'Sin cierre sobre el 50 % del cuerpo']);
    }
  });

  // ---------------------------------------------------------------- 19. Kicker Alcista
  TE.registrar({
    id: 'kicker-alcista', seccion: 2, orden: 12,
    nombre: 'Kicker Alcista', nombreEn: 'Bullish Kicker',
    tipo: 'Reversión', sesgo: 'alcista', velas: 2, fuerza: 'alta',
    resumen: 'Una vela bajista y, de golpe, una alcista que abre con gap por encima de su apertura.',
    queEs: 'Es una de las señales de giro más fuertes. Tras una vela bajista, la siguiente abre con un gap por encima de la APERTURA de la anterior y sigue subiendo: los cuerpos ni se tocan. Algo cambió de forma brusca (una noticia, un resultado) y el sentimiento dio la vuelta de un día para otro. Necesita gap, por eso es típico de acciones. ' + C.NOTA_GAP,
    reglas: ['Vela 1 bajista', 'Vela 2 alcista que abre con gap POR ENCIMA de la apertura de la 1', 'Los cuerpos no se tocan', 'La vela 2 sigue subiendo tras abrir'],
    contexto: 'Suele aparecer tras una caída o en un giro brusco del sentimiento.',
    confirmacion: 'La propia vela 2, más una vela siguiente que no cierra el gap.',
    invalidacion: 'Un cierre dentro del cuerpo de la vela 1 (por debajo de su apertura).',
    objetivo: 'Sin objetivo medido: la resistencia más cercana; los kickers suelen tener continuidad.',
    direccion: { flecha: '↑', texto: 'Suele seguir subiendo mientras el gap no se cierre.' },
    errores: [
      'Aceptar un gap que solo supera el cierre de la vela 1: debe superar su APERTURA',
      'Buscarlo en mercados 24 h, donde casi no hay gaps',
      'Ignorar el cierre del gap: si se cierra, la señal pierde su fuerza'
    ],
    relacionados: ['kicker-bajista', 'envolvente-alcista', 'tasuki-gap-alcista'],
    pasos: [
      '1. Contexto: el precio viene cayendo.',
      '2. Formación: tras una vela bajista, la siguiente abre con gap por encima de su apertura y sube.',
      '3. Confirmación: la vela siguiente no cierra el gap.',
      '4. Resultado: el precio continúa al alza; el stop va bajo la apertura de la vela 1.'
    ],
    pasosFalla: [
      '3. Primer aviso: el precio vuelve hacia el gap.',
      '4. Falla: cierre dentro del cuerpo de la vela 1. El gap se cerró: se sale.'
    ],
    build: function (rng, opts) {
      return G.ejemploVelas(rng, opts, { n: 2, previa: 'baja', sesgo: 'alcista', patron: patronKicker, niveles: nivelesKicker, dibujo: dibujoKicker });
    },
    validar: vKicker
  });

  // ---------------------------------------------------------------- 20. Kicker Bajista
  TE.registrar({
    id: 'kicker-bajista', seccion: 2, orden: 13,
    nombre: 'Kicker Bajista', nombreEn: 'Bearish Kicker',
    tipo: 'Reversión', sesgo: 'bajista', velas: 2, fuerza: 'alta',
    resumen: 'Una vela alcista y, de golpe, una bajista que abre con gap por debajo de su apertura.',
    queEs: 'Es el espejo del Kicker Alcista. Tras una vela alcista, la siguiente abre con un gap por debajo de la APERTURA de la anterior y sigue cayendo, sin que los cuerpos se toquen. Es un cambio brusco de sentimiento, normalmente provocado por una noticia. Necesita gap, por eso es típico de acciones. ' + C.NOTA_GAP,
    reglas: ['Vela 1 alcista', 'Vela 2 bajista que abre con gap POR DEBAJO de la apertura de la 1', 'Los cuerpos no se tocan', 'La vela 2 sigue cayendo tras abrir'],
    contexto: 'Suele aparecer tras una subida o en un giro brusco del sentimiento.',
    confirmacion: 'La propia vela 2, más una vela siguiente que no cierra el gap.',
    invalidacion: 'Un cierre dentro del cuerpo de la vela 1 (por encima de su apertura).',
    objetivo: 'Sin objetivo medido: el soporte más cercano; los kickers suelen tener continuidad.',
    direccion: { flecha: '↓', texto: 'Suele seguir cayendo mientras el gap no se cierre.' },
    errores: [
      'Aceptar un gap que solo pierde el cierre de la vela 1: debe perder su APERTURA',
      'Buscarlo en mercados 24 h, donde casi no hay gaps',
      'Ignorar el cierre del gap'
    ],
    relacionados: ['kicker-alcista', 'envolvente-bajista', 'tasuki-gap-bajista'],
    pasos: [
      '1. Contexto: el precio viene subiendo.',
      '2. Formación: tras una vela alcista, la siguiente abre con gap por debajo de su apertura y cae.',
      '3. Confirmación: la vela siguiente no cierra el gap.',
      '4. Resultado: el precio continúa a la baja; el stop va sobre la apertura de la vela 1.'
    ],
    pasosFalla: [
      '3. Primer aviso: el precio vuelve hacia el gap.',
      '4. Falla: cierre dentro del cuerpo de la vela 1. El gap se cerró: se sale.'
    ],
    build: function (rng, opts) {
      return G.ejemploVelas(rng, opts, { n: 2, previa: 'baja', sesgo: 'bajista', patron: patronKicker, niveles: nivelesKicker, dibujo: dibujoKicker });
    },
    validar: function (ej) {
      return R.validarComo(ej, vKicker, ['Vela 1 alcista', 'Vela 2 bajista', 'Vela 2 abre con gap por debajo de la apertura de la 1', 'Los cuerpos no se tocan',
        'Confirmación: la siguiente no cierra el gap', 'Sin cierre dentro del cuerpo de la vela 1']);
    }
  });
})(globalThis.TE = globalThis.TE || {});
