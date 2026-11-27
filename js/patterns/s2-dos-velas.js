/* Sección 2 — Señales de dos velas. */
(function (TE) {
  'use strict';
  var G = TE.gen, R = TE.rules;

  // Envolvente en orientación alcista (la bajista es su espejo)
  function patronEnvolvente(rng, ctx) {
    var R0 = ctx.R;
    var b1 = R0 * rng.rango(0.55, 0.95);
    var v1 = G.vela({ o: ctx.P, dir: 'down', rango: b1 + R0 * rng.rango(0.04, 0.3), cuerpo: b1, mechaSup: R0 * rng.rango(0.02, 0.15), mechaInf: R0 * rng.rango(0.02, 0.15) });
    var c2 = v1.o + R0 * rng.rango(0.2, 0.7);
    var v2 = { o: v1.c, c: c2, h: c2 + R0 * rng.rango(0.02, 0.15), l: v1.c - R0 * rng.rango(0.02, 0.2) };
    return { velas: [v1, v2] };
  }

  function directrizPrevia(ej, velas, etq, etqEsp) {
    var i0 = ej.patron[0];
    var r = R.rectaExtrema(velas, Math.max(0, i0 - 14), i0, 'techo', 5);
    if (!r || r.a[1] >= r.de[1]) return [];
    return [{ tipo: 'linea', de: r.de, a: r.a, extender: i0 + 1, color: 'estructura', etiqueta: etq, etiquetaEspejo: etqEsp, etiquetaCorta: 'Directriz', paso: 1 }];
  }

  // ---------------------------------------------------------------- 8. Envolvente Bajista
  TE.registrar({
    id: 'envolvente-bajista', seccion: 2, orden: 1,
    nombre: 'Envolvente Bajista', nombreEn: 'Bearish Engulfing',
    tipo: 'Reversión', sesgo: 'bajista', velas: 2, fuerza: 'alta',
    resumen: 'Tras una subida, una vela roja cuyo cuerpo cubre por completo el cuerpo verde anterior.',
    queEs: 'Son dos velas al final de una subida. La primera es alcista y normal; la segunda es bajista y su cuerpo cubre por completo el cuerpo de la primera. En una sola sesión los vendedores borran todo lo que ganaron los compradores y algo más. Cuanto más grande sea la segunda vela respecto a la primera, más clara es la señal.',
    reglas: [
      'Aparece después de una subida',
      'Vela 1 alcista',
      'Vela 2 bajista',
      'El cuerpo de la vela 2 cubre todo el cuerpo de la vela 1 (las mechas no cuentan)'
    ],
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
        n: 2, previa: 'baja', sesgo: 'bajista',
        patron: patronEnvolvente,
        niveles: function (pv) { return { confirmar: pv[1].h, invalidacion: pv[1].l }; },
        dibujo: function (ej, velas) {
          var i0 = ej.patron[0];
          return [
            { tipo: 'punto', i: i0, precio: velas[i0].l, texto: '1', paso: 2 },
            { tipo: 'punto', i: i0 + 1, precio: velas[i0 + 1].l, texto: '2', paso: 2 }
          ].concat(directrizPrevia(ej, velas, 'Directriz bajista', 'Directriz alcista'));
        }
      });
    },
    validar: function (ej) {
      var i0 = ej.patron[0], v1 = ej.candles[i0], v2 = ej.candles[i0 + 1], sig = ej.candles[ej.iConfirmacion];
      return [
        R.regla('Aparece tras una subida', R.tendenciaAlcista(ej.candles, i0, 10)),
        R.regla('Vela 1 alcista', R.alcista(v1)),
        R.regla('Vela 2 bajista', R.bajista(v2)),
        R.regla('El cuerpo de la vela 2 cubre todo el cuerpo de la 1', R.envuelve(v2, v1)),
        R.regla('Confirmación: cierre bajo el mínimo de la vela 2', sig && sig.c < v2.l, 'conf', !sig),
        R.regla('Sin cierre sobre el máximo de la vela 2', R.cierraMas(ej.candles, i0 + 2, v2.h, 'arriba') < 0, 'conf', !sig)
      ];
    }
  });

  TE.patronesComunes = TE.patronesComunes || {};
  TE.patronesComunes.patronEnvolvente = patronEnvolvente;
  TE.patronesComunes.directrizPrevia = directrizPrevia;
})(globalThis.TE = globalThis.TE || {});
