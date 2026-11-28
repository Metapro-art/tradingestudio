/* rules.js — utilidades de medición de velas para los validadores. */
(function (TE) {
  'use strict';

  var EPS = 0.005;

  function cuerpo(v) { return Math.abs(v.c - v.o); }
  function rango(v) { return v.h - v.l; }
  function cuerpoMax(v) { return Math.max(v.o, v.c); }
  function cuerpoMin(v) { return Math.min(v.o, v.c); }
  function mechaSup(v) { return v.h - cuerpoMax(v); }
  function mechaInf(v) { return cuerpoMin(v) - v.l; }
  function alcista(v) { return v.c > v.o; }
  function bajista(v) { return v.c < v.o; }
  function medioCuerpo(v) { return (v.o + v.c) / 2; }

  // el cuerpo de b cubre por completo el cuerpo de a (un borde puede coincidir:
  // con apertura = cierre previo, la vela 2 abre justo donde cerró la 1)
  function envuelve(b, a) {
    return cuerpoMax(b) >= cuerpoMax(a) - 1e-9 && cuerpoMin(b) <= cuerpoMin(a) + 1e-9 &&
      cuerpo(b) > cuerpo(a) + EPS;
  }
  // el cuerpo de b está dentro del cuerpo de a (bordes inclusivos)
  function contiene(a, b) {
    return cuerpoMax(b) <= cuerpoMax(a) + 1e-9 && cuerpoMin(b) >= cuerpoMin(a) - 1e-9 &&
      cuerpo(b) < cuerpo(a) - EPS;
  }

  // ---- líneas ----
  function enLinea(r, i) {
    if (r.a[0] === r.de[0]) return r.de[1];
    return r.de[1] + (r.a[1] - r.de[1]) * (i - r.de[0]) / (r.a[0] - r.de[0]);
  }
  function pendienteLinea(r) { return (r.a[1] - r.de[1]) / (r.a[0] - r.de[0]); }
  // nº de velas que tocan la línea (máximo si techo, mínimo si piso) en [desde, hasta]
  function toques(velas, r, tol) {
    tol = tol || 0.012;
    var n = 0, idxs = [];
    for (var i = r.desde; i <= r.hasta; i++) {
      var y = enLinea(r, i);
      var p = r.tipo === 'techo' ? velas[i].h : velas[i].l;
      if (Math.abs(p - y) <= tol) { n++; idxs.push(i); }
    }
    return { n: n, indices: idxs };
  }
  // ninguna vela cruza la línea en [desde, hasta]
  function respetaLinea(velas, r, tol) {
    tol = tol || 0.006;
    for (var i = r.desde; i <= r.hasta; i++) {
      var y = enLinea(r, i);
      if (r.tipo === 'techo' && velas[i].h > y + tol) return false;
      if (r.tipo === 'piso' && velas[i].l < y - tol) return false;
    }
    return true;
  }
  // ruptura = CIERRE más allá de la línea, con el cierre previo aún dentro
  function rupturaPorCierre(velas, r, i, dir) {
    var y = enLinea(r, i), y0 = enLinea(r, i - 1);
    var c = velas[i].c, c0 = velas[i - 1].c;
    return dir === 'arriba' ? (c > y + EPS && c0 <= y0) : (c < y - EPS && c0 >= y0);
  }
  // línea que deja todas las velas de [a, b] por debajo (techo) o por encima (piso),
  // tocando dos extremos lo más separados posible
  function rectaExtrema(velas, a, b, tipo, minSep) {
    minSep = minSep || 4;
    var best = null;
    for (var i = a; i <= b; i++) {
      for (var j = i + minSep; j <= b; j++) {
        var pi = tipo === 'techo' ? velas[i].h : velas[i].l;
        var pj = tipo === 'techo' ? velas[j].h : velas[j].l;
        var ok = true;
        for (var k = a; k <= b && ok; k++) {
          var y = pi + (pj - pi) * (k - i) / (j - i);
          if (tipo === 'techo' ? velas[k].h > y + 1e-9 : velas[k].l < y - 1e-9) ok = false;
        }
        if (ok && (!best || j - i > best.j - best.i)) best = { i: i, j: j, pi: pi, pj: pj };
      }
    }
    return best ? { de: [best.i, best.pi], a: [best.j, best.pj] } : null;
  }
  // Valida un ejemplo BAJISTA reflejándolo y aplicando las reglas de su gemelo alcista.
  // textos: los textos de cada regla para la versión bajista, en el mismo orden.
  // textos también puede ser una función (ej) -> array, para reglas que dependen de la variante
  function validarComo(ej, fnAlcista, textos) {
    var rs = fnAlcista(TE.gen.espejo(ej));
    var tx = typeof textos === 'function' ? textos(ej) : textos;
    rs.forEach(function (r, k) { if (tx && tx[k]) r.regla = tx[k]; });
    return rs;
  }
  function mediaCuerpos(velas, iFin, n) {
    var s = 0, m = 0;
    for (var i = Math.max(0, iFin - n); i < iFin; i++) { s += cuerpo(velas[i]); m++; }
    return m ? s / m : 0;
  }
  // gap entre cuerpos (b posterior a a)
  function gapCuerposArriba(a, b) { return cuerpoMin(b) > cuerpoMax(a) + EPS; }
  function gapCuerposAbajo(a, b) { return cuerpoMax(b) < cuerpoMin(a) - EPS; }
  // gap de rango completo
  function gapArriba(a, b) { return b.l > a.h + EPS; }
  function gapAbajo(a, b) { return b.h < a.l - EPS; }

  // Pendiente de los cierres en las n velas previas a iFin (regresión lineal),
  // normalizada por el precio medio. >0 sube, <0 baja.
  function pendiente(velas, iFin, n) {
    var ini = Math.max(0, iFin - n);
    var xs = [], ys = [];
    for (var i = ini; i < iFin; i++) { xs.push(i); ys.push(velas[i].c); }
    var m = xs.length;
    if (m < 2) return 0;
    var mx = 0, my = 0;
    for (var k = 0; k < m; k++) { mx += xs[k]; my += ys[k]; }
    mx /= m; my /= m;
    var num = 0, den = 0;
    for (k = 0; k < m; k++) { num += (xs[k] - mx) * (ys[k] - my); den += (xs[k] - mx) * (xs[k] - mx); }
    return (num / den) / my;
  }
  function tendenciaBajista(velas, iFin, n) { return pendiente(velas, iFin, n || 10) < -0.0015; }
  function tendenciaAlcista(velas, iFin, n) { return pendiente(velas, iFin, n || 10) > 0.0015; }

  function maxH(velas, a, b) { var m = -Infinity; for (var i = a; i <= b; i++) m = Math.max(m, velas[i].h); return m; }
  function minL(velas, a, b) { var m = Infinity; for (var i = a; i <= b; i++) m = Math.min(m, velas[i].l); return m; }

  // ¿algún cierre desde 'desde' supera (dir 'arriba') o perfora (dir 'abajo') el precio?
  function cierraMas(velas, desde, precio, dir) {
    for (var i = desde; i < velas.length; i++) {
      if (dir === 'arriba' && velas[i].c > precio + EPS) return i;
      if (dir === 'abajo' && velas[i].c < precio - EPS) return i;
    }
    return -1;
  }
  function tocaPrecio(velas, desde, precio, dir) {
    for (var i = desde; i < velas.length; i++) {
      if (dir === 'arriba' && velas[i].h >= precio - EPS) return i;
      if (dir === 'abajo' && velas[i].l <= precio + EPS) return i;
    }
    return -1;
  }

  // regla(texto, ok, fase): fase 'conf' = depende de lo que pasa DESPUÉS del patrón
  // (confirmación / invalidación). pendiente = la vela necesaria aún no existe.
  // ---- indicadores (sobre toda la serie, historial incluido) ----
  // EMA: arranca en el primer valor y suaviza con α = 2 / (n + 1)
  function ema(valores, n) {
    var a = 2 / (n + 1), out = new Array(valores.length), e = valores[0];
    for (var i = 0; i < valores.length; i++) { e = i === 0 ? valores[0] : e + a * (valores[i] - e); out[i] = e; }
    return out;
  }
  // media simple; al principio, media de lo que haya
  function sma(valores, n) {
    var out = new Array(valores.length), s = 0;
    for (var i = 0; i < valores.length; i++) {
      s += valores[i];
      if (i >= n) s -= valores[i - n];
      out[i] = s / Math.min(i + 1, n);
    }
    return out;
  }
  // RSI de Wilder (n = 14); null mientras no hay n cambios
  function rsi(cierres, n) {
    n = n || 14;
    var out = new Array(cierres.length), g = 0, p = 0;
    for (var k = 0; k < cierres.length; k++) out[k] = null;
    for (var i = 1; i < cierres.length; i++) {
      var d = cierres[i] - cierres[i - 1], sube = Math.max(d, 0), baja = Math.max(-d, 0);
      if (i <= n) {
        g += sube; p += baja;
        if (i === n) { g /= n; p /= n; out[i] = p === 0 ? 100 : 100 - 100 / (1 + g / p); }
      } else {
        g = (g * (n - 1) + sube) / n; p = (p * (n - 1) + baja) / n;
        out[i] = p === 0 ? 100 : 100 - 100 / (1 + g / p);
      }
    }
    return out;
  }
  TE.ind = { ema: ema, sma: sma, rsi: rsi };

  function regla(texto, ok, fase, pendiente) {
    var r = { regla: texto, ok: !!ok };
    if (fase) r.fase = fase;
    if (pendiente) { r.pendiente = true; r.ok = false; }
    return r;
  }

  TE.rules = {
    EPS: EPS,
    cuerpo: cuerpo, rango: rango, cuerpoMax: cuerpoMax, cuerpoMin: cuerpoMin,
    mechaSup: mechaSup, mechaInf: mechaInf, alcista: alcista, bajista: bajista,
    medioCuerpo: medioCuerpo, envuelve: envuelve, contiene: contiene,
    gapCuerposArriba: gapCuerposArriba, gapCuerposAbajo: gapCuerposAbajo,
    gapArriba: gapArriba, gapAbajo: gapAbajo,
    pendiente: pendiente, tendenciaBajista: tendenciaBajista, tendenciaAlcista: tendenciaAlcista,
    maxH: maxH, minL: minL, cierraMas: cierraMas, tocaPrecio: tocaPrecio, regla: regla,
    enLinea: enLinea, pendienteLinea: pendienteLinea, toques: toques, respetaLinea: respetaLinea,
    rupturaPorCierre: rupturaPorCierre, rectaExtrema: rectaExtrema, mediaCuerpos: mediaCuerpos,
    validarComo: validarComo
  };
})(globalThis.TE = globalThis.TE || {});
