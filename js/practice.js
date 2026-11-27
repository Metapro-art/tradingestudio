/* practice.js — modo práctica: pregunta, repaso de errores y reto diario. */
(function (TE) {
  'use strict';

  var PREGUNTAS_RETO = 5;
  var DIRS = [{ f: '↑', t: 'Sube' }, { f: '↓', t: 'Baja' }, { f: '↔', t: 'Cualquier lado' }];
  var st = null;          // estado del modo práctica (vive mientras la página esté abierta)
  var $raiz = null;

  function fechaHoy() { var d = new Date(); return d.getFullYear() * 10000 + (d.getMonth() + 1) * 100 + d.getDate(); }
  function fechaTxt(n) { var s = String(n); return s.slice(6, 8) + '/' + s.slice(4, 6) + '/' + s.slice(0, 4); }
  function barajar(arr, rnd) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) { var j = Math.floor(rnd() * (i + 1)), t = a[i]; a[i] = a[j]; a[j] = t; }
    return a;
  }

  // solo entran al quiz las secciones con práctica (las de contexto y herramientas no)
  // practica: false en el patrón lo saca del quiz (p. ej. las lecciones de variantes Adán y Eva)
  function enQuiz(q) { return q.practica !== false && TE.seccionesPractica().indexOf(q.seccion) >= 0; }
  function delQuiz() { return TE.ordenados().filter(enQuiz); }

  // 3 distractores parecidos: primero gemelos/opuestos (relacionados), luego misma sección, luego mismo nº de velas
  function opcionesPara(p, rnd) {
    var otros = delQuiz().filter(function (q) { return q.id !== p.id; });
    var rel = (p.relacionados || []).map(TE.porId).filter(function (q) { return q && enQuiz(q); });
    var fuera = function (q) { return rel.indexOf(q) < 0; };
    var pool = barajar(rel, rnd)
      .concat(barajar(otros.filter(function (q) { return q.seccion === p.seccion && fuera(q); }), rnd))
      .concat(barajar(otros.filter(function (q) { return q.velas === p.velas && q.seccion !== p.seccion && fuera(q); }), rnd))
      .concat(barajar(otros, rnd));
    var elegidos = [];
    pool.forEach(function (q) { if (elegidos.length < 3 && elegidos.indexOf(q) < 0) elegidos.push(q); });
    return barajar(elegidos.concat([p]), rnd).map(function (q) { return q.id; });
  }

  // Reto diario: mismas 5 preguntas todo el día (semilla = AAAAMMDD)
  function preguntasReto(fecha) {
    var rng = TE.gen.crearRng(fecha);
    return barajar(delQuiz(), rng.next).slice(0, PREGUNTAS_RETO).map(function (p, k) { return { id: p.id, seed: fecha * 10 + k }; });
  }

  function crearPregunta(id, seed, rnd) {
    var p = TE.porId(id);
    return { p: p, seed: seed, opciones: opcionesPara(p, rnd), r1: null, r2: null, revelada: false };
  }

  function siguiente() {
    var S = TE.storage;
    if (st.modo === 'reto') {
      var hechas = S.reto(st.fecha).respuestas.length;
      if (hechas >= PREGUNTAS_RETO) { st.q = null; return; }
      var it = preguntasReto(st.fecha)[hechas];
      st.q = crearPregunta(it.id, it.seed, TE.gen.crearRng(it.seed + 7).next);
      return;
    }
    var pool;
    if (st.modo === 'errores') {
      pool = Object.keys(S.errores()).map(TE.porId).filter(function (p) { return p && enQuiz(p); });
      if (!pool.length) { st.modo = 'libre'; return siguiente(); }
    } else {
      pool = delQuiz().filter(function (p) { return st.secciones.indexOf(p.seccion) >= 0; });
      if (!pool.length) pool = delQuiz();
    }
    var p = pool[Math.floor(Math.random() * pool.length)];
    if (st.q && pool.length > 1 && p === st.q.p) p = pool[(pool.indexOf(p) + 1) % pool.length];
    st.q = crearPregunta(p.id, 1 + Math.floor(Math.random() * 999999), Math.random);
  }

  function revelar() {
    var S = TE.storage, q = st.q;
    q.revelada = true;
    q.ok1 = q.r1 === q.p.id;
    q.ok2 = q.r2 === q.p.direccion.flecha;
    var ok = q.ok1 && q.ok2;
    if (ok) { st.racha++; S.reducirError(q.p.id); } else { st.racha = 0; S.registrarError(q.p.id); }
    var stats = S.stats();
    stats.preguntas++; if (ok) stats.aciertos++;
    stats.mejorRacha = Math.max(stats.mejorRacha || 0, st.racha);
    S.guardarStats(stats);
    st.sesion.preguntas++; if (ok) st.sesion.aciertos++;
    if (st.modo === 'reto') {
      var r = S.reto(st.fecha);
      if (r.respuestas.length < PREGUNTAS_RETO) { r.respuestas.push({ id: q.p.id, ok1: q.ok1, ok2: q.ok2 }); S.guardarReto(r); }
    }
  }

  // ---------- vista ----------
  function htmlMarcador(esc) {
    var S = TE.storage, stats = S.stats();
    if (st.modo === 'reto') {
      var r = S.reto(st.fecha), n = r.respuestas.length;
      var perf = r.respuestas.filter(function (x) { return x.ok1 && x.ok2; }).length;
      return '<div class="marcador"><div><span>Reto del</span><b>' + fechaTxt(st.fecha) + '</b></div><div><span>Pregunta</span><b>' +
        Math.min(n + (st.q && !st.q.revelada ? 1 : 0), PREGUNTAS_RETO) + ' / ' + PREGUNTAS_RETO + '</b></div><div><span>Perfectas</span><b>' + perf + '</b></div></div>';
    }
    return '<div class="marcador"><div><span>Aciertos</span><b>' + st.sesion.aciertos + ' / ' + st.sesion.preguntas + '</b></div>' +
      '<div><span>Racha</span><b>' + st.racha + '</b></div><div><span>Mejor racha</span><b>' + (stats.mejorRacha || 0) + '</b></div></div>';
  }

  function htmlPregunta(esc) {
    var q = st.q, p = q.p;
    var h = '<section class="tarjeta pregunta">' +
      TE.ui.barraZoom('p', false) +
      '<div class="lienzo" id="p-lienzo"></div>' +
      '<p class="nota-grafico sec">' + (q.revelada ? 'Así continuó este ejemplo, con el patrón dibujado.' : 'Sin dibujo: el gráfico termina justo después del patrón, en el borde derecho.') + '</p>' +
      '<h2>1. ¿Qué patrón es?</h2><div class="opciones">';
    q.opciones.forEach(function (id) {
      var o = TE.porId(id), cl = '';
      if (q.r1 != null) cl = id === p.id && q.revelada ? ' correcta' : id === q.r1 ? (q.revelada ? ' incorrecta' : ' elegida') : '';
      h += '<button class="boton opcion' + cl + '" data-r1="' + id + '"' + (q.r1 != null ? ' disabled' : '') + '>' + esc(o.nombre) + '</button>';
    });
    h += '</div><h2>2. ¿Hacia dónde iría el precio?</h2><div class="opciones dirs">';
    DIRS.forEach(function (d) {
      var cl = '';
      if (q.r2 != null) cl = d.f === p.direccion.flecha && q.revelada ? ' correcta' : d.f === q.r2 ? (q.revelada ? ' incorrecta' : ' elegida') : '';
      h += '<button class="boton opcion' + cl + '" data-r2="' + d.f + '"' + (q.r2 != null ? ' disabled' : '') + '><span class="dir-f">' + d.f + '</span> ' + d.t + '</button>';
    });
    h += '</div>';
    if (q.revelada) {
      var ok = q.ok1 && q.ok2;
      h += '<div class="feedback ' + (ok ? 'ok' : 'mal') + '" role="status">' +
        '<p class="fb-tit">' + (ok ? '✓ ¡Correcto!' : q.ok1 || q.ok2 ? '◐ A medias' : '✗ No esta vez') + '</p>' +
        '<p>' + (q.ok1 ? '✓' : '✗') + ' Era <b>' + esc(p.nombre) + '</b> (' + esc(p.nombreEn) + ').</p>' +
        '<p>' + (q.ok2 ? '✓' : '✗') + ' Dirección <b>' + esc(p.direccion.flecha) + '</b>: ' + esc(p.direccion.texto) + '</p>' +
        '<p class="sec">' + esc(p.resumen) + '</p>' +
        '<a class="enlace" href="#/patron/' + p.id + '">Ver el patrón en detalle ›</a></div>' +
        '<div class="p-acciones"><button class="boton primario" id="p-sig">' +
        (st.modo === 'reto' && TE.storage.reto(st.fecha).respuestas.length >= PREGUNTAS_RETO ? 'Ver resultado del reto' : 'Siguiente pregunta') + '</button></div>';
    }
    return h + '</section>';
  }

  function htmlFinReto(esc) {
    var r = TE.storage.reto(st.fecha);
    var perf = r.respuestas.filter(function (x) { return x.ok1 && x.ok2; }).length;
    var buenas = r.respuestas.reduce(function (s, x) { return s + (x.ok1 ? 1 : 0) + (x.ok2 ? 1 : 0); }, 0);
    return '<section class="tarjeta fin-reto"><h2>Reto completado</h2>' +
      '<p class="fin-num"><b>' + perf + '</b> de ' + PREGUNTAS_RETO + ' preguntas perfectas · ' + buenas + ' de ' + (2 * PREGUNTAS_RETO) + ' respuestas correctas</p>' +
      '<ul class="lista-reto">' + r.respuestas.map(function (x) {
        var p = TE.porId(x.id);
        return '<li class="' + (x.ok1 && x.ok2 ? 'ok' : 'mal') + '"><span>' + (x.ok1 && x.ok2 ? '✓' : '✗') + '</span><a href="#/patron/' + x.id + '">' + esc(p ? p.nombre : x.id) + '</a></li>';
      }).join('') + '</ul><p class="sec">Vuelve mañana para un reto nuevo. Mientras tanto, sigue con la práctica libre.</p>' +
      '<button class="boton primario" data-modo="libre">Ir a práctica libre</button></section>';
  }

  function htmlErrores(esc) {
    var errs = TE.storage.errores();
    var lista = Object.keys(errs).map(function (id) { return { p: TE.porId(id), n: errs[id] }; })
      .filter(function (x) { return x.p; }).sort(function (a, b) { return b.n - a.n; });
    var h = '<section class="tarjeta errores-card"><h2>Repaso de errores</h2>';
    if (!lista.length) return h + '<p class="sec">Aún no tienes errores. Los patrones que falles aparecerán aquí con su conteo; cada acierto resta uno.</p></section>';
    h += '<ul class="lista-errores">' + lista.map(function (x) {
      return '<li><a href="#/patron/' + x.p.id + '">' + esc(x.p.nombre) + '</a><span class="badge" title="Veces fallado">' + x.n + '</span></li>';
    }).join('') + '</ul>';
    if (st.modo !== 'errores') h += '<button class="boton primario" id="p-errores">Practicar solo mis errores</button>';
    return h + '</section>';
  }

  function render() {
    if (!$raiz) return;
    var esc = TE.ui.esc;
    var h = '<div id="practica"><h1 class="titulo-vista">Práctica</h1><p class="subtitulo-vista">Reconoce el patrón sin dibujo y decide hacia dónde iría el precio.</p>' +
      '<div class="segmentado modos" role="group" aria-label="Modo de práctica">' +
      '<button data-modo="libre" class="' + (st.modo !== 'reto' ? 'activo' : '') + '">Práctica libre</button>' +
      '<button data-modo="reto" class="' + (st.modo === 'reto' ? 'activo' : '') + '">Reto diario</button></div>' +
      htmlMarcador(esc);
    if (st.modo === 'libre') {
      h += '<div class="chips-sec" role="group" aria-label="Secciones">' + TE.secciones.filter(function (s) { return s.practica !== false; }).map(function (s) {
        var on = st.secciones.indexOf(s.n) >= 0;
        return '<button class="chip-sel' + (on ? ' on' : '') + '" data-sec="' + s.n + '" aria-pressed="' + on + '">' + s.n + '. ' + esc(s.titulo) + '</button>';
      }).join('') + '</div>';
    } else if (st.modo === 'errores') {
      h += '<div class="banner"><span>Practicando solo tus errores</span><button class="boton" data-modo="libre">Volver a práctica libre</button></div>';
    }
    h += st.q ? htmlPregunta(esc) : htmlFinReto(esc);
    h += htmlErrores(esc) + '</div>';
    $raiz.innerHTML = h;
    document.getElementById('practica').addEventListener('click', clic);
    pintarGrafico();
    var lz = document.getElementById('p-lienzo');
    if (lz && st.q) {
      var zm = TE.ui.zoomable(lz, {
        n: function () { return ejActual().candles.length; },
        ventana: function () { return st.q.zoom; },
        fijar: function (v) { st.q.zoom = v; },
        pintar: function () { st.q.animar = false; pintarGrafico(); },
        centro: function () { var ej = ejActual(); return (ej.patron[0] + ej.patron[1]) / 2; },
        tooltip: function () {}, ocultarTip: function () {}
      });
      TE.ui.conectarBotonesZoom('p', zm);
    }
  }

  // ejemplo de la pregunta (sin resultado hasta que se responde); al revelar cambia y el zoom se reinicia
  function ejActual() {
    var q = st.q;
    if (!q.ej || q.ejRevelada !== q.revelada) {
      q.ej = TE.ejemplo(q.p, q.seed, { escenario: 'funciona', conResultado: q.revelada });
      q.ejRevelada = q.revelada; q.zoom = null; q.animar = q.revelada;
    }
    return q.ej;
  }

  function pintarGrafico() {
    var lz = document.getElementById('p-lienzo');
    if (!lz || !st.q) return;
    var q = st.q, w = Math.max(280, Math.round(lz.clientWidth || 360));
    var ej = ejActual();
    var o = q.revelada ? { ancho: w, ventana: q.zoom } : { ancho: w, ocultarDibujo: true, ventana: q.zoom };
    if (q.revelada && q.animar) { o.animarDesde = ej.corte; o.animarPaso = 2; q.animar = false; }
    lz.innerHTML = TE.chartSVG(ej, o);
  }

  function clic(e) {
    var b = e.target.closest('button');
    if (!b || b.disabled) return;
    var S = TE.storage;
    if (b.hasAttribute('data-r1') || b.hasAttribute('data-r2')) {
      var q = st.q;
      if (!q || q.revelada) return;
      if (b.hasAttribute('data-r1') && q.r1 == null) q.r1 = b.getAttribute('data-r1');
      if (b.hasAttribute('data-r2') && q.r2 == null) q.r2 = b.getAttribute('data-r2');
      if (q.r1 != null && q.r2 != null) revelar();
      render();
      if (q.revelada) { var fb = document.querySelector('.feedback'); if (fb && fb.scrollIntoView) fb.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }
    } else if (b.id === 'p-sig') {
      siguiente(); render(); window.scrollTo(0, 0);
    } else if (b.id === 'p-errores') {
      st.modo = 'errores'; siguiente(); render(); window.scrollTo(0, 0);
    } else if (b.hasAttribute('data-modo')) {
      var m = b.getAttribute('data-modo');
      if (m === st.modo) return;
      st.modo = m; st.fecha = fechaHoy(); siguiente(); render();
    } else if (b.hasAttribute('data-sec')) {
      var n = Number(b.getAttribute('data-sec')), i = st.secciones.indexOf(n);
      if (i >= 0) { if (st.secciones.length > 1) st.secciones.splice(i, 1); } else st.secciones.push(n);
      st.secciones.sort();
      S.setPref('practica:secciones2', st.secciones);
      if (st.q && !st.q.revelada && st.q.r1 == null && st.q.r2 == null && st.secciones.indexOf(st.q.p.seccion) < 0) siguiente();
      render();
    }
  }

  TE.practica = {
    montar: function ($el) {
      $raiz = $el;
      if (!st) {
        // clave nueva: así las secciones añadidas (7, 8) entran seleccionadas por defecto
        st = { modo: 'libre', secciones: TE.storage.pref('practica:secciones2', TE.seccionesPractica()), sesion: { aciertos: 0, preguntas: 0 }, racha: 0, fecha: fechaHoy(), q: null };
      }
      // si llegan secciones o patrones nuevos (refrescar), descarta las que ya no existen
      st.secciones = st.secciones.filter(function (n) { return TE.seccionesPractica().indexOf(n) >= 0; });
      if (!st.secciones.length) st.secciones = TE.seccionesPractica();
      if (st.modo === 'reto' && st.fecha !== fechaHoy()) { st.fecha = fechaHoy(); st.q = null; }
      if (!st.q) siguiente();
      render();
    },
    redimensionar: pintarGrafico,
    // expuesto para los tests
    _opcionesPara: opcionesPara,
    _preguntasReto: preguntasReto
  };
})(globalThis.TE = globalThis.TE || {});
