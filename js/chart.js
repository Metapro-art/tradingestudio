/* chart.js — motor de velas en SVG. Función pura: ejemplo -> string SVG (sin DOM). */
(function (TE) {
  'use strict';

  // Paleta del gráfico. La web es oscura; 'claro' queda por si algún día se quiere un tema claro.
  var TEMAS = {
    oscuro: {
      fondo: '#111821', grid: '#1B2431', eje: '#6B7A90',
      up: '#22C55E', down: '#EF4444', doji: '#A3B1C6',
      estructura: '#60A5FA', alcista: '#4ADE80', bajista: '#F87171', neutral: '#A3B1C6',
      invalidacion: '#F87171', confirmacion: '#4ADE80',
      resaltar: '#FBBF24', medida: '#C4B5FD', punto: '#E2E8F0', puntoTexto: '#0B1017', pastilla: '#0B1017',
      opZona: 0.16, opResaltar: 0.13,
      tintes: { alcista: '#0F2A1E', bajista: '#2B1518', neutral: '#18212D' }
    },
    claro: {
      fondo: '#FFFFFF', grid: '#EEF2F6', eje: '#94A3B8',
      up: '#16A34A', down: '#DC2626', doji: '#475569',
      estructura: '#1D4ED8', alcista: '#16A34A', bajista: '#DC2626', neutral: '#64748B',
      invalidacion: '#DC2626', confirmacion: '#16A34A',
      resaltar: '#D97706', medida: '#7C3AED', punto: '#0F172A', puntoTexto: '#FFFFFF', pastilla: '#FFFFFF',
      opZona: 0.10, opResaltar: 0.10,
      tintes: { alcista: '#E8F5EE', bajista: '#FCECEC', neutral: '#EEF2F7' }
    }
  };
  var COLOR_MARCA = {
    'Confirmación': 'confirmacion', 'Ruptura': 'estructura', 'Retesteo': 'estructura', 'Rebote': 'resaltar', 'Rechazo': 'resaltar',
    'Invalidación': 'invalidacion', 'Se invalida': 'invalidacion', 'Sin confirmación': 'neutral',
    'Necesita confirmación': 'resaltar'
  };
  var FUENTE = "Inter, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif";

  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function n1(x) { return Math.round(x * 10) / 10; }
  function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }

  function marcasEje(lo, hi) {
    var span = hi - lo;
    var pasos = [1, 2, 2.5, 5, 10];
    var mag = Math.pow(10, Math.floor(Math.log10(span / 5)));
    var paso = mag * 10;
    for (var k = 0; k < pasos.length; k++) {
      var s = pasos[k] * mag;
      if (Math.floor(hi / s) - Math.ceil(lo / s) + 1 <= 6) { paso = s; break; }
    }
    var vals = [];
    for (var v = Math.ceil(lo / paso) * paso; v <= hi + 1e-9; v += paso) vals.push(v);
    var dec = 0;
    while (dec < 2 && vals.some(function (x) { return Math.abs(Number(x.toFixed(dec)) - x) > 1e-6; })) dec++;
    return vals.map(function (x) { return { v: x, t: x.toFixed(dec) }; });
  }

  // opts: { mini, paso, nVelas, ocultarDibujo, ancho, alto, sesgo, animarDesde, animarPaso }
  function chartSVG(ej, o) {
    o = o || {};
    var C = TEMAS[o.tema || TE.temaGrafico || 'oscuro'] || TEMAS.oscuro;
    var col = function (c) { return C[c] || c || C.estructura; };
    var mini = !!o.mini;
    var velas = ej.candles, N = velas.length;
    var W = Math.round(o.ancho || (mini ? 160 : 800));
    // en móvil (vertical) el gráfico es proporcionalmente más alto: las velas se leen mejor
    var H = Math.round(o.alto || (mini ? 96 : W < 520 ? clamp(W * 0.9, 320, 420) : clamp(W * 0.62, 300, 470)));
    var padL = mini ? 4 : 8, padR = mini ? 4 : 50, padT = mini ? 6 : 34, padB = mini ? 6 : 34;
    var X0 = padL, X1 = W - padR, Y0 = padT, Y1 = H - padB;
    // ventana visible [a, b] en índices de vela (zoom); por defecto, todo el gráfico
    var va = 0, vb = N - 1;
    if (o.ventana && !mini) { va = Math.max(-1, o.ventana[0]); vb = Math.min(N, o.ventana[1]); if (vb - va < 2) { va = 0; vb = N - 1; } }
    var zoom = va > 0.001 || vb < N - 1.001;
    var slot = (X1 - X0) / (vb - va + 2);
    function x(i) { return X0 + slot * (i - va + 1); }
    var iDesde = Math.max(0, Math.floor(va) - 1), iHasta = Math.min(N - 1, Math.ceil(vb) + 1);

    // escala de precios: velas de la ventana (con zoom se ajusta a lo visible); el objetivo y la
    // invalidación entran si la entrada (confirmación) está dentro de la ventana
    var lo = Infinity, hi = -Infinity;
    for (var iv = Math.max(0, Math.ceil(va)); iv <= Math.min(N - 1, Math.floor(vb)); iv++) { lo = Math.min(lo, velas[iv].l); hi = Math.max(hi, velas[iv].h); }
    if (!isFinite(lo)) velas.forEach(function (v) { lo = Math.min(lo, v.l); hi = Math.max(hi, v.h); });
    var conNiveles = !zoom || (ej.iConfirmacion != null && ej.iConfirmacion >= va - 0.5 && ej.iConfirmacion <= vb + 0.5);
    if (!mini && !ej.recortado && conNiveles) {
      [ej.precioObjetivo, ej.precioInvalidacion].forEach(function (p) {
        if (p != null && isFinite(p)) { lo = Math.min(lo, p); hi = Math.max(hi, p); }
      });
    }
    // indicadores (sección 9): las medias visibles entran en la escala de precios
    // (una media muy lejana no aplasta las velas: la escala se extiende como mucho un 35 % del rango;
    //  si la media queda fuera de vista, la leyenda lo indica con ↑ / ↓)
    var ind = (!mini && ej.indic && ej.mostrar) ? ej.mostrar : null, fueraEma = {};
    if (ind && ind.ema) {
      var lo0 = lo, hi0 = hi, margen = (hi0 - lo0) * 0.35;
      ind.ema.forEach(function (n) {
        var arr = ej.indic['ema' + n], arriba = true, abajo = true;
        for (var ie = Math.max(0, Math.ceil(va)); ie <= Math.min(N - 1, Math.floor(vb)); ie++) {
          if (arr[ie] == null) continue;
          lo = Math.min(lo, Math.max(arr[ie], lo0 - margen)); hi = Math.max(hi, Math.min(arr[ie], hi0 + margen));
          if (arr[ie] <= hi0 + margen) arriba = false;
          if (arr[ie] >= lo0 - margen) abajo = false;
        }
        fueraEma[n] = arriba ? ' ↑' : abajo ? ' ↓' : '';
      });
    }
    var pad = (hi - lo) * (mini ? 0.04 : 0.06) || 1;
    lo -= pad; hi += pad;
    function y(p) { return Y0 + (hi - p) / (hi - lo) * (Y1 - Y0); }
    // paneles inferiores: volumen y RSI (el SVG crece hacia abajo)
    var Hv = ind && ind.vol ? Math.round(clamp(H * 0.17, 50, 80)) : 0;
    var Hr = ind && ind.rsi ? Math.round(clamp(H * 0.24, 70, 110)) : 0;
    var Ht = H + Hv + Hr;
    var yVol = null, yRsi = null, cajasFijas = [];

    var pasoDe = ej.pasoDeVela || velas.map(function () { return 4; });
    function visible(i) {
      if (o.nVelas != null) return i < o.nVelas;
      if (o.paso != null) return pasoDe[i] <= o.paso;
      return true;
    }
    var pasoAnot = o.paso != null ? o.paso : 4;
    if (o.nVelas != null) {
      pasoAnot = 0;
      for (var k = 1; k <= 4; k++) {
        var completo = true;
        for (var q = 0; q < N; q++) if (pasoDe[q] <= k && q >= o.nVelas) { completo = false; break; }
        if (completo) pasoAnot = k; else break;
      }
    }

    var out = [];
    var clipId = 'tec' + W + 'x' + Ht + (mini ? 'm' : '');
    out.push('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + W + ' ' + Ht + '" width="' + W + '" height="' + Ht +
      '" class="te-chart' + (mini ? ' te-mini' : '') + '" font-family="' + esc(FUENTE) + '" role="img"' +
      ' aria-label="Gráfico de velas de ejemplo" data-n="' + N + '" data-x0="' + x(0).toFixed(3) + '" data-dx="' + slot.toFixed(4) +
      '" data-w="' + W + '" data-px0="' + X0 + '" data-px1="' + X1 + '"' + (zoom ? ' data-zoom="1"' : '') + '>');
    out.push('<defs><clipPath id="' + clipId + '"><rect x="' + X0 + '" y="0" width="' + (X1 - X0) + '" height="' + Ht + '"/></clipPath></defs>');

    if (mini) {
      out.push('<rect x="0" y="0" width="' + W + '" height="' + H + '" fill="' + (C.tintes[o.sesgo] || C.tintes.neutral) + '"/>');
    } else {
      out.push('<rect x="0" y="0" width="' + W + '" height="' + Ht + '" fill="' + C.fondo + '"/>');
      marcasEje(lo + pad, hi - pad).forEach(function (m) {
        var yy = n1(y(m.v));
        out.push('<line x1="' + X0 + '" y1="' + yy + '" x2="' + X1 + '" y2="' + yy + '" stroke="' + C.grid + '" stroke-width="1"/>');
        out.push('<text x="' + (X1 + 8) + '" y="' + yy + '" dy="0.35em" font-size="10.5" fill="' + C.eje + '">' + m.t + '</text>');
      });
    }

    // ---------- velas ----------
    var cuerpoW = Math.max(1.2, slot * 0.6);
    var mechaW = mini ? 0.8 : clamp(slot * 0.12, 1, 1.6);
    var umbralDoji = (hi - lo) * 0.0015;
    var cajasVelas = [];
    out.push('<g class="te-velas" clip-path="url(#' + clipId + ')">');
    for (var i = iDesde; i <= iHasta; i++) {
      if (!visible(i)) continue;
      var v = velas[i], cx = n1(x(i));
      var esDoji = Math.abs(v.c - v.o) < umbralDoji;
      var cc = esDoji ? C.doji : (v.c > v.o ? C.up : C.down);
      var clase = 'te-vela' + (o.animarDesde != null && i >= o.animarDesde ? ' te-nueva' : '');
      var g = '<g class="' + clase + '" data-i="' + i + '" data-paso="' + pasoDe[i] + '">';
      g += '<line x1="' + cx + '" y1="' + n1(y(v.h)) + '" x2="' + cx + '" y2="' + n1(y(v.l)) + '" stroke="' + cc + '" stroke-width="' + mechaW + '"/>';
      if (esDoji) {
        g += '<line x1="' + n1(cx - cuerpoW / 2) + '" y1="' + n1(y(v.o)) + '" x2="' + n1(cx + cuerpoW / 2) + '" y2="' + n1(y(v.o)) + '" stroke="' + cc + '" stroke-width="' + (mini ? 1.2 : 1.8) + '"/>';
      } else {
        var yt = y(Math.max(v.o, v.c)), yb = y(Math.min(v.o, v.c));
        g += '<rect x="' + n1(cx - cuerpoW / 2) + '" y="' + n1(yt) + '" width="' + n1(cuerpoW) + '" height="' + n1(Math.max(1, yb - yt)) + '" fill="' + cc + '"/>';
      }
      out.push(g + '</g>');
      cajasVelas.push({ x: x(i) - cuerpoW / 2 - 1, y: y(v.h) - 1, w: cuerpoW + 2, h: y(v.l) - y(v.h) + 2 });
    }
    out.push('</g>');
    if (ind) out.push(dibujarIndicadores());

    // ---------- anotaciones ----------
    // tramo de índices que ocupa cada anotación (para descartar las que quedan fuera de la ventana)
    function tramoDe(a) {
      if (a.tipo === 'linea') return [a.de[0], Math.max(a.a[0], a.extender != null ? a.extender : a.a[0])];
      if (a.tipo === 'nivel' || a.tipo === 'zona') return [a.desde, a.hasta];
      if (a.tipo === 'resaltar') return [Math.min.apply(null, a.indices), Math.max.apply(null, a.indices)];
      if (a.tipo === 'flecha') return [Math.min(a.de[0], a.a[0]), Math.max(a.de[0], a.a[0])];
      if (a.tipo === 'rr') return [a.i, a.hasta];
      if (a.tipo === 'curva') return [a.puntos[0][0], a.puntos[a.puntos.length - 1][0]];
      return [a.i, a.i];
    }
    var anots = (ej.annotations || []).filter(function (a) {
      if ((a.paso || 1) > pasoAnot) return false;
      if (mini) return a.tipo === 'linea' || a.tipo === 'curva' || (a.tipo === 'nivel' && (!a.color || a.color === 'estructura'));
      if (zoom) { var t = tramoDe(a); if (t[1] < va - 0.5 || t[0] > vb + 0.5) return false; }
      return true;
    });
    if (!o.ocultarDibujo && anots.length) out.push(dibujarAnotaciones());
    out.push('</svg>');
    return out.join('');

    // ===================================================================
    // medias móviles sobre las velas + paneles de volumen y RSI (solo velas ya reveladas)
    function dibujarIndicadores() {
      var s = [], COLE = { 20: '#F59E0B', 50: '#22D3EE', 200: '#E879F9' };
      var vis = function (i) { return i >= iDesde && i <= iHasta && visible(i); };
      var linea = function (pts, color, extra) {
        return pts.length > 1 ? '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + color + '" stroke-width="1.6" stroke-linejoin="round"' + (extra || '') + ' clip-path="url(#' + clipId + ')"/>' : '';
      };
      var leyX = X0 + 4;
      (ind.ema || []).forEach(function (n) {
        var arr = ej.indic['ema' + n], pts = [];
        for (var i = iDesde; i <= iHasta; i++) if (arr[i] != null && vis(i)) pts.push(n1(x(i)) + ',' + n1(y(arr[i])));
        s.push(linea(pts, COLE[n], ' stroke-opacity="0.9"'));
        var t = 'EMA ' + n + (fueraEma[n] || ''), w = t.length * 6.2 + 4;
        s.push('<text x="' + n1(leyX) + '" y="15" font-size="10.5" font-weight="700" fill="' + COLE[n] + '">' + t + '</text>');
        cajasFijas.push({ x: leyX - 2, y: 3, w: w, h: 16 });
        leyX += w + 8;
      });
      if (Hv) {
        var topV = H + 6, altoV = Hv - 12, vmax = 1, vol = ej.indic.vol, vm = ej.indic.volMedia;
        for (var i = iDesde; i <= iHasta; i++) vmax = Math.max(vmax, vol[i], vm && vm[i] ? vm[i] : 0);
        yVol = function (k) { return topV + altoV - vol[k] / vmax * altoV; };
        s.push('<line x1="' + X0 + '" y1="' + H + '" x2="' + X1 + '" y2="' + H + '" stroke="' + C.grid + '" stroke-width="1"/>');
        var barras = '';
        for (i = iDesde; i <= iHasta; i++) {
          if (!vis(i)) continue;
          var vv = velas[i], yb2 = yVol(i);
          barras += '<rect x="' + n1(x(i) - cuerpoW / 2) + '" y="' + n1(yb2) + '" width="' + n1(cuerpoW) + '" height="' + n1(Math.max(1, topV + altoV - yb2)) +
            '" fill="' + (vv.c >= vv.o ? C.up : C.down) + '" fill-opacity="0.55"/>';
        }
        s.push('<g clip-path="url(#' + clipId + ')">' + barras + '</g>');
        if (vm && ind.volMedia !== false) {
          var pm = [];
          for (i = iDesde; i <= iHasta; i++) if (vis(i)) pm.push(n1(x(i)) + ',' + n1(topV + altoV - vm[i] / vmax * altoV));
          s.push(linea(pm, C.resaltar, ' stroke-dasharray="4 3" stroke-opacity="0.85"'));
        }
        s.push('<text x="' + (X0 + 4) + '" y="' + (topV + 9) + '" font-size="10" fill="' + C.eje + '">Volumen' + (vm && ind.volMedia !== false ? ' · media 20' : '') + '</text>');
        cajasFijas.push({ x: X0 + 2, y: topV, w: (vm && ind.volMedia !== false ? 21 : 8) * 5.6 + 4, h: 12 });   // la leyenda no se tapa
      }
      if (Hr) {
        var topR = H + Hv + 8, altoR = Hr - 16, rs = ej.indic.rsi;
        yRsi = function (v) { return topR + (100 - v) / 100 * altoR; };
        s.push('<line x1="' + X0 + '" y1="' + (H + Hv) + '" x2="' + X1 + '" y2="' + (H + Hv) + '" stroke="' + C.grid + '" stroke-width="1"/>');
        [70, 30].forEach(function (nv) {
          s.push('<line x1="' + X0 + '" y1="' + n1(yRsi(nv)) + '" x2="' + X1 + '" y2="' + n1(yRsi(nv)) + '" stroke="' + C.eje + '" stroke-opacity="0.5" stroke-dasharray="4 4"/>');
          s.push('<text x="' + (X1 + 8) + '" y="' + n1(yRsi(nv)) + '" dy="0.35em" font-size="10" fill="' + C.eje + '">' + nv + '</text>');
        });
        var pr = [];
        for (i = iDesde; i <= iHasta; i++) if (rs[i] != null && vis(i)) pr.push(n1(x(i)) + ',' + n1(yRsi(rs[i])));
        s.push(linea(pr, C.medida));
        s.push('<text x="' + (X0 + 4) + '" y="' + (topR + 8) + '" font-size="10" fill="' + C.eje + '">RSI 14</text>');
        cajasFijas.push({ x: X0 + 2, y: topR - 2, w: 40, h: 12 });
      }
      return s.join('');
    }

    // ===================================================================
    function dibujarAnotaciones() {
      var angosto = W < 520;
      var FS = angosto ? 10.5 : 11.5, HL = FS + 8;
      var cajas = cajasFijas.slice(), etiquetas = [], piezas = [];
      // y de una anotación: en el panel RSI usa su propia escala (0–100)
      var yA = function (a, p) { return a.panel === 'rsi' && yRsi ? yRsi(p) : y(p); };

      function solapa(b, lista) {
        for (var z = 0; z < lista.length; z++) {
          var c = lista[z];
          if (b.x < c.x + c.w && b.x + b.w > c.x && b.y < c.y + c.h && b.y + b.h > c.y) return true;
        }
        return false;
      }
      function caja(cx, cy, w, h, al) {
        var bx = al === 'izq' ? cx : al === 'der' ? cx - w : cx - w / 2;
        return { x: clamp(bx, X0 + 1, X1 - w - 1), y: clamp(cy - h / 2, 2, Ht - h - 2), w: w, h: h };
      }
      function areaSolape(b, lista) {
        var s = 0;
        lista.forEach(function (c) {
          var ox = Math.min(b.x + b.w, c.x + c.w) - Math.max(b.x, c.x), oy = Math.min(b.y + b.h, c.y + c.h) - Math.max(b.y, c.y);
          if (ox > 0 && oy > 0) s += ox * oy;
        });
        return s;
      }
      // primera candidata libre de etiquetas y velas; si no hay, libre de etiquetas;
      // si todas chocan, la que menos tapa otras etiquetas
      function elegir(cands) {
        var pasadas = [cajas.concat(cajasVelas), cajas];
        for (var ps = 0; ps < pasadas.length; ps++) {
          for (var c = 0; c < cands.length; c++) {
            if (!solapa(cands[c], pasadas[ps])) { cajas.push(cands[c]); return cands[c]; }
          }
        }
        var mejor = cands[0], minimo = Infinity;
        cands.forEach(function (cd) { var a = areaSolape(cd, cajas); if (a < minimo) { minimo = a; mejor = cd; } });
        cajas.push(mejor);
        return mejor;
      }
      function texto(a, campo) {
        var corta = a[campo + 'Corta'];
        return angosto && corta != null ? corta : a[campo];
      }
      function anchoT(t) { return t.length * FS * 0.58 + 14; }
      function etiqueta(t, color, generar, paso) {
        if (!t) return null;
        var w = anchoT(t);
        var b = elegir(generar(w));
        etiquetas.push({ paso: paso, svg: '<rect x="' + n1(b.x) + '" y="' + n1(b.y) + '" width="' + n1(w) + '" height="' + HL +
          '" rx="' + (HL / 2) + '" fill="' + C.pastilla + '" stroke="' + color + '" stroke-opacity="0.55" stroke-width="1"/>' +
          '<text x="' + n1(b.x + w / 2) + '" y="' + n1(b.y + HL / 2) + '" dy="0.35em" text-anchor="middle" font-size="' + FS +
          '" font-weight="600" fill="' + color + '">' + esc(t) + '</text>' });
        return b;
      }
      function grupo(a, contenido, extraClase) {
        var paso = a.paso || 1;
        var cl = 'te-anot te-' + a.tipo + (extraClase || '') + (o.animarPaso != null && paso === o.animarPaso ? ' te-nueva' : '');
        return '<g class="' + cl + '" data-paso="' + paso + '">' + contenido + '</g>';
      }
      function dash(a) { return a.estilo === 'punteada' ? ' stroke-dasharray="6 4"' : ''; }

      // ----- puntos: los de velas contiguas se agrupan en fila con líneas guía -----
      var ph = angosto ? 16 : 18;
      var pts = anots.filter(function (a) { return a.tipo === 'punto'; }).map(function (a) {
        var vv = velas[a.i], t = String(a.texto);
        var arribaP = a.panel === 'rsi' ? a.precio >= 50 : a.precio >= (vv.h + vv.l) / 2;
        return { a: a, arriba: arribaP, t: t, pw: t.length > 1 ? 8 + t.length * (angosto ? 6.2 : 7) : ph, x: x(a.i), y: yA(a, a.precio) };
      }).sort(function (p1, p2) { return p1.x - p2.x; });
      var grupos = [];
      pts.forEach(function (p) {
        var gr = grupos[grupos.length - 1], ult = gr && gr[gr.length - 1];
        if (gr && ult.arriba === p.arriba && p.x - ult.x < (ult.pw + p.pw) / 2 + 3) gr.push(p); else grupos.push([p]);
      });
      grupos.forEach(function (gr) {
        var total = gr.reduce(function (s, p) { return s + p.pw; }, 0) + 3 * (gr.length - 1);
        var medio = gr.reduce(function (s, p) { return s + p.x; }, 0) / gr.length;
        var x0 = clamp(medio - total / 2, X0 + 1, X1 - total - 1);
        var arriba = gr[0].arriba;
        var borde = arriba ? Math.min.apply(null, gr.map(function (p) { return p.y; })) : Math.max.apply(null, gr.map(function (p) { return p.y; }));
        var elegido = null;
        for (var ps = 0; ps < 2 && !elegido; ps++) {
          var lista = ps === 0 ? cajas.concat(cajasVelas) : cajas;
          for (var kk = 0; kk < 4 && !elegido; kk++) {
            var y0 = arriba ? borde - 6 - ph - kk * (ph + 3) : borde + 6 + kk * (ph + 3);
            y0 = clamp(y0, 2, Ht - ph - 2);
            var xx = x0, bs = [];
            gr.forEach(function (p) { bs.push({ x: xx, y: y0, w: p.pw, h: ph }); xx += p.pw + 3; });
            if (!bs.some(function (b) { return solapa(b, lista); })) elegido = bs;
          }
        }
        if (!elegido) {
          var y1 = clamp(arriba ? borde - 6 - ph : borde + 6, 2, Ht - ph - 2), xx2 = x0;
          elegido = gr.map(function (p) { var b = { x: xx2, y: y1, w: p.pw, h: ph }; xx2 += p.pw + 3; return b; });
        }
        gr.forEach(function (p, j) {
          var b = elegido[j];
          cajas.push(b);
          var bcx = b.x + p.pw / 2, s = '';
          var yGuia = arriba ? b.y + ph : b.y;
          if (Math.abs(bcx - p.x) > 1.5 || Math.abs(yGuia - p.y) > 8) {
            s += '<line x1="' + n1(p.x) + '" y1="' + n1(p.y + (arriba ? -2 : 2)) + '" x2="' + n1(bcx) + '" y2="' + n1(yGuia) +
              '" stroke="' + C.punto + '" stroke-width="1" stroke-opacity="0.45"/>';
          }
          s += '<rect x="' + n1(b.x) + '" y="' + n1(b.y) + '" width="' + n1(p.pw) + '" height="' + ph + '" rx="' + (ph / 2) + '" fill="' + C.punto + '"/>' +
            '<text x="' + n1(bcx) + '" y="' + n1(b.y + ph / 2) + '" dy="0.35em" text-anchor="middle" font-size="' + (angosto ? 9.5 : 10.5) +
            '" font-weight="700" fill="' + C.puntoTexto + '">' + esc(p.t) + '</text>';
          if (p.a.titulo) s = '<g><title>' + esc(p.a.titulo) + '</title>' + s + '</g>';   // tooltip al pasar el ratón
          piezas.push({ a: p.a, s: s });
        });
      });

      // ----- resto, en orden de prioridad para colocar etiquetas -----
      var prioridad = { marca: 1, flecha: 2, rr: 3, medida: 4, nivel: 5, linea: 6, curva: 7, zona: 8, resaltar: 9 };
      anots.filter(function (a) { return a.tipo !== 'punto'; })
        .sort(function (a1, a2) { return prioridad[a1.tipo] - prioridad[a2.tipo]; })
        .forEach(function (a) {
          var s = '', c, paso = a.paso || 1;
          if (a.tipo === 'marca') {
            var vm = velas[a.i], cxm = x(a.i), enVol = a.panel === 'vol' && yVol, arr = enVol || a.lado === 'arriba';
            c = col(a.color || COLOR_MARCA[a.texto] || 'estructura');
            var base = enVol ? yVol(a.i) - 4 : arr ? y(vm.h) - 4 : y(vm.l) + 4;
            var b = etiqueta(texto(a, 'texto'), c, function (w) {
              var cs = [];
              for (var kk = 0; kk < 5; kk++) {
                var cy = arr ? base - 10 - HL / 2 - kk * (HL + 3) : base + 10 + HL / 2 + kk * (HL + 3);
                cs.push(caja(cxm, cy, w, HL, 'centro'));
                if (kk < 2) [0.35, -0.35, 0.8, -0.8].forEach(function (f) { cs.push(caja(cxm + w * f, cy, w, HL, 'centro')); });
              }
              // último recurso: el lado contrario de la vela
              var opuesto = enVol ? base : arr ? y(vm.l) + 4 : y(vm.h) - 4;
              for (var ko = 0; ko < 3; ko++) {
                var cyo = arr ? opuesto + 10 + HL / 2 + ko * (HL + 3) : opuesto - 10 - HL / 2 - ko * (HL + 3);
                cs.push(caja(cxm, cyo, w, HL, 'centro'));
                cs.push(caja(cxm + w * 0.6, cyo, w, HL, 'centro'));
                cs.push(caja(cxm - w * 0.6, cyo, w, HL, 'centro'));
              }
              return cs;
            }, paso);
            if (b) {
              // línea guía desde el extremo de la vela más cercano a la etiqueta
              var yHi = enVol ? base : y(vm.h) - 4, yLo = enVol ? Ht : y(vm.l) + 4, xEt = clamp(cxm, b.x + 6, b.x + b.w - 6);
              if (b.y >= yLo) s = '<line x1="' + n1(cxm) + '" y1="' + n1(yLo) + '" x2="' + n1(xEt) + '" y2="' + n1(b.y) + '" stroke="' + c + '" stroke-width="1.2" stroke-opacity="0.8"/>';
              else if (b.y + HL <= yHi) s = '<line x1="' + n1(cxm) + '" y1="' + n1(yHi) + '" x2="' + n1(xEt) + '" y2="' + n1(b.y + HL) + '" stroke="' + c + '" stroke-width="1.2" stroke-opacity="0.8"/>';
            }
          } else if (a.tipo === 'flecha') {
            c = col(a.color);
            var fx0 = x(a.de[0]), fy0 = y(a.de[1]), fx1 = x(a.a[0]), fy1 = y(a.a[1]);
            var ang = Math.atan2(fy1 - fy0, fx1 - fx0), L = 10;
            var bx1 = fx1 - L * 0.8 * Math.cos(ang), by1 = fy1 - L * 0.8 * Math.sin(ang);
            s = '<line x1="' + n1(fx0) + '" y1="' + n1(fy0) + '" x2="' + n1(bx1) + '" y2="' + n1(by1) + '" stroke="' + c + '" stroke-width="2.2" stroke-opacity="0.9" stroke-linecap="round"/>' +
              '<polygon points="' + n1(fx1) + ',' + n1(fy1) + ' ' + n1(fx1 - L * Math.cos(ang - 0.45)) + ',' + n1(fy1 - L * Math.sin(ang - 0.45)) +
              ' ' + n1(fx1 - L * Math.cos(ang + 0.45)) + ',' + n1(fy1 - L * Math.sin(ang + 0.45)) + '" fill="' + c + '"/>';
            var sube = fy1 < fy0, sg = sube ? -1 : 1;
            etiqueta(texto(a, 'etiqueta'), c, function (w) {
              return [caja(fx1, fy1 + sg * HL * 0.95, w, HL, 'centro'), caja(fx1 + 8, fy1, w, HL, 'izq'),
                caja(fx1 - 8, fy1, w, HL, 'der'), caja(fx1, fy1 + sg * HL * 2, w, HL, 'centro'),
                caja(fx1, fy1 - sg * HL * 0.95, w, HL, 'centro')];
            }, paso);
          } else if (a.tipo === 'rr') {
            // caja de posición: verde entre entrada y objetivo, roja entre entrada y stop
            var rx0 = x(a.i) - slot * 0.5, rx1 = x(Math.min(N - 1, a.hasta)) + slot * 0.5, rw2 = rx1 - rx0;
            var yE = y(a.entrada), yS = y(a.stop), yO = y(a.objetivo);
            s = '<rect x="' + n1(rx0) + '" y="' + n1(Math.min(yE, yO)) + '" width="' + n1(rw2) + '" height="' + n1(Math.max(1, Math.abs(yO - yE))) +
              '" fill="' + C.confirmacion + '" fill-opacity="' + C.opZona + '" stroke="' + C.confirmacion + '" stroke-opacity="0.3" stroke-width="1"/>' +
              '<rect x="' + n1(rx0) + '" y="' + n1(Math.min(yE, yS)) + '" width="' + n1(rw2) + '" height="' + n1(Math.max(1, Math.abs(yS - yE))) +
              '" fill="' + C.invalidacion + '" fill-opacity="' + C.opZona + '" stroke="' + C.invalidacion + '" stroke-opacity="0.3" stroke-width="1"/>' +
              '<line x1="' + n1(rx0) + '" y1="' + n1(yE) + '" x2="' + n1(rx1) + '" y2="' + n1(yE) + '" stroke="' + C.punto + '" stroke-opacity="0.75" stroke-width="1.5"/>';
            var ratio = Math.abs(a.objetivo - a.entrada) / Math.max(1e-9, Math.abs(a.entrada - a.stop));
            etiqueta('R:R 1 : ' + ratio.toFixed(1).replace('.', ','), C.punto, function (w) {
              return [caja(rx1 + 4, yE, w, HL, 'izq'), caja(rx0 - 4, yE, w, HL, 'der'), caja(rx0 + rw2 / 2, yE + HL * 0.9, w, HL, 'centro'),
                caja(rx0 + rw2 / 2, yE - HL * 0.9, w, HL, 'centro'), caja(rx1 + 4, yE + HL * 1.1, w, HL, 'izq'), caja(rx1 + 4, yE - HL * 1.1, w, HL, 'izq')];
            }, paso);
          } else if (a.tipo === 'curva') {
            // curva suave (Catmull-Rom → Bézier) por los puntos [i, precio]: arco de una taza o de un fondo redondeado
            c = col(a.color);
            var pc = a.puntos.map(function (pt) { return [x(pt[0]), y(pt[1])]; });
            var dC = 'M' + n1(pc[0][0]) + ' ' + n1(pc[0][1]);
            for (var kc = 1; kc < pc.length; kc++) {
              var q0 = pc[kc - 2] || pc[kc - 1], q1 = pc[kc - 1], q2 = pc[kc], q3 = pc[kc + 1] || q2;
              dC += ' C' + n1(q1[0] + (q2[0] - q0[0]) / 6) + ' ' + n1(q1[1] + (q2[1] - q0[1]) / 6) + ' ' +
                n1(q2[0] - (q3[0] - q1[0]) / 6) + ' ' + n1(q2[1] - (q3[1] - q1[1]) / 6) + ' ' + n1(q2[0]) + ' ' + n1(q2[1]);
            }
            s = '<path d="' + dC + '" fill="none" stroke="' + c + '" stroke-width="' + (mini ? 1.2 : 2) + '" stroke-opacity="0.85" stroke-linecap="round"' + dash(a) + '/>';
            if (!mini && a.etiqueta) {
              var bajo = pc.reduce(function (m, pt) { return pt[1] > m[1] ? pt : m; }, pc[0]);
              etiqueta(texto(a, 'etiqueta'), c, function (w) {
                return [caja(bajo[0], bajo[1] + HL * 0.9, w, HL, 'centro'), caja(bajo[0], bajo[1] + HL * 1.9, w, HL, 'centro'), caja(bajo[0] + w * 0.6, bajo[1] + HL * 0.9, w, HL, 'centro')];
              }, paso);
            }
          } else if (a.tipo === 'medida') {
            c = C.medida;
            var mx = x(a.i) + slot * 0.5 + 5, ya1 = y(a.pDesde), ya2 = y(a.pHasta);
            s = '<line x1="' + n1(mx) + '" y1="' + n1(ya1) + '" x2="' + n1(mx) + '" y2="' + n1(ya2) + '" stroke="' + c + '" stroke-width="1.5"/>' +
              '<line x1="' + n1(mx - 4) + '" y1="' + n1(ya1) + '" x2="' + n1(mx + 4) + '" y2="' + n1(ya1) + '" stroke="' + c + '" stroke-width="1.5"/>' +
              '<line x1="' + n1(mx - 4) + '" y1="' + n1(ya2) + '" x2="' + n1(mx + 4) + '" y2="' + n1(ya2) + '" stroke="' + c + '" stroke-width="1.5"/>';
            var fuera = ya1 > ya2 ? 1 : -1;   // la etiqueta va por fuera del extremo (pDesde)
            etiqueta(texto(a, 'etiqueta'), c, function (w) {
              var cym = (ya1 + ya2) / 2;
              return [caja(mx, ya1 + fuera * HL * 0.85, w, HL, 'centro'), caja(mx, ya1 + fuera * HL * 1.9, w, HL, 'centro'),
                caja(mx + 6, cym, w, HL, 'izq'), caja(mx - 10, cym, w, HL, 'der'), caja(mx + 6, ya1, w, HL, 'izq')];
            }, paso);
          } else if (a.tipo === 'nivel') {
            c = col(a.color);
            var xs = x(a.desde) - slot / 2, xe = x(a.hasta) + slot / 2, yl = y(a.precio);
            s = '<line x1="' + n1(xs) + '" y1="' + n1(yl) + '" x2="' + n1(xe) + '" y2="' + n1(yl) + '" stroke="' + c +
              '" stroke-width="' + (mini ? 1 : 1.5) + '"' + dash(a) + ' clip-path="url(#' + clipId + ')"/>';
            if (!mini) etiqueta(texto(a, 'etiqueta'), c, function (w) {
              var cs = [];
              [0.75, 1.9].forEach(function (d) {
                [[xe, 'der'], [xs, 'izq'], [(xs + xe) / 2, 'centro']].forEach(function (an) {
                  cs.push(caja(an[0], yl - HL * d, w, HL, an[1]));
                  cs.push(caja(an[0], yl + HL * d, w, HL, an[1]));
                });
                if (d < 1) { cs.push(caja(xs - 4, yl, w, HL, 'der')); cs.push(caja(xe + 4, yl, w, HL, 'izq')); }
              });
              return cs;
            }, paso);
          } else if (a.tipo === 'linea') {
            c = col(a.color);
            var xa = x(a.de[0]), ya = yA(a, a.de[1]), xb = x(a.a[0]), pb = a.a[1];
            if (a.extender != null) {
              pb = a.a[0] === a.de[0] ? a.de[1] : a.de[1] + (a.a[1] - a.de[1]) * (a.extender - a.de[0]) / (a.a[0] - a.de[0]);
              xb = x(a.extender);
            }
            var ybl = yA(a, pb);
            s = '<line x1="' + n1(xa) + '" y1="' + n1(ya) + '" x2="' + n1(xb) + '" y2="' + n1(ybl) + '" stroke="' + c +
              '" stroke-width="' + (mini ? 1.2 : 1.8) + '" stroke-linecap="round"' + dash(a) + ' clip-path="url(#' + clipId + ')"/>';
            if (!mini) etiqueta(texto(a, 'etiqueta'), c, function (w) {
              var cs = [];
              [0.85, 1.9].forEach(function (d) {
                [1, 0.8, 0.6, 0.4, 0.2, 0.05].forEach(function (t) {
                  var px = xa + (xb - xa) * t, py = ya + (ybl - ya) * t, al = t === 1 ? 'der' : 'centro';
                  cs.push(caja(px, py - HL * d, w, HL, al));
                  cs.push(caja(px, py + HL * d, w, HL, al));
                });
              });
              return cs;
            }, paso);
          } else if (a.tipo === 'zona') {
            c = col(a.color);
            var zx = x(a.desde) - slot / 2, zw = x(a.hasta) - x(a.desde) + slot;
            var zy = y(a.pMax), zh = Math.max(1, y(a.pMin) - y(a.pMax));
            s = '<rect x="' + n1(zx) + '" y="' + n1(zy) + '" width="' + n1(zw) + '" height="' + n1(zh) + '" fill="' + c +
              '" fill-opacity="' + C.opZona + '" stroke="' + c + '" stroke-opacity="0.45" stroke-width="1" rx="3"/>';
            etiqueta(texto(a, 'etiqueta'), c, function (w) {
              return [caja(zx, zy - HL * 0.7, w, HL, 'izq'), caja(zx, zy + zh + HL * 0.7, w, HL, 'izq'),
                caja(zx + zw, zy - HL * 0.7, w, HL, 'der'), caja(zx, zy - HL * 1.8, w, HL, 'izq')];
            }, paso);
          } else if (a.tipo === 'resaltar') {
            c = C.resaltar;
            var imin = Math.min.apply(null, a.indices), imax = Math.max.apply(null, a.indices);
            var hh = -Infinity, ll = Infinity;
            a.indices.forEach(function (j) { hh = Math.max(hh, velas[j].h); ll = Math.min(ll, velas[j].l); });
            var rx0 = x(imin) - slot * 0.5 - 2, rw = x(imax) - x(imin) + slot + 4;
            var ry0 = y(hh) - 6, rh = y(ll) - y(hh) + 12;
            s = '<rect x="' + n1(rx0) + '" y="' + n1(ry0) + '" width="' + n1(rw) + '" height="' + n1(rh) + '" rx="6" fill="' + c +
              '" fill-opacity="' + C.opResaltar + '" stroke="' + c + '" stroke-opacity="0.8" stroke-width="1.2"/>';
            etiqueta(texto(a, 'etiqueta'), c, function (w) {
              return [caja(rx0 + rw / 2, ry0 - HL * 0.7, w, HL, 'centro'), caja(rx0 + rw / 2, ry0 + rh + HL * 0.7, w, HL, 'centro'),
                caja(rx0 + rw / 2, ry0 - HL * 1.8, w, HL, 'centro')];
            }, paso);
          }
          if (s) piezas.push({ a: a, s: s });
        });

      var orden = { rr: -1, zona: 0, resaltar: 1, nivel: 2, curva: 3, linea: 3, medida: 4, flecha: 5, punto: 6, marca: 7 };
      var res = ['<g clip-path="url(#' + clipId + ')">'].concat(piezas.sort(function (p1, p2) { return orden[p1.a.tipo] - orden[p2.a.tipo]; })
        .map(function (pz) { return grupo(pz.a, pz.s); }), ['</g>']);
      etiquetas.forEach(function (e) {
        var cl = 'te-anot te-etq' + (o.animarPaso != null && e.paso === o.animarPaso ? ' te-nueva' : '');
        res.push('<g class="' + cl + '" data-paso="' + e.paso + '">' + e.svg + '</g>');
      });
      return res.join('');
    }
  }

  TE.chartSVG = chartSVG;
  TE.chartTemas = TEMAS;
})(globalThis.TE = globalThis.TE || {});
