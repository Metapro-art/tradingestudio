/* Sección 5 — Continuaciones. */
(function (TE) {
  'use strict';
  var G = TE.gen, R = TE.rules, r2 = G.r2;

  // Triángulo simétrico en orientación alcista (tendencia previa al alza y ruptura hacia arriba)
  function formaTrianguloSim(rng, ctx) {
    var P = ctx.P, R0 = ctx.R;
    var iH1 = rng.entero(8, 11);
    var g = function () { return rng.entero(3, 5); };
    var iL1 = iH1 + g(), iH2 = iL1 + g(), iL2 = iH2 + g(), iH3 = iL2 + g(), iL3 = iH3 + g();
    var iR = iL3 + rng.entero(2, 4);
    var A = iH1 + Math.round((iR - iH1) / rng.rango(0.68, 0.73));
    var W0 = R0 * rng.rango(4.5, 6.5);
    var tilt = R0 * rng.rango(-0.03, 0.03);
    var up = function (i) { return P + (W0 / 2) * (A - i) / (A - iH1) + tilt * (i - iH1); };
    var dn = function (i) { return P - (W0 / 2) * (A - i) / (A - iH1) + tilt * (i - iH1); };
    var techo = { tipo: 'techo', de: [iH1, r2(up(iH1))], a: [iH3, r2(up(iH3))], desde: iH1 };
    var piso = { tipo: 'piso', de: [iL1, r2(dn(iL1))], a: [iL3, r2(dn(iL3))], desde: iL1 };
    var pH2 = r2(G.enLinea(techo.de, techo.a, iH2));
    var pL2 = r2(G.enLinea(piso.de, piso.a, iL2));
    var alturaBase = techo.de[1] - G.enLinea(piso.de, piso.a, iH1);
    return {
      pivotes: [
        { i: 0, p: r2(dn(iH1) - R0 * rng.rango(2.5, 4)), tipo: 'min' },
        { i: iH1, p: techo.de[1], tipo: 'max' }, { i: iL1, p: piso.de[1], tipo: 'min' },
        { i: iH2, p: pH2, tipo: 'max' }, { i: iL2, p: pL2, tipo: 'min' },
        { i: iH3, p: techo.a[1], tipo: 'max' }, { i: iL3, p: piso.a[1], tipo: 'min' }
      ],
      lineas: [techo, piso], romper: 0, iRuptura: iR, iInicio: iH1,
      invalidacion: r2(G.enLinea(techo.de, techo.a, iR + 4)),
      objetivo: G.enLinea(techo.de, techo.a, iR) + alturaBase,
      claves: { vertice: A },
      retesteo: rng.chance(0.6)
    };
  }

  function dibujoTrianguloSim(ej, velas, f) {
    var t = f.lineas[0], p = f.lineas[1], ext = Math.min(velas.length - 1, f.iRuptura + 2);
    return [
      { tipo: 'linea', de: t.de, a: t.a, extender: ext, color: 'estructura', etiqueta: 'Máximos decrecientes', etiquetaEspejo: 'Mínimos crecientes', etiquetaCorta: 'Máx. decrecientes', etiquetaCortaEspejo: 'Mín. crecientes', paso: 2 },
      { tipo: 'linea', de: p.de, a: p.a, extender: ext, color: 'estructura', etiqueta: 'Mínimos crecientes', etiquetaEspejo: 'Máximos decrecientes', etiquetaCorta: 'Mín. crecientes', etiquetaCortaEspejo: 'Máx. decrecientes', paso: 2 },
      { tipo: 'medida', i: t.de[0], pDesde: r2(G.enLinea(p.de, p.a, t.de[0])), pHasta: t.de[1], etiqueta: 'Altura', paso: 2 }
    ];
  }

  // ---------------------------------------------------------------- 41. Triángulo Simétrico
  TE.registrar({
    id: 'triangulo-simetrico', seccion: 5, orden: 5,
    nombre: 'Triángulo Simétrico', nombreEn: 'Symmetrical Triangle',
    tipo: 'Continuación', sesgo: 'neutral', velas: null, fuerza: 'media',
    resumen: 'Máximos decrecientes y mínimos crecientes que convergen; se opera la ruptura que ocurra.',
    queEs: 'El precio se va comprimiendo: cada máximo es más bajo que el anterior y cada mínimo más alto. Las dos líneas convergen hacia un vértice. Es una pausa de indecisión que suele resolverse en la dirección de la tendencia previa, pero no siempre, por eso se espera a que el precio rompa una de las dos líneas con un cierre. La ruptura suele llegar entre 2/3 y 3/4 del camino hacia el vértice.',
    reglas: [
      'Máximos decrecientes unidos por una línea',
      'Mínimos crecientes unidos por otra línea',
      'Al menos 2 toques en cada línea',
      'Las líneas convergen hacia un vértice',
      'Ruptura: un CIERRE fuera de una de las líneas, idealmente entre 2/3 y 3/4 del camino al vértice'
    ],
    contexto: 'Aparece dentro de una tendencia, como pausa. Suele continuarla, pero se opera la ruptura real.',
    confirmacion: 'Un cierre fuera de una de las dos líneas.',
    invalidacion: 'El precio vuelve a cerrar dentro del triángulo.',
    objetivo: 'La altura de la parte más ancha del triángulo, proyectada desde el punto de ruptura.',
    direccion: { flecha: '↔', texto: 'Puede romper hacia cualquier lado: suele seguir la tendencia previa, pero se opera la ruptura que ocurra.' },
    errores: [
      'Anticipar la dirección antes de que haya un cierre fuera',
      'Tomar como ruptura una mecha que sale y vuelve a entrar',
      'Esperar la ruptura muy cerca del vértice: ahí la formación pierde fuerza'
    ],
    relacionados: ['triangulo-ascendente', 'triangulo-descendente', 'bandera-alcista'],
    pasos: [
      '1. Contexto: el precio viene de una tendencia.',
      '2. Formación: máximos decrecientes y mínimos crecientes que se van estrechando.',
      '3. Confirmación: una vela cierra fuera del triángulo (aquí, en la dirección de la tendencia previa).',
      '4. Resultado: el precio avanza hacia el objetivo (altura de la parte ancha); a veces retestea la línea rota.'
    ],
    pasosFalla: [
      '3. Ruptura: una vela cierra fuera del triángulo.',
      '4. Falla: el precio vuelve a cerrar dentro del triángulo. Ruptura falsa: se sale.'
    ],
    build: function (rng, opts) {
      return G.ejemploFormacion(rng, opts, {
        forma: formaTrianguloSim, dibujo: dibujoTrianguloSim,
        espejar: function (o) { return ((o && o.seed) || 0) % 2 === 1; }
      });
    },
    validar: function (ej) {
      var c = ej.candles, iR = ej.ruptura.i;
      var t = ej.restricciones.filter(function (r) { return r.tipo === 'techo'; })[0];
      var p = ej.restricciones.filter(function (r) { return r.tipo === 'piso'; })[0];
      var rota = ej.restricciones[ej.ruptura.linea];
      // vértice: intersección de ambas líneas
      var st = R.pendienteLinea(t), sp = R.pendienteLinea(p);
      var xv = (p.de[1] - sp * p.de[0] - (t.de[1] - st * t.de[0])) / (st - sp);
      var ini = Math.min(t.de[0], p.de[0]);
      var frac = (iR - ini) / (xv - ini);
      var dInv = ej.ruptura.dir === 'arriba' ? 'abajo' : 'arriba';
      return [
        R.regla('Máximos decrecientes', st < 0),
        R.regla('Mínimos crecientes', sp > 0),
        R.regla('Al menos 2 toques en cada línea', R.toques(c, t).n >= 2 && R.toques(c, p).n >= 2),
        R.regla('Ninguna vela sale del triángulo antes de la ruptura', R.respetaLinea(c, t) && R.respetaLinea(c, p)),
        R.regla('Ruptura: cierre fuera de una línea', R.rupturaPorCierre(c, rota, iR, ej.ruptura.dir)),
        R.regla('Ruptura entre 2/3 y 3/4 del camino al vértice', frac >= 0.62 && frac <= 0.8),
        R.regla('No vuelve a cerrar dentro del triángulo', R.cierraMas(c, iR + 1, ej.precioInvalidacion, dInv) < 0, 'conf', !c[iR + 1])
      ];
    }
  });

  TE.patronesComunes = TE.patronesComunes || {};
  TE.patronesComunes.formaTrianguloSim = formaTrianguloSim;
})(globalThis.TE = globalThis.TE || {});
