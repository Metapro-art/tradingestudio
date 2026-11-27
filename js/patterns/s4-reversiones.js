/* Sección 4 — Reversiones (formaciones chartistas). Los bajistas son el espejo del alcista. */
(function (TE) {
  'use strict';
  var G = TE.gen, R = TE.rules, r2 = G.r2, C = TE.patronesComunes;

  // ---------- doble piso (orientación alcista) ----------
  function formaDoblePiso(rng, ctx) {
    var P = ctx.P, R0 = ctx.R;
    var iB1 = rng.entero(10, 14), iN = iB1 + rng.entero(5, 8), iB2 = iN + rng.entero(5, 8), iR = iB2 + rng.entero(4, 7);
    var pB1 = r2(P), pB2 = r2(P + R0 * rng.rango(-0.35, 0.35));
    var pN = r2(P + R0 * rng.rango(3, 4.2));
    var base = Math.min(pB1, pB2);
    return {
      pivotes: [{ i: 0, p: r2(P + R0 * rng.rango(4.5, 6.5)), tipo: 'max' }, { i: iB1, p: pB1, tipo: 'min' }, { i: iN, p: pN, tipo: 'max' }, { i: iB2, p: pB2, tipo: 'min' }],
      lineas: [{ tipo: 'techo', de: [iN, pN], a: [iN, pN], desde: iN }, { tipo: 'piso', de: [iB1, pB1], a: [iB2, pB2], desde: iB1 }],
      romper: 0, iRuptura: iR, iInicio: iB1, invalidacion: base, objetivo: pN + (pN - base),
      claves: { B1: iB1, N: iN, B2: iB2 }, iInvDesde: iB2 + 2, retesteo: rng.chance(0.7)
    };
  }
  function dibujoDoblePiso(ej, velas, f) {
    var k = f.claves, cu = f.lineas[0], so = f.lineas[1], ext = Math.min(velas.length - 1, f.iRuptura + 3);
    return [
      { tipo: 'linea', de: so.de, a: so.a, color: 'estructura', estilo: 'punteada', etiqueta: 'Soporte', etiquetaEspejo: 'Resistencia', paso: 2 },
      { tipo: 'nivel', precio: cu.de[1], desde: k.B1, hasta: ext, color: 'estructura', etiqueta: 'Cuello', paso: 2 },
      { tipo: 'punto', i: k.B1, precio: velas[k.B1].l, texto: '1', paso: 2 },
      { tipo: 'punto', i: k.B2, precio: velas[k.B2].l, texto: '2', paso: 2 },
      { tipo: 'medida', i: k.B2, pDesde: velas[k.B2].l, pHasta: cu.de[1], etiqueta: 'Altura', paso: 2 }
    ];
  }
  function vDoblePiso(ej) {
    var c = ej.candles, k = ej.claves, cu = ej.restricciones[0], so = ej.restricciones[1], iR = ej.ruptura.i;
    var b1 = c[k.B1].l, b2 = c[k.B2].l, base = Math.min(b1, b2);
    return [
      R.regla('Aparece tras una caída', R.tendenciaBajista(c, k.B1, k.B1)),
      R.regla('Dos mínimos a nivel similar (±2 %)', Math.abs(b1 - b2) / b1 <= 0.02),
      R.regla('Rebote claro entre los dos mínimos', (cu.de[1] - Math.max(b1, b2)) / cu.de[1] >= 0.02),
      R.regla('El cuello es el máximo entre ambos mínimos', Math.abs(R.maxH(c, k.B1, k.B2) - cu.de[1]) < 0.011),
      R.regla('Ninguna vela cruza el cuello ni el soporte antes de la ruptura', R.respetaLinea(c, cu) && R.respetaLinea(c, so)),
      R.regla('Ruptura: cierre por encima del cuello', R.rupturaPorCierre(c, cu, iR, 'arriba')),
      R.regla('Sin cierre bajo los mínimos', R.cierraMas(c, iR + 1, base, 'abajo') < 0, 'conf', !c[iR + 1])
    ];
  }

  // ---------- HCH invertido (orientación alcista; el HCH normal es su espejo) ----------
  function formaHCHI(rng, ctx) {
    var P = ctx.P, R0 = ctx.R;
    var iHI = rng.entero(9, 13), iM1 = iHI + rng.entero(4, 6), iC = iM1 + rng.entero(4, 6);
    var iM2 = iC + rng.entero(4, 6), iHD = iM2 + rng.entero(4, 6), iR = iHD + rng.entero(4, 6);
    var pHI = r2(P), pM1 = r2(pHI + R0 * rng.rango(3, 4));
    var pM2 = r2(pM1 + R0 * rng.rango(-0.7, 0.7));
    var pC = r2(pHI - R0 * rng.rango(1.6, 2.6)), pHD = r2(pHI + R0 * rng.rango(-0.3, 0.6));
    var cuello = { tipo: 'techo', de: [iM1, pM1], a: [iM2, pM2], desde: iM1 };
    var altura = G.enLinea(cuello.de, cuello.a, iC) - pC;
    return {
      pivotes: [
        { i: 0, p: r2(pHI + R0 * rng.rango(4.5, 6.5)), tipo: 'max' }, { i: iHI, p: pHI, tipo: 'min' }, { i: iM1, p: pM1, tipo: 'max' },
        { i: iC, p: pC, tipo: 'min' }, { i: iM2, p: pM2, tipo: 'max' }, { i: iHD, p: pHD, tipo: 'min' }
      ],
      lineas: [cuello], romper: 0, iRuptura: iR, iInicio: iHI,
      invalidacion: pHD, objetivo: G.enLinea(cuello.de, cuello.a, iR) + altura,
      claves: { HI: iHI, M1: iM1, C: iC, M2: iM2, HD: iHD }, iInvDesde: iHD, retesteo: rng.chance(0.7)
    };
  }
  function dibujoHCHI(ej, velas, f) {
    var k = f.claves, cu = f.lineas[0];
    return [
      { tipo: 'linea', de: cu.de, a: cu.a, extender: Math.min(velas.length - 1, f.iRuptura + 3), color: 'estructura', etiqueta: 'Cuello', paso: 2 },
      { tipo: 'punto', i: k.HI, precio: velas[k.HI].l, texto: 'HI', paso: 2 },
      { tipo: 'punto', i: k.C, precio: velas[k.C].l, texto: 'C', paso: 2 },
      { tipo: 'punto', i: k.HD, precio: velas[k.HD].l, texto: 'HD', paso: 2 },
      { tipo: 'medida', i: k.C, pDesde: velas[k.C].l, pHasta: r2(G.enLinea(cu.de, cu.a, k.C)), etiqueta: 'Altura', paso: 2 }
    ];
  }
  function vHCHI(ej) {
    var c = ej.candles, k = ej.claves, r = ej.restricciones[0], iR = ej.ruptura.i;
    var HI = c[k.HI].l, Cb = c[k.C].l, HD = c[k.HD].l, alt = R.enLinea(r, k.C) - Cb;
    return [
      R.regla('Aparece tras una caída', R.tendenciaBajista(c, k.HI, k.HI)),
      R.regla('La cabeza (C) es más baja que ambos hombros', Cb < HI && Cb < HD),
      R.regla('Hombros a altura parecida', Math.abs(HI - HD) <= alt * 0.3),
      R.regla('El cuello une los dos máximos intermedios', Math.abs(c[k.M1].h - r.de[1]) < 0.011 && Math.abs(c[k.M2].h - r.a[1]) < 0.011),
      R.regla('Ninguna vela cruza el cuello antes de la ruptura', R.respetaLinea(c, r)),
      R.regla('Ruptura: cierre por encima del cuello', R.rupturaPorCierre(c, r, iR, 'arriba')),
      R.regla('Sin cierre bajo el hombro derecho', R.cierraMas(c, iR + 1, HD, 'abajo') < 0, 'conf', !c[iR + 1])
    ];
  }

  // ---------- triple piso (orientación alcista) ----------
  function formaTriplePiso(rng, ctx) {
    var P = ctx.P, R0 = ctx.R, g = function () { return rng.entero(4, 6); };
    var iL1 = rng.entero(10, 13), iM1 = iL1 + g(), iL2 = iM1 + g(), iM2 = iL2 + g(), iL3 = iM2 + g(), iR = iL3 + g();
    var pL1 = r2(P), pL3 = r2(P + R0 * rng.rango(-0.35, 0.35));
    var soporte = { tipo: 'piso', de: [iL1, pL1], a: [iL3, pL3], desde: iL1 };
    var pL2 = r2(G.enLinea(soporte.de, soporte.a, iL2));
    var pM1 = r2(P + R0 * rng.rango(2.8, 3.6)), pM2 = r2(pM1 + R0 * rng.rango(-0.8, 0.4));
    var neck = Math.max(pM1, pM2), iN = pM1 >= pM2 ? iM1 : iM2;
    var base = Math.min(pL1, pL2, pL3);
    return {
      pivotes: [
        { i: 0, p: r2(P + R0 * rng.rango(4.5, 6.5)), tipo: 'max' }, { i: iL1, p: pL1, tipo: 'min' }, { i: iM1, p: pM1, tipo: 'max' },
        { i: iL2, p: pL2, tipo: 'min' }, { i: iM2, p: pM2, tipo: 'max' }, { i: iL3, p: pL3, tipo: 'min' }
      ],
      lineas: [{ tipo: 'techo', de: [iN, neck], a: [iN, neck], desde: iM1 }, soporte],
      romper: 0, iRuptura: iR, iInicio: iL1, invalidacion: base, objetivo: neck + (neck - base),
      claves: { L1: iL1, M1: iM1, L2: iL2, M2: iM2, L3: iL3, N: iN }, iInvDesde: iL3 + 2, retesteo: rng.chance(0.6)
    };
  }
  function dibujoTriplePiso(ej, velas, f) {
    var k = f.claves, cu = f.lineas[0], so = f.lineas[1], ext = Math.min(velas.length - 1, f.iRuptura + 3);
    return [
      { tipo: 'linea', de: so.de, a: so.a, color: 'estructura', estilo: 'punteada', etiqueta: 'Soporte', etiquetaEspejo: 'Resistencia', paso: 2 },
      { tipo: 'nivel', precio: cu.de[1], desde: k.M1 - 1, hasta: ext, color: 'estructura', etiqueta: 'Cuello', paso: 2 },
      { tipo: 'punto', i: k.L1, precio: velas[k.L1].l, texto: '1', paso: 2 },
      { tipo: 'punto', i: k.L2, precio: velas[k.L2].l, texto: '2', paso: 2 },
      { tipo: 'punto', i: k.L3, precio: velas[k.L3].l, texto: '3', paso: 2 },
      { tipo: 'medida', i: k.L3, pDesde: velas[k.L3].l, pHasta: cu.de[1], etiqueta: 'Altura', paso: 2 }
    ];
  }
  function vTriplePiso(ej) {
    var c = ej.candles, k = ej.claves, cu = ej.restricciones[0], so = ej.restricciones[1], iR = ej.ruptura.i;
    var mins = [c[k.L1].l, c[k.L2].l, c[k.L3].l];
    var lo = Math.min.apply(null, mins), hi = Math.max.apply(null, mins);
    return [
      R.regla('Aparece tras una caída', R.tendenciaBajista(c, k.L1, k.L1)),
      R.regla('Tres mínimos a nivel similar (±2 %)', (hi - lo) / lo <= 0.02),
      R.regla('Dos máximos intermedios; el cuello es el mayor', Math.abs(Math.max(c[k.M1].h, c[k.M2].h) - cu.de[1]) < 0.011),
      R.regla('Ninguna vela cruza el cuello ni el soporte antes de la ruptura', R.respetaLinea(c, cu) && R.respetaLinea(c, so)),
      R.regla('Ruptura: cierre por encima del cuello', R.rupturaPorCierre(c, cu, iR, 'arriba')),
      R.regla('Sin cierre bajo los mínimos', R.cierraMas(c, iR + 1, lo, 'abajo') < 0, 'conf', !c[iR + 1])
    ];
  }

  function formacion(def, forma, dibujo, validador, espejar, textosEspejo) {
    def.build = function (rng, opts) { return G.ejemploFormacion(rng, opts, { forma: forma, dibujo: dibujo, espejar: espejar }); };
    def.validar = espejar ? function (ej) { return R.validarComo(ej, validador, textosEspejo); } : validador;
    return TE.registrar(def);
  }

  // ---------------------------------------------------------------- 31. Doble Piso
  formacion({
    id: 'doble-piso', seccion: 4, orden: 1,
    datos: { tipo: 'enlace', id: 'doble-piso-variantes', texto: 'Bulkowski mide por separado cada forma de los mínimos (Adán y Eva) y su puesto cambia según la combinación.' },
    nombre: 'Doble Piso', nombreEn: 'Double Bottom',
    tipo: 'Reversión', sesgo: 'alcista', velas: null, fuerza: 'alta',
    resumen: 'Dos mínimos al mismo nivel tras una caída; la ruptura del cuello marca el giro alcista.',
    queEs: 'Tras una caída, el precio marca un mínimo, rebota y vuelve a bajar hasta más o menos el mismo nivel, donde vuelve a rebotar. Esa «W» muestra que los vendedores no consiguen perforar el soporte dos veces seguidas. La línea de cuello es el máximo entre los dos mínimos: el giro se confirma cuando el precio cierra por encima de ella. Es habitual que después vuelva a apoyarse en el cuello (retesteo).',
    reglas: ['Aparece después de una caída', 'Mínimo 1 → rebote → mínimo 2 a un nivel similar (±2 %)', 'Cuello = el máximo entre los dos mínimos', 'Ruptura: un CIERRE por encima del cuello'],
    contexto: 'Necesita una caída previa: es un suelo que la agota.',
    confirmacion: 'Un cierre por encima del cuello. Es habitual un retesteo del cuello desde arriba.',
    invalidacion: 'Un cierre por debajo de los mínimos.',
    objetivo: 'La altura de la formación (cuello − mínimos), proyectada hacia arriba desde la ruptura.',
    direccion: { flecha: '↑', texto: 'Suele subir tras cerrar sobre el cuello, aproximadamente la altura de la formación.' },
    errores: ['Comprar en el segundo mínimo sin esperar la ruptura del cuello', 'Aceptar mínimos muy distintos', 'Olvidar el retesteo y perseguir el precio tras la ruptura'],
    relacionados: ['doble-techo', 'triple-piso', 'hch-invertido'],
    pasos: [
      '1. Contexto: el precio viene cayendo.',
      '2. Formación: mínimo 1, rebote hasta el cuello y mínimo 2 al mismo nivel.',
      '3. Confirmación: una vela cierra por encima del cuello.',
      '4. Resultado: el precio sube hacia el objetivo (altura de la formación); a menudo retestea el cuello antes.'
    ],
    pasosFalla: [
      '3. Ruptura: una vela cierra sobre el cuello y parece confirmar.',
      '4. Falla: el precio vuelve a caer y cierra bajo los mínimos. Ruptura falsa: se sale.'
    ]
  }, formaDoblePiso, dibujoDoblePiso, vDoblePiso, false);

  // ---------------------------------------------------------------- 32. Doble Techo
  formacion({
    id: 'doble-techo', seccion: 4, orden: 2,
    datos: { tipo: 'enlace', id: 'doble-techo-variantes', texto: 'Bulkowski mide por separado cada forma de los máximos (Adán y Eva) y su puesto cambia según la combinación.' },
    nombre: 'Doble Techo', nombreEn: 'Double Top',
    tipo: 'Reversión', sesgo: 'bajista', velas: null, fuerza: 'alta',
    resumen: 'Dos máximos al mismo nivel tras una subida; la ruptura del cuello marca el giro bajista.',
    queEs: 'Es el espejo del Doble Piso. Tras una subida, el precio marca un máximo, retrocede y vuelve a subir hasta más o menos el mismo nivel, donde vuelve a fallar. Esa «M» muestra que los compradores no pueden superar la resistencia. El cuello es el mínimo entre los dos máximos: el giro se confirma con un cierre por debajo de él.',
    reglas: ['Aparece después de una subida', 'Máximo 1 → retroceso → máximo 2 a un nivel similar (±2 %)', 'Cuello = el mínimo entre los dos máximos', 'Ruptura: un CIERRE por debajo del cuello'],
    contexto: 'Necesita una subida previa: es un techo que la agota.',
    confirmacion: 'Un cierre por debajo del cuello. Es habitual un retesteo del cuello desde abajo.',
    invalidacion: 'Un cierre por encima de los máximos.',
    objetivo: 'La altura de la formación (máximos − cuello), proyectada hacia abajo desde la ruptura.',
    direccion: { flecha: '↓', texto: 'Suele caer tras cerrar bajo el cuello, aproximadamente la altura de la formación.' },
    errores: ['Vender en el segundo máximo sin esperar la ruptura del cuello', 'Aceptar máximos muy distintos', 'Perseguir el precio tras la ruptura sin esperar el retesteo'],
    relacionados: ['doble-piso', 'triple-techo', 'hch'],
    pasos: [
      '1. Contexto: el precio viene subiendo.',
      '2. Formación: máximo 1, retroceso hasta el cuello y máximo 2 al mismo nivel.',
      '3. Confirmación: una vela cierra por debajo del cuello.',
      '4. Resultado: el precio cae hacia el objetivo (altura de la formación); a menudo retestea el cuello antes.'
    ],
    pasosFalla: [
      '3. Ruptura: una vela cierra bajo el cuello y parece confirmar.',
      '4. Falla: el precio se recupera y cierra sobre los máximos. Ruptura falsa: se sale.'
    ]
  }, formaDoblePiso, dibujoDoblePiso, vDoblePiso, true,
  ['Aparece tras una subida', 'Dos máximos a nivel similar (±2 %)', 'Retroceso claro entre los dos máximos', 'El cuello es el mínimo entre ambos máximos',
    'Ninguna vela cruza el cuello ni la resistencia antes de la ruptura', 'Ruptura: cierre por debajo del cuello', 'Sin cierre sobre los máximos']);

  // ---------------------------------------------------------------- 33. HCH Invertido
  formacion({
    id: 'hch-invertido', seccion: 4, orden: 3,
    datos: { tipo: 'formacion', rankings: [{ puesto: 13, de: 39, fallos: 10 }] },
    nombre: 'Hombro Cabeza Hombro Invertido', nombreEn: 'Inverse Head & Shoulders',
    tipo: 'Reversión', sesgo: 'alcista', velas: null, fuerza: 'alta',
    resumen: 'Tres valles tras una caída, el central más profundo; la ruptura del cuello marca el giro alcista.',
    queEs: 'Es la versión de suelo del Hombro Cabeza Hombro. Tras una caída, el precio marca un valle (hombro izquierdo), otro más profundo (cabeza) y un tercero más alto que la cabeza (hombro derecho). La línea que une los dos máximos intermedios es el cuello, y puede estar inclinada. El último valle más alto muestra que los vendedores se agotan; el giro se confirma con un cierre por encima del cuello.',
    reglas: ['Aparece después de una caída', 'Valle HI, valle más profundo C (cabeza) y valle HD más alto que C', 'HD a una altura parecida a HI', 'El cuello une los dos máximos intermedios (puede estar inclinado)', 'Ruptura: un CIERRE por encima del cuello'],
    contexto: 'Necesita una tendencia bajista previa.',
    confirmacion: 'Un cierre por encima del cuello. Es habitual un retesteo del cuello desde arriba.',
    invalidacion: 'Un cierre por debajo del hombro derecho (HD), el criterio conservador. Un cierre bajo la cabeza la anula por completo.',
    objetivo: 'La distancia de la cabeza al cuello, proyectada hacia arriba desde el punto de ruptura.',
    direccion: { flecha: '↑', texto: 'Suele subir tras cerrar sobre el cuello, aproximadamente la altura de la formación.' },
    errores: ['Comprar antes de que el precio cierre sobre el cuello', 'Ver la formación en cualquier serie de tres valles sin caída previa', 'Medir mal el objetivo cuando el cuello está inclinado'],
    relacionados: ['hch', 'doble-piso', 'triple-piso'],
    pasos: [
      '1. Contexto: el precio viene de una caída.',
      '2. Formación: hombro izquierdo, cabeza más profunda y hombro derecho más alto; el cuello une los máximos intermedios.',
      '3. Confirmación: una vela cierra por encima del cuello.',
      '4. Resultado: el precio sube hacia el objetivo (altura de la cabeza al cuello); a menudo retestea el cuello antes.'
    ],
    pasosFalla: [
      '3. Ruptura: una vela cierra sobre el cuello y parece confirmar.',
      '4. Falla: el precio vuelve a caer y cierra bajo el hombro derecho. Ruptura falsa: se sale.'
    ]
  }, formaHCHI, dibujoHCHI, vHCHI, false);

  // ---------------------------------------------------------------- 34. Hombro Cabeza Hombro
  formacion({
    id: 'hch', seccion: 4, orden: 4,
    datos: { tipo: 'formacion', rankings: [{ puesto: 9, de: 36, fallos: 10 }] },
    nombre: 'Hombro Cabeza Hombro', nombreEn: 'Head & Shoulders',
    tipo: 'Reversión', sesgo: 'bajista', velas: null, fuerza: 'alta',
    resumen: 'Tres picos tras una subida, el central más alto; la ruptura del cuello marca el giro bajista.',
    queEs: 'Es una de las formaciones de giro más conocidas. Tras una subida, el precio marca un pico (hombro izquierdo), luego otro más alto (cabeza) y después uno más bajo que la cabeza (hombro derecho). La línea que une los mínimos entre esos picos es el cuello. Mientras el precio no rompa el cuello, la formación no está completa; el giro se confirma con un cierre por debajo de él.',
    reglas: ['Aparece después de una subida', 'Pico HI, pico más alto C (cabeza) y pico HD más bajo que la cabeza', 'Los hombros están a una altura parecida', 'El cuello une los dos mínimos intermedios (puede estar inclinado)', 'Ruptura: un CIERRE por debajo del cuello'],
    contexto: 'Necesita una tendencia alcista previa: es un techo que agota esa subida.',
    confirmacion: 'Un cierre por debajo del cuello. Es habitual un retesteo del cuello desde abajo.',
    invalidacion: 'Un cierre por encima del hombro derecho (HD), el criterio conservador. Un cierre por encima de la cabeza la anula por completo.',
    objetivo: 'La distancia de la cabeza al cuello, proyectada hacia abajo desde el punto de ruptura.',
    direccion: { flecha: '↓', texto: 'Suele caer tras cerrar bajo el cuello, aproximadamente la altura de la formación.' },
    errores: ['Vender antes de que el precio cierre bajo el cuello', 'Ver HCH en cualquier serie de tres picos sin subida previa', 'Olvidar que el cuello puede estar inclinado y medir mal el objetivo'],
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
    ]
  }, formaHCHI, dibujoHCHI, vHCHI, true,
  ['Aparece tras una subida', 'La cabeza (C) es más alta que ambos hombros', 'Hombros a altura parecida', 'El cuello une los dos mínimos intermedios',
    'Ninguna vela cruza el cuello antes de la ruptura', 'Ruptura: cierre por debajo del cuello', 'Sin cierre sobre el hombro derecho']);

  // ---------------------------------------------------------------- 35. Triple Piso
  formacion({
    id: 'triple-piso', seccion: 4, orden: 5,
    datos: { tipo: 'formacion', rankings: [{ puesto: 12, de: 39, fallos: 16 }] },
    nombre: 'Triple Piso', nombreEn: 'Triple Bottom',
    tipo: 'Reversión', sesgo: 'alcista', velas: null, fuerza: 'alta',
    resumen: 'Tres mínimos al mismo nivel: el soporte aguanta tres veces y el precio rompe el cuello al alza.',
    queEs: 'Es como un Doble Piso con un intento más. Tras una caída, el precio toca tres veces el mismo soporte y rebota cada vez, formando una base amplia. Entre los mínimos quedan dos máximos; el cuello se traza en el mayor de ellos. Cuantas más veces aguanta un soporte, más relevante es su ruptura al alza cuando finalmente ocurre.',
    reglas: ['Aparece después de una caída', 'Tres mínimos a un nivel similar', 'Dos máximos intermedios; el cuello es el mayor de ellos', 'Base amplia (varias semanas o muchas velas)', 'Ruptura: un CIERRE por encima del cuello'],
    contexto: 'Necesita una caída previa.',
    confirmacion: 'Un cierre por encima del cuello.',
    invalidacion: 'Un cierre por debajo de los mínimos.',
    objetivo: 'La altura de la formación (cuello − mínimos), proyectada hacia arriba desde la ruptura.',
    direccion: { flecha: '↑', texto: 'Suele subir tras cerrar sobre el cuello, aproximadamente la altura de la base.' },
    errores: ['Comprar en el tercer mínimo sin esperar la ruptura', 'Trazar el cuello en el máximo más bajo en lugar del más alto', 'Confundirlo con un rango lateral que todavía no ha roto'],
    relacionados: ['triple-techo', 'doble-piso', 'rebote-soporte'],
    pasos: [
      '1. Contexto: el precio viene cayendo.',
      '2. Formación: tres mínimos en el mismo soporte y dos máximos intermedios; el cuello está en el mayor.',
      '3. Confirmación: una vela cierra por encima del cuello.',
      '4. Resultado: el precio sube hacia el objetivo (altura de la base).'
    ],
    pasosFalla: [
      '3. Ruptura: una vela cierra sobre el cuello y parece confirmar.',
      '4. Falla: el precio vuelve a caer y cierra bajo los mínimos: se sale.'
    ]
  }, formaTriplePiso, dibujoTriplePiso, vTriplePiso, false);

  // ---------------------------------------------------------------- 36. Triple Techo
  formacion({
    id: 'triple-techo', seccion: 4, orden: 6,
    datos: { tipo: 'formacion', rankings: [{ puesto: 24, de: 36, fallos: 23 }] },
    nombre: 'Triple Techo', nombreEn: 'Triple Top',
    tipo: 'Reversión', sesgo: 'bajista', velas: null, fuerza: 'alta',
    resumen: 'Tres máximos al mismo nivel: la resistencia aguanta tres veces y el precio rompe el cuello a la baja.',
    queEs: 'Es el espejo del Triple Piso y es más raro que el Doble Techo. Tras una subida, el precio choca tres veces contra la misma resistencia. Entre los máximos quedan dos mínimos; el cuello se traza en el menor de ellos. Cuando el precio cierra por debajo del cuello, los compradores han fallado tres veces y el giro se confirma.',
    reglas: ['Aparece después de una subida', 'Tres máximos a un nivel similar', 'Dos mínimos intermedios; el cuello es el menor de ellos', 'Más raro que el Doble Techo', 'Ruptura: un CIERRE por debajo del cuello'],
    contexto: 'Necesita una subida previa.',
    confirmacion: 'Un cierre por debajo del cuello.',
    invalidacion: 'Un cierre por encima de los máximos.',
    objetivo: 'La altura de la formación (máximos − cuello), proyectada hacia abajo desde la ruptura.',
    direccion: { flecha: '↓', texto: 'Suele caer tras cerrar bajo el cuello, aproximadamente la altura de la formación.' },
    errores: ['Vender en el tercer máximo sin esperar la ruptura', 'Trazar el cuello en el mínimo más alto en lugar del más bajo', 'Confundirlo con un rango que aún no ha roto'],
    relacionados: ['triple-piso', 'doble-techo', 'rechazo-resistencia'],
    pasos: [
      '1. Contexto: el precio viene subiendo.',
      '2. Formación: tres máximos en la misma resistencia y dos mínimos intermedios; el cuello está en el menor.',
      '3. Confirmación: una vela cierra por debajo del cuello.',
      '4. Resultado: el precio cae hacia el objetivo (altura de la formación).'
    ],
    pasosFalla: [
      '3. Ruptura: una vela cierra bajo el cuello y parece confirmar.',
      '4. Falla: el precio se recupera y cierra sobre los máximos: se sale.'
    ]
  }, formaTriplePiso, dibujoTriplePiso, vTriplePiso, true,
  ['Aparece tras una subida', 'Tres máximos a nivel similar (±2 %)', 'Dos mínimos intermedios; el cuello es el menor',
    'Ninguna vela cruza el cuello ni la resistencia antes de la ruptura', 'Ruptura: cierre por debajo del cuello', 'Sin cierre sobre los máximos']);

  C.formaHCHI = formaHCHI;
})(globalThis.TE = globalThis.TE || {});
