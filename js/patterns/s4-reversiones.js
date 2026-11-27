/* Sección 4 — Reversiones (formaciones chartistas). */
(function (TE) {
  'use strict';
  var G = TE.gen, R = TE.rules, r2 = G.r2;

  // HCH invertido en orientación alcista (el HCH normal es su espejo)
  function formaHCHI(rng, ctx) {
    var P = ctx.P, R0 = ctx.R;
    var iHI = rng.entero(9, 13);
    var iM1 = iHI + rng.entero(4, 6);
    var iC = iM1 + rng.entero(4, 6);
    var iM2 = iC + rng.entero(4, 6);
    var iHD = iM2 + rng.entero(4, 6);
    var iR = iHD + rng.entero(4, 6);
    var pHI = r2(P);
    var pM1 = r2(pHI + R0 * rng.rango(3, 4));
    var pM2 = r2(pM1 + R0 * rng.rango(-0.7, 0.7));
    var pC = r2(pHI - R0 * rng.rango(1.6, 2.6));
    var pHD = r2(pHI + R0 * rng.rango(-0.3, 0.6));
    var pIni = r2(pHI + R0 * rng.rango(4.5, 6.5));
    var cuello = { tipo: 'techo', de: [iM1, pM1], a: [iM2, pM2], desde: iM1 };
    var altura = G.enLinea(cuello.de, cuello.a, iC) - pC;
    return {
      pivotes: [
        { i: 0, p: pIni, tipo: 'max' }, { i: iHI, p: pHI, tipo: 'min' }, { i: iM1, p: pM1, tipo: 'max' },
        { i: iC, p: pC, tipo: 'min' }, { i: iM2, p: pM2, tipo: 'max' }, { i: iHD, p: pHD, tipo: 'min' }
      ],
      lineas: [cuello], romper: 0, iRuptura: iR, iInicio: iHI,
      invalidacion: pHD,
      objetivo: G.enLinea(cuello.de, cuello.a, iR) + altura,
      claves: { HI: iHI, M1: iM1, C: iC, M2: iM2, HD: iHD },
      iInvDesde: iHD, retesteo: rng.chance(0.7)
    };
  }

  function dibujoHCHI(ej, velas, f) {
    var k = f.claves, cu = f.lineas[0];
    var neckC = r2(G.enLinea(cu.de, cu.a, k.C));
    return [
      { tipo: 'linea', de: cu.de, a: cu.a, extender: Math.min(velas.length - 1, f.iRuptura + 3), color: 'estructura', etiqueta: 'Cuello', paso: 2 },
      { tipo: 'punto', i: k.HI, precio: velas[k.HI].l, texto: 'HI', paso: 2 },
      { tipo: 'punto', i: k.C, precio: velas[k.C].l, texto: 'C', paso: 2 },
      { tipo: 'punto', i: k.HD, precio: velas[k.HD].l, texto: 'HD', paso: 2 },
      { tipo: 'medida', i: k.C, pDesde: velas[k.C].l, pHasta: neckC, etiqueta: 'Altura', paso: 2 }
    ];
  }

  // ---------------------------------------------------------------- 34. Hombro Cabeza Hombro
  TE.registrar({
    id: 'hch', seccion: 4, orden: 4,
    nombre: 'Hombro Cabeza Hombro', nombreEn: 'Head & Shoulders',
    tipo: 'Reversión', sesgo: 'bajista', velas: null, fuerza: 'alta',
    resumen: 'Tres picos tras una subida, el central más alto; la ruptura del cuello marca el giro bajista.',
    queEs: 'Es una de las formaciones de giro más conocidas. Tras una subida, el precio marca un pico (hombro izquierdo), luego otro más alto (cabeza) y después uno más bajo que la cabeza (hombro derecho). La línea que une los mínimos entre esos picos es el cuello. Mientras el precio no rompa el cuello, la formación no está completa; el giro se confirma con un cierre por debajo de él.',
    reglas: [
      'Aparece después de una subida',
      'Pico HI, pico más alto C (cabeza) y pico HD más bajo que la cabeza',
      'Los hombros están a una altura parecida',
      'El cuello une los dos mínimos intermedios (puede estar inclinado)',
      'Ruptura: un CIERRE por debajo del cuello'
    ],
    contexto: 'Necesita una tendencia alcista previa: es un techo que agota esa subida.',
    confirmacion: 'Un cierre por debajo del cuello. Es habitual un retesteo del cuello desde abajo.',
    invalidacion: 'Un cierre por encima del hombro derecho (HD), el criterio conservador. Un cierre por encima de la cabeza la anula por completo.',
    objetivo: 'La distancia de la cabeza al cuello, proyectada hacia abajo desde el punto de ruptura.',
    direccion: { flecha: '↓', texto: 'Suele caer tras cerrar bajo el cuello, aproximadamente la altura de la formación.' },
    errores: [
      'Vender antes de que el precio cierre bajo el cuello',
      'Ver HCH en cualquier serie de tres picos sin subida previa',
      'Olvidar que el cuello puede estar inclinado y medir mal el objetivo'
    ],
    relacionados: ['hch-invertido', 'doble-techo', 'triple-techo'],
    pasos: [
      '1. Contexto: el precio viene de una subida.',
      '2. Formación: hombro izquierdo, cabeza más alta y hombro derecho más bajo; el cuello une los mínimos intermedios.',
      '3. Confirmación: una vela cierra por debajo del cuello.',
      '4. Resultado: el precio cae hacia el objetivo (altura de la cabeza al cuello); a menudo retestea el cuello antes.'
    ],
    pasosFalla: [
      '3. Ruptura: una vela cierra bajo el cuello y parece confirmar.',
      '4. Falla: el precio se recupera y cierra sobre el hombro derecho. Ruptura falsa: se sale.'
    ],
    build: function (rng, opts) {
      return G.ejemploFormacion(rng, opts, { forma: formaHCHI, dibujo: dibujoHCHI, espejar: true });
    },
    validar: function (ej) {
      var c = ej.candles, k = ej.claves, r = ej.restricciones[0], iR = ej.ruptura.i;
      var HI = c[k.HI].h, C = c[k.C].h, HD = c[k.HD].h;
      var alt = C - R.enLinea(r, k.C);
      return [
        R.regla('Aparece tras una subida', R.tendenciaAlcista(c, k.HI, k.HI)),
        R.regla('La cabeza (C) es más alta que ambos hombros', C > HI && C > HD),
        R.regla('Hombros a altura parecida', Math.abs(HI - HD) <= alt * 0.3),
        R.regla('El cuello une los dos mínimos intermedios', Math.abs(c[k.M1].l - r.de[1]) < 0.011 && Math.abs(c[k.M2].l - r.a[1]) < 0.011),
        R.regla('Ninguna vela cruza el cuello antes de la ruptura', R.respetaLinea(c, r)),
        R.regla('Ruptura: cierre por debajo del cuello', R.rupturaPorCierre(c, r, iR, 'abajo')),
        R.regla('Sin cierre sobre el hombro derecho', R.cierraMas(c, iR + 1, HD, 'arriba') < 0, 'conf', !c[iR + 1])
      ];
    }
  });

  TE.patronesComunes = TE.patronesComunes || {};
  TE.patronesComunes.formaHCHI = formaHCHI;
  TE.patronesComunes.dibujoHCHI = dibujoHCHI;
})(globalThis.TE = globalThis.TE || {});
