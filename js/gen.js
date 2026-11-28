/* gen.js — PRNG con semilla y constructores de velas y tramos.
   Todo trabaja con velas { o, h, l, c } sin fechas. */
(function (TE) {
  'use strict';

  // ---------- PRNG ----------
  function mulberry32(seed) {
    var a = seed >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function crearRng(seed) {
    var f = mulberry32(seed);
    var r = {
      seed: seed,
      next: f,
      rango: function (a, b) { return a + (b - a) * f(); },
      entero: function (a, b) { return Math.floor(a + (b - a + 1) * f()); },
      elegir: function (arr) { return arr[Math.floor(f() * arr.length)]; },
      chance: function (p) { return f() < p; },
      // ruido aproximadamente normal (media 0, desv. 1)
      normal: function () { return (f() + f() + f() + f() - 2) * 1.732; }
    };
    return r;
  }

  function r2(x) { return Math.round(x * 100) / 100; }

  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }

  // ---------- vela exacta ----------
  // Proporciones sobre el rango. Ancla: o (apertura). dir 'up' | 'down'.
  function vela(p) {
    var R = p.rango;
    var s = (p.cuerpo || 0) + (p.mechaSup || 0) + (p.mechaInf || 0);
    var cu = (p.cuerpo || 0) / s, ms = (p.mechaSup || 0) / s, mi = (p.mechaInf || 0) / s;
    var o = p.o, c, h, l;
    if (p.dir === 'up') {
      l = o - mi * R; c = o + cu * R; h = c + ms * R;
    } else {
      h = o + ms * R; c = o - cu * R; l = c - mi * R;
    }
    return { o: o, h: h, l: l, c: c };
  }

  // Vela anclada por su mínimo (útil para martillos, dojis, etc.)
  function velaDesdeMinimo(p) {
    var R = p.rango;
    var s = (p.cuerpo || 0) + (p.mechaSup || 0) + (p.mechaInf || 0);
    var cu = (p.cuerpo || 0) / s, mi = (p.mechaInf || 0) / s;
    var l = p.l, bajo = l + mi * R, alto = bajo + cu * R;
    var o = p.dir === 'up' ? bajo : alto;
    var c = p.dir === 'up' ? alto : bajo;
    return { o: o, h: l + R, l: l, c: c };
  }

  // ---------- tramo con ruido ----------
  // Devuelve n cierres que van de 'desde' (cierre previo) a 'hasta' (último cierre).
  // Puente browniano: los extremos son exactos.
  function cierresPuente(rng, desde, hasta, n, vol) {
    var w = [0];
    for (var k = 1; k <= n; k++) w.push(w[k - 1] + rng.normal() * vol);
    var out = [];
    for (var j = 1; j <= n; j++) {
      var t = j / n;
      var lin = desde + (hasta - desde) * t;
      out.push(lin + (w[j] - t * w[n]));
    }
    return out;
  }

  // Envuelve cierres en velas: apertura = cierre previo, mechas aleatorias.
  function velasDesdeCierres(rng, c0, cierres, opts) {
    opts = opts || {};
    var mecha = opts.mecha || 0.5;      // tamaño típico de mecha (precio)
    var res = [];
    var prev = c0;
    for (var i = 0; i < cierres.length; i++) {
      var o = prev, c = cierres[i];
      var cuerpo = Math.abs(c - o);
      // cuerpo mínimo visible
      if (cuerpo < mecha * 0.15) {
        c = o + (rng.chance(0.5) ? 1 : -1) * mecha * rng.rango(0.15, 0.4);
        cierres[i] = c;
      }
      var h = Math.max(o, c) + Math.abs(rng.normal()) * mecha * rng.rango(0.2, 0.9);
      var l = Math.min(o, c) - Math.abs(rng.normal()) * mecha * rng.rango(0.2, 0.9);
      res.push({ o: o, h: h, l: l, c: c });
      prev = c;
    }
    return res;
  }

  // tramo(rng, desde, hasta, n, opts): n velas desde el cierre 'desde' hasta 'hasta'.
  function tramo(rng, desde, hasta, n, opts) {
    opts = opts || {};
    var vol = opts.vol != null ? opts.vol : Math.abs(hasta - desde) / n * 0.9 + desde * 0.004;
    var cierres = cierresPuente(rng, desde, hasta, n, vol);
    return velasDesdeCierres(rng, desde, cierres, { mecha: opts.mecha || vol * 0.9 });
  }

  // ---------- por pivotes ----------
  // pivotes: [{ i, p }] con índices absolutos dentro del bloque (0..N-1).
  // Pivote máximo -> h = p exacto; pivote mínimo -> l = p exacto.
  // Entre pivotes, ninguna vela supera el mayor ni perfora el menor de los dos.
  // opts.limites(i) -> { max, min } (líneas del patrón) se respeta en todas las velas.
  // opts.c0: cierre previo al bloque. opts.vol, opts.mecha.
  function porPivotes(rng, pivotes, opts) {
    opts = opts || {};
    var N = pivotes[pivotes.length - 1].i + 1;
    var vol = opts.vol || 0.5;
    var mecha = opts.mecha || vol;
    var lim = opts.limites || function () { return {}; };
    var tipos = pivotes.map(function (pv, k) {
      var ant = pivotes[k - 1], sig = pivotes[k + 1];
      var ref = ant ? ant.p : (sig ? sig.p : pv.p);
      var ref2 = sig ? sig.p : ref;
      if (pv.p >= ref && pv.p >= ref2) return 'max';
      if (pv.p <= ref && pv.p <= ref2) return 'min';
      return pv.tipo || 'pasa';
    });
    pivotes.forEach(function (pv, k) { if (pv.tipo) tipos[k] = pv.tipo; });

    // 1) objetivo de cierre en cada pivote (un poco por dentro del extremo)
    var tgt = {};
    pivotes.forEach(function (pv, k) {
      var d = mecha * rng.rango(0.25, 0.7);
      tgt[pv.i] = tipos[k] === 'max' ? pv.p - d : tipos[k] === 'min' ? pv.p + d : pv.p;
    });

    // 2) cierres por puentes entre pivotes
    var cierres = new Array(N);
    var desde = opts.c0 != null ? opts.c0 : tgt[pivotes[0].i];
    var iAnt = -1;
    pivotes.forEach(function (pv) {
      var n = pv.i - iAnt;
      var seg = cierresPuente(rng, desde, tgt[pv.i], n, vol);
      for (var j = 0; j < n; j++) cierres[iAnt + 1 + j] = seg[j];
      desde = tgt[pv.i]; iAnt = pv.i;
    });

    // envolvente de cada vela según el segmento de pivotes que la contiene
    function envolvente(i) {
      for (var k = 0; k < pivotes.length; k++) {
        if (pivotes[k].i === i) {
          var a = pivotes[k - 1], b = pivotes[k + 1];
          var t = tipos[k];
          var vecinos = [a, b].filter(Boolean).map(function (x) { return x.p; });
          return {
            max: t === 'max' ? pivotes[k].p : Math.max.apply(null, vecinos.concat([pivotes[k].p])),
            min: t === 'min' ? pivotes[k].p : Math.min.apply(null, vecinos.concat([pivotes[k].p])),
            pivote: t, p: pivotes[k].p
          };
        }
        if (pivotes[k].i > i) {
          var pa = k > 0 ? pivotes[k - 1].p : (opts.c0 != null ? opts.c0 : pivotes[k].p);
          var pb = pivotes[k].p;
          var m = mecha * 0.08;
          return { max: Math.max(pa, pb) - m, min: Math.min(pa, pb) + m };
        }
      }
      return {};
    }

    // 3) construir velas respetando límites
    var res = [];
    var prev = opts.c0 != null ? opts.c0 : cierres[0];
    for (var i = 0; i < N; i++) {
      var env = envolvente(i), L = lim(i) || {}, L2 = lim(i + 1) || {};
      var hi = Math.min(env.max != null ? env.max : Infinity, L.max != null ? L.max : Infinity);
      var lo = Math.max(env.min != null ? env.min : -Infinity, L.min != null ? L.min : -Infinity);
      // el cierre también debe quedar dentro de los límites de la vela siguiente
      var marg = Math.min(mecha * 0.12, (hi - lo) * 0.2);
      var chi = Math.min(hi, L2.max != null ? L2.max : Infinity) - marg;
      var clo = Math.max(lo, L2.min != null ? L2.min : -Infinity) + marg;
      if (i === N - 1 && opts.cierreFinalLibre) { chi = hi - marg; clo = lo + marg; }
      var o = prev;
      var c = clamp(cierres[i], Math.min(clo, chi), Math.max(clo, chi));
      if (Math.abs(c - o) < mecha * 0.1) {
        var dirc = c >= o ? 1 : -1;
        var alt = o + dirc * mecha * 0.25;
        if (alt > chi || alt < clo) alt = o - dirc * mecha * 0.25;
        c = clamp(alt, Math.min(clo, chi), Math.max(clo, chi));
      }
      var h = Math.max(o, c) + Math.abs(rng.normal()) * mecha * rng.rango(0.2, 0.8);
      var l = Math.min(o, c) - Math.abs(rng.normal()) * mecha * rng.rango(0.2, 0.8);
      h = Math.min(h, hi); l = Math.max(l, lo);
      if (env.pivote === 'max') h = env.p;
      if (env.pivote === 'min') l = env.p;
      h = Math.max(h, o, c); l = Math.min(l, o, c);
      res.push({ o: o, h: h, l: l, c: c });
      prev = c;
    }
    return res;
  }

  // ---------- utilidades de ejemplo ----------
  function precioBase(rng) { return r2(rng.rango(20, 200)); }

  // Redondea a 2 decimales manteniendo apertura = cierre previo (salvo gaps)
  function redondear(velas, gaps) {
    var g = {};
    (gaps || []).forEach(function (i) { g[i] = true; });
    var out = [];
    for (var i = 0; i < velas.length; i++) {
      var v = velas[i];
      var o = (i > 0 && !g[i]) ? out[i - 1].c : r2(v.o);
      var c = r2(v.c);
      var h = Math.max(r2(v.h), o, c);
      var l = Math.min(r2(v.l), o, c);
      out.push({ o: o, h: h, l: l, c: c });
    }
    return out;
  }

  // Espejo vertical: convierte un ejemplo alcista en bajista (o al revés).
  // Sfijo: eje de reflexión impuesto (p. ej. para reflejar el marco mayor igual que el menor)
  function espejo(ej, Sfijo) {
    var lo = Infinity, hi = -Infinity;
    ej.candles.forEach(function (v) { lo = Math.min(lo, v.l); hi = Math.max(hi, v.h); });
    [ej.precioObjetivo, ej.precioInvalidacion].forEach(function (p) {
      if (p != null) { lo = Math.min(lo, p); hi = Math.max(hi, p); }
    });
    var S = Sfijo != null ? Sfijo : lo + hi;
    function m(p) { return p == null ? p : r2(S - p); }
    function mp(pt) { return pt ? [pt[0], m(pt[1])] : pt; }
    // en el panel RSI el reflejo es 100 − valor
    function mr(p) { return p == null ? p : Math.round((100 - p) * 100) / 100; }
    function mpr(pt) { return pt ? [pt[0], mr(pt[1])] : pt; }
    var out = {};
    Object.keys(ej).forEach(function (k) { out[k] = ej[k]; });
    out.candles = ej.candles.map(function (v) { return { o: m(v.o), h: m(v.l), l: m(v.h), c: m(v.c) }; });
    out.precioObjetivo = m(ej.precioObjetivo);
    out.precioInvalidacion = m(ej.precioInvalidacion);
    if (ej.precioEntrada != null) out.precioEntrada = m(ej.precioEntrada);
    out.annotations = ej.annotations.map(function (a) {
      var b = {};
      Object.keys(a).forEach(function (k) { b[k] = a[k]; });
      var enRsi = a.panel === 'rsi';
      if (a.de) b.de = enRsi ? mpr(a.de) : mp(a.de);
      if (a.a) b.a = enRsi ? mpr(a.a) : mp(a.a);
      if (a.precio != null) b.precio = enRsi ? mr(a.precio) : m(a.precio);
      if (a.pDesde != null) b.pDesde = m(a.pDesde);
      if (a.pHasta != null) b.pHasta = m(a.pHasta);
      if (a.pMin != null) { b.pMin = m(a.pMax); b.pMax = m(a.pMin); }
      if (a.puntos) b.puntos = a.puntos.map(mp);
      if (a.entrada != null) b.entrada = m(a.entrada);
      if (a.stop != null) b.stop = m(a.stop);
      if (a.objetivo != null) b.objetivo = m(a.objetivo);
      if (a.lado) b.lado = a.lado === 'arriba' ? 'abajo' : 'arriba';
      if (a.color === 'alcista') b.color = 'bajista';
      else if (a.color === 'bajista') b.color = 'alcista';
      if (a.etiquetaEspejo) b.etiqueta = a.etiquetaEspejo;
      if (a.etiquetaCortaEspejo) b.etiquetaCorta = a.etiquetaCortaEspejo;
      if (a.textoEspejo) b.texto = a.textoEspejo;
      if (a.tituloEspejo) b.titulo = a.tituloEspejo;
      return b;
    });
    if (ej.restricciones) {
      out.restricciones = ej.restricciones.map(function (r) {
        return { tipo: r.tipo === 'techo' ? 'piso' : 'techo', de: mp(r.de), a: mp(r.a), desde: r.desde, hasta: r.hasta };
      });
    }
    if (ej.ruptura) {
      out.ruptura = { i: ej.ruptura.i, linea: ej.ruptura.linea, dir: ej.ruptura.dir === 'arriba' ? 'abajo' : 'arriba' };
    }
    if (ej.sesgoEjemplo) out.sesgoEjemplo = ej.sesgoEjemplo === 'alcista' ? 'bajista' : 'alcista';
    if (ej.indic) {
      out.indic = {};
      Object.keys(ej.indic).forEach(function (k) {
        var arr = ej.indic[k];
        out.indic[k] = /^ema/.test(k) ? arr.map(m) : k === 'rsi' ? arr.map(mr) : arr.slice();   // el volumen no se refleja
      });
    }
    if (ej.cierresHist) out.cierresHist = ej.cierresHist.map(m);
    if (ej.marcoMayor) out.marcoMayor = espejo(ej.marcoMayor, S);
    if (ej.niveles) out.niveles = ej.niveles.map(function (n) { var c = {}; Object.keys(n).forEach(function (k) { c[k] = n[k]; }); c.precio = m(n.precio); return c; });
    return out;
  }

  // Volumen coherente: alto en velas de mucho rango (impulsos), bajo en consolidaciones;
  // picos[i] (índice visible) multiplica el volumen de una vela concreta (p. ej. una ruptura).
  function volumenes(rng, velas, picos, desfase) {
    var base = Math.pow(10, rng.rango(4.6, 6.2));
    var rangos = velas.map(function (v) { return v.h - v.l; });
    var medio = rangos.reduce(function (s, x) { return s + x; }, 0) / rangos.length || 1;
    return velas.map(function (v, i) {
      var k = (picos && picos[i - desfase]) || 1;
      return Math.max(1, Math.round(base * (0.5 + 0.9 * Math.pow(rangos[i] / medio, 1.1)) * rng.rango(0.8, 1.2) * k));
    });
  }

  // Precio de una línea [i,p]→[i,p] en el índice x
  function enLinea(de, a, x) {
    if (a[0] === de[0]) return de[1];
    return de[1] + (a[1] - de[1]) * (x - de[0]) / (a[0] - de[0]);
  }

  TE.gen = {
    mulberry32: mulberry32,
    crearRng: crearRng,
    r2: r2,
    clamp: clamp,
    vela: vela,
    velaDesdeMinimo: velaDesdeMinimo,
    cierresPuente: cierresPuente,
    velasDesdeCierres: velasDesdeCierres,
    tramo: tramo,
    porPivotes: porPivotes,
    precioBase: precioBase,
    redondear: redondear,
    espejo: espejo,
    volumenes: volumenes,
    enLinea: enLinea
  };
})(globalThis.TE = globalThis.TE || {});

