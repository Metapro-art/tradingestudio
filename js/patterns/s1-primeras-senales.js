/* Sección 1 — Primeras señales. También define el registro de secciones/patrones y helpers comunes. */
(function (TE) {
  'use strict';

  // practica: false -> la sección no entra al quiz (contexto y herramientas)
  TE.secciones = [
    { n: 1, titulo: 'Primeras señales' },
    { n: 2, titulo: 'Señales de dos velas' },
    { n: 3, titulo: 'Secuencias de velas' },
    { n: 4, titulo: 'Reversiones' },
    { n: 5, titulo: 'Continuaciones' },
    { n: 6, titulo: 'Niveles y rupturas' }
  ];
  // Las secciones nuevas (s7…s10) se registran solas: así podrán llegar más tarde (p. ej. tras el login)
  TE.registrarSeccion = function (s) {
    if (!TE.secciones.some(function (x) { return x.n === s.n; })) TE.secciones.push(s);
    TE.secciones.sort(function (a, b) { return a.n - b.n; });
    return s;
  };
  TE.seccionesPractica = function () { return TE.secciones.filter(function (s) { return s.practica !== false; }).map(function (s) { return s.n; }); };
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

  // ---------- helpers compartidos por todas las secciones ----------
  var C = TE.patronesComunes = TE.patronesComunes || {};
  C.NOTA_GAP = 'En cripto y forex (mercados 24 h) los gaps casi no aparecen; ahí se acepta la misma idea sin hueco, mirando solo la posición de los cuerpos.';

  // Directriz de la tendencia previa (orientación alcista: techo bajista sobre los máximos)
  C.directrizPrevia = function (ej, velas, etq, etqEsp) {
    var i0 = ej.patron[0];
    var r = R.rectaExtrema(velas, Math.max(0, i0 - 14), i0, 'techo', 5);
    if (!r || r.a[1] >= r.de[1]) return [];
    return [{ tipo: 'linea', de: r.de, a: r.a, extender: i0 + 1, color: 'estructura', etiqueta: etq, etiquetaEspejo: etqEsp, etiquetaCorta: 'Directriz', paso: 1 }];
  };
  // Puntos «1», «2», «3»… bajo los mínimos de las velas del patrón (orientación alcista)
  C.puntos = function (ej, velas, n) {
    var out = [];
    for (var k = 0; k < n; k++) out.push({ tipo: 'punto', i: ej.patron[0] + k, precio: velas[ej.patron[0] + k].l, texto: String(k + 1), paso: 2 });
    return out;
  };
  // Envolvente en orientación alcista (la bajista es su espejo)
  C.patronEnvolvente = function (rng, ctx) {
    var R0 = ctx.R;
    var b1 = R0 * rng.rango(0.55, 0.95);
    var v1 = G.vela({ o: ctx.P, dir: 'down', rango: b1 + R0 * rng.rango(0.04, 0.3), cuerpo: b1, mechaSup: R0 * rng.rango(0.02, 0.15), mechaInf: R0 * rng.rango(0.02, 0.15) });
    var c2 = v1.o + R0 * rng.rango(0.2, 0.7);
    return { velas: [v1, { o: v1.c, c: c2, h: c2 + R0 * rng.rango(0.02, 0.15), l: v1.c - R0 * rng.rango(0.02, 0.2) }] };
  };
  C.vEnvolvente = function (ej) {
    var i0 = ej.patron[0], v1 = ej.candles[i0], v2 = ej.candles[i0 + 1], sig = ej.candles[ej.iConfirmacion];
    return [
      R.regla('Aparece tras una caída', R.tendenciaBajista(ej.candles, i0, 10)),
      R.regla('Vela 1 bajista', R.bajista(v1)),
      R.regla('Vela 2 alcista', R.alcista(v2)),
      R.regla('El cuerpo de la vela 2 cubre todo el cuerpo de la 1', R.envuelve(v2, v1)),
      R.regla('Confirmación: cierre sobre el máximo de la vela 2', sig && sig.c > v2.h, 'conf', !sig),
      R.regla('Sin cierre bajo el mínimo de la vela 2', R.cierraMas(ej.candles, i0 + 2, v2.l, 'abajo') < 0, 'conf', !sig)
    ];
  };

  // Vela de una sola pieza: cuerpo arriba y mecha inferior larga (martillo) en orientación alcista
  function patronMartillo(rng, ctx) {
    var R1 = ctx.R * rng.rango(1.15, 1.6);
    var cu = rng.rango(0.13, 0.24), ms = rng.rango(0, 0.05);
    return { velas: [G.vela({ o: ctx.P, dir: rng.chance(0.6) ? 'up' : 'down', rango: R1, cuerpo: cu, mechaSup: ms, mechaInf: 1 - cu - ms })] };
  }
  // Cuerpo abajo y mecha superior larga (martillo invertido) en orientación alcista
  function patronMartilloInv(rng, ctx) {
    var R1 = ctx.R * rng.rango(1.15, 1.6);
    var cu = rng.rango(0.13, 0.24), mi = rng.rango(0, 0.05);
    return { velas: [G.vela({ o: ctx.P, dir: rng.chance(0.6) ? 'up' : 'down', rango: R1, cuerpo: cu, mechaSup: 1 - cu - mi, mechaInf: mi })] };
  }
  function patronLibelula(rng, ctx) {
    var R1 = ctx.R * rng.rango(1.1, 1.5);
    var cu = rng.rango(0, 0.05), ms = rng.rango(0, 0.03);
    return { velas: [G.vela({ o: ctx.P, dir: rng.chance(0.5) ? 'up' : 'down', rango: R1, cuerpo: cu, mechaSup: ms, mechaInf: 1 - cu - ms })] };
  }
  function medidaMecha(ej, velas) {
    var i = ej.patron[0], v = velas[i];
    return [{ tipo: 'medida', i: i, pDesde: v.l, pHasta: Math.min(v.o, v.c), etiqueta: 'Mecha ≥ 2× cuerpo', etiquetaCorta: 'Mecha ≥ 2×', paso: 2 }];
  }

  function vMartillo(ej) {
    var i = ej.patron[0], v = ej.candles[i], sig = ej.candles[ej.iConfirmacion];
    var rg = R.rango(v), cu = R.cuerpo(v);
    return [
      R.regla('Aparece tras una caída', R.tendenciaBajista(ej.candles, i, 10)),
      R.regla('Cuerpo pequeño en la parte alta del rango', cu <= rg * 0.35 && R.cuerpoMin(v) >= v.l + rg * 0.6),
      R.regla('Mecha inferior ≥ 2× cuerpo', R.mechaInf(v) >= 2 * cu),
      R.regla('Mecha superior ≤ 10 % del rango', R.mechaSup(v) <= rg * 0.1),
      R.regla('Confirmación: la siguiente cierra sobre el máximo', sig && sig.c > v.h, 'conf', !sig),
      R.regla('Sin cierre bajo el mínimo de la vela', R.cierraMas(ej.candles, i + 1, v.l, 'abajo') < 0, 'conf', !sig)
    ];
  }
  // exigirAlcista: la vela de confirmación debe ser alcista (martillo invertido)
  function vMartilloInv(ej, exigirAlcista) {
    var i = ej.patron[0], v = ej.candles[i], sig = ej.candles[ej.iConfirmacion];
    var rg = R.rango(v), cu = R.cuerpo(v);
    return [
      R.regla('Aparece tras una caída', R.tendenciaBajista(ej.candles, i, 10)),
      R.regla('Cuerpo pequeño en la parte baja del rango', cu <= rg * 0.35 && R.cuerpoMax(v) <= v.l + rg * 0.4),
      R.regla('Mecha superior ≥ 2× cuerpo', R.mechaSup(v) >= 2 * cu),
      R.regla('Mecha inferior ≤ 10 % del rango', R.mechaInf(v) <= rg * 0.1),
      R.regla(exigirAlcista ? 'Confirmación: la siguiente es alcista y cierra sobre su cuerpo' : 'Confirmación: la siguiente cierra sobre su cuerpo',
        sig && sig.c > R.cuerpoMax(v) && (!exigirAlcista || R.alcista(sig)), 'conf', !sig),
      R.regla('Sin cierre bajo el mínimo de la vela', R.cierraMas(ej.candles, i + 1, v.l, 'abajo') < 0, 'conf', !sig)
    ];
  }
  function vLibelula(ej) {
    var i = ej.patron[0], v = ej.candles[i], sig = ej.candles[ej.iConfirmacion], rg = R.rango(v);
    return [
      R.regla('Aparece tras una caída', R.tendenciaBajista(ej.candles, i, 10)),
      R.regla('Apertura ≈ cierre (cuerpo ≤ 10 % del rango)', R.cuerpo(v) <= rg * 0.1),
      R.regla('Sin mecha superior: abre y cierra en el máximo', R.mechaSup(v) <= rg * 0.05),
      R.regla('Mecha inferior larga', R.mechaInf(v) >= rg * 0.7),
      R.regla('Confirmación: la siguiente cierra sobre su máximo', sig && sig.c > v.h, 'conf', !sig),
      R.regla('Sin cierre bajo su mínimo', R.cierraMas(ej.candles, i + 1, v.l, 'abajo') < 0, 'conf', !sig)
    ];
  }
  C.vMartillo = vMartillo; C.vMartilloInv = vMartilloInv; C.vLibelula = vLibelula;

  var nivel1 = function (pv) { return { confirmar: pv[0].h, invalidacion: pv[0].l }; };

  // ---------------------------------------------------------------- 1. Envolvente Alcista
  TE.registrar({
    id: 'envolvente-alcista', seccion: 1, orden: 1,
    nombre: 'Envolvente Alcista', nombreEn: 'Bullish Engulfing',
    tipo: 'Reversión', sesgo: 'alcista', velas: 2, fuerza: 'alta',
    resumen: 'Tras una caída, una vela verde cuyo cuerpo cubre por completo el cuerpo rojo anterior.',
    queEs: 'Son dos velas al final de una caída. La primera es bajista; la segunda es alcista y su cuerpo cubre por completo el de la primera. En una sola sesión los compradores recuperan todo lo que perdió la vela anterior y algo más, lo que suele marcar un cambio de control. Cuanto más grande sea la segunda vela frente a la primera, más clara es la señal.',
    reglas: ['Aparece después de una caída', 'Vela 1 bajista', 'Vela 2 alcista', 'El cuerpo de la vela 2 cubre todo el cuerpo de la vela 1 (las mechas no cuentan)'],
    contexto: 'Necesita una tendencia bajista previa; en mitad de un rango pierde valor.',
    confirmacion: 'Una vela posterior cierra por encima del máximo de la vela 2.',
    invalidacion: 'Un cierre por debajo del mínimo de la vela 2.',
    objetivo: 'Sin objetivo medido: la resistencia más cercana o una relación 2:1 sobre el riesgo (entrada − mínimo de la vela 2).',
    direccion: { flecha: '↑', texto: 'Suele girar al alza si el precio cierra sobre el máximo de la vela envolvente.' },
    errores: [
      'Contar las mechas: lo que debe quedar cubierto es el CUERPO de la vela 1',
      'Operarla sin una caída previa',
      'Confundirla con la Línea Penetrante, donde la vela 2 no supera la apertura de la 1'
    ],
    relacionados: ['envolvente-bajista', 'linea-penetrante', 'harami-alcista'],
    pasos: [
      '1. Contexto: el precio viene cayendo bajo una directriz bajista.',
      '2. Formación: una vela verde cubre por completo el cuerpo de la vela roja anterior.',
      '3. Confirmación: la vela siguiente cierra por encima del máximo de la vela envolvente.',
      '4. Resultado: el precio gira al alza; el stop va bajo el mínimo de la vela 2.'
    ],
    pasosFalla: [
      '3. Sin confirmación: no hay cierre sobre el máximo de la vela envolvente.',
      '4. Falla: el precio cierra bajo el mínimo de la vela 2. Señal invalidada: se sale.'
    ],
    build: function (rng, opts) {
      return G.ejemploVelas(rng, opts, {
        n: 2, previa: 'baja', sesgo: 'alcista', patron: C.patronEnvolvente,
        niveles: function (pv) { return { confirmar: pv[1].h, invalidacion: pv[1].l }; },
        dibujo: function (ej, velas) { return C.puntos(ej, velas, 2).concat(C.directrizPrevia(ej, velas, 'Directriz bajista', 'Directriz alcista')); }
      });
    },
    validar: C.vEnvolvente
  });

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
        n: 1, previa: 'baja', sesgo: 'alcista', pasoInvalidacion: 2,
        etiquetaInvalidacion: 'Soporte · invalidación', etiquetaInvalidacionCorta: 'Invalidación',
        patron: patronMartillo, niveles: nivel1, dibujo: medidaMecha
      });
    },
    validar: vMartillo
  });

  // ---------------------------------------------------------------- 3. Martillo Invertido
  TE.registrar({
    id: 'martillo-invertido', seccion: 1, orden: 3,
    datos: { tipo: 'vela', pct: 65, resultado: 'Continuación bajista', nota: 'Es decir: la mayoría de las veces NO giró al alza. Sin confirmación no vale.' },
    nombre: 'Martillo Invertido', nombreEn: 'Inverted Hammer',
    tipo: 'Reversión', sesgo: 'alcista', velas: 1, fuerza: 'baja',
    resumen: 'Cuerpo pequeño abajo y mecha superior larga tras una caída. Solo vale si se confirma.',
    queEs: 'Es una sola vela que aparece después de una caída. Los compradores empujan el precio con fuerza hacia arriba (la mecha superior larga), aunque al cierre los vendedores lo devuelven cerca de la apertura. Lo importante es que, por primera vez en mucho tiempo, alguien se atrevió a comprar. Por sí sola es una señal débil: solo cuenta si la vela siguiente confirma el giro.',
    reglas: [
      'Aparece después de una caída',
      'Cuerpo pequeño en la parte baja del rango',
      'Mecha superior de al menos 2 veces el cuerpo',
      'Mecha inferior mínima o inexistente',
      'Señal débil por sí sola: necesita confirmación'
    ],
    contexto: 'Necesita una tendencia bajista previa. La misma forma tras una subida es una Estrella Fugaz.',
    confirmacion: 'La vela siguiente es alcista y cierra por encima de su cuerpo; mejor aún si cierra sobre su máximo.',
    invalidacion: 'Un cierre por debajo del mínimo del martillo invertido.',
    objetivo: 'Sin objetivo medido: la resistencia más cercana o una relación 2:1 sobre el riesgo.',
    direccion: { flecha: '↑', texto: 'Puede girar al alza, pero solo si la vela siguiente confirma con un cierre alcista sobre su cuerpo.' },
    errores: [
      'Comprarlo sin confirmación: en el estudio de Bulkowski siguió cayendo el 65 % de las veces',
      'Confundirlo con la Estrella Fugaz: misma forma, pero tras una subida',
      'Aceptar una mecha superior corta'
    ],
    relacionados: ['estrella-fugaz', 'martillo', 'doji-lapida'],
    pasos: [
      '1. Contexto: el precio viene cayendo.',
      '2. Formación: aparece una vela con mecha superior larga; los compradores lo intentan, pero aún no ganan.',
      '3. Confirmación: la vela siguiente es alcista y cierra por encima de su cuerpo (aquí, sobre su máximo).',
      '4. Resultado: el precio gira al alza; el stop va bajo el mínimo del martillo invertido.'
    ],
    pasosFalla: [
      '3. Sin confirmación: la vela siguiente no consigue cerrar por encima.',
      '4. Falla: el precio cierra bajo el mínimo de la vela. Era solo un intento: se sale.'
    ],
    build: function (rng, opts) {
      return G.ejemploVelas(rng, opts, {
        n: 1, previa: 'baja', sesgo: 'alcista', patron: patronMartilloInv, niveles: nivel1,
        dibujo: function (ej) {
          return [{ tipo: 'marca', i: ej.patron[0], lado: 'arriba', texto: 'Necesita confirmación', textoCorta: 'Confirmar', paso: 2 }];
        }
      });
    },
    validar: function (ej) { return vMartilloInv(ej, true); }
  });

  // ---------------------------------------------------------------- 4. Estrella Fugaz
  TE.registrar({
    id: 'estrella-fugaz', seccion: 1, orden: 4,
    nombre: 'Estrella Fugaz', nombreEn: 'Shooting Star',
    tipo: 'Reversión', sesgo: 'bajista', velas: 1, fuerza: 'media',
    resumen: 'Tras una subida, vela de cuerpo pequeño abajo con una mecha superior muy larga.',
    queEs: 'Es una sola vela que aparece después de una subida. Los compradores llevan el precio muy arriba durante la sesión, pero los vendedores lo devuelven cerca de la apertura. Queda un cuerpo pequeño abajo y una mecha superior larga: el mercado rechazó los precios altos. Tiene la misma forma que el Martillo Invertido; lo que la convierte en señal bajista es que aparece arriba, tras la subida.',
    reglas: [
      'Aparece después de una subida',
      'Cuerpo pequeño en la parte baja del rango',
      'Mecha superior de al menos 2 veces el cuerpo',
      'Mecha inferior muy corta o inexistente'
    ],
    contexto: 'Necesita una tendencia alcista previa. La misma forma tras una caída es un Martillo Invertido.',
    confirmacion: 'La vela siguiente cierra por debajo del mínimo de la estrella.',
    invalidacion: 'Un cierre por encima del máximo de la estrella (la punta de la mecha).',
    objetivo: 'Sin objetivo medido: el soporte más cercano o una relación 2:1 sobre el riesgo (máximo de la estrella − entrada).',
    direccion: { flecha: '↓', texto: 'Suele girar a la baja si la vela siguiente cierra bajo su mínimo.' },
    errores: [
      'Confundirla con el Martillo Invertido: misma forma, pero tras una caída',
      'Vender sin esperar la confirmación',
      'Ignorar la resistencia: es más fiable si la mecha toca una resistencia previa'
    ],
    relacionados: ['martillo-invertido', 'hombre-colgado', 'doji-lapida'],
    pasos: [
      '1. Contexto: el precio viene subiendo.',
      '2. Formación: aparece la estrella; su mecha larga marca una resistencia en su máximo.',
      '3. Confirmación: la vela siguiente cierra por debajo del mínimo de la estrella.',
      '4. Resultado: el precio gira a la baja; el stop va sobre el máximo de la estrella.'
    ],
    pasosFalla: [
      '3. Sin confirmación: la vela siguiente no cierra bajo el mínimo de la estrella.',
      '4. Falla: el precio cierra sobre el máximo de la estrella. Señal invalidada: se sale.'
    ],
    build: function (rng, opts) {
      return G.ejemploVelas(rng, opts, {
        n: 1, previa: 'baja', sesgo: 'bajista', pasoInvalidacion: 2,
        etiquetaInvalidacion: 'Soporte · invalidación', etiquetaInvalidacionEspejo: 'Resistencia · invalidación', etiquetaInvalidacionCorta: 'Invalidación',
        patron: patronMartillo, niveles: nivel1, dibujo: medidaMecha
      });
    },
    validar: function (ej) {
      return R.validarComo(ej, vMartillo, ['Aparece tras una subida', 'Cuerpo pequeño en la parte baja del rango', 'Mecha superior ≥ 2× cuerpo',
        'Mecha inferior ≤ 10 % del rango', 'Confirmación: la siguiente cierra bajo el mínimo', 'Sin cierre sobre el máximo de la vela']);
    }
  });

  // ---------------------------------------------------------------- 5. Hombre Colgado
  TE.registrar({
    id: 'hombre-colgado', seccion: 1, orden: 5,
    nombre: 'Hombre Colgado', nombreEn: 'Hanging Man',
    tipo: 'Reversión', sesgo: 'bajista', velas: 1, fuerza: 'baja',
    resumen: 'Misma forma que el Martillo, pero tras una subida: aviso de agotamiento comprador.',
    queEs: 'Tiene exactamente la forma del Martillo: cuerpo pequeño arriba y mecha inferior larga. La diferencia es el contexto: aparece al final de una subida. Esa mecha muestra que durante la sesión hubo ventas fuertes; aunque los compradores recuperaron, ya no tienen el control absoluto. Es una señal débil que necesita confirmación bajista.',
    reglas: [
      'Aparece después de una subida',
      'Misma forma que el Martillo: cuerpo pequeño en la parte alta',
      'Mecha inferior de al menos 2 veces el cuerpo',
      'Mecha superior muy corta o inexistente'
    ],
    contexto: 'Necesita una tendencia alcista previa. La misma forma tras una caída es un Martillo.',
    confirmacion: 'La vela siguiente cierra por debajo del cuerpo del hombre colgado.',
    invalidacion: 'Un cierre por encima del máximo del hombre colgado.',
    objetivo: 'Sin objetivo medido: el soporte más cercano o una relación 2:1 sobre el riesgo.',
    direccion: { flecha: '↓', texto: 'Puede girar a la baja si la vela siguiente cierra por debajo de su cuerpo.' },
    errores: [
      'Confundirlo con el Martillo: la forma es la misma, decide el contexto',
      'Vender solo por la forma, sin confirmación',
      'Ignorar que es de las señales bajistas más débiles'
    ],
    relacionados: ['martillo', 'estrella-fugaz', 'envolvente-bajista'],
    pasos: [
      '1. Contexto: el precio viene subiendo.',
      '2. Formación: aparece una vela con forma de martillo en lo alto; hubo ventas fuertes durante la sesión.',
      '3. Confirmación: la vela siguiente cierra por debajo de su cuerpo.',
      '4. Resultado: el precio gira a la baja; el stop va sobre su máximo.'
    ],
    pasosFalla: [
      '3. Sin confirmación: la vela siguiente no cierra bajo su cuerpo.',
      '4. Falla: el precio cierra sobre su máximo. La subida sigue: se sale.'
    ],
    build: function (rng, opts) {
      return G.ejemploVelas(rng, opts, {
        n: 1, previa: 'baja', sesgo: 'bajista', patron: patronMartilloInv,
        niveles: function (pv) { return { confirmar: R.cuerpoMax(pv[0]), invalidacion: pv[0].l }; },
        dibujo: function (ej) {
          return [{ tipo: 'marca', i: ej.patron[0], lado: 'abajo', texto: 'Misma forma que el Martillo', textoCorta: 'Forma de martillo', color: 'resaltar', paso: 2 }];
        }
      });
    },
    validar: function (ej) {
      return R.validarComo(ej, function (e) { return vMartilloInv(e, false); }, ['Aparece tras una subida', 'Cuerpo pequeño en la parte alta del rango',
        'Mecha inferior ≥ 2× cuerpo', 'Mecha superior ≤ 10 % del rango', 'Confirmación: la siguiente cierra bajo su cuerpo', 'Sin cierre sobre su máximo']);
    }
  });

  // ---------------------------------------------------------------- 6. Doji Libélula
  TE.registrar({
    id: 'doji-libelula', seccion: 1, orden: 6,
    nombre: 'Doji Libélula', nombreEn: 'Dragonfly Doji',
    tipo: 'Reversión', sesgo: 'alcista', velas: 1, fuerza: 'media',
    resumen: 'Abre y cierra en el máximo con una mecha inferior larga: rechazo claro de los precios bajos.',
    queEs: 'Es un doji (apertura y cierre casi iguales) con forma de «T». El precio cae mucho durante la sesión, pero termina exactamente donde empezó, en el máximo. Tras una caída o sobre un soporte indica que los vendedores agotaron su empuje y que los compradores defendieron el nivel. Como todo doji, señala indecisión y necesita confirmación.',
    reglas: [
      'Apertura ≈ cierre ≈ máximo (cuerpo ≤ 10 % del rango)',
      'Sin mecha superior',
      'Mecha inferior larga',
      'Tras una caída o sobre un soporte'
    ],
    contexto: 'Necesita una caída previa o un soporte claro; en mitad de un rango no dice mucho.',
    confirmacion: 'La vela siguiente cierra por encima del máximo del doji.',
    invalidacion: 'Un cierre por debajo del mínimo del doji.',
    objetivo: 'Sin objetivo medido: la resistencia más cercana o una relación 2:1 sobre el riesgo.',
    direccion: { flecha: '↑', texto: 'Suele girar al alza si la vela siguiente cierra sobre su máximo.' },
    errores: [
      'Tomar cualquier doji como señal: importa que aparezca tras una caída o en soporte',
      'Confundirlo con el Martillo: aquí casi no hay cuerpo',
      'No esperar la vela de confirmación'
    ],
    relacionados: ['doji-lapida', 'martillo', 'estrella-doji-manana'],
    pasos: [
      '1. Contexto: el precio viene cayendo.',
      '2. Formación: doji libélula; la mecha inferior larga marca un soporte en su mínimo.',
      '3. Confirmación: la vela siguiente cierra por encima del máximo del doji.',
      '4. Resultado: el precio gira al alza; el stop va bajo el mínimo del doji.'
    ],
    pasosFalla: [
      '3. Sin confirmación: la vela siguiente no logra cerrar sobre el doji.',
      '4. Falla: el precio cierra bajo el mínimo del doji y pierde el soporte: se sale.'
    ],
    build: function (rng, opts) {
      return G.ejemploVelas(rng, opts, {
        n: 1, previa: 'baja', sesgo: 'alcista', pasoInvalidacion: 2,
        etiquetaInvalidacion: 'Soporte · invalidación', etiquetaInvalidacionCorta: 'Invalidación',
        patron: patronLibelula, niveles: nivel1
      });
    },
    validar: vLibelula
  });

  // ---------------------------------------------------------------- 7. Doji Lápida
  TE.registrar({
    id: 'doji-lapida', seccion: 1, orden: 7,
    nombre: 'Doji Lápida', nombreEn: 'Gravestone Doji',
    tipo: 'Reversión', sesgo: 'bajista', velas: 1, fuerza: 'media',
    resumen: 'Abre y cierra en el mínimo con una mecha superior larga: rechazo claro de los precios altos.',
    queEs: 'Es un doji con forma de «T» invertida. El precio sube mucho durante la sesión, pero termina exactamente donde empezó, en el mínimo. Tras una subida indica que los compradores no pudieron sostener los precios altos y que los vendedores recuperaron todo el terreno. Señala indecisión y necesita confirmación bajista.',
    reglas: [
      'Apertura ≈ cierre ≈ mínimo (cuerpo ≤ 10 % del rango)',
      'Sin mecha inferior',
      'Mecha superior larga',
      'Tras una subida o bajo una resistencia'
    ],
    contexto: 'Necesita una subida previa o una resistencia clara.',
    confirmacion: 'La vela siguiente cierra por debajo del mínimo del doji.',
    invalidacion: 'Un cierre por encima del máximo del doji.',
    objetivo: 'Sin objetivo medido: el soporte más cercano o una relación 2:1 sobre el riesgo.',
    direccion: { flecha: '↓', texto: 'Suele girar a la baja si la vela siguiente cierra bajo su mínimo.' },
    errores: [
      'Tomar cualquier doji como señal: importa que aparezca tras una subida',
      'Confundirlo con la Estrella Fugaz: aquí casi no hay cuerpo',
      'No esperar la confirmación'
    ],
    relacionados: ['doji-libelula', 'estrella-fugaz', 'estrella-doji-tarde'],
    pasos: [
      '1. Contexto: el precio viene subiendo.',
      '2. Formación: doji lápida; la mecha superior larga marca una resistencia en su máximo.',
      '3. Confirmación: la vela siguiente cierra por debajo del mínimo del doji.',
      '4. Resultado: el precio gira a la baja; el stop va sobre el máximo del doji.'
    ],
    pasosFalla: [
      '3. Sin confirmación: la vela siguiente no cierra bajo el doji.',
      '4. Falla: el precio cierra sobre el máximo del doji: se sale.'
    ],
    build: function (rng, opts) {
      return G.ejemploVelas(rng, opts, {
        n: 1, previa: 'baja', sesgo: 'bajista', pasoInvalidacion: 2,
        etiquetaInvalidacion: 'Soporte · invalidación', etiquetaInvalidacionEspejo: 'Resistencia · invalidación', etiquetaInvalidacionCorta: 'Invalidación',
        patron: patronLibelula, niveles: nivel1
      });
    },
    validar: function (ej) {
      return R.validarComo(ej, vLibelula, ['Aparece tras una subida', 'Apertura ≈ cierre (cuerpo ≤ 10 % del rango)', 'Sin mecha inferior: abre y cierra en el mínimo',
        'Mecha superior larga', 'Confirmación: la siguiente cierra bajo su mínimo', 'Sin cierre sobre su máximo']);
    }
  });
})(globalThis.TE = globalThis.TE || {});
