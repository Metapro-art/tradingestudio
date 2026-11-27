/* Sección 1 — Primeras señales. También define el registro de secciones y patrones. */
(function (TE) {
  'use strict';

  TE.secciones = [
    { n: 1, titulo: 'Primeras señales' },
    { n: 2, titulo: 'Señales de dos velas' },
    { n: 3, titulo: 'Secuencias de velas' },
    { n: 4, titulo: 'Reversiones' },
    { n: 5, titulo: 'Continuaciones' },
    { n: 6, titulo: 'Niveles y rupturas' }
  ];
  TE.patterns = TE.patterns || [];
  TE.registrar = function (p) { TE.patterns.push(p); return p; };
  TE.porId = function (id) {
    for (var k = 0; k < TE.patterns.length; k++) if (TE.patterns[k].id === id) return TE.patterns[k];
    return null;
  };
  TE.ordenados = function () {
    return TE.patterns.slice().sort(function (a, b) { return a.seccion - b.seccion || a.orden - b.orden; });
  };

  var G = TE.gen, R = TE.rules;

  // ---------------------------------------------------------------- 2. Martillo
  TE.registrar({
    id: 'martillo', seccion: 1, orden: 2,
    nombre: 'Martillo', nombreEn: 'Hammer',
    tipo: 'Reversión', sesgo: 'alcista', velas: 1, fuerza: 'media',
    resumen: 'Vela de cuerpo pequeño arriba y mecha inferior larga que aparece al final de una caída.',
    queEs: 'Es una sola vela que aparece después de una caída. Durante la sesión los vendedores empujan el precio muy abajo, pero los compradores reaccionan y lo devuelven cerca de la apertura. El resultado es un cuerpo pequeño en la parte alta y una mecha inferior larga: el mercado rechazó los precios bajos. Por sí sola es solo un aviso; la señal se completa cuando la vela siguiente confirma.',
    reglas: [
      'Aparece después de una caída',
      'Cuerpo pequeño en la parte alta del rango',
      'Mecha inferior de al menos 2 veces el cuerpo',
      'Mecha superior muy corta o inexistente (≤ 10 % del rango)',
      'El color no importa, aunque verde es algo más fuerte'
    ],
    contexto: 'Necesita una tendencia bajista previa. La misma forma tras una subida es un Hombre Colgado.',
    confirmacion: 'La vela siguiente cierra por encima del máximo del martillo.',
    invalidacion: 'Un cierre por debajo del mínimo del martillo (la punta de la mecha).',
    objetivo: 'No tiene objetivo medido. Se suele apuntar a la resistencia más cercana o a una relación 2:1 sobre el riesgo (entrada − mínimo del martillo).',
    direccion: { flecha: '↑', texto: 'Suele girar al alza si la vela siguiente cierra sobre su máximo.' },
    errores: [
      'Confundirlo con el Hombre Colgado: misma forma, pero tras una subida',
      'Entrar sin esperar la vela de confirmación',
      'Aceptar mechas inferiores cortas (menos de 2 veces el cuerpo)'
    ],
    relacionados: ['hombre-colgado', 'martillo-invertido', 'doji-libelula'],
    pasos: [
      '1. Contexto: el precio viene cayendo con máximos y mínimos más bajos.',
      '2. Formación: aparece el martillo; la mecha larga muestra que se rechazaron los precios bajos.',
      '3. Confirmación: la vela siguiente cierra por encima del máximo del martillo.',
      '4. Resultado: el precio gira al alza; el stop va bajo el mínimo del martillo.'
    ],
    pasosFalla: [
      '3. Sin confirmación: la vela siguiente no logra cerrar sobre el máximo del martillo.',
      '4. Falla: el precio cierra bajo el mínimo del martillo. La señal queda invalidada y se sale.'
    ],
    build: function (rng, opts) {
      return G.ejemploVelas(rng, opts, {
        n: 1, previa: 'baja', sesgo: 'alcista',
        pasoInvalidacion: 2, etiquetaInvalidacion: 'Soporte · invalidación', etiquetaInvalidacionCorta: 'Invalidación',
        patron: function (rng, ctx) {
          var R1 = ctx.R * rng.rango(1.15, 1.6);
          var cu = rng.rango(0.13, 0.24), ms = rng.rango(0, 0.05);
          return { velas: [G.vela({ o: ctx.P, dir: rng.chance(0.6) ? 'up' : 'down', rango: R1, cuerpo: cu, mechaSup: ms, mechaInf: 1 - cu - ms })] };
        },
        niveles: function (pv) { return { confirmar: pv[0].h, invalidacion: pv[0].l }; },
        dibujo: function (ej, velas) {
          var i = ej.patron[0], v = velas[i];
          return [
            { tipo: 'medida', i: i, pDesde: v.l, pHasta: Math.min(v.o, v.c), etiqueta: 'Mecha ≥ 2× cuerpo', etiquetaCorta: 'Mecha ≥ 2×', paso: 2 }
          ];
        }
      });
    },
    validar: function (ej) {
      var i = ej.patron[0], v = ej.candles[i], sig = ej.candles[ej.iConfirmacion];
      var rg = R.rango(v), cu = R.cuerpo(v);
      return [
        R.regla('Aparece tras una caída', R.tendenciaBajista(ej.candles, i, 10)),
        R.regla('Cuerpo pequeño en la parte alta del rango', cu <= rg * 0.35 && R.cuerpoMin(v) >= v.l + rg * 0.6),
        R.regla('Mecha inferior ≥ 2× cuerpo', R.mechaInf(v) >= 2 * cu),
        R.regla('Mecha superior ≤ 10 % del rango', R.mechaSup(v) <= rg * 0.1),
        R.regla('Confirmación: la siguiente cierra sobre el máximo', sig && sig.c > v.h, 'conf', !sig),
        R.regla('Sin cierre bajo el mínimo del martillo', R.cierraMas(ej.candles, i + 1, v.l, 'abajo') < 0, 'conf', !sig)
      ];
    }
  });
})(globalThis.TE = globalThis.TE || {});
