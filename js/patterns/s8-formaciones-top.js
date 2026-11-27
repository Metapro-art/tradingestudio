/* Sección 8 — Formaciones con mejor estadística (Bulkowski). Archivo autónomo: registra su sección. */
(function (TE) {
  'use strict';
  var G = TE.gen, R = TE.rules, r2 = G.r2;

  TE.registrarSeccion({ n: 8, titulo: 'Formaciones con mejor estadística', practica: true });

  function formacion(def, cfg, validador, textosEspejo) {
    def.build = function (rng, opts) { return G.ejemploFormacion(rng, opts, cfg); };
    def.validar = cfg.espejar === true ? function (ej) { return R.validarComo(ej, validador, textosEspejo); } : validador;
    return TE.registrar(def);
  }
  // arco parabólico (U) entre dos bordes y un fondo: para la taza y el fondo redondeado
  function parabola(iIzq, pIzq, iFondo, pFondo, iDer, pDer) {
    return function (i) {
      if (i <= iFondo) { var t = (i - iFondo) / (iFondo - iIzq); return pFondo + (pIzq - pFondo) * t * t; }
      var u = (i - iFondo) / (iDer - iFondo); return pFondo + (pDer - pFondo) * u * u;
    };
  }

  // ---------- Bump-and-Run (orientación alcista = fondo; el techo es su espejo) ----------
  function formaBarr(rng, ctx) {
    var P = ctx.P, R0 = ctx.R;
    var iT1 = rng.entero(4, 6), iT2 = iT1 + rng.entero(10, 13), iB = iT2 + rng.entero(7, 9), iR = iB + rng.entero(8, 11);
    var iV1 = iT1 + Math.round((iT2 - iT1) / 2) + rng.entero(-1, 1);
    var s = -R0 * rng.rango(0.12, 0.18), pT1 = r2(P + R0 * rng.rango(5, 6));
    var entrada = { tipo: 'techo', de: [iT1, pT1], a: [iT2, r2(pT1 + s * (iT2 - iT1))], desde: iT1 };
    var L = function (i) { return G.enLinea(entrada.de, entrada.a, i); };
    var hEnt = R0 * rng.rango(1.1, 1.5);
    var pB = r2(L(iB) - hEnt * rng.rango(2.4, 3.0));
    return {
      pivotes: [
        { i: 0, p: r2(pT1 - R0 * rng.rango(1.5, 2.5)), tipo: 'min' },
        { i: iT1, p: pT1, tipo: 'max' }, { i: iV1, p: r2(L(iV1) - hEnt), tipo: 'min' }, { i: iT2, p: entrada.a[1], tipo: 'max' },
        { i: iB, p: pB, tipo: 'min' }, { i: iB + 3, p: r2(pB + R0 * rng.rango(0.4, 0.8)), tipo: 'pasa' }
      ],
      lineas: [entrada], romper: 0, iRuptura: iR, iInicio: iT1,
      invalidacion: pB, objetivo: pT1,
      claves: { T1: iT1, V1: iV1, T2: iT2, B: iB }, iInvDesde: iB, retesteo: rng.chance(0.4)
    };
  }
  function dibujoBarr(ej, velas, f) {
    var t = f.lineas[0], k = f.claves, ext = Math.min(velas.length - 1, f.iRuptura + 2);
    return [
      { tipo: 'linea', de: t.de, a: t.a, extender: ext, color: 'estructura', etiqueta: 'Directriz de entrada', etiquetaCorta: 'Directriz', paso: 2 },
      { tipo: 'linea', de: [k.T2, velas[k.T2].h], a: [k.B, velas[k.B].l], color: 'resaltar', estilo: 'punteada', etiqueta: 'Bump', paso: 2 },
      { tipo: 'medida', i: k.V1, pDesde: velas[k.V1].l, pHasta: r2(G.enLinea(t.de, t.a, k.V1)), etiqueta: 'Altura entrada', etiquetaCorta: 'Altura', paso: 2 },
      { tipo: 'medida', i: k.B, pDesde: velas[k.B].l, pHasta: r2(G.enLinea(t.de, t.a, k.B)), etiqueta: 'Bump ≥ 2×', paso: 2 }
    ];
  }
  function vBarr(ej) {
    var c = ej.candles, k = ej.claves, r = ej.restricciones[0], iR = ej.ruptura.i, s = R.pendienteLinea(r);
    var hEnt = R.enLinea(r, k.V1) - c[k.V1].l, hBump = R.enLinea(r, k.B) - c[k.B].l;
    var pendBump = (c[k.B].l - c[k.T2].h) / (k.B - k.T2);
    return [
      R.regla('Entrada: caída suave a lo largo de una directriz bajista', s < 0 && R.toques(c, r).n >= 2),
      R.regla('Bump: la caída se acelera (más empinada que la directriz)', pendBump < 1.5 * s),
      R.regla('El bump se separa de la directriz al menos 2× la altura de la entrada', hBump >= 2 * hEnt),
      R.regla('Ninguna vela cruza la directriz antes de la ruptura', R.respetaLinea(c, r)),
      R.regla('Run: cierre por encima de la directriz de entrada', R.rupturaPorCierre(c, r, iR, 'arriba')),
      R.regla('Sin cierre bajo el fondo del bump', R.cierraMas(c, iR + 1, c[k.B].l, 'abajo') < 0, 'conf', !c[iR + 1])
    ];
  }

  // ---------- Taza con asa (orientación alcista) ----------
  function formaTaza(rng, ctx) {
    var P = ctx.P, R0 = ctx.R;
    var iL = rng.entero(8, 11), mitad = rng.entero(9, 12), iC = iL + mitad, iRR = iC + mitad + rng.entero(-1, 1);
    var pC = r2(P), pL = r2(P + R0 * rng.rango(4, 5.5)), pRR = r2(pL + R0 * rng.rango(-0.3, 0.2));
    var arco = parabola(iL, pL, iC, pC, iRR, pRR);
    var piv = [{ i: 0, p: r2(pL - R0 * rng.rango(3, 4)), tipo: 'min' }, { i: iL, p: pL, tipo: 'max' }];
    for (var i = iL + 2; i < iC - 1; i += 2) piv.push({ i: i, p: r2(arco(i)), tipo: 'pasa' });
    piv.push({ i: iC, p: pC, tipo: 'min' });
    for (i = iC + 2; i < iRR - 1; i += 2) piv.push({ i: i, p: r2(arco(i)), tipo: 'pasa' });
    piv.push({ i: iRR, p: pRR, tipo: 'max' });
    // asa: canal pequeño con leve pendiente bajista en la mitad superior de la taza
    var iA1 = iRR + 2, iA2 = iRR + 4, iA3 = iRR + 6, iR = iRR + rng.entero(8, 9);
    var sH = -R0 * rng.rango(0.06, 0.1), wH = R0 * rng.rango(0.8, 1.1);
    var sup = { tipo: 'techo', de: [iRR, pRR], a: [iA2, r2(pRR + sH * (iA2 - iRR))], desde: iRR };
    var inf = { tipo: 'piso', de: [iA1, r2(pRR + sH * (iA1 - iRR) - wH)], a: [iA3, r2(pRR + sH * (iA3 - iRR) - wH)], desde: iA1 };
    piv.push({ i: iA1, p: inf.de[1], tipo: 'min' }, { i: iA2, p: sup.a[1], tipo: 'max' }, { i: iA3, p: inf.a[1], tipo: 'min' });
    var borde = { tipo: 'techo', de: [iRR, pRR], a: [iRR, pRR], desde: iRR };
    return {
      pivotes: piv, lineas: [borde, sup, inf], romper: 0, iRuptura: iR, iInicio: iL,
      invalidacion: Math.min(inf.de[1], inf.a[1]), objetivo: pRR + ((pL + pRR) / 2 - pC),
      claves: { L: iL, C: iC, RR: iRR, A1: iA1, A2: iA2, A3: iA3 }, iInvDesde: iA1, retesteo: rng.chance(0.5)
    };
  }
  function dibujoTaza(ej, velas, f) {
    var k = f.claves, sup = f.lineas[1], inf = f.lineas[2], iR = f.iRuptura, R0 = ej.R;
    var pL = velas[k.L].h, pC = velas[k.C].l, pRR = velas[k.RR].h;
    var arco = parabola(k.L, pL, k.C, pC, k.RR, pRR), pts = [];
    for (var i = k.L; i <= k.RR; i++) pts.push([i, r2(arco(i) - R0 * 0.35)]);
    return [
      { tipo: 'curva', puntos: pts, color: 'estructura', etiqueta: 'Taza', paso: 2 },
      { tipo: 'nivel', precio: pRR, desde: k.L, hasta: Math.min(velas.length - 1, iR + 2), color: 'estructura', estilo: 'punteada', etiqueta: 'Borde', paso: 2 },
      { tipo: 'linea', de: sup.de, a: sup.a, extender: iR, color: 'resaltar', etiqueta: 'Asa', paso: 2 },
      { tipo: 'linea', de: inf.de, a: inf.a, extender: iR, color: 'resaltar', paso: 2 },
      { tipo: 'medida', i: k.C, pDesde: pC, pHasta: pRR, etiqueta: 'Profundidad', paso: 2 }
    ];
  }
  function vTaza(ej) {
    var c = ej.candles, k = ej.claves, borde = ej.restricciones[0], sup = ej.restricciones[1], inf = ej.restricciones[2], iR = ej.ruptura.i;
    var pL = c[k.L].h, pRR = c[k.RR].h, pC = c[k.C].l, D = (pL + pRR) / 2 - pC, fondo = 0;
    for (var i = k.L; i <= k.RR; i++) if (c[i].l <= pC + D * 0.25) fondo++;
    return [
      R.regla('Aparece tras una subida', R.tendenciaAlcista(c, k.L, k.L)),
      R.regla('Taza en U redondeada (no en V)', fondo >= 4),
      R.regla('Bordes de la taza a una altura parecida', Math.abs(pL - pRR) <= D * 0.15),
      R.regla('El asa queda en la mitad superior de la taza', R.minL(c, k.RR + 1, iR - 1) >= pC + D / 2),
      R.regla('Asa con leve pendiente bajista', R.pendienteLinea(sup) < 0),
      R.regla('Ninguna vela sale del asa antes de la ruptura', R.respetaLinea(c, sup) && R.respetaLinea(c, inf) && R.respetaLinea(c, borde)),
      R.regla('Ruptura: cierre sobre el máximo del asa (borde derecho)', R.rupturaPorCierre(c, borde, iR, 'arriba')),
      R.regla('Sin cierre bajo el mínimo del asa', R.cierraMas(c, iR + 1, ej.precioInvalidacion, 'abajo') < 0, 'conf', !c[iR + 1])
    ];
  }

  // ---------- Fondo redondeado (orientación alcista) ----------
  function formaFondoRed(rng, ctx) {
    var P = ctx.P, R0 = ctx.R;
    var iA = rng.entero(6, 8), iL = iA + rng.entero(3, 4), mitad = rng.entero(12, 15), iB = iL + mitad, iR = iB + mitad;
    var pB = r2(P), pL = r2(P + R0 * rng.rango(3, 4));
    var arco = parabola(iL, pL, iB, pB, iR, pL);
    var piv = [
      { i: 0, p: r2(pL + R0 * rng.rango(2.5, 3.5)), tipo: 'max' }, { i: iA, p: r2(pL - R0 * rng.rango(1.0, 1.4)), tipo: 'min' }, { i: iL, p: pL, tipo: 'max' }
    ];
    for (var i = iL + 3; i < iB - 1; i += 3) piv.push({ i: i, p: r2(arco(i)), tipo: 'pasa' });
    piv.push({ i: iB, p: pB, tipo: 'min' });
    for (i = iB + 3; i < iR - 2; i += 3) piv.push({ i: i, p: r2(arco(i)), tipo: 'pasa' });
    return {
      pivotes: piv, lineas: [{ tipo: 'techo', de: [iL, pL], a: [iL, pL], desde: iL }], romper: 0, iRuptura: iR, iInicio: iL,
      invalidacion: pB, objetivo: pL + (pL - pB),
      claves: { A: iA, L: iL, B: iB, mitad: mitad }, iInvDesde: iB, retesteo: rng.chance(0.5)
    };
  }
  function dibujoFondoRed(ej, velas, f) {
    var k = f.claves, iR = f.iRuptura, pL = velas[k.L].h, pB = velas[k.B].l;
    var arco = parabola(k.L, pL, k.B, pB, iR, pL), pts = [];
    for (var i = k.L; i <= iR; i++) pts.push([i, r2(arco(i) - ej.R * 0.35)]);
    return [
      { tipo: 'curva', puntos: pts, color: 'estructura', etiqueta: 'Base redondeada', etiquetaCorta: 'Base', paso: 2 },
      { tipo: 'nivel', precio: pL, desde: k.L, hasta: Math.min(velas.length - 1, iR + 2), color: 'estructura', estilo: 'punteada', etiqueta: 'Borde izquierdo', etiquetaCorta: 'Borde', paso: 2 },
      { tipo: 'medida', i: k.B, pDesde: pB, pHasta: pL, etiqueta: 'Profundidad', paso: 2 }
    ];
  }
  function vFondoRed(ej) {
    var c = ej.candles, k = ej.claves, b = ej.restricciones[0], iR = ej.ruptura.i, q = Math.round(k.mitad / 2);
    var pL = b.de[1], pB = c[k.B].l, D = pL - pB, fondo = 0;
    for (var i = k.L; i < iR; i++) if (c[i].l <= pB + D * 0.25) fondo++;
    var caida1 = c[k.L].h - c[k.L + q].c, caida2 = c[k.L + q].c - c[k.B].c;
    var sube1 = c[k.B + q].c - c[k.B].c, sube2 = c[iR - 1].c - c[k.B + q].c;
    return [
      R.regla('Aparece tras una caída', R.tendenciaBajista(c, k.A + 1, k.A + 1)),
      R.regla('La caída se desacelera', caida1 > caida2),
      R.regla('Base amplia y redondeada', fondo >= 5),
      R.regla('La subida se acelera', sube2 > sube1),
      R.regla('Ninguna vela supera el borde antes de la ruptura', R.respetaLinea(c, b)),
      R.regla('Ruptura: cierre sobre el borde izquierdo', R.rupturaPorCierre(c, b, iR, 'arriba')),
      R.regla('Sin nuevo mínimo bajo la base', R.cierraMas(c, iR + 1, pB, 'abajo') < 0, 'conf', !c[iR + 1])
    ];
  }

  // ---------------------------------------------------------------- 55. Bump-and-Run Fondo
  formacion({
    id: 'bump-and-run-fondo', seccion: 8, orden: 1,
    nombre: 'Bump-and-Run Fondo', nombreEn: 'Bump-and-Run Reversal Bottom (BARR)',
    tipo: 'Reversión', sesgo: 'alcista', velas: null, fuerza: 'alta',
    datos: { tipo: 'formacion', rankings: [{ puesto: 1, de: 39, fallos: 6 }] },
    resumen: 'Caída suave, un «bump» de pánico que se aleja de la directriz y un giro que la rompe al alza.',
    queEs: 'Empieza con una caída tranquila a lo largo de una directriz bajista (la entrada). De pronto la caída se acelera: el precio se separa de la directriz por lo menos el doble de lo que lo hacía en la entrada. Es el «bump», un exceso de pánico vendedor. Después el precio gira de forma redondeada y vuelve a subir hasta cerrar por encima de la directriz de entrada: es el «run». Las medidas son orientativas (Bulkowski las da como guía flexible), pero la idea es clara: los excesos se corrigen.',
    reglas: [
      'Entrada: caída suave a lo largo de una directriz bajista (unos 30°)',
      'Bump: la caída se acelera (45–60°) y el precio se aleja de la directriz al menos el doble de la altura de la entrada',
      'Giro redondeado y «run»: cierre por encima de la directriz de entrada'
    ],
    contexto: 'Aparece tras una caída que se acelera en pánico; la directriz de entrada es la clave.',
    confirmacion: 'Un cierre por encima de la directriz de entrada.',
    invalidacion: 'Un nuevo cierre por debajo del fondo del bump.',
    objetivo: 'El techo del patrón: el precio donde empezó la fase de entrada.',
    direccion: { flecha: '↑', texto: 'Suele subir con fuerza tras cerrar sobre la directriz de entrada.' },
    errores: [
      'Llamar bump a una caída que no se separa al menos 2× de la directriz',
      'Comprar en pleno bump, antes del giro y del cierre sobre la directriz',
      'Dibujar la directriz de entrada a través de las velas en lugar de por los máximos'
    ],
    relacionados: ['bump-and-run-techo', 'ruptura-alcista-tendencia', 'doble-piso'],
    pasos: [
      '1. Contexto: el precio sube y empieza a caer con suavidad.',
      '2. Formación: entrada a lo largo de la directriz, bump acelerado lejos de ella y giro redondeado.',
      '3. Confirmación: una vela cierra por encima de la directriz de entrada (empieza el «run»).',
      '4. Resultado: el precio sube hacia el techo del patrón, donde empezó la entrada.'
    ],
    pasosFalla: [
      '3. Ruptura: una vela cierra sobre la directriz y parece confirmar.',
      '4. Falla: el precio vuelve a caer y cierra bajo el fondo del bump: se sale.'
    ]
  }, { forma: formaBarr, dibujo: dibujoBarr, espejar: false }, vBarr);

  // ---------------------------------------------------------------- 56. Bump-and-Run Techo
  formacion({
    id: 'bump-and-run-techo', seccion: 8, orden: 2,
    nombre: 'Bump-and-Run Techo', nombreEn: 'Bump-and-Run Reversal Top (BARR)',
    tipo: 'Reversión', sesgo: 'bajista', velas: null, fuerza: 'alta',
    datos: { tipo: 'formacion', rankings: [{ puesto: 3, de: 36, fallos: 1 }] },
    resumen: 'Subida suave, un «bump» de euforia que se aleja de la directriz y un giro que la rompe a la baja.',
    queEs: 'Es el espejo del Bump-and-Run Fondo. Empieza con una subida tranquila a lo largo de una directriz alcista. Luego la subida se acelera en euforia y el precio se separa de la directriz al menos el doble de la altura de la entrada. Después gira de forma redondeada y cae hasta cerrar por debajo de la directriz de entrada. En el estudio de Bulkowski es la formación con menos fallos de su grupo.',
    reglas: [
      'Entrada: subida suave a lo largo de una directriz alcista (unos 30°)',
      'Bump: la subida se acelera (45–60°) y el precio se aleja de la directriz al menos el doble de la altura de la entrada',
      'Giro redondeado y cierre por debajo de la directriz de entrada'
    ],
    contexto: 'Aparece tras una subida que se acelera en euforia.',
    confirmacion: 'Un cierre por debajo de la directriz de entrada.',
    invalidacion: 'Un nuevo cierre por encima del techo del bump.',
    objetivo: 'El mínimo de la fase de entrada.',
    direccion: { flecha: '↓', texto: 'Suele caer con fuerza tras cerrar bajo la directriz de entrada.' },
    errores: [
      'Llamar bump a una subida que no se separa al menos 2× de la directriz',
      'Vender en pleno bump, antes del giro y del cierre bajo la directriz',
      'Dibujar la directriz de entrada a través de las velas en lugar de por los mínimos'
    ],
    relacionados: ['bump-and-run-fondo', 'ruptura-bajista-tendencia', 'doble-techo'],
    pasos: [
      '1. Contexto: el precio baja y empieza a subir con suavidad.',
      '2. Formación: entrada a lo largo de la directriz, bump acelerado lejos de ella y giro redondeado.',
      '3. Confirmación: una vela cierra por debajo de la directriz de entrada.',
      '4. Resultado: el precio cae hacia el mínimo donde empezó la entrada.'
    ],
    pasosFalla: [
      '3. Ruptura: una vela cierra bajo la directriz y parece confirmar.',
      '4. Falla: el precio se recupera y cierra sobre el techo del bump: se sale.'
    ]
  }, { forma: formaBarr, dibujo: dibujoBarr, espejar: true }, vBarr,
  ['Entrada: subida suave a lo largo de una directriz alcista', 'Bump: la subida se acelera (más empinada que la directriz)',
    'El bump se separa de la directriz al menos 2× la altura de la entrada', 'Ninguna vela cruza la directriz antes de la ruptura',
    'Ruptura: cierre por debajo de la directriz de entrada', 'Sin cierre sobre el techo del bump']);

  // ---------------------------------------------------------------- 57. Taza con Asa
  formacion({
    id: 'taza-con-asa', seccion: 8, orden: 3,
    nombre: 'Taza con Asa', nombreEn: 'Cup with Handle',
    tipo: 'Continuación', sesgo: 'alcista', velas: null, fuerza: 'alta',
    datos: { tipo: 'formacion', rankings: [{ puesto: 3, de: 39, fallos: 2 }] },
    resumen: 'Un retroceso en U redondeada y un asa pequeña; la ruptura del borde retoma la subida.',
    queEs: 'Tras una subida, el precio retrocede con calma y vuelve a subir dibujando una U redondeada: la taza. Al llegar al borde derecho hace una pausa corta, un pequeño retroceso con leve pendiente bajista en la mitad superior de la taza: el asa. Esa pausa sacude a los últimos vendedores. Cuando el precio cierra por encima del máximo del asa, la subida suele retomarse.',
    reglas: [
      'Aparece después de una subida',
      'Taza: retroceso en forma de U redondeada, no en V',
      'Asa: retroceso pequeño, con leve pendiente bajista, en la mitad superior de la taza',
      'Ruptura: un CIERRE por encima del máximo del asa (borde derecho)'
    ],
    contexto: 'Aparece como pausa dentro de una tendencia alcista.',
    confirmacion: 'Un cierre por encima del máximo del asa (borde derecho).',
    invalidacion: 'Un cierre por debajo del mínimo del asa.',
    objetivo: 'La profundidad de la taza, proyectada hacia arriba desde la ruptura.',
    direccion: { flecha: '↑', texto: 'Suele retomar la subida tras cerrar sobre el borde derecho.' },
    errores: [
      'Aceptar una taza en V: la forma redondeada es lo que la define',
      'Un asa demasiado profunda (que baja a la mitad inferior de la taza)',
      'Comprar dentro del asa sin esperar el cierre sobre el borde'
    ],
    relacionados: ['fondo-redondeado', 'bandera-alcista', 'triangulo-ascendente'],
    pasos: [
      '1. Contexto: el precio viene subiendo.',
      '2. Formación: taza en U redondeada y asa pequeña con leve pendiente bajista.',
      '3. Confirmación: una vela cierra por encima del máximo del asa.',
      '4. Resultado: la subida se retoma hacia el objetivo (profundidad de la taza).'
    ],
    pasosFalla: [
      '3. Ruptura: una vela cierra sobre el borde y parece confirmar.',
      '4. Falla: el precio vuelve a caer y cierra bajo el mínimo del asa: se sale.'
    ]
  }, { forma: formaTaza, dibujo: dibujoTaza, espejar: false }, vTaza);

  // ---------------------------------------------------------------- 58. Fondo Redondeado
  formacion({
    id: 'fondo-redondeado', seccion: 8, orden: 4,
    nombre: 'Fondo Redondeado', nombreEn: 'Rounding Bottom',
    tipo: 'Reversión', sesgo: 'alcista', velas: null, fuerza: 'alta',
    datos: { tipo: 'formacion', rankings: [{ puesto: 7, de: 39, fallos: 1 }] },
    resumen: 'Una caída que se frena, una base amplia y curva y una subida que se acelera hasta romper.',
    queEs: 'Es un giro lento. La caída pierde fuerza poco a poco, el precio se mueve de lado en una base amplia y curva, y después la subida va ganando velocidad. La forma recuerda a un cuenco o a un platillo. El giro se confirma cuando el precio cierra por encima del borde izquierdo, el máximo donde empezó la curva. En el estudio de Bulkowski es la formación con menos fallos de su grupo.',
    reglas: [
      'Caída que se desacelera',
      'Base amplia y curva (muchas velas cerca del mínimo)',
      'Subida que se acelera',
      'Ruptura: un CIERRE por encima del borde izquierdo (el máximo donde empezó la curva)'
    ],
    contexto: 'Aparece tras una caída; es un giro paciente, de muchas velas.',
    confirmacion: 'Un cierre por encima del borde izquierdo.',
    invalidacion: 'Un nuevo mínimo por debajo de la base.',
    objetivo: 'Como referencia, la profundidad de la base proyectada desde la ruptura (medida habitual).',
    direccion: { flecha: '↑', texto: 'Suele seguir subiendo tras cerrar sobre el borde izquierdo.' },
    errores: [
      'Confundirlo con un doble piso o un mínimo en V: aquí la base es curva y ancha',
      'Comprar en mitad de la base, sin esperar la ruptura del borde',
      'Impacientarse: la formación tarda en completarse'
    ],
    relacionados: ['taza-con-asa', 'doble-piso', 'triple-piso'],
    pasos: [
      '1. Contexto: el precio viene cayendo y hace un pequeño rebote (borde izquierdo).',
      '2. Formación: la caída se frena, base amplia y curva, y la subida se acelera.',
      '3. Confirmación: una vela cierra por encima del borde izquierdo.',
      '4. Resultado: el precio sigue subiendo; el stop va bajo la base.'
    ],
    pasosFalla: [
      '3. Ruptura: una vela cierra sobre el borde y parece confirmar.',
      '4. Falla: el precio cae y marca un nuevo mínimo bajo la base: se sale.'
    ]
  }, { forma: formaFondoRed, dibujo: dibujoFondoRed, espejar: false }, vFondoRed);

  // ---------- Rectángulo (orientación alcista: ruptura al alza) ----------
  // previaBaja: la tendencia previa es bajista (el rectángulo alcista alterna ambas con «Otro ejemplo»)
  function formaRect(previaBaja) {
    return function (rng, ctx) {
      var P = ctx.P, R0 = ctx.R, H = R0 * rng.rango(2.4, 3.4);
      var pT = r2(P + H / 2), pB = r2(P - H / 2);
      var orden = previaBaja ? ['B', 'T', 'B', 'T', 'B'] : ['T', 'B', 'T', 'B', 'T'];
      var i = rng.entero(9, 12), i1 = i, piv = [{ i: 0, p: previaBaja ? r2(pT + R0 * rng.rango(3, 4)) : r2(pB - R0 * rng.rango(3, 4)), tipo: previaBaja ? 'max' : 'min' }];
      var ts = [], bs = [];
      orden.forEach(function (t) {
        piv.push({ i: i, p: t === 'T' ? pT : pB, tipo: t === 'T' ? 'max' : 'min' });
        (t === 'T' ? ts : bs).push(i);
        i += rng.entero(4, 6);
      });
      var ultimo = piv[piv.length - 1].i, iR = ultimo + (previaBaja ? rng.entero(4, 5) : rng.entero(3, 4));
      return {
        pivotes: piv,
        lineas: [{ tipo: 'techo', de: [ts[0], pT], a: [ts[ts.length - 1], pT], desde: ts[0] }, { tipo: 'piso', de: [bs[0], pB], a: [bs[bs.length - 1], pB], desde: bs[0] }],
        romper: 0, iRuptura: iR, iInicio: i1, invalidacion: pT, objetivo: pT + (pT - pB),
        claves: { inicio: i1 }, retesteo: rng.chance(0.6),
        variante: previaBaja ? 'con tendencia previa bajista' : 'con tendencia previa alcista'
      };
    };
  }
  function dibujoRect(ej, velas, f) {
    var t = f.lineas[0], p = f.lineas[1], iR = f.iRuptura, ext = Math.min(velas.length - 1, iR + 2), medio = Math.round((f.claves.inicio + iR) / 2);
    return [
      { tipo: 'zona', desde: f.claves.inicio, hasta: iR - 1, pMin: p.de[1], pMax: t.de[1], color: 'estructura', etiqueta: 'Rango', paso: 2 },
      { tipo: 'linea', de: t.de, a: t.a, extender: ext, color: 'estructura', etiqueta: 'Techo', etiquetaEspejo: 'Piso', paso: 2 },
      { tipo: 'linea', de: p.de, a: p.a, extender: ext, color: 'estructura', etiqueta: 'Piso', etiquetaEspejo: 'Techo', paso: 2 },
      { tipo: 'medida', i: medio, pDesde: p.de[1], pHasta: t.de[1], etiqueta: 'Altura', paso: 2 }
    ];
  }
  function vRect(ej) {
    var c = ej.candles, t = ej.restricciones[0], p = ej.restricciones[1], iR = ej.ruptura.i;
    return [
      R.regla('Techo horizontal con al menos 2 toques', R.pendienteLinea(t) === 0 && R.toques(c, t).n >= 2),
      R.regla('Piso horizontal con al menos 2 toques', R.pendienteLinea(p) === 0 && R.toques(c, p).n >= 2),
      R.regla('Rango lateral: ninguna vela sale antes de la ruptura', R.respetaLinea(c, t) && R.respetaLinea(c, p)),
      R.regla('Ruptura: cierre por encima del techo', R.rupturaPorCierre(c, t, iR, 'arriba')),
      R.regla('No vuelve a cerrar dentro del rango', R.cierraMas(c, iR + 1, ej.precioInvalidacion, 'abajo') < 0, 'conf', !c[iR + 1])
    ];
  }

  // ---------- Doble piso: Adán y Eva (orientación alcista) ----------
  // Adán = mínimo en pico, estrecho, en V; Eva = mínimo redondeado y ancho. La semilla elige la combinación.
  var COMBOS = [['Adán', 'Adán'], ['Adán', 'Eva'], ['Eva', 'Adán'], ['Eva', 'Eva']];
  function formaVariantes(rng, ctx) {
    var P = ctx.P, R0 = ctx.R, combo = COMBOS[(((ctx.opts && ctx.opts.seed) || 0) % 4)];
    var iB1 = rng.entero(11, 14), iN = iB1 + rng.entero(7, 9), iB2 = iN + rng.entero(7, 9);
    var iR = iB2 + (combo[1] === 'Eva' ? rng.entero(7, 9) : rng.entero(5, 7));
    var pB1 = r2(P), pB2 = r2(P + R0 * rng.rango(-0.25, 0.25)), pN = r2(P + R0 * rng.rango(3.2, 4.2));
    var h = pN - Math.min(pB1, pB2);
    var fondo = function (iB, pB, forma) {
      if (forma === 'Adán') return [{ i: iB - 1, p: r2(pB + h * 0.38), tipo: 'pasa' }, { i: iB, p: pB, tipo: 'min' }, { i: iB + 1, p: r2(pB + h * 0.36), tipo: 'pasa' }];
      return [{ i: iB - 4, p: r2(pB + h * 0.2), tipo: 'pasa' }, { i: iB - 2, p: r2(pB + h * 0.07), tipo: 'pasa' }, { i: iB, p: pB, tipo: 'min' },
        { i: iB + 2, p: r2(pB + h * 0.07), tipo: 'pasa' }, { i: iB + 4, p: r2(pB + h * 0.2), tipo: 'pasa' }];
    };
    var base = Math.min(pB1, pB2);
    return {
      pivotes: [{ i: 0, p: r2(P + R0 * rng.rango(5, 6.5)), tipo: 'max' }].concat(fondo(iB1, pB1, combo[0]), [{ i: iN, p: pN, tipo: 'max' }], fondo(iB2, pB2, combo[1])),
      lineas: [{ tipo: 'techo', de: [iN, pN], a: [iN, pN], desde: iN }, { tipo: 'piso', de: [iB1, pB1], a: [iB2, pB2], desde: iB1 }],
      romper: 0, iRuptura: iR, iInicio: combo[0] === 'Eva' ? iB1 - 4 : iB1 - 1, invalidacion: base, objetivo: pN + (pN - base),
      claves: { B1: iB1, N: iN, B2: iB2, v1: combo[0], v2: combo[1] }, iInvDesde: iB2 + 2, retesteo: rng.chance(0.6),
      variante: combo[0] + ' y ' + combo[1]
    };
  }
  function dibujoVariantes(ej, velas, f) {
    var k = f.claves, cu = f.lineas[0], so = f.lineas[1], ext = Math.min(velas.length - 1, f.iRuptura + 3);
    return [
      { tipo: 'linea', de: so.de, a: so.a, color: 'estructura', estilo: 'punteada', etiqueta: 'Soporte', etiquetaEspejo: 'Resistencia', paso: 2 },
      { tipo: 'nivel', precio: cu.de[1], desde: k.B1, hasta: ext, color: 'estructura', etiqueta: 'Cuello', paso: 2 },
      { tipo: 'marca', i: k.B1, lado: 'abajo', texto: k.v1, color: 'resaltar', paso: 2 },
      { tipo: 'marca', i: k.B2, lado: 'abajo', texto: k.v2, color: 'resaltar', paso: 2 },
      { tipo: 'medida', i: k.N, pDesde: Math.min(velas[k.B1].l, velas[k.B2].l), pHasta: cu.de[1], etiqueta: 'Altura', paso: 2 }
    ];
  }
  // velas con el mínimo cerca del fondo (dentro del 20 % de la altura) en ±5 velas: Adán ≤ 2, Eva ≥ 4
  function anchura(c, iB, h) {
    var n = 0, pB = c[iB].l;
    for (var i = Math.max(0, iB - 5); i <= Math.min(c.length - 1, iB + 5); i++) if (c[i].l <= pB + 0.2 * h) n++;
    return n;
  }
  function vVariantes(ej) {
    var c = ej.candles, k = ej.claves, cu = ej.restricciones[0], so = ej.restricciones[1], iR = ej.ruptura.i;
    var b1 = c[k.B1].l, b2 = c[k.B2].l, base = Math.min(b1, b2), h = cu.de[1] - base;
    var forma = function (iB, tipo) { var n = anchura(c, iB, h); return tipo === 'Adán' ? n <= 2 : n >= 4; };
    var desc = function (tipo) { return tipo === 'Adán' ? 'Adán, pico estrecho en V' : 'Eva, redondeado y ancho'; };
    var ini = k.v1 === 'Eva' ? k.B1 - 4 : k.B1 - 1;
    return [
      R.regla('Aparece tras una caída', R.tendenciaBajista(c, ini, ini)),
      R.regla('Dos mínimos a nivel similar (±2 %)', Math.abs(b1 - b2) / b1 <= 0.02),
      R.regla('Mínimo 1: ' + desc(k.v1), forma(k.B1, k.v1)),
      R.regla('Mínimo 2: ' + desc(k.v2), forma(k.B2, k.v2)),
      R.regla('El cuello es el máximo entre ambos mínimos', Math.abs(R.maxH(c, k.B1, k.B2) - cu.de[1]) < 0.011),
      R.regla('Ninguna vela cruza el cuello ni el soporte antes de la ruptura', R.respetaLinea(c, cu) && R.respetaLinea(c, so)),
      R.regla('Ruptura: cierre por encima del cuello', R.rupturaPorCierre(c, cu, iR, 'arriba')),
      R.regla('Sin cierre bajo los mínimos', R.cierraMas(c, iR + 1, base, 'abajo') < 0, 'conf', !c[iR + 1])
    ];
  }
  function textosTechoVariantes(ej) {
    var k = ej.claves, desc = function (t) { return t === 'Adán' ? 'Adán, pico estrecho en Λ' : 'Eva, redondeado y ancho'; };
    return ['Aparece tras una subida', 'Dos máximos a nivel similar (±2 %)', 'Máximo 1: ' + desc(k.v1), 'Máximo 2: ' + desc(k.v2),
      'El cuello es el mínimo entre ambos máximos', 'Ninguna vela cruza el cuello ni la resistencia antes de la ruptura',
      'Ruptura: cierre por debajo del cuello', 'Sin cierre sobre los máximos'];
  }

  // ---------------------------------------------------------------- 59. Rectángulo Alcista
  TE.registrar({
    id: 'rectangulo-alcista', seccion: 8, orden: 5,
    nombre: 'Rectángulo con Ruptura Alcista', nombreEn: 'Rectangle (upward breakout)',
    tipo: 'Continuación', sesgo: 'alcista', velas: null, fuerza: 'media',
    datos: { tipo: 'formacion', rankings: [{ puesto: 4, de: 39, fallos: 23, sentido: 'con tendencia previa alcista' }, { puesto: 8, de: 39, fallos: 18, sentido: 'con tendencia previa bajista' }] },
    resumen: 'Un rango lateral entre techo y piso horizontales que se rompe al alza con un cierre.',
    queEs: 'El precio queda atrapado entre un techo y un piso horizontales y rebota varias veces entre ellos: compradores y vendedores están equilibrados. El rectángulo se resuelve cuando una vela cierra fuera. Aquí la ruptura es al alza. Bulkowski lo mide según la tendencia previa: «Otro ejemplo» alterna un caso con tendencia previa alcista y otro con tendencia previa bajista, y el gráfico indica cuál es.',
    reglas: [
      'Rango lateral entre un techo y un piso horizontales',
      'Al menos 2 toques en el techo y 2 en el piso',
      'Ruptura: un CIERRE por encima del techo'
    ],
    contexto: 'Puede aparecer tras una subida (continuación) o tras una caída (giro).',
    confirmacion: 'Un cierre por encima del techo.',
    invalidacion: 'Un nuevo cierre dentro del rango: ruptura falsa.',
    objetivo: 'La altura del rango, proyectada hacia arriba desde la ruptura.',
    direccion: { flecha: '↑', texto: 'Suele subir tras cerrar sobre el techo, aproximadamente la altura del rango.' },
    errores: [
      'Anticipar la ruptura comprando dentro del rango',
      'Tomar como ruptura una mecha que sale y vuelve a entrar',
      'Olvidar que también puede romper a la baja: se opera el cierre fuera'
    ],
    relacionados: ['rectangulo-bajista', 'triangulo-ascendente', 'bandera-alcista'],
    pasos: [
      '1. Contexto: el precio llega con tendencia (alcista o bajista, según el ejemplo).',
      '2. Formación: rango lateral con al menos 2 toques en el techo y 2 en el piso.',
      '3. Confirmación: una vela cierra por encima del techo.',
      '4. Resultado: el precio sube hacia el objetivo (altura del rango); a veces retestea el techo.'
    ],
    pasosFalla: [
      '3. Ruptura: una vela cierra sobre el techo y parece confirmar.',
      '4. Falla: el precio vuelve a cerrar dentro del rango. Ruptura falsa: se sale.'
    ],
    build: function (rng, opts) {
      return G.ejemploFormacion(rng, opts, { forma: formaRect(((opts && opts.seed) || 0) % 2 === 1), dibujo: dibujoRect, espejar: false });
    },
    validar: vRect
  });

  // ---------------------------------------------------------------- 60. Rectángulo Bajista
  formacion({
    id: 'rectangulo-bajista', seccion: 8, orden: 6,
    nombre: 'Rectángulo con Ruptura Bajista', nombreEn: 'Rectangle (downward breakout)',
    tipo: 'Continuación', sesgo: 'bajista', velas: null, fuerza: 'media',
    datos: { tipo: 'formacion', rankings: [{ puesto: 14, de: 36, fallos: 20, sentido: 'con tendencia previa bajista' }] },
    resumen: 'Un rango lateral entre techo y piso horizontales que se rompe a la baja con un cierre.',
    queEs: 'Es el espejo del Rectángulo con Ruptura Alcista. El precio rebota varias veces entre un techo y un piso horizontales hasta que una vela cierra por debajo del piso. En este ejemplo la tendencia previa es bajista, el caso que mide Bulkowski para la ruptura a la baja: el rango es una pausa antes de seguir cayendo.',
    reglas: [
      'Rango lateral entre un techo y un piso horizontales',
      'Al menos 2 toques en el techo y 2 en el piso',
      'Ruptura: un CIERRE por debajo del piso'
    ],
    contexto: 'En este ejemplo, como pausa dentro de una tendencia bajista.',
    confirmacion: 'Un cierre por debajo del piso.',
    invalidacion: 'Un nuevo cierre dentro del rango: ruptura falsa.',
    objetivo: 'La altura del rango, proyectada hacia abajo desde la ruptura.',
    direccion: { flecha: '↓', texto: 'Suele caer tras cerrar bajo el piso, aproximadamente la altura del rango.' },
    errores: [
      'Anticipar la ruptura vendiendo dentro del rango',
      'Tomar como ruptura una mecha que sale y vuelve a entrar',
      'Olvidar que también puede romper al alza'
    ],
    relacionados: ['rectangulo-alcista', 'triangulo-descendente', 'bandera-bajista'],
    pasos: [
      '1. Contexto: el precio viene cayendo.',
      '2. Formación: rango lateral con al menos 2 toques en el techo y 2 en el piso.',
      '3. Confirmación: una vela cierra por debajo del piso.',
      '4. Resultado: el precio cae hacia el objetivo (altura del rango); a veces retestea el piso.'
    ],
    pasosFalla: [
      '3. Ruptura: una vela cierra bajo el piso y parece confirmar.',
      '4. Falla: el precio vuelve a cerrar dentro del rango. Ruptura falsa: se sale.'
    ]
  }, { forma: formaRect(false), dibujo: dibujoRect, espejar: true }, vRect,
  ['Techo horizontal con al menos 2 toques', 'Piso horizontal con al menos 2 toques', 'Rango lateral: ninguna vela sale antes de la ruptura',
    'Ruptura: cierre por debajo del piso', 'No vuelve a cerrar dentro del rango']);

  // ---------------------------------------------------------------- 61. Doble Piso: Adán y Eva
  formacion({
    id: 'doble-piso-variantes', seccion: 8, orden: 7,
    nombre: 'Doble Piso: Adán y Eva', nombreEn: 'Double Bottom: Adam & Eve',
    tipo: 'Reversión', sesgo: 'alcista', velas: null, fuerza: 'alta', practica: false,
    datos: { tipo: 'formacion', rankings: [
      { puesto: 5, de: 39, sentido: 'Eva y Eva' }, { puesto: 17, de: 39, sentido: 'Adán y Eva' },
      { puesto: 20, de: 39, sentido: 'Eva y Adán' }, { puesto: 26, de: 39, sentido: 'Adán y Adán' },
      { puesto: 11, de: 39, fallos: 5, sentido: 'Big W: doble piso con lados altos tras una caída larga y empinada' }
    ], nota: 'La forma de los mínimos importa: el mismo doble piso rinde muy distinto según sea Adán o Eva.' },
    resumen: 'El mismo doble piso, pero mirando la forma de cada mínimo: pico en V (Adán) o redondeado (Eva).',
    queEs: 'Bulkowski separa los dobles pisos según la forma de cada mínimo. «Adán» es un mínimo en pico, estrecho, en V: una o dos velas largas hacia abajo y un rebote rápido. «Eva» es un mínimo redondeado y ancho, de muchas velas. Las reglas son las del Doble Piso (cuello, ruptura por cierre y objetivo por altura), pero el desempeño cambia según la combinación. «Otro ejemplo» rota las cuatro y el gráfico indica cuál ves.',
    reglas: [
      'Adán: mínimo en pico, estrecho, en V (1–2 velas largas hacia abajo)',
      'Eva: mínimo redondeado y ancho (muchas velas cerca del fondo)',
      'Mismas reglas del Doble Piso: dos mínimos a nivel similar, cuello en el máximo entre ambos y ruptura por cierre'
    ],
    contexto: 'Aparece tras una caída, como el Doble Piso.',
    confirmacion: 'Un cierre por encima del cuello.',
    invalidacion: 'Un cierre por debajo de los mínimos.',
    objetivo: 'La altura de la formación (cuello − mínimos), proyectada desde la ruptura.',
    direccion: { flecha: '↑', texto: 'Suele subir tras cerrar sobre el cuello; el desempeño depende de la forma de los mínimos.' },
    errores: [
      'Tratar todos los dobles pisos igual: la forma de los mínimos cambia su desempeño',
      'Llamar Eva a un mínimo de una sola vela: Eva es ancho, de muchas velas',
      'Comprar en el segundo mínimo sin esperar la ruptura del cuello'
    ],
    relacionados: ['doble-piso', 'doble-techo-variantes', 'triple-piso'],
    pasos: [
      '1. Contexto: el precio viene cayendo.',
      '2. Formación: dos mínimos al mismo nivel, cada uno con su forma (Adán o Eva); el cuello está en el máximo entre ambos.',
      '3. Confirmación: una vela cierra por encima del cuello.',
      '4. Resultado: el precio sube hacia el objetivo (altura de la formación).'
    ],
    pasosFalla: [
      '3. Ruptura: una vela cierra sobre el cuello y parece confirmar.',
      '4. Falla: el precio vuelve a caer y cierra bajo los mínimos: se sale.'
    ]
  }, { forma: formaVariantes, dibujo: dibujoVariantes, espejar: false }, vVariantes);

  // ---------------------------------------------------------------- 62. Doble Techo: Adán y Eva
  formacion({
    id: 'doble-techo-variantes', seccion: 8, orden: 8,
    nombre: 'Doble Techo: Adán y Eva', nombreEn: 'Double Top: Adam & Eve',
    tipo: 'Reversión', sesgo: 'bajista', velas: null, fuerza: 'alta', practica: false,
    datos: { tipo: 'formacion', rankings: [
      { puesto: 10, de: 36, sentido: 'Adán y Eva' }, { puesto: 12, de: 36, sentido: 'Eva y Eva' },
      { puesto: 16, de: 36, sentido: 'Eva y Adán' }, { puesto: 19, de: 36, sentido: 'Adán y Adán' },
      { puesto: 8, de: 36, fallos: 2, sentido: 'Big M: doble techo con lados altos tras una subida larga y empinada' }
    ], nota: 'La forma de los máximos importa: el mismo doble techo rinde distinto según sea Adán o Eva.' },
    resumen: 'El mismo doble techo, pero mirando la forma de cada máximo: pico en Λ (Adán) o redondeado (Eva).',
    queEs: 'Es el espejo del Doble Piso: Adán y Eva. «Adán» es un máximo en pico, estrecho; «Eva», un máximo redondeado y ancho. Las reglas son las del Doble Techo (cuello en el mínimo entre ambos, ruptura por cierre y objetivo por altura), pero Bulkowski mide un desempeño distinto para cada combinación. «Otro ejemplo» rota las cuatro y el gráfico indica cuál ves.',
    reglas: [
      'Adán: máximo en pico, estrecho, en Λ (1–2 velas largas hacia arriba)',
      'Eva: máximo redondeado y ancho (muchas velas cerca del techo)',
      'Mismas reglas del Doble Techo: dos máximos a nivel similar, cuello en el mínimo entre ambos y ruptura por cierre'
    ],
    contexto: 'Aparece tras una subida, como el Doble Techo.',
    confirmacion: 'Un cierre por debajo del cuello.',
    invalidacion: 'Un cierre por encima de los máximos.',
    objetivo: 'La altura de la formación (máximos − cuello), proyectada desde la ruptura.',
    direccion: { flecha: '↓', texto: 'Suele caer tras cerrar bajo el cuello; el desempeño depende de la forma de los máximos.' },
    errores: [
      'Tratar todos los dobles techos igual: la forma de los máximos cambia su desempeño',
      'Llamar Eva a un máximo de una sola vela: Eva es ancho, de muchas velas',
      'Vender en el segundo máximo sin esperar la ruptura del cuello'
    ],
    relacionados: ['doble-techo', 'doble-piso-variantes', 'triple-techo'],
    pasos: [
      '1. Contexto: el precio viene subiendo.',
      '2. Formación: dos máximos al mismo nivel, cada uno con su forma (Adán o Eva); el cuello está en el mínimo entre ambos.',
      '3. Confirmación: una vela cierra por debajo del cuello.',
      '4. Resultado: el precio cae hacia el objetivo (altura de la formación).'
    ],
    pasosFalla: [
      '3. Ruptura: una vela cierra bajo el cuello y parece confirmar.',
      '4. Falla: el precio se recupera y cierra sobre los máximos: se sale.'
    ]
  }, { forma: formaVariantes, dibujo: dibujoVariantes, espejar: true }, vVariantes, textosTechoVariantes);
})(globalThis.TE = globalThis.TE || {});
