/* Sección 3 — Secuencias de velas. */
(function (TE) {
  'use strict';
  var G = TE.gen, R = TE.rules;

  var NOTA_GAP = 'En cripto y forex (mercados 24 h) los gaps casi no aparecen: ahí basta con que el cuerpo de la vela 2 quede claramente por debajo del cuerpo de la 1.';

  // Estrella (orientación alcista). doji = true -> la vela 2 es un doji.
  function patronEstrella(rng, ctx, doji) {
    var R0 = ctx.R;
    var b1 = R0 * rng.rango(1.5, 2.1);
    var v1 = G.vela({ o: ctx.P, dir: 'down', rango: b1 + R0 * rng.rango(0.06, 0.3), cuerpo: b1, mechaSup: R0 * rng.rango(0.02, 0.15), mechaInf: R0 * rng.rango(0.02, 0.15) });
    var b2 = doji ? R0 * rng.rango(0, 0.03) : R0 * rng.rango(0.12, 0.3);
    var top2 = v1.c - R0 * rng.rango(0.1, 0.22);
    var up2 = rng.chance(0.5);
    var o2 = up2 ? top2 - b2 : top2, c2 = up2 ? top2 : top2 - b2;
    var v2 = { o: o2, c: c2, h: top2 + R0 * rng.rango(0.06, 0.2), l: Math.min(o2, c2) - R0 * rng.rango(0.1, 0.35) };
    var gap3 = rng.chance(0.5);
    var o3 = gap3 ? top2 + R0 * rng.rango(0.04, 0.12) : c2;
    var mid1 = (v1.o + v1.c) / 2;
    var c3 = mid1 + b1 * rng.rango(0.12, 0.38);
    var v3 = { o: o3, c: c3, h: c3 + R0 * rng.rango(0.02, 0.15), l: Math.min(o3, c3) - R0 * rng.rango(0.02, 0.12) };
    return { velas: [v1, v2, v3], gaps: gap3 ? [1, 2] : [1] };
  }

  function dibujoEstrella(ej, velas) {
    var i0 = ej.patron[0], v1 = velas[i0];
    return [
      { tipo: 'punto', i: i0, precio: velas[i0].l, texto: '1', paso: 2 },
      { tipo: 'punto', i: i0 + 1, precio: velas[i0 + 1].l, texto: '2', paso: 2 },
      { tipo: 'punto', i: i0 + 2, precio: velas[i0 + 2].l, texto: '3', paso: 2 },
      { tipo: 'nivel', precio: G.r2((v1.o + v1.c) / 2), desde: i0, hasta: i0 + 3, etiqueta: '50 % vela 1', color: 'estructura', estilo: 'punteada', paso: 2 }
    ];
  }

  // ---------------------------------------------------------------- 21. Estrella de la Mañana
  TE.registrar({
    id: 'estrella-manana', seccion: 3, orden: 1,
    nombre: 'Estrella de la Mañana', nombreEn: 'Morning Star',
    tipo: 'Reversión', sesgo: 'alcista', velas: 3, fuerza: 'alta',
    resumen: 'Tres velas al final de una caída: bajista larga, vela pequeña abajo y alcista larga que recupera.',
    queEs: 'Es una secuencia de tres velas que marca el paso del control de los vendedores a los compradores. Primero una vela bajista larga confirma la caída. Después aparece una vela pequeña separada hacia abajo: el mercado duda. Por último una vela alcista larga cierra por encima de la mitad del cuerpo de la primera, y eso muestra que los compradores tomaron el control. ' + NOTA_GAP,
    reglas: [
      'Aparece después de una caída',
      'Vela 1: bajista y larga',
      'Vela 2: cuerpo pequeño, por debajo del cuerpo de la 1 (con gap)',
      'Vela 3: alcista y larga, cierra por encima del 50 % del cuerpo de la vela 1'
    ],
    contexto: 'Necesita una tendencia bajista previa clara.',
    confirmacion: 'La propia vela 3, más una vela siguiente que no pierde el mínimo de la vela 3.',
    invalidacion: 'Un cierre por debajo del mínimo de la vela 2 (la «estrella»).',
    objetivo: 'Sin objetivo medido: la resistencia previa o una relación 2:1 sobre el riesgo (entrada − mínimo de la vela 2).',
    direccion: { flecha: '↑', texto: 'Suele girar al alza mientras el precio se mantenga sobre el mínimo de la estrella.' },
    errores: [
      'Aceptar una vela 3 que no llega a la mitad del cuerpo de la vela 1',
      'Que la vela 2 tenga un cuerpo grande: debe ser pequeña (indecisión)',
      'Buscarla sin caída previa'
    ],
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
    ],
    build: function (rng, opts) {
      return G.ejemploVelas(rng, opts, {
        n: 3, previa: 'baja', sesgo: 'alcista',
        patron: function (rng, ctx) { return patronEstrella(rng, ctx, false); },
        niveles: function (pv) { return { confirmar: pv[2].c, invalidacion: pv[1].l, pisoConf: pv[2].l }; },
        dibujo: dibujoEstrella
      });
    },
    validar: function (ej) {
      var i0 = ej.patron[0], c = ej.candles, v1 = c[i0], v2 = c[i0 + 1], v3 = c[i0 + 2], sig = c[ej.iConfirmacion];
      return [
        R.regla('Aparece tras una caída', R.tendenciaBajista(c, i0, 10)),
        R.regla('Vela 1 bajista y larga', R.bajista(v1) && R.cuerpo(v1) >= 1.5 * R.mediaCuerpos(c, i0, 10)),
        R.regla('Vela 2 de cuerpo pequeño', R.cuerpo(v2) <= 0.35 * R.cuerpo(v1)),
        R.regla('Vela 2 por debajo del cuerpo de la 1 (gap)', R.gapCuerposAbajo(v1, v2)),
        R.regla('Vela 3 alcista, cierra sobre el 50 % de la vela 1', R.alcista(v3) && v3.c > R.medioCuerpo(v1)),
        R.regla('Confirmación: la siguiente sube sin perder el mínimo de la 3', sig && sig.c > v3.c && sig.l >= v3.l - R.EPS, 'conf', !sig),
        R.regla('Sin cierre bajo el mínimo de la vela 2', R.cierraMas(c, i0 + 3, v2.l, 'abajo') < 0, 'conf', !sig)
      ];
    }
  });

  TE.patronesComunes = TE.patronesComunes || {};
  TE.patronesComunes.patronEstrella = patronEstrella;
  TE.patronesComunes.dibujoEstrella = dibujoEstrella;
  TE.patronesComunes.NOTA_GAP = NOTA_GAP;
})(globalThis.TE = globalThis.TE || {});
