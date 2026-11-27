/* app.js — router (hash) y vistas. Se carga al final. */
(function (TE) {
  'use strict';
  if (typeof document === 'undefined') return;   // en Node (tests) no hay DOM

  var $app = document.getElementById('app');
  var $tip = document.getElementById('tooltip');
  var S = TE.storage;
  var vistaActual = null, scrollBiblio = 0;

  // ---------- utilidades ----------
  function esc(s) {
    return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }
  function sesgoTxt(s) { return s === 'alcista' ? 'Alcista' : s === 'bajista' ? 'Bajista' : 'Neutral'; }
  function velasTxt(p) { return p.velas ? p.velas + (p.velas === 1 ? ' vela' : ' velas') : 'Formación'; }
  function seccion(n) { return TE.secciones.filter(function (s) { return s.n === n; })[0] || { n: n, titulo: '' }; }
  function nuevaSemilla() { return 1 + Math.floor(Math.random() * 999999); }
  function textoPaso(t) {
    var k = t.indexOf(':');
    return k > 0 ? '<b>' + esc(t.slice(0, k + 1)) + '</b>' + esc(t.slice(k + 1)) : esc(t);
  }

  var miniCache = {};
  function mini(p) {
    if (!miniCache[p.id]) miniCache[p.id] = TE.chartSVG(TE.ejemplo(p, 12, {}), { mini: true, sesgo: p.sesgo });
    return miniCache[p.id];
  }

  function tarjeta(p) {
    return '<a class="tarjeta-patron" href="#/patron/' + encodeURIComponent(p.id) + '">' +
      '<span class="miniatura">' + mini(p) + '</span>' +
      '<span class="txt"><span class="etiqueta ' + p.sesgo + '">' + esc(p.tipo) + ' · ' + esc(sesgoTxt(p.sesgo)) + '</span>' +
      (S.esEstudiado(p.id) ? '<span class="visto" title="Estudiado">✓</span>' : '') +
      '<span class="nombre" style="display:block">' + esc(p.nombre) + '</span>' +
      '<span class="resumen">' + esc(p.resumen) + '</span></span>' +
      '<span class="chevron" aria-hidden="true">›</span></a>';
  }

  // ---------- Ruta (se completa en la Fase 4) ----------
  function vistaRuta() {
    $app.innerHTML = '<section class="vacio tarjeta"><h1 class="titulo-vista">Ruta de aprendizaje</h1>' +
      '<p>Las 6 secciones en orden, con tu progreso patrón a patrón.</p>' +
      '<p class="sec">Llega en una próxima fase. Ya puedes estudiar los patrones desde la Biblioteca.</p>' +
      '<a class="boton primario" href="#/biblioteca">Ir a la Biblioteca</a></section>';
  }

  // ---------- Biblioteca ----------
  function vistaBiblioteca() {
    var todos = TE.ordenados();
    var html = '<h1 class="titulo-vista">Biblioteca</h1><p class="subtitulo-vista">' + todos.length +
      ' patrones. Toca uno para ver su gráfico, cómo reconocerlo y hacia dónde suele ir el precio.</p>';
    TE.secciones.forEach(function (s) {
      var ps = todos.filter(function (p) { return p.seccion === s.n; });
      if (!ps.length) return;
      html += '<section class="seccion-biblio"><h2>' + s.n + '. ' + esc(s.titulo) + '</h2><div class="rejilla">' +
        ps.map(tarjeta).join('') + '</div></section>';
    });
    $app.innerHTML = html;
  }

  // ---------- Detalle ----------
  var est = null;

  function vistaDetalle(id) {
    var p = TE.porId(id);
    if (!p) {
      $app.innerHTML = '<section class="vacio tarjeta"><h1>Patrón no encontrado</h1><a class="boton" href="#/biblioteca">Volver a la Biblioteca</a></section>';
      return;
    }
    est = { p: p, seed: nuevaSemilla(), escenario: 'funciona', paso: 4, dibujo: true, nVelas: null, timer: null, meta: null };
    est.ej = TE.ejemplo(p, est.seed, { escenario: est.escenario });

    var sec = seccion(p.seccion);
    var orden = TE.ordenados(), pos = orden.indexOf(p);
    var ant = orden[pos - 1], sig = orden[pos + 1];
    var rel = (p.relacionados || []).map(TE.porId).filter(Boolean);
    var lista = function (arr) { return '<ul>' + arr.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'; };

    $app.innerHTML =
      '<a class="volver" href="#/biblioteca">‹ Biblioteca</a>' +
      '<header class="det-cabecera"><h1>' + esc(p.nombre) + '</h1><p class="en">' + esc(p.nombreEn) + '</p>' +
      '<div class="chips"><span class="chip">' + p.seccion + '. ' + esc(sec.titulo) + '</span>' +
      '<span class="chip">' + esc(p.tipo) + '</span><span class="chip ' + p.sesgo + '">' + esc(sesgoTxt(p.sesgo)) + '</span>' +
      '<span class="chip">' + velasTxt(p) + '</span><span class="chip">Fuerza ' + esc(p.fuerza) + '</span></div></header>' +

      '<section class="tarjeta det-grafico" id="det-grafico" aria-label="Gráfico de ejemplo">' +
      '<div class="lienzo" id="lienzo"></div>' +
      '<p class="paso-texto" id="paso-texto" aria-live="polite"></p>' +
      '<div class="controles">' +
      '<div class="paso-nav"><button class="boton icono" id="b-ant" aria-label="Paso anterior">◀</button>' +
      '<span id="paso-num"></span><button class="boton icono" id="b-sig" aria-label="Paso siguiente">▶</button></div>' +
      '<button class="boton primario" id="b-play"></button>' +
      '<button class="boton" id="b-dibujo"></button>' +
      '<button class="boton" id="b-otro">Otro ejemplo</button>' +
      '<div class="segmentado" role="group" aria-label="Escenario"><button data-esc="funciona">Funciona</button><button data-esc="falla">Falla</button></div>' +
      '</div></section>' +

      '<section class="direccion ' + p.sesgo + '">' +
      '<div class="dir-principal"><div class="flecha" aria-hidden="true">' + esc(p.direccion.flecha) + '</div>' +
      '<div><h2>¿Hacia dónde suele ir?</h2><p class="dir-texto">' + esc(p.direccion.texto) + '</p></div></div>' +
      '<div class="dir-lados"><div class="conf"><h3>Confirmación</h3><p>' + esc(p.confirmacion) + '</p></div>' +
      '<div class="inv"><h3>Invalidación</h3><p>' + esc(p.invalidacion) + '</p></div></div></section>' +

      '<div class="bloques">' +
      '<section class="tarjeta bloque"><h2>Qué es</h2><p>' + esc(p.queEs) + '</p><h3>Contexto</h3><p>' + esc(p.contexto) + '</p></section>' +
      '<section class="tarjeta bloque"><h2>Cómo reconocerlo</h2>' + lista(p.reglas) +
      '<h3>En este ejemplo</h3><ul class="checklist" id="checklist"></ul><p class="sec" id="nota-check" style="font-size:13.5px;margin-top:8px"></p></section>' +
      '<section class="tarjeta bloque"><h2>Objetivo</h2><p>' + esc(p.objetivo) + '</p></section>' +
      '<section class="tarjeta bloque"><h2>Errores comunes</h2>' + lista(p.errores) + '</section>' +
      (rel.length ? '<section class="tarjeta bloque ancho"><h2>Relacionados</h2><div class="rejilla">' + rel.map(tarjeta).join('') + '</div></section>' : '') +
      '</div>' +

      '<div class="acciones-det"><button class="boton" id="b-estudiado"></button><nav class="nav-det" aria-label="Orden de la ruta">' +
      (ant ? '<a class="boton" href="#/patron/' + ant.id + '">‹ ' + esc(ant.nombre) + '</a>' : '') +
      (sig ? '<a class="boton" href="#/patron/' + sig.id + '">' + esc(sig.nombre) + ' ›</a>' : '') +
      '</nav></div>';

    document.getElementById('b-ant').onclick = function () { irPaso(est.paso - 1); };
    document.getElementById('b-sig').onclick = function () { irPaso(est.paso + 1); };
    document.getElementById('b-play').onclick = reproducir;
    document.getElementById('b-dibujo').onclick = function () { est.dibujo = !est.dibujo; pintar(); controles(); };
    document.getElementById('b-otro').onclick = function () { detener(); est.seed = est.seed + 1; regenerar(); };
    Array.prototype.forEach.call(document.querySelectorAll('[data-esc]'), function (b) {
      b.onclick = function () { detener(); est.escenario = b.getAttribute('data-esc'); regenerar(); };
    });
    document.getElementById('b-estudiado').onclick = function () {
      S.marcarEstudiado(p.id, !S.esEstudiado(p.id)); controles();
    };
    var lz = document.getElementById('lienzo');
    lz.addEventListener('pointermove', tooltip);
    lz.addEventListener('pointerdown', tooltip);
    lz.addEventListener('pointerleave', function (e) { if (e.pointerType !== 'touch') ocultarTip(); });
    pintar(); controles(); checklist();
  }

  function regenerar() {
    est.ej = TE.ejemplo(est.p, est.seed, { escenario: est.escenario });
    est.paso = 4; est.nVelas = null;
    pintar(); controles(); checklist();
  }

  function pasoVisible() {
    if (est.nVelas != null) return est.nVelas > 0 ? est.ej.pasoDeVela[est.nVelas - 1] : 1;
    return est.paso;
  }

  function pintar(animarPaso) {
    var lz = document.getElementById('lienzo');
    if (!lz || !est) return;
    var w = Math.max(280, Math.round(lz.clientWidth || 360));
    var o = { ancho: w, ocultarDibujo: !est.dibujo };
    if (est.nVelas != null) { o.nVelas = est.nVelas; o.animarDesde = est.nVelas - 1; }
    else o.paso = est.paso;
    if (animarPaso) o.animarPaso = est.paso;
    lz.innerHTML = TE.chartSVG(est.ej, o);
    var k = pasoVisible(), p = est.p;
    var t = (est.escenario === 'falla' && k >= 3 && p.pasosFalla) ? p.pasosFalla[k - 3] : p.pasos[k - 1];
    document.getElementById('paso-texto').innerHTML = textoPaso(t);
    document.getElementById('det-grafico').classList.toggle('escenario-falla', est.escenario === 'falla');
  }

  function controles() {
    if (!est) return;
    var k = pasoVisible(), jugando = !!est.timer;
    document.getElementById('paso-num').innerHTML = 'Paso ' + k + ' de 4';
    document.getElementById('b-ant').disabled = k <= 1 && est.nVelas == null;
    document.getElementById('b-sig').disabled = k >= 4 && est.nVelas == null;
    document.getElementById('b-play').textContent = jugando ? '❚❚ Pausa' : (est.nVelas != null ? '▶ Seguir' : (est.paso >= 4 ? '▶ Reproducir' : '▶ Continuar'));
    document.getElementById('b-dibujo').textContent = est.dibujo ? 'Ocultar dibujo' : 'Mostrar dibujo';
    Array.prototype.forEach.call(document.querySelectorAll('[data-esc]'), function (b) {
      b.classList.toggle('activo', b.getAttribute('data-esc') === est.escenario);
      b.setAttribute('aria-pressed', b.getAttribute('data-esc') === est.escenario ? 'true' : 'false');
    });
    var be = document.getElementById('b-estudiado'), si = S.esEstudiado(est.p.id);
    be.textContent = si ? '✓ Estudiado' : 'Marcar como estudiado';
    be.classList.toggle('hecho', si);
  }

  function checklist() {
    var rs = est.p.validar(est.ej);
    document.getElementById('checklist').innerHTML = rs.map(function (r) {
      var cl = r.pendiente ? 'pend' : r.ok ? 'ok' : 'no';
      var ico = r.pendiente ? '…' : r.ok ? '✓' : '✗';
      return '<li class="' + cl + '"><span class="ico" aria-hidden="true">' + ico + '</span><span>' + esc(r.regla) + '</span></li>';
    }).join('');
    document.getElementById('nota-check').textContent = est.escenario === 'falla'
      ? 'Escenario «Falla»: el patrón se forma, pero luego no confirma o se invalida. Por eso aparecen ✗.'
      : 'Comprobado automáticamente sobre las velas de este gráfico.';
  }

  function irPaso(k) {
    detener();
    est.nVelas = null;
    est.paso = Math.max(1, Math.min(4, k));
    pintar(true); controles();
  }

  function contar(k) { return est.ej.pasoDeVela.filter(function (x) { return x <= k; }).length; }

  function reproducir() {
    if (est.timer) { clearTimeout(est.timer); est.timer = null; controles(); return; }   // pausa
    if (est.nVelas == null) {
      est.meta = est.paso >= 4 ? 1 : est.paso + 1;
      est.nVelas = est.paso >= 4 ? 0 : contar(est.paso);
    }
    var fin = contar(est.meta);
    var tick = function () {
      est.nVelas++;
      if (est.nVelas >= fin) {
        est.timer = null; est.nVelas = null; est.paso = est.meta;
        pintar(true); controles();
        return;
      }
      pintar(); controles();
      var pv = est.ej.pasoDeVela[est.nVelas] || 4;
      est.timer = setTimeout(tick, pv === 1 ? 70 : pv === 4 ? 150 : 420);
    };
    est.timer = setTimeout(tick, 60);
    controles();
  }

  function detener() {
    if (est && est.timer) { clearTimeout(est.timer); est.timer = null; }
  }

  // ---------- tooltip ----------
  var velaActiva = null;
  function ocultarTip() {
    $tip.hidden = true;
    if (velaActiva) { velaActiva.classList.remove('activa'); velaActiva = null; }
  }
  function tooltip(e) {
    var svg = e.currentTarget.querySelector('svg');
    if (!svg || !est) return;
    var r = svg.getBoundingClientRect();
    var k = r.width / Number(svg.getAttribute('data-w'));
    var xl = (e.clientX - r.left) / k;
    var i = Math.round((xl - Number(svg.getAttribute('data-x0'))) / Number(svg.getAttribute('data-dx')));
    var g = svg.querySelector('.te-vela[data-i="' + i + '"]');
    if (!g) { ocultarTip(); return; }
    var v = est.ej.candles[i];
    if (velaActiva !== g) { if (velaActiva) velaActiva.classList.remove('activa'); g.classList.add('activa'); velaActiva = g; }
    $tip.innerHTML = '<b>Apertura</b> ' + v.o.toFixed(2) + '<br><b>Máximo</b> ' + v.h.toFixed(2) +
      '<br><b>Mínimo</b> ' + v.l.toFixed(2) + '<br><b>Cierre</b> ' + v.c.toFixed(2);
    $tip.hidden = false;
    var tw = $tip.offsetWidth, th = $tip.offsetHeight;
    var x = e.clientX + 14, y = e.clientY - th - 12;
    if (x + tw > window.innerWidth - 8) x = e.clientX - tw - 14;
    if (y < 8) y = e.clientY + 16;
    $tip.style.left = Math.max(8, x) + 'px';
    $tip.style.top = y + 'px';
  }
  document.addEventListener('pointerdown', function (e) {
    var lz = document.getElementById('lienzo');
    if (!lz || !lz.contains(e.target)) ocultarTip();
  });
  window.addEventListener('scroll', ocultarTip, { passive: true });

  // ---------- teclado y tamaño ----------
  document.addEventListener('keydown', function (e) {
    if (vistaActual !== 'patron' || !est) return;
    var tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.key === 'ArrowLeft') { irPaso(pasoVisible() - 1); e.preventDefault(); }
    if (e.key === 'ArrowRight') { irPaso(est.nVelas != null ? pasoVisible() : est.paso + 1); e.preventDefault(); }
  });
  var tRes = null, anchoPrevio = window.innerWidth;
  window.addEventListener('resize', function () {
    clearTimeout(tRes);
    tRes = setTimeout(function () {
      if (vistaActual === 'patron' && window.innerWidth !== anchoPrevio) pintar();
      anchoPrevio = window.innerWidth;
    }, 120);
  });

  // ---------- router ----------
  function marcarPestana(t) {
    Array.prototype.forEach.call(document.querySelectorAll('.pestanas a'), function (a) {
      var on = a.getAttribute('data-tab') === t;
      a.classList.toggle('activa', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  }

  function enrutar() {
    var partes = location.hash.replace(/^#\/?/, '').split('/');
    var v = partes[0] || 'ruta';
    if (vistaActual === 'biblioteca') scrollBiblio = window.scrollY;
    detener(); ocultarTip();
    if (v !== 'patron') est = null;
    marcarPestana(v === 'patron' ? 'biblioteca' : v);
    try {
      if (v === 'biblioteca') vistaBiblioteca();
      else if (v === 'patron') vistaDetalle(decodeURIComponent(partes[1] || ''));
      else if (v === 'practica') $app.innerHTML = TE.practica.vista();
      else { v = 'ruta'; vistaRuta(); }
    } catch (err) {
      $app.innerHTML = '<p class="aviso">Algo falló al dibujar esta vista: ' + esc(err.message) + '</p>';
      if (window.console) console.error(err);
    }
    var titulo = v === 'patron' && est ? est.p.nombre : v === 'biblioteca' ? 'Biblioteca' : v === 'practica' ? 'Práctica' : 'Ruta de aprendizaje';
    document.title = titulo + ' · TradingEstudio';
    var volverABiblio = v === 'biblioteca' && vistaActual === 'patron';
    vistaActual = v;
    window.scrollTo(0, volverABiblio ? scrollBiblio : 0);
  }

  window.addEventListener('hashchange', enrutar);
  enrutar();
})(globalThis.TE = globalThis.TE || {});
