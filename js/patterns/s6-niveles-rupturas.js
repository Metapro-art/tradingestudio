/* Sección 6 — Niveles y rupturas. */
(function (TE) {
  'use strict';
  var G = TE.gen, R = TE.rules, r2 = G.r2;

  // Directriz bajista con 3 máximos decrecientes y ruptura al alza (orientación alcista)
  function formaRupturaDirectriz(rng, ctx) {
    var P = ctx.P, R0 = ctx.R;
    var i1 = rng.entero(4, 7);
    var i2 = i1 + rng.entero(9, 12), i3 = i2 + rng.entero(9, 12);
    var pend = -R0 * rng.rango(0.2, 0.32);
    var pT1 = r2(P + R0 * 6);
    var L = function (i) { return pT1 + pend * (i - i1); };
    var techo = { tipo: 'techo', de: [i1, pT1], a: [i3, r2(L(i3))], desde: i1 };
    var Lr = function (i) { return G.enLinea(techo.de, techo.a, i); };
    var pT2 = r2(Lr(i2));
    var iV1 = i1 + Math.round((i2 - i1) / 2) + rng.entero(-1, 1);
    var iV2 = i2 + Math.round((i3 - i2) / 2) + rng.entero(-1, 1);
    var iV3 = i3 + rng.entero(3, 5);
    var iR = iV3 + rng.entero(3, 5);
    return {
      pivotes: [
        { i: 0, p: r2(pT1 - R0 * rng.rango(1.5, 2.5)), tipo: 'min' },
        { i: i1, p: pT1, tipo: 'max' }, { i: iV1, p: r2(Lr(iV1) - R0 * rng.rango(2.4, 3.4)), tipo: 'min' },
        { i: i2, p: pT2, tipo: 'max' }, { i: iV2, p: r2(Lr(iV2) - R0 * rng.rango(2.4, 3.4)), tipo: 'min' },
        { i: i3, p: techo.a[1], tipo: 'max' }, { i: iV3, p: r2(Lr(iV3) - R0 * rng.rango(2, 3)), tipo: 'min' }
      ],
      lineas: [techo], romper: 0, iRuptura: iR, iInicio: i1,
      invalidacion: r2(Lr(iR + 4)),
      objetivo: pT2,
      claves: { T1: i1, T2: i2, T3: i3 },
      retesteo: rng.chance(0.75)
    };
  }

  function dibujoRupturaDirectriz(ej, velas, f) {
    var t = f.lineas[0], k = f.claves;
    return [
      { tipo: 'linea', de: t.de, a: t.a, extender: Math.min(velas.length - 1, f.iRuptura + 3), color: 'estructura', etiqueta: 'Directriz bajista', etiquetaEspejo: 'Directriz alcista', etiquetaCorta: 'Directriz', paso: 2 },
      { tipo: 'punto', i: k.T1, precio: velas[k.T1].h, texto: '1', paso: 2 },
      { tipo: 'punto', i: k.T2, precio: velas[k.T2].h, texto: '2', paso: 2 },
      { tipo: 'punto', i: k.T3, precio: velas[k.T3].h, texto: '3', paso: 2 }
    ];
  }

  // ---------------------------------------------------------------- 48. Ruptura Alcista de Tendencia
  TE.registrar({
    id: 'ruptura-alcista-tendencia', seccion: 6, orden: 3,
    nombre: 'Ruptura Alcista de Tendencia', nombreEn: 'Bullish Trendline Break',
    tipo: 'Ruptura', sesgo: 'alcista', velas: null, fuerza: 'media',
    resumen: 'El precio cierra por encima de una directriz bajista que une al menos tres máximos decrecientes.',
    queEs: 'Una directriz bajista une los máximos cada vez más bajos de una caída. Mientras el precio la respeta, los vendedores mandan. Cuando una vela CIERRA por encima de la línea, esa estructura se rompe y la caída pierde fuerza. La señal mejora si el precio vuelve a apoyarse en la línea desde arriba (retesteo) y luego marca un máximo más alto que el último.',
    reglas: [
      'Directriz bajista que une al menos 3 máximos decrecientes',
      'Ninguna vela cierra por encima de la línea antes de la ruptura',
      'Ruptura: un CIERRE por encima de la línea (una mecha no basta)',
      'Ideal: retesteo de la línea desde arriba y un máximo más alto'
    ],
    contexto: 'Necesita una caída con una directriz clara y respetada varias veces.',
    confirmacion: 'Un cierre por encima de la directriz. Gana fuerza con el retesteo y un máximo más alto.',
    invalidacion: 'El precio vuelve a cerrar por debajo de la línea: ruptura falsa.',
    objetivo: 'El máximo decreciente anterior (resistencia previa) como primer objetivo.',
    direccion: { flecha: '↑', texto: 'Suele subir tras cerrar sobre la directriz, sobre todo si el retesteo aguanta.' },
    errores: [
      'Dar por buena una mecha que atraviesa la línea sin cierre',
      'Dibujar la línea con solo 2 toques o forzándola a través de las velas',
      'Comprar lejos de la línea, sin esperar el retesteo'
    ],
    relacionados: ['ruptura-bajista-tendencia', 'triangulo-descendente', 'rebote-soporte'],
    pasos: [
      '1. Contexto: el precio viene cayendo.',
      '2. Formación: tres máximos decrecientes quedan alineados en una directriz bajista.',
      '3. Confirmación: una vela cierra por encima de la directriz.',
      '4. Resultado: retesteo desde arriba y subida con un máximo más alto, hacia el máximo anterior.'
    ],
    pasosFalla: [
      '3. Ruptura: una vela cierra por encima de la directriz.',
      '4. Falla: el precio vuelve a cerrar por debajo de la línea. Ruptura falsa: se sale.'
    ],
    build: function (rng, opts) {
      return G.ejemploFormacion(rng, opts, { forma: formaRupturaDirectriz, dibujo: dibujoRupturaDirectriz, espejar: false });
    },
    validar: function (ej) {
      var c = ej.candles, r = ej.restricciones[0], iR = ej.ruptura.i, k = ej.claves;
      var hayDespues = !!c[iR + 1];
      return [
        R.regla('Directriz bajista (máximos decrecientes)', R.pendienteLinea(r) < 0),
        R.regla('Al menos 3 máximos tocan la línea', R.toques(c, r).n >= 3),
        R.regla('Ninguna vela cruza la línea antes de la ruptura', R.respetaLinea(c, r)),
        R.regla('Ruptura: cierre por encima de la línea', R.rupturaPorCierre(c, r, iR, 'arriba')),
        R.regla('Sin volver a cerrar bajo la línea', R.cierraMas(c, iR + 1, ej.precioInvalidacion, 'abajo') < 0, 'conf', !hayDespues),
        R.regla('Marca un máximo más alto que el último toque', hayDespues && R.maxH(c, iR, c.length - 1) > c[k.T3].h, 'conf', !hayDespues)
      ];
    }
  });

  TE.patronesComunes = TE.patronesComunes || {};
  TE.patronesComunes.formaRupturaDirectriz = formaRupturaDirectriz;
})(globalThis.TE = globalThis.TE || {});
