/* Sección 6 — Niveles y rupturas. Los bajistas son el espejo del alcista. */
(function (TE) {
  'use strict';
  var G = TE.gen, R = TE.rules, r2 = G.r2;

  // ---------- rebote en soporte (orientación alcista; el rechazo en resistencia es su espejo) ----------
  function ejemploRebote(rng, opts, espejar) {
    var esc = opts && opts.escenario === 'falla' ? 'falla' : 'funciona';
    var P = G.precioBase(rng), R0 = P * rng.rango(0.012, 0.017), S = r2(P);
    var g = function () { return rng.entero(5, 8); };
    var iT1 = rng.entero(9, 12), iR1 = iT1 + g(), iT2 = iR1 + g(), iR2 = iT2 + g(), iT3 = iR2 + g();
    var pR1 = r2(S + R0 * rng.rango(3, 4)), pR2 = r2(pR1 + R0 * rng.rango(-0.6, 0.3));
    var resistencia = Math.max(pR1, pR2);
    var piv = [
      { i: 0, p: r2(S + R0 * rng.rango(4.5, 6)), tipo: 'max' }, { i: iT1, p: S, tipo: 'min' }, { i: iR1, p: pR1, tipo: 'max' },
      { i: iT2, p: S, tipo: 'min' }, { i: iR2, p: pR2, tipo: 'max' }, { i: iT3 - 1, p: r2(S + R0 * rng.rango(0.55, 0.85)), tipo: 'pasa' }
    ];
    var pre = G.porPivotes(rng, piv, { vol: R0 * 0.38, mecha: R0 * 0.32, limites: function (i) { return i >= iT1 ? { min: S + 0.011 } : {}; } });
    // vela de rechazo: toca el soporte con la mecha y cierra al alza
    var oT = pre[pre.length - 1].c;
    var cT = oT + Math.min(R0 * rng.rango(0.25, 0.5), (oT - S) * 0.9);
    var vT = { o: oT, l: S, c: cT, h: cT + R0 * rng.rango(0.03, 0.12) };
    var iC = iT3 + 1, nRes = Math.max(rng.entero(9, 12), 45 - iC - 1);
    var vC, post;
    if (esc === 'funciona') {
      var cC = vT.h + R0 * rng.rango(0.25, 0.6);
      vC = { o: cT, c: cC, h: cC + R0 * rng.rango(0.05, 0.2), l: Math.max(cT - R0 * rng.rango(0.05, 0.15), S + R0 * 0.1) };
      post = G.porPivotes(rng, [{ i: nRes - 1, p: r2(resistencia + R0 * rng.rango(0.2, 0.5)), tipo: 'max' }],
        { c0: cC, vol: R0 * 0.38, mecha: R0 * 0.32, limites: function () { return { min: S + R0 * 0.3 }; } });
    } else {
      var cF = Math.max(cT - R0 * rng.rango(0.05, 0.25), S + R0 * 0.15);
      vC = { o: cT, c: cF, h: Math.min(Math.max(cT, cF) + R0 * 0.1, vT.h - 0.02), l: Math.max(Math.min(cT, cF) - R0 * 0.1, S + R0 * 0.05) };
      var k = rng.entero(4, 6);
      post = G.porPivotes(rng, [{ i: k, p: r2(S - R0 * rng.rango(1.0, 1.6)), tipo: 'min' }, { i: nRes - 1, p: r2(S - R0 * rng.rango(0.3, 0.8)), tipo: 'pasa' }],
        { c0: cF, vol: R0 * 0.38, mecha: R0 * 0.32, limites: function () { return { max: vT.h - R0 * 0.1 }; } });
    }
    var velas = G.redondear(pre.concat([vT, vC], post), []);
    var N = velas.length;
    var ej = {
      candles: velas, patron: [iT1, iT3], iConfirmacion: iC,
      precioInvalidacion: S, precioObjetivo: resistencia,
      pasoDeVela: velas.map(function (v, i) { return i < iT1 ? 1 : i <= iT3 ? 2 : i === iC ? 3 : 4; }),
      gaps: [], escenario: esc, tipoEjemplo: 'formacion', corte: iT3 + 1, R: R0,
      restricciones: [{ tipo: 'piso', de: [iT1, S], a: [iT2, S], desde: iT1, hasta: iT3 }],
      claves: { T1: iT1, R1: iR1, T2: iT2, R2: iR2, T3: iT3 }, sesgoEjemplo: 'alcista'
    };
    var an = [
      { tipo: 'zona', desde: iT1 - 1, hasta: N - 1, pMin: r2(S - R0 * 0.15), pMax: r2(S + R0 * 0.15), color: 'estructura', etiqueta: 'Soporte', etiquetaEspejo: 'Resistencia', paso: 2 },
      { tipo: 'nivel', precio: resistencia, desde: iR1, hasta: N - 1, color: 'estructura', estilo: 'punteada', etiqueta: 'Resistencia previa', etiquetaEspejo: 'Soporte previo', etiquetaCorta: 'Resistencia', etiquetaCortaEspejo: 'Soporte', paso: 2 },
      { tipo: 'punto', i: iT1, precio: velas[iT1].l, texto: '1', paso: 2 },
      { tipo: 'punto', i: iT2, precio: velas[iT2].l, texto: '2', paso: 2 },
      { tipo: 'punto', i: iT3, precio: velas[iT3].l, texto: '3', paso: 2 },
      { tipo: 'marca', i: iT3, lado: 'abajo', texto: 'Rebote', textoEspejo: 'Rechazo', paso: 2 },
      { tipo: 'nivel', precio: S, desde: iT3, hasta: N - 1, color: 'invalidacion', estilo: 'punteada', etiqueta: 'Invalidación', paso: 3 }
    ];
    if (esc === 'funciona') {
      ej.precioEntrada = velas[iC].c;
      an.push({ tipo: 'rr', i: iC, hasta: Math.min(N - 1, iC + 5), entrada: ej.precioEntrada, stop: S, objetivo: resistencia, paso: 3 });
      an.push({ tipo: 'marca', i: iC, lado: 'abajo', texto: 'Confirmación', paso: 3 });
      an.push({ tipo: 'flecha', de: [iC, velas[iC].c], a: [Math.min(N - 1, iC + 5), resistencia], color: 'alcista', etiqueta: 'Objetivo', paso: 3 });
    } else {
      an.push({ tipo: 'marca', i: iC, lado: 'arriba', texto: 'Sin confirmación', paso: 3 });
      var iInv = R.cierraMas(velas, iC, S, 'abajo');
      if (iInv >= 0) an.push({ tipo: 'marca', i: iInv, lado: 'abajo', texto: 'Se invalida', paso: 4 });
    }
    ej.annotations = an;
    return espejar ? G.espejo(ej) : ej;
  }
  function vRebote(ej) {
    var c = ej.candles, k = ej.claves, so = ej.restricciones[0], S = so.de[1], v = c[k.T3], sig = c[ej.iConfirmacion];
    var previos = R.toques(c, { tipo: 'piso', de: so.de, a: so.a, desde: so.desde, hasta: k.T3 - 1 }).n;
    var cierresSobre = true;
    for (var i = k.T1; i <= k.T3; i++) if (c[i].c < S - R.EPS) cierresSobre = false;
    return [
      R.regla('Soporte con al menos 2 rebotes previos', previos >= 2),
      R.regla('Ningún cierre bajo el soporte antes del rebote', cierresSobre),
      R.regla('El precio vuelve y toca el soporte', Math.abs(v.l - S) <= 0.012),
      R.regla('Vela de rechazo: mecha inferior larga y cierre al alza', R.alcista(v) && R.mechaInf(v) >= R.cuerpo(v) && v.c > S),
      R.regla('Confirmación: la siguiente cierra sobre el máximo de la vela de rechazo', sig && sig.c > v.h, 'conf', !sig),
      R.regla('Sin cierre claro bajo el soporte', R.cierraMas(c, k.T3 + 1, S, 'abajo') < 0, 'conf', !sig)
    ];
  }

  // ---------- ruptura de directriz (orientación alcista) ----------
  function formaRupturaDirectriz(rng, ctx) {
    var P = ctx.P, R0 = ctx.R;
    var i1 = rng.entero(4, 7), i2 = i1 + rng.entero(9, 12), i3 = i2 + rng.entero(9, 12);
    var pend = -R0 * rng.rango(0.2, 0.32), pT1 = r2(P + R0 * 6);
    var techo = { tipo: 'techo', de: [i1, pT1], a: [i3, r2(pT1 + pend * (i3 - i1))], desde: i1 };
    var Lr = function (i) { return G.enLinea(techo.de, techo.a, i); };
    var pT2 = r2(Lr(i2));
    var iV1 = i1 + Math.round((i2 - i1) / 2) + rng.entero(-1, 1);
    var iV2 = i2 + Math.round((i3 - i2) / 2) + rng.entero(-1, 1);
    var iV3 = i3 + rng.entero(3, 5), iR = iV3 + rng.entero(3, 5);
    return {
      pivotes: [
        { i: 0, p: r2(pT1 - R0 * rng.rango(1.5, 2.5)), tipo: 'min' },
        { i: i1, p: pT1, tipo: 'max' }, { i: iV1, p: r2(Lr(iV1) - R0 * rng.rango(2.4, 3.4)), tipo: 'min' },
        { i: i2, p: pT2, tipo: 'max' }, { i: iV2, p: r2(Lr(iV2) - R0 * rng.rango(2.4, 3.4)), tipo: 'min' },
        { i: i3, p: techo.a[1], tipo: 'max' }, { i: iV3, p: r2(Lr(iV3) - R0 * rng.rango(2, 3)), tipo: 'min' }
      ],
      lineas: [techo], romper: 0, iRuptura: iR, iInicio: i1,
      invalidacion: r2(Lr(iR + 4)), objetivo: pT2,
      claves: { T1: i1, T2: i2, T3: i3 }, retesteo: rng.chance(0.75)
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
  function vRupturaDirectriz(ej) {
    var c = ej.candles, r = ej.restricciones[0], iR = ej.ruptura.i, k = ej.claves, hay = !!c[iR + 1];
    return [
      R.regla('Directriz bajista (máximos decrecientes)', R.pendienteLinea(r) < 0),
      R.regla('Al menos 3 máximos tocan la línea', R.toques(c, r).n >= 3),
      R.regla('Ninguna vela cruza la línea antes de la ruptura', R.respetaLinea(c, r)),
      R.regla('Ruptura: cierre por encima de la línea (no solo mecha)', R.rupturaPorCierre(c, r, iR, 'arriba')),
      R.regla('Sin volver a cerrar bajo la línea', R.cierraMas(c, iR + 1, ej.precioInvalidacion, 'abajo') < 0, 'conf', !hay),
      R.regla('Marca un máximo más alto que el último toque', hay && R.maxH(c, iR, c.length - 1) > c[k.T3].h, 'conf', !hay)
    ];
  }

  // ---------------------------------------------------------------- 46. Rebote en Soporte
  TE.registrar({
    id: 'rebote-soporte', seccion: 6, orden: 1,
    nombre: 'Rebote en Soporte', nombreEn: 'Support Bounce',
    tipo: 'Nivel', sesgo: 'alcista', velas: null, fuerza: 'media',
    resumen: 'El precio vuelve a un soporte que ya funcionó varias veces y rebota con una vela de rechazo.',
    queEs: 'Un soporte es un nivel donde el precio ya rebotó al menos dos veces: ahí suelen aparecer compradores. Cuando el precio vuelve a ese nivel, lo toca (puede perforarlo solo con la mecha) y cierra por encima con una vela de rechazo, como un martillo o una envolvente alcista, el soporte vuelve a funcionar. La operación tiene sentido porque el riesgo es pequeño: si el precio cierra claramente debajo, la idea se descarta.',
    reglas: ['Nivel horizontal con al menos 2 rebotes previos', 'El precio vuelve y toca el soporte (puede perforarlo solo con la mecha)', 'Cierra por encima con una vela de rechazo (martillo, envolvente…)'],
    contexto: 'El nivel tiene que haber funcionado antes; un soporte sin toques previos es solo una suposición.',
    confirmacion: 'La vela de rechazo más una vela siguiente que cierra al alza.',
    invalidacion: 'Un cierre claro por debajo del soporte. Después, ese nivel suele actuar como resistencia.',
    objetivo: 'La resistencia anterior (el techo del rango).',
    direccion: { flecha: '↑', texto: 'Suele rebotar hacia la resistencia anterior mientras el soporte aguante.' },
    errores: ['Comprar en el soporte sin esperar la vela de rechazo', 'Confundir una mecha que perfora con un cierre debajo', 'Seguir dentro cuando el soporte se rompe con un cierre claro'],
    relacionados: ['rechazo-resistencia', 'doble-piso', 'triple-piso'],
    pasos: [
      '1. Contexto: el precio cae hacia una zona que ya funcionó como soporte.',
      '2. Formación: dos rebotes previos en el soporte y un tercer toque con vela de rechazo.',
      '3. Confirmación: la vela siguiente cierra al alza, sobre el máximo de la vela de rechazo.',
      '4. Resultado: el precio sube hacia la resistencia anterior; el stop va bajo el soporte.'
    ],
    pasosFalla: [
      '3. Sin confirmación: la vela siguiente no logra superar la vela de rechazo.',
      '4. Falla: cierre claro bajo el soporte. El nivel se rompió y ahora hará de resistencia: se sale.'
    ],
    build: function (rng, opts) { return ejemploRebote(rng, opts, false); },
    validar: vRebote
  });

  // ---------------------------------------------------------------- 47. Rechazo en Resistencia
  TE.registrar({
    id: 'rechazo-resistencia', seccion: 6, orden: 2,
    nombre: 'Rechazo en Resistencia', nombreEn: 'Resistance Rejection',
    tipo: 'Nivel', sesgo: 'bajista', velas: null, fuerza: 'media',
    resumen: 'El precio vuelve a una resistencia que ya frenó varias subidas y es rechazado con una vela bajista.',
    queEs: 'Es el espejo del Rebote en Soporte. Una resistencia es un nivel donde el precio ya fue rechazado al menos dos veces: ahí aparecen vendedores. Cuando el precio vuelve, la toca (puede superarla solo con la mecha) y cierra por debajo con una vela de rechazo, como una estrella fugaz o una envolvente bajista, la resistencia vuelve a funcionar.',
    reglas: ['Nivel horizontal con al menos 2 rechazos previos', 'El precio vuelve y toca la resistencia (puede superarla solo con la mecha)', 'Cierra por debajo con una vela de rechazo (estrella fugaz, envolvente bajista…)'],
    contexto: 'El nivel tiene que haber funcionado antes.',
    confirmacion: 'La vela de rechazo más una vela siguiente que cierra a la baja.',
    invalidacion: 'Un cierre claro por encima de la resistencia. Después, ese nivel suele actuar como soporte.',
    objetivo: 'El soporte anterior (el suelo del rango).',
    direccion: { flecha: '↓', texto: 'Suele caer hacia el soporte anterior mientras la resistencia aguante.' },
    errores: ['Vender en la resistencia sin esperar la vela de rechazo', 'Confundir una mecha que la supera con un cierre encima', 'Seguir dentro cuando la resistencia se rompe con un cierre claro'],
    relacionados: ['rebote-soporte', 'doble-techo', 'triple-techo'],
    pasos: [
      '1. Contexto: el precio sube hacia una zona que ya funcionó como resistencia.',
      '2. Formación: dos rechazos previos en la resistencia y un tercer toque con vela de rechazo.',
      '3. Confirmación: la vela siguiente cierra a la baja, bajo el mínimo de la vela de rechazo.',
      '4. Resultado: el precio cae hacia el soporte anterior; el stop va sobre la resistencia.'
    ],
    pasosFalla: [
      '3. Sin confirmación: la vela siguiente no logra perder la vela de rechazo.',
      '4. Falla: cierre claro sobre la resistencia. El nivel se rompió y ahora hará de soporte: se sale.'
    ],
    build: function (rng, opts) { return ejemploRebote(rng, opts, true); },
    validar: function (ej) {
      return R.validarComo(ej, vRebote, ['Resistencia con al menos 2 rechazos previos', 'Ningún cierre sobre la resistencia antes del rechazo', 'El precio vuelve y toca la resistencia',
        'Vela de rechazo: mecha superior larga y cierre a la baja', 'Confirmación: la siguiente cierra bajo el mínimo de la vela de rechazo', 'Sin cierre claro sobre la resistencia']);
    }
  });

  // ---------------------------------------------------------------- 48. Ruptura Alcista de Tendencia
  TE.registrar({
    id: 'ruptura-alcista-tendencia', seccion: 6, orden: 3,
    nombre: 'Ruptura Alcista de Tendencia', nombreEn: 'Bullish Trendline Break',
    tipo: 'Ruptura', sesgo: 'alcista', velas: null, fuerza: 'media',
    resumen: 'El precio cierra por encima de una directriz bajista que une al menos tres máximos decrecientes.',
    queEs: 'Una directriz bajista une los máximos cada vez más bajos de una caída. Mientras el precio la respeta, los vendedores mandan. Cuando una vela CIERRA por encima de la línea, esa estructura se rompe y la caída pierde fuerza. La señal mejora si el precio vuelve a apoyarse en la línea desde arriba (retesteo) y luego marca un máximo más alto que el último.',
    reglas: ['Directriz bajista que une al menos 3 máximos decrecientes', 'Ninguna vela cierra por encima de la línea antes de la ruptura', 'Ruptura: un CIERRE por encima de la línea (una mecha no basta)', 'Ideal: retesteo de la línea desde arriba y un máximo más alto'],
    contexto: 'Necesita una caída con una directriz clara y respetada varias veces.',
    confirmacion: 'Un cierre por encima de la directriz. Gana fuerza con el retesteo y un máximo más alto.',
    invalidacion: 'El precio vuelve a cerrar por debajo de la línea: ruptura falsa.',
    objetivo: 'El máximo decreciente anterior (resistencia previa) como primer objetivo.',
    direccion: { flecha: '↑', texto: 'Suele subir tras cerrar sobre la directriz, sobre todo si el retesteo aguanta.' },
    errores: ['Dar por buena una mecha que atraviesa la línea sin cierre', 'Dibujar la línea con solo 2 toques o forzándola a través de las velas', 'Comprar lejos de la línea, sin esperar el retesteo'],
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
    build: function (rng, opts) { return G.ejemploFormacion(rng, opts, { forma: formaRupturaDirectriz, dibujo: dibujoRupturaDirectriz, espejar: false }); },
    validar: vRupturaDirectriz
  });

  // ---------------------------------------------------------------- 49. Ruptura Bajista de Tendencia
  TE.registrar({
    id: 'ruptura-bajista-tendencia', seccion: 6, orden: 4,
    nombre: 'Ruptura Bajista de Tendencia', nombreEn: 'Bearish Trendline Break',
    tipo: 'Ruptura', sesgo: 'bajista', velas: null, fuerza: 'media',
    resumen: 'El precio cierra por debajo de una directriz alcista que une al menos tres mínimos crecientes.',
    queEs: 'Es el espejo de la Ruptura Alcista. Una directriz alcista une los mínimos cada vez más altos de una subida. Mientras el precio la respeta, los compradores mandan. Cuando una vela CIERRA por debajo de la línea, la estructura alcista se rompe. La señal mejora si el precio vuelve a tocar la línea desde abajo (retesteo) y después marca un mínimo más bajo que el último.',
    reglas: ['Directriz alcista que une al menos 3 mínimos crecientes', 'Ninguna vela cierra por debajo de la línea antes de la ruptura', 'Ruptura: un CIERRE por debajo de la línea (una mecha no basta)', 'Ideal: retesteo de la línea desde abajo y un mínimo más bajo'],
    contexto: 'Necesita una subida con una directriz clara y respetada varias veces.',
    confirmacion: 'Un cierre por debajo de la directriz. Gana fuerza con el retesteo y un mínimo más bajo.',
    invalidacion: 'El precio vuelve a cerrar por encima de la línea: ruptura falsa.',
    objetivo: 'El mínimo creciente anterior (soporte previo) como primer objetivo.',
    direccion: { flecha: '↓', texto: 'Suele caer tras cerrar bajo la directriz, sobre todo si el retesteo aguanta.' },
    errores: ['Dar por buena una mecha que atraviesa la línea sin cierre', 'Dibujar la línea con solo 2 toques', 'Vender lejos de la línea, sin esperar el retesteo'],
    relacionados: ['ruptura-alcista-tendencia', 'triangulo-ascendente', 'rechazo-resistencia'],
    pasos: [
      '1. Contexto: el precio viene subiendo.',
      '2. Formación: tres mínimos crecientes quedan alineados en una directriz alcista.',
      '3. Confirmación: una vela cierra por debajo de la directriz.',
      '4. Resultado: retesteo desde abajo y caída con un mínimo más bajo, hacia el mínimo anterior.'
    ],
    pasosFalla: [
      '3. Ruptura: una vela cierra por debajo de la directriz.',
      '4. Falla: el precio vuelve a cerrar por encima de la línea. Ruptura falsa: se sale.'
    ],
    build: function (rng, opts) { return G.ejemploFormacion(rng, opts, { forma: formaRupturaDirectriz, dibujo: dibujoRupturaDirectriz, espejar: true }); },
    validar: function (ej) {
      return R.validarComo(ej, vRupturaDirectriz, ['Directriz alcista (mínimos crecientes)', 'Al menos 3 mínimos tocan la línea', 'Ninguna vela cruza la línea antes de la ruptura',
        'Ruptura: cierre por debajo de la línea (no solo mecha)', 'Sin volver a cerrar sobre la línea', 'Marca un mínimo más bajo que el último toque']);
    }
  });
})(globalThis.TE = globalThis.TE || {});
