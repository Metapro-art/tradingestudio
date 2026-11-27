/* Sección 5 — Continuaciones. Los bajistas son el espejo del alcista. */
(function (TE) {
  'use strict';
  var G = TE.gen, R = TE.rules, r2 = G.r2, C = TE.patronesComunes;

  function formacion(def, cfg, validador, textosEspejo) {
    def.build = function (rng, opts) { return G.ejemploFormacion(rng, opts, cfg); };
    def.validar = cfg.espejar === true ? function (ej) { return R.validarComo(ej, validador, textosEspejo); } : validador;
    return TE.registrar(def);
  }

  // ---------- bandera (orientación alcista) ----------
  function formaBandera(rng, ctx) {
    var P = ctx.P, R0 = ctx.R;
    var iM0 = rng.entero(14, 18), iMT = iM0 + rng.entero(4, 6);
    var pM0 = r2(P), pTop = r2(P + R0 * rng.rango(5.5, 7));
    var s = -R0 * rng.rango(0.08, 0.15), W = R0 * rng.rango(1.0, 1.4);
    var iF1 = iMT + rng.entero(2, 3), iT2 = iF1 + rng.entero(2, 3), iF2 = iT2 + rng.entero(2, 3), iR = iF2 + rng.entero(2, 3);
    var up = function (i) { return pTop + s * (i - iMT); };
    var techo = { tipo: 'techo', de: [iMT, pTop], a: [iT2, r2(up(iT2))], desde: iMT };
    var piso = { tipo: 'piso', de: [iF1, r2(up(iF1) - W)], a: [iF2, r2(up(iF2) - W)], desde: iF1 };
    return {
      pivotes: [
        { i: 0, p: r2(P - R0 * rng.rango(2.5, 3.5)), tipo: 'min' }, { i: Math.round(iM0 * 0.55), p: r2(P + R0 * rng.rango(0.2, 0.7)), tipo: 'max' },
        { i: iM0, p: pM0, tipo: 'min' }, { i: iMT, p: pTop, tipo: 'max' }, { i: iF1, p: piso.de[1], tipo: 'min' },
        { i: iT2, p: techo.a[1], tipo: 'max' }, { i: iF2, p: piso.a[1], tipo: 'min' }
      ],
      lineas: [techo, piso], romper: 0, iRuptura: iR, iInicio: iM0,
      invalidacion: piso.a[1], objetivo: G.enLinea(techo.de, techo.a, iR) + (pTop - pM0),
      claves: { M0: iM0, MT: iMT, F1: iF1, T2: iT2, F2: iF2 }, iInvDesde: iF2, retesteo: rng.chance(0.5)
    };
  }
  function dibujoBandera(ej, velas, f) {
    var t = f.lineas[0], p = f.lineas[1], k = f.claves, iR = f.iRuptura, ext = Math.min(velas.length - 1, iR + 2);
    return [
      { tipo: 'zona', desde: k.MT, hasta: iR - 1, pMin: r2(G.enLinea(p.de, p.a, iR - 1)), pMax: t.de[1], color: 'estructura', etiqueta: 'Bandera', paso: 2 },
      { tipo: 'linea', de: t.de, a: t.a, extender: ext, color: 'estructura', paso: 2 },
      { tipo: 'linea', de: p.de, a: p.a, extender: ext, color: 'estructura', paso: 2 },
      { tipo: 'medida', i: k.M0 - 1, pDesde: velas[k.M0].l, pHasta: velas[k.MT].h, etiqueta: 'Mástil', paso: 2 }
    ];
  }
  function vBandera(ej) {
    var c = ej.candles, k = ej.claves, t = ej.restricciones[0], p = ej.restricciones[1], iR = ej.ruptura.i;
    var hM = c[k.MT].h - c[k.M0].l, ancho = R.enLinea(t, k.F1) - R.enLinea(p, k.F1);
    var cuerpoMedio = function (a, b) { var s = 0; for (var i = a; i <= b; i++) s += R.cuerpo(c[i]); return s / (b - a + 1); };
    return [
      R.regla('Mástil: subida fuerte y rápida', hM >= 3 * ancho),
      R.regla('Bandera: canal estrecho con leve pendiente bajista', R.pendienteLinea(t) < 0 && R.pendienteLinea(p) < 0),
      R.regla('La bandera retrocede menos del 50 % del mástil', R.minL(c, k.MT, iR - 1) > c[k.M0].l + hM * 0.5),
      R.regla('Velas pequeñas dentro de la bandera', cuerpoMedio(k.MT + 1, iR - 1) <= 0.6 * cuerpoMedio(k.M0 + 1, k.MT)),
      R.regla('Ninguna vela sale del canal antes de la ruptura', R.respetaLinea(c, t) && R.respetaLinea(c, p)),
      R.regla('Ruptura: cierre por encima de la línea superior', R.rupturaPorCierre(c, t, iR, 'arriba')),
      R.regla('Sin cierre bajo el mínimo de la bandera', R.cierraMas(c, iR + 1, ej.precioInvalidacion, 'abajo') < 0, 'conf', !c[iR + 1])
    ];
  }

  // ---------- triángulo ascendente (orientación alcista) ----------
  function formaTrianguloAsc(rng, ctx) {
    var P = ctx.P, R0 = ctx.R, g = function () { return rng.entero(3, 5); };
    var iH1 = rng.entero(8, 11), iL1 = iH1 + g(), iH2 = iL1 + g(), iL2 = iH2 + g(), iH3 = iL2 + g(), iL3 = iH3 + g();
    var iR = iL3 + rng.entero(2, 4);
    var pH = r2(P + R0 * rng.rango(1.5, 2.2)), pL1 = r2(pH - R0 * rng.rango(3.2, 4.2));
    var pend = Math.min(R0 * rng.rango(0.18, 0.3), (pH - pL1 - R0 * 0.9) / (iR - iL1));
    var piso = { tipo: 'piso', de: [iL1, pL1], a: [iL3, r2(pL1 + pend * (iL3 - iL1))], desde: iL1 };
    var techo = { tipo: 'techo', de: [iH1, pH], a: [iH3, pH], desde: iH1 };
    return {
      pivotes: [
        { i: 0, p: r2(pL1 - R0 * rng.rango(1.5, 2.5)), tipo: 'min' },
        { i: iH1, p: pH, tipo: 'max' }, { i: iL1, p: pL1, tipo: 'min' }, { i: iH2, p: pH, tipo: 'max' },
        { i: iL2, p: r2(G.enLinea(piso.de, piso.a, iL2)), tipo: 'min' }, { i: iH3, p: pH, tipo: 'max' }, { i: iL3, p: piso.a[1], tipo: 'min' }
      ],
      lineas: [techo, piso], romper: 0, iRuptura: iR, iInicio: iH1,
      invalidacion: r2(G.enLinea(piso.de, piso.a, iR)), objetivo: pH + (pH - pL1),
      claves: {}, iInvDesde: iL3, retesteo: rng.chance(0.6)
    };
  }
  function dibujoTrianguloAsc(ej, velas, f) {
    var t = f.lineas[0], p = f.lineas[1], ext = Math.min(velas.length - 1, f.iRuptura + 2);
    return [
      { tipo: 'linea', de: t.de, a: t.a, extender: ext, color: 'estructura', etiqueta: 'Techo horizontal', etiquetaEspejo: 'Piso horizontal', etiquetaCorta: 'Techo', etiquetaCortaEspejo: 'Piso', paso: 2 },
      { tipo: 'linea', de: p.de, a: p.a, extender: ext, color: 'estructura', etiqueta: 'Mínimos crecientes', etiquetaEspejo: 'Máximos decrecientes', etiquetaCorta: 'Mín. crecientes', etiquetaCortaEspejo: 'Máx. decrecientes', paso: 2 },
      { tipo: 'medida', i: p.de[0], pDesde: p.de[1], pHasta: t.de[1], etiqueta: 'Altura', paso: 2 }
    ];
  }
  function vTrianguloAsc(ej) {
    var c = ej.candles, t = ej.restricciones[0], p = ej.restricciones[1], iR = ej.ruptura.i;
    return [
      R.regla('Techo horizontal con al menos 2 toques', R.pendienteLinea(t) === 0 && R.toques(c, t).n >= 2),
      R.regla('Mínimos crecientes con al menos 2 toques', R.pendienteLinea(p) > 0 && R.toques(c, p).n >= 2),
      R.regla('Ninguna vela sale del triángulo antes de la ruptura', R.respetaLinea(c, t) && R.respetaLinea(c, p)),
      R.regla('Ruptura: cierre por encima del techo', R.rupturaPorCierre(c, t, iR, 'arriba')),
      R.regla('Sin cierre bajo la línea de mínimos', R.cierraMas(c, iR + 1, ej.precioInvalidacion, 'abajo') < 0, 'conf', !c[iR + 1])
    ];
  }

  // ---------- triángulo simétrico (orientación alcista: tendencia previa al alza y ruptura hacia arriba) ----------
  function formaTrianguloSim(rng, ctx) {
    var P = ctx.P, R0 = ctx.R, g = function () { return rng.entero(3, 5); };
    var iH1 = rng.entero(8, 11), iL1 = iH1 + g(), iH2 = iL1 + g(), iL2 = iH2 + g(), iH3 = iL2 + g(), iL3 = iH3 + g();
    var iR = iL3 + rng.entero(2, 4);
    var A = iH1 + Math.round((iR - iH1) / rng.rango(0.68, 0.73));
    var W0 = R0 * rng.rango(4.5, 6.5), tilt = R0 * rng.rango(-0.03, 0.03);
    var up = function (i) { return P + (W0 / 2) * (A - i) / (A - iH1) + tilt * (i - iH1); };
    var dn = function (i) { return P - (W0 / 2) * (A - i) / (A - iH1) + tilt * (i - iH1); };
    var techo = { tipo: 'techo', de: [iH1, r2(up(iH1))], a: [iH3, r2(up(iH3))], desde: iH1 };
    var piso = { tipo: 'piso', de: [iL1, r2(dn(iL1))], a: [iL3, r2(dn(iL3))], desde: iL1 };
    var alturaBase = techo.de[1] - G.enLinea(piso.de, piso.a, iH1);
    return {
      pivotes: [
        { i: 0, p: r2(dn(iH1) - R0 * rng.rango(2.5, 4)), tipo: 'min' },
        { i: iH1, p: techo.de[1], tipo: 'max' }, { i: iL1, p: piso.de[1], tipo: 'min' },
        { i: iH2, p: r2(G.enLinea(techo.de, techo.a, iH2)), tipo: 'max' }, { i: iL2, p: r2(G.enLinea(piso.de, piso.a, iL2)), tipo: 'min' },
        { i: iH3, p: techo.a[1], tipo: 'max' }, { i: iL3, p: piso.a[1], tipo: 'min' }
      ],
      lineas: [techo, piso], romper: 0, iRuptura: iR, iInicio: iH1,
      invalidacion: r2(G.enLinea(techo.de, techo.a, iR + 4)),
      objetivo: G.enLinea(techo.de, techo.a, iR) + alturaBase,
      claves: { vertice: A }, retesteo: rng.chance(0.6)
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
  function vTrianguloSim(ej) {
    var c = ej.candles, iR = ej.ruptura.i;
    var t = ej.restricciones.filter(function (r) { return r.tipo === 'techo'; })[0];
    var p = ej.restricciones.filter(function (r) { return r.tipo === 'piso'; })[0];
    var rota = ej.restricciones[ej.ruptura.linea];
    var st = R.pendienteLinea(t), sp = R.pendienteLinea(p);
    var xv = (p.de[1] - sp * p.de[0] - (t.de[1] - st * t.de[0])) / (st - sp);
    var ini = Math.min(t.de[0], p.de[0]), frac = (iR - ini) / (xv - ini);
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

  // ---------------------------------------------------------------- 37. Bandera Alcista
  formacion({
    id: 'bandera-alcista', seccion: 5, orden: 1,
    nombre: 'Bandera Alcista', nombreEn: 'Bull Flag',
    tipo: 'Continuación', sesgo: 'alcista', velas: null, fuerza: 'alta',
    resumen: 'Subida fuerte (mástil) seguida de un canal estrecho y ligeramente bajista; rompe al alza.',
    queEs: 'Tras una subida fuerte y rápida (el mástil), el precio se toma un respiro dentro de un canal estrecho, con velas pequeñas y una leve pendiente bajista: la bandera. Es una pausa en la que algunos recogen beneficios sin que los vendedores tomen el control. Cuando el precio cierra por encima de la línea superior del canal, la subida suele reanudarse con una fuerza parecida a la del mástil.',
    reglas: ['Mástil: subida fuerte y rápida', 'Bandera: canal estrecho, con leve pendiente bajista y velas pequeñas', 'La bandera retrocede menos del 50 % del mástil', 'Ruptura: un CIERRE por encima de la línea superior del canal'],
    contexto: 'Aparece dentro de una tendencia alcista, justo después de un tramo vertical.',
    confirmacion: 'Un cierre por encima de la línea superior del canal.',
    invalidacion: 'Un cierre por debajo del mínimo de la bandera.',
    objetivo: 'La altura del mástil, proyectada hacia arriba desde el punto de ruptura.',
    direccion: { flecha: '↑', texto: 'Suele retomar la subida tras romper la bandera, más o menos la altura del mástil.' },
    errores: ['Llamar bandera a un retroceso profundo (más del 50 % del mástil)', 'Comprar dentro del canal sin esperar la ruptura', 'Olvidar que sin mástil fuerte no hay bandera'],
    relacionados: ['bandera-bajista', 'tres-metodos-alcistas', 'triangulo-ascendente'],
    pasos: [
      '1. Contexto: el precio sube con fuerza y forma el mástil.',
      '2. Formación: un canal estrecho y ligeramente bajista, con velas pequeñas, forma la bandera.',
      '3. Confirmación: una vela cierra por encima de la línea superior del canal.',
      '4. Resultado: la subida se reanuda hacia el objetivo (altura del mástil).'
    ],
    pasosFalla: [
      '3. Ruptura: una vela cierra sobre el canal y parece confirmar.',
      '4. Falla: el precio vuelve a caer y cierra bajo el mínimo de la bandera: se sale.'
    ]
  }, { forma: formaBandera, dibujo: dibujoBandera, espejar: false }, vBandera);

  // ---------------------------------------------------------------- 38. Bandera Bajista
  formacion({
    id: 'bandera-bajista', seccion: 5, orden: 2,
    nombre: 'Bandera Bajista', nombreEn: 'Bear Flag',
    tipo: 'Continuación', sesgo: 'bajista', velas: null, fuerza: 'alta',
    resumen: 'Caída fuerte (mástil) seguida de un rebote débil en un canal ligeramente alcista; rompe a la baja.',
    queEs: 'Es el espejo de la Bandera Alcista. Tras una caída fuerte y rápida, el precio rebota sin fuerza dentro de un canal estrecho con leve pendiente alcista. Los compradores no consiguen una recuperación real. Cuando el precio cierra por debajo de la línea inferior del canal, la caída suele reanudarse.',
    reglas: ['Mástil: caída fuerte y rápida', 'Bandera: canal estrecho, con leve pendiente alcista y velas pequeñas', 'La bandera recupera menos del 50 % del mástil', 'Ruptura: un CIERRE por debajo de la línea inferior del canal'],
    contexto: 'Aparece dentro de una tendencia bajista, justo después de un tramo vertical.',
    confirmacion: 'Un cierre por debajo de la línea inferior del canal.',
    invalidacion: 'Un cierre por encima del máximo de la bandera.',
    objetivo: 'La altura del mástil, proyectada hacia abajo desde el punto de ruptura.',
    direccion: { flecha: '↓', texto: 'Suele retomar la caída tras romper la bandera, más o menos la altura del mástil.' },
    errores: ['Llamar bandera a un rebote profundo (más del 50 % del mástil)', 'Vender dentro del canal sin esperar la ruptura', 'Olvidar que sin mástil fuerte no hay bandera'],
    relacionados: ['bandera-alcista', 'tres-metodos-bajistas', 'triangulo-descendente'],
    pasos: [
      '1. Contexto: el precio cae con fuerza y forma el mástil.',
      '2. Formación: un rebote débil en un canal estrecho y ligeramente alcista forma la bandera.',
      '3. Confirmación: una vela cierra por debajo de la línea inferior del canal.',
      '4. Resultado: la caída se reanuda hacia el objetivo (altura del mástil).'
    ],
    pasosFalla: [
      '3. Ruptura: una vela cierra bajo el canal y parece confirmar.',
      '4. Falla: el precio se recupera y cierra sobre el máximo de la bandera: se sale.'
    ]
  }, { forma: formaBandera, dibujo: dibujoBandera, espejar: true }, vBandera,
  ['Mástil: caída fuerte y rápida', 'Bandera: canal estrecho con leve pendiente alcista', 'La bandera recupera menos del 50 % del mástil', 'Velas pequeñas dentro de la bandera',
    'Ninguna vela sale del canal antes de la ruptura', 'Ruptura: cierre por debajo de la línea inferior', 'Sin cierre sobre el máximo de la bandera']);

  // ---------------------------------------------------------------- 39. Triángulo Ascendente
  formacion({
    id: 'triangulo-ascendente', seccion: 5, orden: 3,
    datos: { tipo: 'formacion', rankings: [{ puesto: 16, de: 39, fallos: 27, sentido: 'ruptura al alza' }] },
    nombre: 'Triángulo Ascendente', nombreEn: 'Ascending Triangle',
    tipo: 'Continuación', sesgo: 'alcista', velas: null, fuerza: 'media',
    resumen: 'Techo horizontal y mínimos cada vez más altos: los compradores presionan hasta romper arriba.',
    queEs: 'El precio choca varias veces contra el mismo techo horizontal, pero cada retroceso se detiene más arriba que el anterior. Esos mínimos crecientes muestran que los compradores están cada vez más dispuestos a pagar, mientras los vendedores defienden siempre el mismo precio. Cuando la oferta del techo se agota, el precio suele romperlo al alza.',
    reglas: ['Techo horizontal con al menos 2 toques', 'Mínimos crecientes con al menos 2 toques', 'Las líneas convergen', 'Ruptura: un CIERRE por encima del techo'],
    contexto: 'Suele aparecer como pausa dentro de una tendencia alcista.',
    confirmacion: 'Un cierre por encima del techo horizontal.',
    invalidacion: 'Un cierre por debajo de la línea de mínimos crecientes.',
    objetivo: 'La altura de la base del triángulo (su parte más ancha), proyectada desde la ruptura.',
    direccion: { flecha: '↑', texto: 'Suele romper al alza, pero también puede romper a la baja: se opera el cierre fuera.' },
    errores: ['Olvidar que también puede romper a la baja', 'Comprar antes del cierre sobre el techo', 'Dibujar el techo con un solo toque'],
    relacionados: ['triangulo-descendente', 'triangulo-simetrico', 'bandera-alcista'],
    pasos: [
      '1. Contexto: el precio viene subiendo.',
      '2. Formación: varios toques en un techo horizontal y mínimos cada vez más altos.',
      '3. Confirmación: una vela cierra por encima del techo.',
      '4. Resultado: el precio sube hacia el objetivo (altura de la base); a veces retestea el techo roto.'
    ],
    pasosFalla: [
      '3. Ruptura: una vela cierra sobre el techo y parece confirmar.',
      '4. Falla: el precio vuelve a caer y cierra bajo la línea de mínimos: se sale.'
    ]
  }, { forma: formaTrianguloAsc, dibujo: dibujoTrianguloAsc, espejar: false }, vTrianguloAsc);

  // ---------------------------------------------------------------- 40. Triángulo Descendente
  formacion({
    id: 'triangulo-descendente', seccion: 5, orden: 4,
    datos: { tipo: 'formacion', rankings: [{ puesto: 15, de: 36, fallos: 18, sentido: 'ruptura a la baja' }] },
    nombre: 'Triángulo Descendente', nombreEn: 'Descending Triangle',
    tipo: 'Continuación', sesgo: 'bajista', velas: null, fuerza: 'media',
    resumen: 'Piso horizontal y máximos cada vez más bajos: los vendedores presionan hasta romper abajo.',
    queEs: 'Es el espejo del Triángulo Ascendente. El precio apoya varias veces en el mismo piso horizontal, pero cada rebote se queda más abajo que el anterior. Los vendedores aceptan precios cada vez más bajos mientras los compradores defienden siempre el mismo nivel. Cuando ese soporte cede, el precio suele caer con fuerza.',
    reglas: ['Piso horizontal con al menos 2 toques', 'Máximos decrecientes con al menos 2 toques', 'Las líneas convergen', 'Ruptura: un CIERRE por debajo del piso'],
    contexto: 'Suele aparecer como pausa dentro de una tendencia bajista.',
    confirmacion: 'Un cierre por debajo del piso horizontal.',
    invalidacion: 'Un cierre por encima de la línea de máximos decrecientes.',
    objetivo: 'La altura de la base del triángulo, proyectada hacia abajo desde la ruptura.',
    direccion: { flecha: '↓', texto: 'Suele romper a la baja, aunque también puede romper al alza: se opera el cierre fuera.' },
    errores: ['Olvidar que también puede romper al alza', 'Vender antes del cierre bajo el piso', 'Dibujar el piso con un solo toque'],
    relacionados: ['triangulo-ascendente', 'triangulo-simetrico', 'bandera-bajista'],
    pasos: [
      '1. Contexto: el precio viene cayendo.',
      '2. Formación: varios toques en un piso horizontal y máximos cada vez más bajos.',
      '3. Confirmación: una vela cierra por debajo del piso.',
      '4. Resultado: el precio cae hacia el objetivo (altura de la base); a veces retestea el piso roto.'
    ],
    pasosFalla: [
      '3. Ruptura: una vela cierra bajo el piso y parece confirmar.',
      '4. Falla: el precio se recupera y cierra sobre la línea de máximos: se sale.'
    ]
  }, { forma: formaTrianguloAsc, dibujo: dibujoTrianguloAsc, espejar: true }, vTrianguloAsc,
  ['Piso horizontal con al menos 2 toques', 'Máximos decrecientes con al menos 2 toques', 'Ninguna vela sale del triángulo antes de la ruptura',
    'Ruptura: cierre por debajo del piso', 'Sin cierre sobre la línea de máximos']);

  // ---------------------------------------------------------------- 41. Triángulo Simétrico
  formacion({
    id: 'triangulo-simetrico', seccion: 5, orden: 5,
    datos: { tipo: 'formacion', rankings: [{ puesto: 36, de: 39, sentido: 'ruptura al alza' }, { puesto: 34, de: 36, sentido: 'ruptura a la baja' }], nota: 'De los menos confiables: opéralo solo con una confirmación fuerte.' },
    nombre: 'Triángulo Simétrico', nombreEn: 'Symmetrical Triangle',
    tipo: 'Continuación', sesgo: 'neutral', velas: null, fuerza: 'media',
    resumen: 'Máximos decrecientes y mínimos crecientes que convergen; se opera la ruptura que ocurra.',
    queEs: 'El precio se va comprimiendo: cada máximo es más bajo que el anterior y cada mínimo más alto. Las dos líneas convergen hacia un vértice. Es una pausa de indecisión que suele resolverse en la dirección de la tendencia previa, pero no siempre, por eso se espera a que el precio rompa una de las dos líneas con un cierre. La ruptura suele llegar entre 2/3 y 3/4 del camino hacia el vértice.',
    reglas: ['Máximos decrecientes unidos por una línea', 'Mínimos crecientes unidos por otra línea', 'Al menos 2 toques en cada línea', 'Las líneas convergen hacia un vértice', 'Ruptura: un CIERRE fuera de una de las líneas, idealmente entre 2/3 y 3/4 del camino al vértice'],
    contexto: 'Aparece dentro de una tendencia, como pausa. Suele continuarla, pero se opera la ruptura real.',
    confirmacion: 'Un cierre fuera de una de las dos líneas.',
    invalidacion: 'El precio vuelve a cerrar dentro del triángulo.',
    objetivo: 'La altura de la parte más ancha del triángulo, proyectada desde el punto de ruptura.',
    direccion: { flecha: '↔', texto: 'Puede romper hacia cualquier lado: suele seguir la tendencia previa, pero se opera la ruptura que ocurra.' },
    errores: ['Anticipar la dirección antes de que haya un cierre fuera', 'Tomar como ruptura una mecha que sale y vuelve a entrar', 'Esperar la ruptura muy cerca del vértice: ahí la formación pierde fuerza'],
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
    ]
  }, { forma: formaTrianguloSim, dibujo: dibujoTrianguloSim, espejar: function (o) { return ((o && o.seed) || 0) % 2 === 1; } }, vTrianguloSim);

  // ---------- tres métodos y tasuki (velas; orientación alcista) ----------
  function patronTresMetodos(rng, ctx) {
    var R0 = ctx.R, P = ctx.P, b1 = R0 * rng.rango(1.8, 2.4);
    var v1 = { o: P, c: P + b1, h: P + b1 + R0 * rng.rango(0.02, 0.12), l: P - R0 * rng.rango(0.02, 0.12) };
    var velas = [v1], o = v1.c;
    for (var k = 0; k < 3; k++) {
      var b = R0 * rng.rango(0.2, 0.4), alc = k === 1 && rng.chance(0.3);
      var c = alc ? o + b * 0.6 : o - b;
      var h = Math.min(Math.max(o, c) + R0 * rng.rango(0.03, 0.12), v1.h - R0 * 0.03);
      var l = Math.max(Math.min(o, c) - R0 * rng.rango(0.03, 0.12), v1.l + R0 * 0.03);
      velas.push({ o: o, c: c, h: h, l: l });
      o = c;
    }
    var c5 = Math.max(v1.c + R0 * rng.rango(0.3, 0.8), o + b1 * rng.rango(0.92, 1.1));
    velas.push({ o: o, c: c5, h: c5 + R0 * rng.rango(0.02, 0.12), l: o - R0 * rng.rango(0.02, 0.08) });
    return { velas: velas };
  }
  function patronTasuki(rng, ctx) {
    var R0 = ctx.R, P = ctx.P, b1 = R0 * rng.rango(0.8, 1.2);
    var v1 = { o: P, c: P + b1, h: P + b1 + R0 * rng.rango(0.03, 0.12), l: P - R0 * rng.rango(0.03, 0.12) };
    var G0 = R0 * rng.rango(0.45, 0.8), o2 = v1.h + G0, b2 = R0 * rng.rango(0.9, 1.3);
    var v2 = { o: o2, c: o2 + b2, h: o2 + b2 + R0 * rng.rango(0.03, 0.12), l: o2 - R0 * rng.rango(0, 0.03) };
    var o3 = o2 + b2 * rng.rango(0.35, 0.7), c3 = v1.h + G0 * rng.rango(0.3, 0.65);
    var v3 = { o: o3, c: c3, h: o3 + R0 * rng.rango(0.02, 0.1), l: c3 - Math.min(R0 * 0.06, (c3 - v1.h) * 0.4) };
    return { velas: [v1, v2, v3], gaps: [1, 2] };
  }
  function vTresMetodos(ej) {
    var i0 = ej.patron[0], c = ej.candles, v1 = c[i0], v5 = c[i0 + 4], sig = c[ej.iConfirmacion];
    var medio = [c[i0 + 1], c[i0 + 2], c[i0 + 3]];
    return [
      R.regla('Aparece en tendencia alcista', R.tendenciaAlcista(c, i0, 10)),
      R.regla('Vela 1 alcista y larga', R.alcista(v1) && R.cuerpo(v1) >= 1.5 * R.mediaCuerpos(c, i0, 10)),
      R.regla('Velas 2–4 pequeñas', medio.every(function (v) { return R.cuerpo(v) <= 0.4 * R.cuerpo(v1); })),
      R.regla('Velas 2–4 dentro del rango de la vela 1', medio.every(function (v) { return v.h <= v1.h && v.l >= v1.l; })),
      R.regla('Vela 5 alcista y larga, cierra sobre el cierre de la 1', R.alcista(v5) && v5.c > v1.c && R.cuerpo(v5) >= 0.8 * R.cuerpo(v1)),
      R.regla('La vela siguiente sigue por encima del máximo de la 5', sig && sig.c > v5.h, 'conf', !sig),
      R.regla('Sin cierre bajo el mínimo de la vela 1', R.cierraMas(c, i0 + 5, v1.l, 'abajo') < 0, 'conf', !sig)
    ];
  }
  function vTasuki(ej) {
    var i0 = ej.patron[0], c = ej.candles, v1 = c[i0], v2 = c[i0 + 1], v3 = c[i0 + 2], sig = c[ej.iConfirmacion];
    return [
      R.regla('Aparece en una subida', R.tendenciaAlcista(c, i0, 10)),
      R.regla('Vela 1 alcista', R.alcista(v1)),
      R.regla('Vela 2 alcista con gap al alza', R.alcista(v2) && R.gapArriba(v1, v2)),
      R.regla('Vela 3 bajista que abre dentro del cuerpo de la 2', R.bajista(v3) && v3.o > R.cuerpoMin(v2) && v3.o < R.cuerpoMax(v2)),
      R.regla('Vela 3 cierra dentro del gap', v3.c > v1.h && v3.c < v2.l),
      R.regla('El gap no se cierra', v3.l > v1.h),
      R.regla('Confirmación: el precio retoma la subida con el gap abierto', sig && sig.c > v3.o && sig.l > v1.h, 'conf', !sig),
      R.regla('Sin cierre bajo el máximo de la vela 1', R.cierraMas(c, i0 + 3, v1.h, 'abajo') < 0, 'conf', !sig)
    ];
  }
  function dibujoTresMetodos(ej, velas) {
    var i0 = ej.patron[0], v1 = velas[i0];
    return [
      { tipo: 'zona', desde: i0, hasta: i0 + 4, pMin: v1.l, pMax: v1.h, color: 'estructura', etiqueta: 'Rango vela 1', etiquetaCorta: 'Rango 1', paso: 2 },
      { tipo: 'punto', i: i0, precio: v1.l, texto: '1', paso: 2 },
      { tipo: 'punto', i: i0 + 4, precio: velas[i0 + 4].l, texto: '5', paso: 2 }
    ];
  }
  function dibujoTasuki(ej, velas) {
    var i0 = ej.patron[0];
    return [{ tipo: 'zona', desde: i0, hasta: i0 + 3, pMin: velas[i0].h, pMax: velas[i0 + 1].l, color: 'estructura', etiqueta: 'Gap', paso: 2 }].concat(C.puntos(ej, velas, 3));
  }
  function velas(def, cfg, validador, textosEspejo) {
    def.build = function (rng, opts) { return G.ejemploVelas(rng, opts, cfg); };
    def.validar = cfg.sesgo === 'bajista' ? function (ej) { return R.validarComo(ej, validador, textosEspejo); } : validador;
    return TE.registrar(def);
  }
  var nivTresMetodos = function (pv) { return { confirmar: pv[4].h, invalidacion: pv[0].l }; };
  var nivTasuki = function (pv) { return { confirmar: pv[2].o, pisoConf: pv[0].h, invalidacion: pv[0].h }; };

  // ---------------------------------------------------------------- 42. Tres Métodos Alcistas
  velas({
    id: 'tres-metodos-alcistas', seccion: 5, orden: 6,
    nombre: 'Tres Métodos Alcistas', nombreEn: 'Rising Three Methods',
    tipo: 'Continuación', sesgo: 'alcista', velas: 5, fuerza: 'media',
    resumen: 'Una alcista larga, tres velas pequeñas que no salen de su rango y otra alcista larga que sigue subiendo.',
    queEs: 'Es una pausa ordenada dentro de una subida. Una vela alcista larga marca el impulso; después, tres velas pequeñas (normalmente bajistas) retroceden un poco sin salir del rango de la primera; por último, otra vela alcista larga cierra por encima del cierre de la primera. Es como una bandera en miniatura: los compradores descansan sin perder el control.',
    reglas: ['Aparece dentro de una tendencia alcista', 'Vela 1 alcista y larga', 'Velas 2–4 pequeñas (normalmente bajistas), dentro del rango de la vela 1', 'Vela 5 alcista y larga que cierra por encima del cierre de la 1'],
    contexto: 'Necesita una tendencia alcista en marcha.',
    confirmacion: 'La propia vela 5 al cerrar sobre el cierre de la vela 1.',
    invalidacion: 'Un cierre por debajo del mínimo de la vela 1.',
    objetivo: 'Sin objetivo medido: se espera la continuación de la tendencia hacia la siguiente resistencia.',
    direccion: { flecha: '↑', texto: 'Suele continuar la subida tras la vela 5.' },
    errores: ['Aceptar velas intermedias que se salen del rango de la vela 1', 'Entrar antes de la vela 5', 'Buscarlo fuera de una tendencia alcista'],
    relacionados: ['tres-metodos-bajistas', 'bandera-alcista', 'tasuki-gap-alcista'],
    pasos: [
      '1. Contexto: el precio viene subiendo.',
      '2. Formación: alcista larga, tres velas pequeñas dentro de su rango y otra alcista larga que la supera.',
      '3. Continuación: la vela siguiente sigue por encima del máximo de la vela 5.',
      '4. Resultado: la subida continúa; el stop va bajo el mínimo de la vela 1.'
    ],
    pasosFalla: [
      '3. Primer aviso: la vela siguiente no consigue seguir subiendo.',
      '4. Falla: cierre bajo el mínimo de la vela 1: se sale.'
    ]
  }, { n: 5, previa: 'sube', sesgo: 'alcista', patron: patronTresMetodos, niveles: nivTresMetodos, dibujo: dibujoTresMetodos }, vTresMetodos);

  // ---------------------------------------------------------------- 43. Tres Métodos Bajistas
  velas({
    id: 'tres-metodos-bajistas', seccion: 5, orden: 7,
    nombre: 'Tres Métodos Bajistas', nombreEn: 'Falling Three Methods',
    tipo: 'Continuación', sesgo: 'bajista', velas: 5, fuerza: 'media',
    resumen: 'Una bajista larga, tres velas pequeñas que no salen de su rango y otra bajista larga que sigue cayendo.',
    queEs: 'Es el espejo de los Tres Métodos Alcistas: una pausa ordenada dentro de una caída. Una vela bajista larga marca el impulso; tres velas pequeñas (normalmente alcistas) rebotan sin salir de su rango; y otra vela bajista larga cierra por debajo del cierre de la primera. Los vendedores descansan sin perder el control.',
    reglas: ['Aparece dentro de una tendencia bajista', 'Vela 1 bajista y larga', 'Velas 2–4 pequeñas (normalmente alcistas), dentro del rango de la vela 1', 'Vela 5 bajista y larga que cierra por debajo del cierre de la 1'],
    contexto: 'Necesita una tendencia bajista en marcha.',
    confirmacion: 'La propia vela 5 al cerrar bajo el cierre de la vela 1.',
    invalidacion: 'Un cierre por encima del máximo de la vela 1.',
    objetivo: 'Sin objetivo medido: se espera la continuación de la tendencia hacia el siguiente soporte.',
    direccion: { flecha: '↓', texto: 'Suele continuar la caída tras la vela 5.' },
    errores: ['Aceptar velas intermedias que se salen del rango de la vela 1', 'Entrar antes de la vela 5', 'Buscarlo fuera de una tendencia bajista'],
    relacionados: ['tres-metodos-alcistas', 'bandera-bajista', 'tasuki-gap-bajista'],
    pasos: [
      '1. Contexto: el precio viene cayendo.',
      '2. Formación: bajista larga, tres velas pequeñas dentro de su rango y otra bajista larga que la supera.',
      '3. Continuación: la vela siguiente sigue por debajo del mínimo de la vela 5.',
      '4. Resultado: la caída continúa; el stop va sobre el máximo de la vela 1.'
    ],
    pasosFalla: [
      '3. Primer aviso: la vela siguiente no consigue seguir cayendo.',
      '4. Falla: cierre sobre el máximo de la vela 1: se sale.'
    ]
  }, { n: 5, previa: 'sube', sesgo: 'bajista', patron: patronTresMetodos, niveles: nivTresMetodos, dibujo: dibujoTresMetodos }, vTresMetodos,
  ['Aparece en tendencia bajista', 'Vela 1 bajista y larga', 'Velas 2–4 pequeñas', 'Velas 2–4 dentro del rango de la vela 1', 'Vela 5 bajista y larga, cierra bajo el cierre de la 1',
    'La vela siguiente sigue por debajo del mínimo de la 5', 'Sin cierre sobre el máximo de la vela 1']);

  // ---------------------------------------------------------------- 44. Tasuki Gap Alcista
  velas({
    id: 'tasuki-gap-alcista', seccion: 5, orden: 8,
    datos: { tipo: 'vela', pct: 57, resultado: 'Continuación alcista', top: 5 },
    nombre: 'Tasuki Gap Alcista', nombreEn: 'Upside Tasuki Gap',
    tipo: 'Continuación', sesgo: 'alcista', velas: 3, fuerza: 'baja',
    resumen: 'En plena subida, un gap al alza que una vela bajista intenta cerrar sin conseguirlo.',
    queEs: 'Dentro de una subida aparece una vela alcista y, después, otra alcista que abre con un gap al alza. La tercera vela es bajista: abre dentro del cuerpo de la segunda y retrocede hasta meterse en el gap, pero no consigue cerrarlo. Mientras el gap siga abierto, la subida mantiene su fuerza; el retroceso fue solo una toma de beneficios. ' + C.NOTA_GAP,
    reglas: ['Aparece dentro de una subida', 'Vela 1 alcista', 'Vela 2 alcista con gap al alza', 'Vela 3 bajista que abre dentro del cuerpo de la 2 y cierra dentro del gap SIN cerrarlo'],
    contexto: 'Necesita una tendencia alcista en marcha.',
    confirmacion: 'El gap sigue abierto y el precio retoma la subida.',
    invalidacion: 'Un cierre por debajo del máximo de la vela 1: el gap queda cerrado.',
    objetivo: 'Sin objetivo medido: continuación de la tendencia hacia la siguiente resistencia.',
    direccion: { flecha: '↑', texto: 'Suele seguir subiendo mientras el gap no se cierre.' },
    errores: ['Dar por buena una vela 3 que cierra por completo el gap', 'Buscarlo en mercados 24 h, donde casi no hay gaps', 'Olvidar que es una señal de continuación débil'],
    relacionados: ['tasuki-gap-bajista', 'kicker-alcista', 'tres-metodos-alcistas'],
    pasos: [
      '1. Contexto: el precio viene subiendo.',
      '2. Formación: vela alcista, vela alcista con gap y vela bajista que se mete en el gap sin cerrarlo.',
      '3. Confirmación: el precio retoma la subida con el gap todavía abierto.',
      '4. Resultado: la subida continúa; el stop va bajo el máximo de la vela 1.'
    ],
    pasosFalla: [
      '3. Primer aviso: el precio no retoma la subida.',
      '4. Falla: cierre bajo el máximo de la vela 1: el gap se cerró y se sale.'
    ]
  }, { n: 3, previa: 'sube', sesgo: 'alcista', patron: patronTasuki, niveles: nivTasuki, dibujo: dibujoTasuki }, vTasuki);

  // ---------------------------------------------------------------- 45. Tasuki Gap Bajista
  velas({
    id: 'tasuki-gap-bajista', seccion: 5, orden: 9,
    nombre: 'Tasuki Gap Bajista', nombreEn: 'Downside Tasuki Gap',
    tipo: 'Continuación', sesgo: 'bajista', velas: 3, fuerza: 'baja',
    resumen: 'En plena caída, un gap a la baja que una vela alcista intenta cerrar sin conseguirlo.',
    queEs: 'Es el espejo del Tasuki Gap Alcista. Dentro de una caída aparece una vela bajista y otra bajista que abre con gap a la baja. La tercera vela es alcista, abre dentro del cuerpo de la segunda y rebota hasta meterse en el gap, pero no lo cierra. Mientras el gap siga abierto, la caída mantiene su fuerza. ' + C.NOTA_GAP,
    reglas: ['Aparece dentro de una caída', 'Vela 1 bajista', 'Vela 2 bajista con gap a la baja', 'Vela 3 alcista que abre dentro del cuerpo de la 2 y cierra dentro del gap SIN cerrarlo'],
    contexto: 'Necesita una tendencia bajista en marcha.',
    confirmacion: 'El gap sigue abierto y el precio retoma la caída.',
    invalidacion: 'Un cierre por encima del mínimo de la vela 1: el gap queda cerrado.',
    objetivo: 'Sin objetivo medido: continuación de la tendencia hacia el siguiente soporte.',
    direccion: { flecha: '↓', texto: 'Suele seguir cayendo mientras el gap no se cierre.' },
    errores: ['Dar por buena una vela 3 que cierra por completo el gap', 'Buscarlo en mercados 24 h, donde casi no hay gaps', 'Olvidar que es una señal de continuación débil'],
    relacionados: ['tasuki-gap-alcista', 'kicker-bajista', 'tres-metodos-bajistas'],
    pasos: [
      '1. Contexto: el precio viene cayendo.',
      '2. Formación: vela bajista, vela bajista con gap y vela alcista que se mete en el gap sin cerrarlo.',
      '3. Confirmación: el precio retoma la caída con el gap todavía abierto.',
      '4. Resultado: la caída continúa; el stop va sobre el mínimo de la vela 1.'
    ],
    pasosFalla: [
      '3. Primer aviso: el precio no retoma la caída.',
      '4. Falla: cierre sobre el mínimo de la vela 1: el gap se cerró y se sale.'
    ]
  }, { n: 3, previa: 'sube', sesgo: 'bajista', patron: patronTasuki, niveles: nivTasuki, dibujo: dibujoTasuki }, vTasuki,
  ['Aparece en una caída', 'Vela 1 bajista', 'Vela 2 bajista con gap a la baja', 'Vela 3 alcista que abre dentro del cuerpo de la 2', 'Vela 3 cierra dentro del gap',
    'El gap no se cierra', 'Confirmación: el precio retoma la caída con el gap abierto', 'Sin cierre sobre el mínimo de la vela 1']);
})(globalThis.TE = globalThis.TE || {});