/* ---- Plantillas de ejemplo (se construyen en orientación alcista y se reflejan si hace falta) ---- */
(function (TE) {
  'use strict';
  var G = TE.gen, r2 = G.r2;

  function minL(vs) { return Math.min.apply(null, vs.map(function (v) { return v.l; })); }
  function maxH(vs) { return Math.max.apply(null, vs.map(function (v) { return v.h; })); }
  function idx(a, b) { var o = []; for (var i = a; i <= b; i++) o.push(i); return o; }

  // Re-encadena apertura = cierre previo; fn(v, k) ajusta cierre / mechas.
  function rehilar(velas, c0, fn) {
    var prev = c0;
    velas.forEach(function (v, k) {
      v.o = prev;
      if (fn) fn(v, k);
      v.h = Math.max(v.h, v.o, v.c); v.l = Math.min(v.l, v.o, v.c);
      prev = v.c;
    });
    return velas;
  }

  function escenarioDe(opts) { return opts && opts.escenario === 'falla' ? 'falla' : 'funciona'; }

  // ---------- patrones de velas (1–5 velas) ----------
  // cfg: { n, previa: 'baja'|'sube', sesgo, patron(rng, ctx) -> { velas, gaps },
  //        niveles(pv) -> { confirmar, invalidacion, pisoConf }, dibujo(ej, velas), etiquetaInvalidacion }
  function ejemploVelas(rng, opts, cfg) {
    var esc = escenarioDe(opts);
    var P = G.precioBase(rng);
    var R = P * rng.rango(0.014, 0.02);
    var n = cfg.n;
    var nRes = rng.entero(6, 8);
    var nCtx = G.clamp(rng.entero(30, 38) - n - 1 - nRes, 18, 25);
    var ctx = { P: P, R: R };
    var previa = cfg.previa || 'baja';
    var pat, gapsRel, pv, nv, lo, hi, ctxV;
    var hacerPatron = function () {
      pat = cfg.patron(rng, ctx);
      gapsRel = pat.gaps || [];
      pv = G.redondear(pat.velas, gapsRel);
      nv = cfg.niveles(pv, ctx);
      lo = minL(pv); hi = maxH(pv);
    };
    // conLimites: el contexto no invade el rango del patrón (el patrón ya existe)
    var hacerContexto = function (conLimites) {
      var amp = R * rng.rango(5, 8);
      var ini = previa === 'baja' ? P + amp : P - amp;
      var mid = previa === 'baja' ? P + amp * 0.45 : P - amp * 0.45;
      var nB = 10;
      ctxV = G.tramo(rng, ini, mid, nCtx - nB, { vol: R * 0.45, mecha: R * 0.35 })
        .concat(G.tramo(rng, mid, P, nB, { vol: R * 0.28, mecha: R * 0.3 }));
      rehilar(ctxV, ini, function (v, k) {
        if (conLimites && previa === 'baja') { v.c = Math.max(v.c, lo + R * 0.3); v.l = Math.max(v.l, lo + R * 0.12); }
        else if (conLimites) { v.c = Math.min(v.c, hi - R * 0.3); v.h = Math.min(v.h, hi - R * 0.12); }
        if (k === ctxV.length - 1) v.c = P;
      });
    };
    // patronDespues: el patrón se construye tras el contexto y recibe la última vela (ctx.ultima),
    // p. ej. para medir un gap contra ella
    if (cfg.patronDespues) { hacerContexto(false); ctx.ultima = ctxV[ctxV.length - 1]; hacerPatron(); }
    else { hacerPatron(); hacerContexto(true); }

    var i0 = nCtx, i1 = nCtx + n - 1, iC = i1 + 1;
    var lastC = pv[n - 1].c;
    var inv = nv.invalidacion, conf = nv.confirmar;
    var post = [], entrada, objetivo;
    if (esc === 'funciona') {
      var c = Math.max(conf, lastC) + R * rng.rango(0.25, 0.6);
      var vc = { o: lastC, c: c, h: c + R * rng.rango(0.05, 0.25), l: Math.min(lastC, c) - R * rng.rango(0.04, 0.2) };
      if (nv.pisoConf != null) vc.l = Math.max(vc.l, nv.pisoConf + R * 0.05);
      vc.l = Math.max(vc.l, inv + R * 0.1);
      vc.l = Math.min(vc.l, vc.o, vc.c);
      entrada = vc.c;
      objetivo = r2(entrada + 2 * G.clamp(entrada - inv, R * 0.8, R * 3));
      var fin = objetivo + R * rng.rango(0.2, 0.6);
      var tr = G.tramo(rng, vc.c, fin, nRes, { vol: R * 0.4, mecha: R * 0.35 });
      rehilar(tr, vc.c, function (v, k) {
        v.c = Math.max(v.c, inv + R * 0.6);
        v.l = Math.max(v.l, inv + R * 0.3);
        if (k === tr.length - 1) v.c = Math.max(v.c, fin);
      });
      post = [vc].concat(tr);
    } else {
      var cf = Math.max(Math.min(lastC - R * rng.rango(0.05, 0.35), conf - R * 0.3), inv + R * 0.25);
      var vf = { o: lastC, c: cf, h: Math.min(Math.max(lastC, cf) + R * rng.rango(0.05, 0.3), conf - R * 0.1), l: Math.min(lastC, cf) - R * rng.rango(0.05, 0.2) };
      vf.l = Math.max(vf.l, inv + R * 0.1);
      vf.h = Math.max(vf.h, vf.o, vf.c); vf.l = Math.min(vf.l, vf.o, vf.c);
      var finF = inv - R * rng.rango(0.8, 1.4);
      var trf = G.tramo(rng, vf.c, finF, nRes, { vol: R * 0.35, mecha: R * 0.3 });
      rehilar(trf, vf.c, function (v, k) {
        v.c = Math.min(v.c, conf - R * 0.3);
        v.h = Math.min(v.h, conf - R * 0.12);
        if (k === trf.length - 1) v.c = Math.min(v.c, finF);
      });
      post = [vf].concat(trf);
      entrada = conf + R * 0.3;
      objetivo = r2(entrada + 2 * G.clamp(entrada - inv, R * 0.8, R * 3));
    }

    var gaps = gapsRel.map(function (g) { return i0 + g; });
    var velas = G.redondear(ctxV.concat(pv, post), gaps);
    var N = velas.length;
    var ej = {
      candles: velas, patron: [i0, i1], iConfirmacion: iC,
      precioInvalidacion: r2(inv), precioObjetivo: objetivo,
      pasoDeVela: velas.map(function (v, i) { return i < i0 ? 1 : i <= i1 ? 2 : i === iC ? 3 : 4; }),
      gaps: gaps, escenario: esc, tipoEjemplo: 'velas', corte: i1 + 1, claves: {}, R: R,
      sesgoEjemplo: 'alcista'
    };
    var an = [{ tipo: 'resaltar', indices: idx(i0, i1), paso: 2 }];
    an.push({ tipo: 'nivel', precio: ej.precioInvalidacion, desde: i0, hasta: N - 1, etiqueta: cfg.etiquetaInvalidacion || 'Invalidación', etiquetaCorta: cfg.etiquetaInvalidacionCorta, etiquetaEspejo: cfg.etiquetaInvalidacionEspejo, color: 'invalidacion', estilo: 'punteada', paso: cfg.pasoInvalidacion || 3 });
    if (esc === 'funciona') {
      ej.precioEntrada = velas[iC].c;
      an.push({ tipo: 'rr', i: iC, hasta: Math.min(N - 1, iC + 5), entrada: ej.precioEntrada, stop: ej.precioInvalidacion, objetivo: objetivo, paso: 3 });
      an.push({ tipo: 'marca', i: iC, lado: 'abajo', texto: 'Confirmación', paso: 3 });
      an.push({ tipo: 'flecha', de: [iC, velas[iC].c], a: [Math.min(N - 1, iC + 4), objetivo], color: 'alcista', etiqueta: 'Objetivo', paso: 3 });
    } else {
      an.push({ tipo: 'marca', i: iC, lado: 'arriba', texto: cfg.textoSinConfirmacion || 'Sin confirmación', color: 'neutral', paso: 3 });
      an.push({ tipo: 'nivel', precio: objetivo, desde: iC, hasta: N - 1, etiqueta: 'Objetivo (no alcanzado)', etiquetaCorta: 'No alcanzado', color: 'neutral', estilo: 'punteada', paso: 3 });
      var iInv = TE.rules.cierraMas(velas, iC, ej.precioInvalidacion, 'abajo');
      if (iInv >= 0) an.push({ tipo: 'marca', i: iInv, lado: 'abajo', texto: 'Se invalida', paso: 4 });
    }
    if (cfg.dibujo) an = an.concat(cfg.dibujo(ej, velas) || []);
    ej.annotations = an;
    if (cfg.sesgo === 'bajista') ej = G.espejo(ej);
    return ej;
  }

  // ---------- formaciones chartistas ----------
  // cfg.forma(rng, { P, R, opts }) -> { pivotes, lineas: [{ tipo, de, a, desde }], romper, iRuptura,
  //   iInicio, invalidacion, objetivo, retesteo, claves, iInvDesde }
  function ejemploFormacion(rng, opts, cfg) {
    var esc = escenarioDe(opts);
    var P = G.precioBase(rng);
    var R = P * rng.rango(0.012, 0.017);
    var f = cfg.forma(rng, { P: P, R: R, opts: opts });
    var iR = f.iRuptura, lineas = f.lineas, lr = lineas[f.romper];
    function val(L, i) { return G.enLinea(L.de, L.a, i); }
    var piv = f.pivotes.slice();
    if (piv[piv.length - 1].i < iR - 1) {
      piv.push({ i: iR - 1, p: val(lr, iR - 1) - R * rng.rango(0.3, 0.6), tipo: 'pasa' });
    }
    function limites(i) {
      var o = {};
      lineas.forEach(function (L) {
        if (i < L.desde || i > iR - 1) return;
        var y = val(L, i);
        if (L.tipo === 'techo') o.max = Math.min(o.max != null ? o.max : Infinity, y - 0.011);
        else o.min = Math.max(o.min != null ? o.min : -Infinity, y + 0.011);
      });
      return o;
    }
    var pre = G.porPivotes(rng, piv, { vol: R * 0.38, mecha: R * 0.32, limites: limites });

    var oR = pre[pre.length - 1].c, yR = val(lr, iR);
    var cR = Math.max(yR, oR) + R * rng.rango(0.45, 0.9);
    var vR = { o: oR, c: cR, h: cR + R * rng.rango(0.05, 0.3), l: oR - R * rng.rango(0.05, 0.25) };

    var inv = f.invalidacion, obj = f.objetivo;
    var nPost = Math.min(Math.max(rng.entero(10, 13), 45 - iR - 1), 65 - iR - 1);
    var base = iR + 1, pp = [], iRet = -1, limPost;
    if (esc === 'funciona') {
      if (f.retesteo !== false) {
        var j = rng.entero(2, 3);
        pp.push({ i: 0, p: cR + R * rng.rango(0.3, 0.7), tipo: 'max' });
        pp.push({ i: j, p: r2(val(lr, base + j)), tipo: 'min' });
        iRet = base + j;
      }
      pp.push({ i: nPost - 1, p: obj + R * rng.rango(0.3, 0.6), tipo: 'max' });
      limPost = function (k) { return { min: Math.max(val(lr, base + k) + 0.011, inv + 0.011) }; };
    } else {
      var k1 = rng.entero(0, 1);
      pp.push({ i: k1, p: cR + R * rng.rango(0.2, 0.6), tipo: 'max' });
      var k2 = Math.min(nPost - 2, k1 + rng.entero(4, 6));
      pp.push({ i: k2, p: inv - R * rng.rango(0.9, 1.4), tipo: 'min' });
      pp.push({ i: nPost - 1, p: inv - R * rng.rango(0.2, 0.6), tipo: 'pasa' });
      limPost = function () { return { max: obj - R * 0.5 }; };
    }
    var post = G.porPivotes(rng, pp, { c0: cR, vol: R * 0.38, mecha: R * 0.32, limites: limPost });

    var velas = G.redondear(pre.concat([vR], post), []);
    var N = velas.length;
    var ej = {
      candles: velas, patron: [f.iInicio, iR - 1], iConfirmacion: iR,
      precioInvalidacion: r2(inv), precioObjetivo: r2(obj),
      pasoDeVela: velas.map(function (v, i) { return i < f.iInicio ? 1 : i < iR ? 2 : i === iR ? 3 : 4; }),
      gaps: [], escenario: esc, tipoEjemplo: 'formacion', corte: iR, R: R,
      restricciones: lineas.map(function (L) { return { tipo: L.tipo, de: L.de, a: L.a, desde: L.desde, hasta: iR - 1 }; }),
      ruptura: { i: iR, linea: f.romper, dir: 'arriba' },
      claves: f.claves || {}, iRetesteo: iRet, sesgoEjemplo: 'alcista'
    };
    if (f.variante) ej.variante = f.variante;   // p. ej. «Adán y Eva»: se muestra junto al gráfico
    var an = [];
    an.push({ tipo: 'nivel', precio: ej.precioInvalidacion, desde: f.iInvDesde != null ? f.iInvDesde : iR - 2, hasta: N - 1, etiqueta: 'Invalidación', color: 'invalidacion', estilo: 'punteada', paso: 3 });
    an.push({ tipo: 'marca', i: iR, lado: 'abajo', texto: 'Ruptura', paso: 3 });
    // en formaciones la entrada (cierre de ruptura) existe en ambos escenarios: el R:R es el de la operación planeada
    ej.precioEntrada = velas[iR].c;
    an.push({ tipo: 'rr', i: iR, hasta: Math.min(N - 1, iR + 6), entrada: ej.precioEntrada, stop: ej.precioInvalidacion, objetivo: ej.precioObjetivo, paso: 3 });
    if (esc === 'funciona') {
      an.push({ tipo: 'flecha', de: [iR, velas[iR].c], a: [Math.min(N - 1, iR + 6), ej.precioObjetivo], color: 'alcista', etiqueta: 'Objetivo', paso: 3 });
      if (iRet >= 0) an.push({ tipo: 'marca', i: iRet, lado: 'abajo', texto: 'Retesteo', paso: 4 });
    } else {
      an.push({ tipo: 'nivel', precio: ej.precioObjetivo, desde: iR, hasta: N - 1, etiqueta: 'Objetivo (no alcanzado)', etiquetaCorta: 'No alcanzado', color: 'neutral', estilo: 'punteada', paso: 3 });
      var iInv = TE.rules.cierraMas(velas, iR + 1, ej.precioInvalidacion, 'abajo');
      if (iInv >= 0) an.push({ tipo: 'marca', i: iInv, lado: 'abajo', texto: 'Se invalida', paso: 4 });
    }
    if (cfg.dibujo) an = an.concat(cfg.dibujo(ej, velas, f) || []);
    ej.annotations = an;
    var esp = typeof cfg.espejar === 'function' ? cfg.espejar(opts) : !!cfg.espejar;
    if (esp) ej = G.espejo(ej);
    return ej;
  }

  // ---------- ejemplos largos con indicadores (sección 9: contexto) ----------
  // Zigzag de pivotes entre dos precios (índices absolutos): para el historial de las medias largas.
  function zigzag(rng, desde, hasta, pIni, pFin, R0, amp) {
    var out = [], n = Math.max(2, Math.round((hasta - desde) / rng.rango(9, 13)));
    for (var j = 0; j <= n; j++) {
      var t = j / n, base = pIni + (pFin - pIni) * t, a = R0 * (amp || rng.rango(1.5, 3));
      out.push({ i: Math.round(desde + (hasta - desde) * t), p: r2(j === 0 ? pIni : j === n ? pFin : base + (j % 2 ? a : -a)) });
    }
    return out;
  }
  // cfg.forma(rng, ctx) -> { velas (serie completa sin redondear, largo ctx.T), iInicio, patronFin, iConfirmacion,
  //   invalidacion, objetivo, claves, picosVol, gaps, restricciones, ruptura, variante, entrada (false = sin entrada) }
  // ctx: { P, R, nVis, nHist, T, esc, opts, abs(i) } · los índices que devuelve forma son VISIBLES (0 = primera vela mostrada)
  function ejemploLargo(rng, opts, cfg) {
    var esc = escenarioDe(opts);
    var P = G.precioBase(rng), R = P * rng.rango(0.008, 0.012);
    var nVis = rng.entero(64, 76), nHist = rng.entero(200, 225);
    var f = cfg.forma(rng, { P: P, R: R, nVis: nVis, nHist: nHist, T: nHist + nVis, esc: esc, opts: opts, abs: function (i) { return i + nHist; } });
    var full = G.redondear(f.velas, (f.gaps || []).map(function (i) { return i + nHist; }));
    var vol = G.volumenes(rng, full, f.picosVol || {}, nHist);
    var cierres = full.map(function (v) { return v.c; });
    var corta = function (arr) { return arr.slice(nHist).map(function (x) { return x == null ? null : Math.round(x * 10000) / 10000; }); };
    var velas = full.slice(nHist), N = velas.length;
    var ej = {
      candles: velas, nHistorial: nHist, cierresHist: cierres.slice(0, nHist),
      indic: { ema20: corta(TE.ind.ema(cierres, 20)), ema50: corta(TE.ind.ema(cierres, 50)), ema200: corta(TE.ind.ema(cierres, 200)),
        rsi: corta(TE.ind.rsi(cierres, 14)), vol: vol.slice(nHist), volMedia: corta(TE.ind.sma(vol, 20)) },
      mostrar: cfg.mostrar || { ema: [20, 50, 200], vol: true },
      patron: [f.iInicio, f.patronFin], iConfirmacion: f.iConfirmacion,
      precioInvalidacion: r2(f.invalidacion), precioObjetivo: r2(f.objetivo),
      pasoDeVela: velas.map(function (v, i) { return i < f.iInicio ? 1 : i <= f.patronFin ? 2 : i <= f.iConfirmacion ? 3 : 4; }),
      gaps: f.gaps || [], escenario: esc, tipoEjemplo: 'contexto', corte: f.patronFin + 1, R: R,
      claves: f.claves || {}, sesgoEjemplo: 'alcista'
    };
    if (f.restricciones) ej.restricciones = f.restricciones;
    if (f.ruptura) ej.ruptura = f.ruptura;
    if (f.variante) ej.variante = f.variante;
    var iC = f.iConfirmacion, an = [];
    if (f.entrada !== false) {
      ej.precioEntrada = velas[iC].c;
      an.push({ tipo: 'rr', i: iC, hasta: Math.min(N - 1, iC + 6), entrada: ej.precioEntrada, stop: ej.precioInvalidacion, objetivo: ej.precioObjetivo, paso: 3 });
      an.push({ tipo: 'marca', i: iC, lado: 'abajo', texto: cfg.textoEntrada || 'Entrada', color: 'confirmacion', paso: 3 });
    }
    an.push({ tipo: 'nivel', precio: ej.precioInvalidacion, desde: Math.max(0, iC - 3), hasta: N - 1, etiqueta: cfg.etiquetaInvalidacion || 'Invalidación', color: 'invalidacion', estilo: 'punteada', paso: 3 });
    if (esc === 'funciona') {
      an.push({ tipo: 'flecha', de: [iC, velas[iC].c], a: [Math.min(N - 1, iC + 6), ej.precioObjetivo], color: 'alcista', etiqueta: 'Objetivo', paso: 3 });
    } else {
      an.push({ tipo: 'nivel', precio: ej.precioObjetivo, desde: iC, hasta: N - 1, etiqueta: 'Objetivo (no alcanzado)', etiquetaCorta: 'No alcanzado', color: 'neutral', estilo: 'punteada', paso: 3 });
      var iInv = TE.rules.cierraMas(velas, iC + 1, ej.precioInvalidacion, 'abajo');
      if (iInv >= 0) an.push({ tipo: 'marca', i: iInv, lado: 'abajo', texto: 'Se invalida', paso: 4 });
    }
    if (cfg.dibujo) an = an.concat(cfg.dibujo(ej, velas, f) || []);
    ej.annotations = an;
    if (cfg.extra) cfg.extra(ej, f, full);
    var esp = typeof cfg.espejar === 'function' ? cfg.espejar(opts) : !!cfg.espejar;
    if (esp) ej = G.espejo(ej);
    return ej;
  }

  // ---------- construir con reintentos (determinista por semilla) ----------
  function dirInvalidacion(ej) { return ej.precioInvalidacion < ej.precioObjetivo ? 'abajo' : 'arriba'; }

  function chequeo(p, ej, esc) {
    var rs = p.validar ? p.validar(ej) : [];
    for (var k = 0; k < rs.length; k++) {
      if (!rs[k].ok && (esc === 'funciona' || rs[k].fase !== 'conf')) return false;
    }
    var d = dirInvalidacion(ej), desde = ej.patron[1] + 1;
    var iInv = TE.rules.cierraMas(ej.candles, desde, ej.precioInvalidacion, d);
    if (esc === 'falla') return iInv >= 0;
    if (iInv >= 0) return false;
    var dObj = d === 'abajo' ? 'arriba' : 'abajo';
    return TE.rules.tocaPrecio(ej.candles, ej.iConfirmacion, ej.precioObjetivo, dObj) >= 0;
  }

  function recortar(ej) {
    var corte = ej.corte, out = {};
    Object.keys(ej).forEach(function (k) { out[k] = ej[k]; });
    out.candles = ej.candles.slice(0, corte);
    out.pasoDeVela = ej.pasoDeVela.slice(0, corte);
    out.annotations = ej.annotations.filter(function (a) {
      if ((a.paso || 1) > 2) return false;
      if (a.i != null && a.i >= corte) return false;
      if (a.indices && a.indices.some(function (i) { return i >= corte; })) return false;
      return true;
    });
    out.recortado = true;
    return out;
  }

  function construir(p, seed, opts) {
    opts = opts || {};
    var esc = escenarioDe(opts);
    var rng = G.crearRng(seed >>> 0);
    var ej = null, ok = false, n = 0;
    for (n = 1; n <= 30; n++) {
      ej = p.build(rng, { escenario: esc, conResultado: true, seed: seed >>> 0 });
      if (chequeo(p, ej, esc)) { ok = true; break; }
    }
    ej.intentos = n; ej.valido = ok; ej.seed = seed >>> 0; ej.escenario = esc; ej.id = p.id;
    ej.dirInvalidacion = dirInvalidacion(ej);
    if (opts.conResultado === false) ej = recortar(ej);
    return ej;
  }

  G.rehilar = rehilar;
  G.ejemploVelas = ejemploVelas;
  G.ejemploFormacion = ejemploFormacion;
  G.ejemploLargo = ejemploLargo;
  G.zigzag = zigzag;
  G.construir = construir;
  G.chequeo = chequeo;
  G.recortar = recortar;
  G.idx = idx;
  TE.ejemplo = construir;
})(globalThis.TE = globalThis.TE || {});
