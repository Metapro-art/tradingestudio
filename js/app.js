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
  function velasTxt(p) { return p.velas ? p.velas + (p.velas === 1 ? ' vela' : ' velas') : p.tipo === 'Contexto' || p.tipo === 'Herramienta' ? '' : 'Formación'; }
  function esHerramienta(p) { return !!p && p.tipo === 'Herramienta'; }
  // las herramientas (sección 10) tienen su propia vista
  function enlace(p) { return (esHerramienta(p) ? '#/herramienta/' : '#/patron/') + encodeURIComponent(p.id); }
  function seccion(n) { return TE.secciones.filter(function (s) { return s.n === n; })[0] || { n: n, titulo: '' }; }
  function nuevaSemilla() { return 1 + Math.floor(Math.random() * 999999); }
  function textoPaso(t) {
    var k = t.indexOf(':');
    return k > 0 ? '<b>' + esc(t.slice(0, k + 1)) + '</b>' + esc(t.slice(k + 1)) : esc(t);
  }

  var miniCache = {};
  function mini(p) {
    if (!miniCache[p.id]) miniCache[p.id] = esHerramienta(p) ? (p.miniatura || '') : TE.chartSVG(TE.ejemplo(p, 12, {}), { mini: true, sesgo: p.sesgo });
    return miniCache[p.id];
  }

  // ---------- datos de Bulkowski («Lo que dicen los datos») ----------
  var FUENTE_DATOS = 'T. Bulkowski, thepatternsite.com, acciones de EE. UU.';
  var ACLARACION_DATOS = 'Indica con qué frecuencia o qué tan bien siguió el precio en esa dirección en su estudio; no es la ganancia de una operación y en cripto o forex puede variar.';
  var NOTA_PUESTOS = 'Puestos sobre 39 formaciones con ruptura al alza y 36 con ruptura a la baja, en mercado alcista.';
  // líneas de la caja: { etq (opcional, en negrita), txt }
  function datosLineas(p) {
    var d = p.datos;
    if (!d) return null;
    var may = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); };
    if (d.tipo === 'vela') return [{ txt: d.resultado + ' en el ' + d.pct + ' % de los casos del estudio' + (d.top ? ' · n.º ' + d.top + ' del top 10 de velas' : '') }];
    if (d.tipo === 'formacion') {
      return d.rankings.map(function (r) {
        var t = 'puesto ' + r.puesto + ' de ' + r.de + ' en desempeño' + (r.fallos != null ? ' · puesto ' + r.fallos + ' en menos fallos' : '');
        return r.sentido ? { etq: may(r.sentido) + ':', txt: t } : { txt: may(t) };
      });
    }
    if (d.tipo === 'enlace') return TE.porId(d.id) ? [{ txt: d.texto }] : null;
    return null;
  }
  // texto corto para las tarjetas del orden por robustez
  function datosChip(p) {
    var d = p.datos;
    if (!d) return '';
    if (d.tipo === 'vela') return d.pct + ' % ' + d.resultado.toLowerCase() + (d.top ? ' · n.º ' + d.top : '');
    if (d.tipo === 'formacion') { var r = d.rankings[0]; return 'Puesto ' + r.puesto + '/' + r.de + (r.fallos != null ? ' · fallos ' + r.fallos : ''); }
    return '';
  }
  function cajaDatos(p) {
    var lineas = datosLineas(p);
    if (!lineas) return '';
    var d = p.datos, enlace = d.tipo === 'enlace' ? TE.porId(d.id) : null;
    return '<section class="tarjeta datos-caja" aria-label="Lo que dicen los datos"><h2>Lo que dicen los datos</h2>' +
      lineas.map(function (l) { return '<p class="dato-principal">' + (l.etq ? '<span class="dato-etq">' + esc(l.etq) + '</span> ' : '') + esc(l.txt) + '</p>'; }).join('') +
      (d.nota ? '<p class="dato-nota">' + esc(d.nota) + '</p>' : '') +
      (enlace ? '<a class="enlace" href="#/patron/' + enlace.id + '">Ver ' + esc(enlace.nombre) + ' ›</a>' : '') +
      (d.tipo === 'formacion' ? '<p class="dato-fuente">Puesto 1 = el mejor. ' + NOTA_PUESTOS + '</p>' : '') +
      (d.tipo !== 'enlace' ? '<p class="dato-fuente">Fuente: ' + FUENTE_DATOS + '</p><p class="dato-aclaracion">' + ACLARACION_DATOS + '</p>' : '') +
      '</section>';
  }

  function tarjeta(p, conDato) {
    var chip = conDato === true ? datosChip(p) : '';   // ojo: .map(tarjeta) pasa el índice como 2.º argumento
    return '<a class="tarjeta-patron" href="' + enlace(p) + '">' +
      '<span class="miniatura">' + mini(p) + '</span>' +
      '<span class="txt"><span class="etiqueta ' + p.sesgo + '">' + esc(p.tipo) + (esHerramienta(p) ? '' : ' · ' + esc(sesgoTxt(p.sesgo))) + '</span>' +
      (S.esEstudiado(p.id) ? '<span class="visto" title="Estudiado">✓</span>' : '') +
      '<span class="nombre" style="display:block">' + esc(p.nombre) + '</span>' +
      (chip ? '<span class="dato-chip">' + esc(chip) + '</span>' : '<span class="resumen">' + esc(p.resumen) + '</span>') + '</span>' +
      '<span class="chevron" aria-hidden="true">›</span></a>';
  }

  // ---------- Ruta de aprendizaje ----------
  // Camino en zigzag: nodos alternando posición, unidos por una curva suave
  function camino(ps, est) {
    var H = 104, xs = [50, 76, 50, 24];
    var pts = ps.map(function (p, k) { return { x: xs[k % 4], y: k * H + 34 }; });
    var d = 'M' + pts[0].x + ' ' + pts[0].y;
    for (var k = 1; k < pts.length; k++) {
      var a = pts[k - 1], b = pts[k], my = (a.y + b.y) / 2;
      d += ' C' + a.x + ' ' + my + ' ' + b.x + ' ' + my + ' ' + b.x + ' ' + b.y;
    }
    var alto = ps.length * H;
    var html = '<div class="camino" style="height:' + alto + 'px">' +
      '<svg class="camino-linea" viewBox="0 0 100 ' + alto + '" preserveAspectRatio="none" aria-hidden="true"><path d="' + d + '"/></svg>';
    ps.forEach(function (p, k) {
      var hecho = !!est[p.id];
      html += '<a class="nodo' + (hecho ? ' hecho' : '') + (esHerramienta(p) ? ' herramienta' : '') + '" href="' + enlace(p) + '" style="left:' + pts[k].x + '%;top:' + pts[k].y + 'px" ' +
        'aria-label="' + esc(p.nombre) + (hecho ? ' (estudiado)' : ' (pendiente)') + '">' +
        '<span class="circulo" aria-hidden="true">' + (hecho ? '✓' : (k + 1)) + '</span><span class="nodo-nombre">' + esc(p.nombre) + '</span></a>';
    });
    return html + '</div>';
  }

  function vistaRuta() {
    var orden = TE.ordenados(), est = S.estudiados();
    var hechos = orden.filter(function (p) { return est[p.id]; }).length;
    var html = '<h1 class="titulo-vista">Ruta de aprendizaje</h1><p class="subtitulo-vista">' + hechos + ' de ' + orden.length +
      ' lecciones estudiadas. Sigue el orden: cada sección se apoya en la anterior.</p>';
    TE.secciones.forEach(function (s) {
      var ps = orden.filter(function (p) { return p.seccion === s.n; });
      if (!ps.length) return;
      var n = ps.filter(function (p) { return est[p.id]; }).length;
      html += '<section class="ruta-seccion"><div class="tarjeta ruta-cab' + (n === ps.length ? ' completa' : '') + '">' +
        '<div class="ruta-tit"><h2>' + s.n + '. ' + esc(s.titulo) + '</h2><span class="ruta-cuenta">' + n + ' / ' + ps.length + '</span></div>' +
        '<div class="guiones" role="progressbar" aria-valuemin="0" aria-valuemax="' + ps.length + '" aria-valuenow="' + n + '">' +
        ps.map(function (p) { return '<i class="' + (est[p.id] ? 'on' : '') + '"></i>'; }).join('') + '</div></div>' +
        camino(ps, est) + '</section>';
    });
    html += '<section class="tarjeta ruta-fin"><h2>Sigue practicando</h2>' +
      '<p>Estudiar un patrón no basta: hay que reconocerlo sin el dibujo. Mezcla patrones de todas las secciones en la práctica y repasa los que falles hasta que dejen de aparecer en tu lista de errores.</p>' +
      '<a class="boton primario" href="#/practica">Ir a Práctica</a></section>';
    $app.innerHTML = html;
  }

  // ---------- Biblioteca: buscador y filtros ----------
  function normalizar(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }
  var FILTROS_VACIOS = { q: '', seccion: '', tipo: '', sesgo: '', velas: '' };
  var TIPOS = ['Reversión', 'Continuación', 'Ruptura', 'Nivel', 'Contexto', 'Herramienta'];

  function filtrar(lista, f) {
    var terminos = normalizar(f.q).split(/\s+/).filter(Boolean);
    return lista.filter(function (p) {
      if (f.seccion && String(p.seccion) !== f.seccion) return false;
      if (f.tipo && p.tipo !== f.tipo) return false;
      if (f.sesgo && p.sesgo !== f.sesgo) return false;
      if (f.velas && (f.velas === 'f' ? (p.velas !== null || !velasTxt(p)) : String(p.velas) !== f.velas)) return false;
      var texto = normalizar(p.nombre + ' ' + p.nombreEn + ' ' + p.id.replace(/-/g, ' '));
      return terminos.every(function (t) { return texto.indexOf(t) >= 0; });
    });
  }

  function opcion(valor, texto, actual) {
    return '<option value="' + valor + '"' + (valor === actual ? ' selected' : '') + '>' + esc(texto) + '</option>';
  }

  function vistaBiblioteca() {
    var f = Object.assign({}, FILTROS_VACIOS, S.pref('filtros', {}));
    var orden = S.pref('orden', '');   // '' = ruta · 'desempeno' · 'fallos'
    var todos = TE.ordenados();
    var tipos = TIPOS.filter(function (t) { return todos.some(function (p) { return p.tipo === t; }); });
    var nVelas = [1, 2, 3, 4, 5].filter(function (n) { return todos.some(function (p) { return p.velas === n; }); });
    $app.innerHTML = '<h1 class="titulo-vista">Biblioteca</h1><p class="subtitulo-vista">' + todos.length +
      ' lecciones. Toca una para ver su gráfico, cómo reconocerla y hacia dónde suele ir el precio.</p>' +
      '<div class="filtros tarjeta">' +
      '<label class="buscador"><span class="sr">Buscar</span><input type="search" id="f-q" placeholder="Buscar en español o inglés (p. ej. «hammer»)" value="' + esc(f.q) + '" autocomplete="off"></label>' +
      '<div class="selects">' +
      '<label><span>Sección</span><select id="f-seccion">' + opcion('', 'Todas', f.seccion) +
        TE.secciones.map(function (s) { return opcion(String(s.n), s.n + '. ' + s.titulo, f.seccion); }).join('') + '</select></label>' +
      '<label><span>Tipo</span><select id="f-tipo">' + opcion('', 'Todos', f.tipo) +
        tipos.map(function (t) { return opcion(t, t, f.tipo); }).join('') + '</select></label>' +
      '<label><span>Sesgo</span><select id="f-sesgo">' + opcion('', 'Todos', f.sesgo) + opcion('alcista', 'Alcista', f.sesgo) +
        opcion('bajista', 'Bajista', f.sesgo) + opcion('neutral', 'Neutral', f.sesgo) + '</select></label>' +
      '<label><span>Velas</span><select id="f-velas">' + opcion('', 'Todas', f.velas) +
        nVelas.map(function (n) { return opcion(String(n), n + (n === 1 ? ' vela' : ' velas'), f.velas); }).join('') + opcion('f', 'Formación', f.velas) + '</select></label>' +
      '<label class="orden"><span>Ordenar</span><select id="f-orden">' + opcion('', 'Ruta', orden) +
        opcion('desempeno', 'Robustez · desempeño', orden) + opcion('fallos', 'Robustez · menos fallos', orden) + '</select></label>' +
      '</div><div class="f-pie"><span id="f-cuenta" aria-live="polite"></span><button class="boton" id="f-limpiar">Limpiar filtros</button></div></div>' +
      '<div id="resultados"></div>';

    function grupo(titulo, ps, conDato) {
      if (!ps.length) return '';
      return '<section class="seccion-biblio"><h2>' + titulo + '</h2><div class="rejilla">' +
        ps.map(function (p) { return tarjeta(p, conDato); }).join('') + '</div></section>';
    }
    // Robustez: primero los patrones con dato (velas por su puesto en el top 10; formaciones por desempeño o por fallos)
    function htmlRobustez(lista) {
      var conDato = lista.filter(function (p) { return p.datos && (p.datos.tipo === 'vela' || p.datos.tipo === 'formacion'); });
      var velas = conDato.filter(function (p) { return p.datos.tipo === 'vela'; }).sort(function (a, b) {
        return (a.datos.top || 99) - (b.datos.top || 99) || b.datos.pct - a.datos.pct;
      });
      var clave = function (p) { var r = p.datos.rankings[0]; return orden === 'fallos' ? (r.fallos != null ? r.fallos : 999) : r.puesto; };
      var forms = conDato.filter(function (p) { return p.datos.tipo === 'formacion'; }).sort(function (a, b) { return clave(a) - clave(b) || a.datos.rankings[0].puesto - b.datos.rankings[0].puesto; });
      var resto = lista.filter(function (p) { return conDato.indexOf(p) < 0; });
      var gVelas = grupo('Velas · puesto en el top 10 de Bulkowski', velas, true);
      var gForms = grupo('Formaciones · ' + (orden === 'fallos' ? 'menos fallos primero' : 'mejor desempeño primero'), forms, true);
      return '<div class="tarjeta nota-datos"><p><b>Fuente:</b> ' + FUENTE_DATOS + '</p><p>' + ACLARACION_DATOS + '</p>' +
        '<p class="sec">' + NOTA_PUESTOS + '</p></div>' +
        (orden === 'fallos' ? gForms + gVelas : gVelas + gForms) +
        grupo('Sin dato · en el orden de la ruta', resto, false);
    }

    function pintarResultados() {
      var lista = filtrar(todos, f), html = '';
      if (orden) html = htmlRobustez(lista);
      else TE.secciones.forEach(function (s) {
        var ps = lista.filter(function (p) { return p.seccion === s.n; });
        html += grupo(s.n + '. ' + esc(s.titulo), ps, false);
      });
      document.getElementById('resultados').innerHTML = html ||
        '<p class="vacio sec">Ningún patrón coincide con la búsqueda. Prueba con otro nombre o limpia los filtros.</p>';
      var activos = JSON.stringify(f) !== JSON.stringify(FILTROS_VACIOS);
      document.getElementById('f-cuenta').textContent = activos ? lista.length + ' de ' + todos.length + ' patrones' : todos.length + ' patrones';
      document.getElementById('f-limpiar').hidden = !activos;
      S.setPref('filtros', f);
    }
    document.getElementById('f-q').addEventListener('input', function (e) { f.q = e.target.value; pintarResultados(); });
    ['seccion', 'tipo', 'sesgo', 'velas'].forEach(function (k) {
      document.getElementById('f-' + k).addEventListener('change', function (e) { f[k] = e.target.value; pintarResultados(); });
    });
    document.getElementById('f-orden').addEventListener('change', function (e) { orden = e.target.value; S.setPref('orden', orden); pintarResultados(); });
    document.getElementById('f-limpiar').addEventListener('click', function () {
      f = Object.assign({}, FILTROS_VACIOS);
      document.getElementById('f-q').value = '';
      ['seccion', 'tipo', 'sesgo', 'velas'].forEach(function (k) { document.getElementById('f-' + k).value = ''; });
      pintarResultados();
    });
    pintarResultados();
  }

  // ---------- Detalle ----------
  var est = null;

  function vistaDetalle(id) {
    var p = TE.porId(id);
    if (esHerramienta(p)) { location.replace(enlace(p)); return; }
    if (!p) {
      $app.innerHTML = '<section class="vacio tarjeta"><h1>Patrón no encontrado</h1><a class="boton" href="#/biblioteca">Volver a la Biblioteca</a></section>';
      return;
    }
    est = { p: p, seed: nuevaSemilla(), escenario: 'funciona', paso: 4, dibujo: true, nVelas: null, timer: null, meta: null, zoom: null, expandido: false };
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
      (velasTxt(p) ? '<span class="chip">' + velasTxt(p) + '</span>' : '') + '<span class="chip">Fuerza ' + esc(p.fuerza) + '</span></div></header>' +

      '<section class="tarjeta det-grafico" id="det-grafico" aria-label="Gráfico de ejemplo">' +
      barraZoom('d', true) +
      '<p class="variante" id="ej-variante" hidden></p>' +
      // multi-temporalidad: marco mayor (dirección) y menor (entrada); lado a lado en escritorio, apilados en móvil
      '<div class="graficos" id="graficos">' +
      '<div class="marco-mayor" id="marco-mayor" hidden><p class="titulo-marco">Marco mayor · cada 4 velas = 1 · marca la dirección</p><div class="lienzo" id="lienzo-mayor"></div></div>' +
      '<div class="marco-menor"><p class="titulo-marco" id="titulo-menor" hidden>Marco menor · da la entrada</p><div class="lienzo" id="lienzo"></div></div>' +
      '</div>' +
      '<p class="paso-texto" id="paso-texto" aria-live="polite"></p>' +
      '<p class="rr-texto" id="rr-texto" hidden></p>' +
      '<div id="semaforo"></div>' +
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
      cajaDatos(p) +

      '<div class="bloques">' +
      '<section class="tarjeta bloque"><h2>Qué es</h2><p>' + esc(p.queEs) + '</p><h3>Contexto</h3><p>' + esc(p.contexto) + '</p></section>' +
      '<section class="tarjeta bloque"><h2>Cómo reconocerlo</h2>' + lista(p.reglas) +
      '<h3>En este ejemplo</h3><ul class="checklist" id="checklist"></ul><p class="sec" id="nota-check" style="font-size:13.5px;margin-top:8px"></p></section>' +
      '<section class="tarjeta bloque"><h2>Objetivo</h2><p>' + esc(p.objetivo) + '</p></section>' +
      '<section class="tarjeta bloque"><h2>Errores comunes</h2>' + lista(p.errores) + '</section>' +
      (rel.length ? '<section class="tarjeta bloque ancho"><h2>Relacionados</h2><div class="rejilla">' + rel.map(tarjeta).join('') + '</div></section>' : '') +
      '</div>' +

      '<div class="acciones-det"><button class="boton" id="b-estudiado"></button><nav class="nav-det" aria-label="Orden de la ruta">' +
      (ant ? '<a class="boton" href="' + enlace(ant) + '">‹ ' + esc(ant.nombre) + '</a>' : '') +
      (sig ? '<a class="boton" href="' + enlace(sig) + '">' + esc(sig.nombre) + ' ›</a>' : '') +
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
    est.zm = zoomable(document.getElementById('lienzo'), {
      n: function () { return est.ej.candles.length; },
      ventana: function () { return est.zoom; },
      fijar: function (v) { est.zoom = v; },
      pintar: function () { pintar(); },
      // «+» acerca a la zona del patrón y su confirmación
      centro: function () { return (est.ej.patron[0] + Math.min(est.ej.candles.length - 1, est.ej.iConfirmacion + 2)) / 2; },
      tooltip: tooltip, ocultarTip: ocultarTip
    });
    conectarBotonesZoom('d', est.zm);
    document.getElementById('d-zexp').onclick = alternarExpandido;
    pintar(); controles(); checklist();
  }

  function regenerar() {
    est.ej = TE.ejemplo(est.p, est.seed, { escenario: est.escenario });
    est.paso = 4; est.nVelas = null; est.zoom = null;
    pintar(); controles(); checklist();
  }

  function pasoVisible() {
    if (est.nVelas != null) return est.nVelas > 0 ? est.ej.pasoDeVela[est.nVelas - 1] : 1;
    return est.paso;
  }

  function pintar(animarPaso) {
    var lz = document.getElementById('lienzo');
    if (!lz || !est) return;
    // dos marcos (multi-temporalidad): preparar el diseño antes de medir el ancho
    var mm = est.ej.marcoMayor;
    document.getElementById('graficos').classList.toggle('dos', !!mm);
    document.getElementById('marco-mayor').hidden = !mm;
    document.getElementById('titulo-menor').hidden = !mm;
    var w = Math.max(280, Math.round(lz.clientWidth || 360));
    var o = { ancho: w, ocultarDibujo: !est.dibujo, ventana: est.zoom };
    if (est.expandido) o.alto = Math.max(240, window.innerHeight - (window.innerWidth < 640 ? 330 : 210));
    if (est.nVelas != null) { o.nVelas = est.nVelas; o.animarDesde = est.nVelas - 1; }
    else o.paso = est.paso;
    if (animarPaso) o.animarPaso = est.paso;
    lz.innerHTML = TE.chartSVG(est.ej, o);
    var k = pasoVisible(), p = est.p;
    var t = (est.escenario === 'falla' && k >= 3 && p.pasosFalla) ? p.pasosFalla[k - 3] : p.pasos[k - 1];
    document.getElementById('paso-texto').innerHTML = textoPaso(t);
    document.getElementById('det-grafico').classList.toggle('escenario-falla', est.escenario === 'falla');
    if (mm) {
      var lzM = document.getElementById('lienzo-mayor');
      lzM.innerHTML = TE.chartSVG(mm, { ancho: Math.max(260, Math.round(lzM.clientWidth || 360)), paso: k, ocultarDibujo: !est.dibujo });
    }
    // semáforo de confluencia (desde el paso 3: es la decisión de entrar)
    var cf = est.ej.confluencia, $sem = document.getElementById('semaforo');
    if (cf && k >= 3) {
      var nOk = cf.filter(function (x) { return x.ok; }).length;
      var color = nOk === 5 ? 'verde' : nOk >= 3 ? 'amarillo' : 'rojo';
      $sem.innerHTML = '<div class="semaforo s-' + color + '"><p class="sem-tit"><span class="luz" aria-hidden="true"></span>Confluencia ' + nOk + '/5 · ' +
        (nOk === 5 ? 'todo a favor' : nOk >= 3 ? 'con cautela' : 'mejor no entrar') + '</p><ul class="checklist">' +
        cf.map(function (x) { return '<li class="' + (x.ok ? 'ok' : 'no') + '"><span class="ico" aria-hidden="true">' + (x.ok ? '✓' : '✗') + '</span><span>' + esc(x.punto) + '</span></li>'; }).join('') +
        '</ul></div>';
    } else $sem.innerHTML = '';
    var $var = document.getElementById('ej-variante');
    if (est.ej.variante) { $var.innerHTML = 'Este ejemplo: <b>' + esc(est.ej.variante) + '</b> · «Otro ejemplo» cambia la variante'; $var.hidden = false; }
    else $var.hidden = true;
    // R:R del ejemplo visible (desde el paso 3, cuando hay entrada)
    var rr = (est.ej.annotations || []).filter(function (a) { return a.tipo === 'rr'; })[0];
    var $rr = document.getElementById('rr-texto');
    if (rr && k >= 3) {
      var num = function (x) { return x.toFixed(2).replace('.', ','); };
      var ratio = Math.abs(rr.objetivo - rr.entrada) / Math.abs(rr.entrada - rr.stop);
      $rr.innerHTML = 'Entrada <b>' + num(rr.entrada) + '</b> · Stop <b>' + num(rr.stop) + '</b> · Objetivo <b>' + num(rr.objetivo) +
        '</b> → <b class="rr-ratio">R:R 1 : ' + ratio.toFixed(1).replace('.', ',') + '</b>';
      $rr.hidden = false;
    } else $rr.hidden = true;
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
    var ind = est.ej.indic;
    if (ind) {
      var vol = ind.vol[i], fv = vol >= 1e6 ? (vol / 1e6).toFixed(2).replace('.', ',') + ' M' : vol >= 1e3 ? Math.round(vol / 1e3) + ' mil' : String(vol);
      $tip.innerHTML += '<br><b>Volumen</b> ' + fv + (ind.rsi[i] != null ? '<br><b>RSI 14</b> ' + ind.rsi[i].toFixed(1).replace('.', ',') : '');
    }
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

  // ---------- zoom de los gráficos ----------
  // Pellizco con dos dedos = zoom alrededor de los dedos; un dedo (con zoom) = desplazar en horizontal
  // (el desplazamiento vertical sigue siendo de la página: touch-action pan-y); Ctrl + rueda o pellizco
  // del trackpad = zoom; con el ratón se arrastra. La escala de precios se ajusta a lo visible (chart.js).
  var tactil = !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
  // íconos SVG propios (algunos caracteres como ⟲ o ⛶ no existen en las fuentes de Android)
  var ICONOS = {
    menos: 'M5 12h14', mas: 'M12 5v14M5 12h14', reset: 'M4.5 12a7.5 7.5 0 1 0 2.2-5.3M4.5 4.5v4h4',
    expandir: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5', salir: 'M6 6l12 12M18 6L6 18'
  };
  function icono(n) {
    return '<svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d="' + ICONOS[n] +
      '" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
  }
  function barraZoom(pref, conExpandir) {
    return '<div class="zoom-barra"><span class="pista">' + (tactil ? 'Pellizca con dos dedos para hacer zoom' : 'Ctrl + rueda (o pellizco del trackpad) para hacer zoom · arrastra para moverte') + '</span>' +
      '<div class="zoom-botones" role="group" aria-label="Zoom del gráfico">' +
      '<button class="boton" id="' + pref + '-zmenos" type="button" aria-label="Alejar" title="Alejar">' + icono('menos') + '</button>' +
      '<button class="boton" id="' + pref + '-zmas" type="button" aria-label="Acercar al patrón" title="Acercar al patrón">' + icono('mas') + '</button>' +
      '<button class="boton" id="' + pref + '-zreset" type="button" aria-label="Ver todo el gráfico" title="Ver todo el gráfico">' + icono('reset') + '</button>' +
      (conExpandir ? '<button class="boton" id="' + pref + '-zexp" type="button" aria-label="Pantalla completa" title="Pantalla completa">' + icono('expandir') + '</button>' : '') +
      '</div></div>';
  }
  // api: { n(), ventana(), fijar(v), pintar(), centro(), tooltip(e), ocultarTip() }
  function zoomable(lz, api) {
    var pts = {}, gesto = null, raf = 0;
    function geo() {
      var svg = lz.querySelector('svg');
      if (!svg) return null;
      var r = svg.getBoundingClientRect();
      return { r: r, k: r.width / Number(svg.getAttribute('data-w')), x0: Number(svg.getAttribute('data-x0')), dx: Number(svg.getAttribute('data-dx')),
        X0: Number(svg.getAttribute('data-px0')), X1: Number(svg.getAttribute('data-px1')) };
    }
    function actual() { return api.ventana() || [0, api.n() - 1]; }
    // ventana válida: al menos 12 velas; si abarca todo, sin zoom (null)
    function limitar(a, b) {
      var max = api.n() - 1, min = Math.min(12, max), span = Math.max(min, Math.min(max, b - a));
      if (span >= max - 0.01) return null;
      var c = (a + b) / 2;
      a = c - span / 2; b = c + span / 2;
      if (a < 0) { b -= a; a = 0; }
      if (b > max) { a -= b - max; b = max; }
      return [a, b];
    }
    function fijar(v) {
      api.fijar(v);
      if (!raf) raf = requestAnimationFrame(function () { raf = 0; api.pintar(); });
    }
    function xsDe(clientX, G) { return (clientX - G.r.left) / G.k; }
    function idxDe(xs, G) { return (xs - G.x0) / G.dx; }
    // zoom manteniendo la vela idx bajo la posición xs (coordenadas del SVG)
    function zoomEn(span, idx, xs, G) {
      var slot2 = (G.X1 - G.X0) / (span + 2);
      var a = idx + 1 - (xs - G.X0) / slot2;
      fijar(limitar(a, a + span));
    }
    function lista() { return Object.keys(pts).map(function (k) { return pts[k]; }); }
    function dist(p) { return Math.max(20, Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y)); }

    lz.addEventListener('pointerdown', function (e) {
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      var p = lista(), G = geo();
      if (!G) return;
      if (p.length >= 2) {
        var v = actual();
        gesto = { tipo: 'pinza', d: dist(p), span: v[1] - v[0], idx: idxDe(xsDe((p[0].x + p[1].x) / 2, G), G) };
        api.ocultarTip();
      } else {
        gesto = { tipo: 'toque', x: e.clientX, v: actual(), movido: false };
        if (e.pointerType === 'mouse' && api.ventana()) { try { lz.setPointerCapture(e.pointerId); } catch (er) { /* sin captura */ } }
        api.tooltip(e);
      }
    });
    lz.addEventListener('pointermove', function (e) {
      if (!pts[e.pointerId]) { if (e.pointerType === 'mouse') api.tooltip(e); return; }   // ratón sin pulsar: tooltip
      pts[e.pointerId] = { x: e.clientX, y: e.clientY };
      var p = lista(), G = geo();
      if (!G || !gesto) return;
      if (gesto.tipo === 'pinza' && p.length >= 2) {
        zoomEn(gesto.span * gesto.d / dist(p), gesto.idx, xsDe((p[0].x + p[1].x) / 2, G), G);
      } else if (gesto.tipo === 'toque') {
        var dxp = e.clientX - gesto.x;
        if (!gesto.movido && Math.abs(dxp) > 6 && api.ventana()) { gesto.movido = true; api.ocultarTip(); }
        if (gesto.movido) {
          var dIdx = -(dxp / G.k) / G.dx;
          fijar(limitar(gesto.v[0] + dIdx, gesto.v[1] + dIdx));
        } else api.tooltip(e);
      }
    });
    function soltar(e) {
      delete pts[e.pointerId];
      var p = lista();
      if (p.length === 1) gesto = { tipo: 'toque', x: p[0].x, v: actual(), movido: true };   // tras pellizcar, el dedo que queda desplaza
      else if (!p.length) gesto = null;
    }
    lz.addEventListener('pointerup', soltar);
    lz.addEventListener('pointercancel', soltar);
    lz.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse' && !lista().length) api.ocultarTip(); });
    lz.addEventListener('wheel', function (e) {
      if (!e.ctrlKey) return;   // la rueda normal desplaza la página
      e.preventDefault();
      var G = geo();
      if (!G) return;
      var xs = xsDe(e.clientX, G), v = actual();
      zoomEn((v[1] - v[0]) * Math.exp(e.deltaY * 0.004), idxDe(xs, G), xs, G);   // ~×1,5 por golpe de rueda
    }, { passive: false });
    return {
      acercar: function (f) {
        var v = api.ventana(), max = api.n() - 1;
        var centro = v ? (v[0] + v[1]) / 2 : api.centro(), span = (v ? v[1] - v[0] : max) / f;
        fijar(limitar(centro - span / 2, centro + span / 2));
      },
      reset: function () { fijar(null); }
    };
  }
  function conectarBotonesZoom(pref, zm) {
    document.getElementById(pref + '-zmas').onclick = function () { zm.acercar(1.6); };
    document.getElementById(pref + '-zmenos').onclick = function () { zm.acercar(1 / 1.6); };
    document.getElementById(pref + '-zreset').onclick = function () { zm.reset(); };
  }

  // pantalla completa del gráfico del detalle (clase CSS + Fullscreen API si existe, p. ej. en Android)
  function alternarExpandido() {
    var sec = document.getElementById('det-grafico');
    if (!sec || !est) return;
    est.expandido = !est.expandido;
    sec.classList.toggle('expandido', est.expandido);
    document.body.classList.toggle('con-grafico-expandido', est.expandido);
    var b = document.getElementById('d-zexp');
    if (b) {
      b.innerHTML = icono(est.expandido ? 'salir' : 'expandir');
      b.setAttribute('aria-label', est.expandido ? 'Salir de pantalla completa' : 'Pantalla completa');
      b.title = b.getAttribute('aria-label');
    }
    try {
      if (est.expandido && sec.requestFullscreen && !document.fullscreenElement) sec.requestFullscreen().catch(function () { /* sin API: queda la clase */ });
      if (!est.expandido && document.fullscreenElement) document.exitFullscreen().catch(function () {});
    } catch (er) { /* navegador sin Fullscreen API */ }
    pintar();
  }
  document.addEventListener('fullscreenchange', function () {
    if (!document.fullscreenElement && est && est.expandido) alternarExpandido();   // salió con «atrás» o Esc
    else if (est) setTimeout(pintar, 60);
  });

  // ---------- teclado y tamaño ----------
  document.addEventListener('keydown', function (e) {
    if (vistaActual !== 'patron' || !est) return;
    var tag = (e.target && e.target.tagName) || '';
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.key === 'ArrowLeft') { irPaso(pasoVisible() - 1); e.preventDefault(); }
    if (e.key === 'ArrowRight') { irPaso(est.nVelas != null ? pasoVisible() : est.paso + 1); e.preventDefault(); }
    if (est.zm && (e.key === '+' || e.key === '=')) { est.zm.acercar(1.6); e.preventDefault(); }
    if (est.zm && e.key === '-') { est.zm.acercar(1 / 1.6); e.preventDefault(); }
    if (est.zm && e.key === '0') { est.zm.reset(); e.preventDefault(); }
    if (e.key === 'Escape' && est.expandido) { alternarExpandido(); e.preventDefault(); }
  });
  var tRes = null, anchoPrevio = window.innerWidth;
  window.addEventListener('resize', function () {
    clearTimeout(tRes);
    tRes = setTimeout(function () {
      if (vistaActual === 'patron' && est && est.expandido) pintar();   // en pantalla completa también cuenta el alto
      else if (window.innerWidth !== anchoPrevio) {
        if (vistaActual === 'patron') pintar();
        if (vistaActual === 'practica' && TE.practica.redimensionar) TE.practica.redimensionar();
      }
      anchoPrevio = window.innerWidth;
    }, 120);
  });

  // ---------- Herramientas (sección 10): vista propia; cada una monta su formulario con p.montar ----------
  function vistaHerramienta(id) {
    var p = TE.porId(id);
    if (!esHerramienta(p)) {
      if (p) { location.replace(enlace(p)); return null; }
      $app.innerHTML = '<section class="vacio tarjeta"><h1>Herramienta no encontrada</h1><a class="boton" href="#/biblioteca">Volver a la Biblioteca</a></section>';
      return null;
    }
    var sec = seccion(p.seccion), orden = TE.ordenados(), pos = orden.indexOf(p);
    var ant = orden[pos - 1], sig = orden[pos + 1];
    var rel = (p.relacionados || []).map(TE.porId).filter(Boolean);
    var lista = function (arr) { return '<ul>' + arr.map(function (x) { return '<li>' + esc(x) + '</li>'; }).join('') + '</ul>'; };
    $app.innerHTML =
      '<a class="volver" href="#/biblioteca">‹ Biblioteca</a>' +
      '<header class="det-cabecera"><h1>' + esc(p.nombre) + '</h1><p class="en">' + esc(p.nombreEn) + '</p>' +
      '<div class="chips"><span class="chip">' + p.seccion + '. ' + esc(sec.titulo) + '</span><span class="chip">Herramienta</span></div>' +
      '<p class="h-intro">' + esc(p.resumen) + '</p></header>' +
      '<div id="herramienta"></div>' +
      '<div class="bloques">' +
      '<section class="tarjeta bloque"><h2>Qué es</h2><p>' + esc(p.queEs) + '</p></section>' +
      '<section class="tarjeta bloque"><h2>Cómo usarla</h2>' + lista(p.reglas) + '</section>' +
      '<section class="tarjeta bloque ancho"><h2>Errores comunes</h2>' + lista(p.errores) + '</section>' +
      (rel.length ? '<section class="tarjeta bloque ancho"><h2>Relacionados</h2><div class="rejilla">' + rel.map(tarjeta).join('') + '</div></section>' : '') +
      '</div>' +
      '<div class="acciones-det"><button class="boton" id="b-estudiado"></button><nav class="nav-det" aria-label="Orden de la ruta">' +
      (ant ? '<a class="boton" href="' + enlace(ant) + '">‹ ' + esc(ant.nombre) + '</a>' : '') +
      (sig ? '<a class="boton" href="' + enlace(sig) + '">' + esc(sig.nombre) + ' ›</a>' : '') +
      '</nav></div>';
    var be = document.getElementById('b-estudiado');
    var marcar = function () { var si = S.esEstudiado(p.id); be.textContent = si ? '✓ Estudiado' : 'Marcar como estudiado'; be.classList.toggle('hecho', si); };
    be.onclick = function () { S.marcarEstudiado(p.id, !S.esEstudiado(p.id)); marcar(); };
    marcar();
    p.montar(document.getElementById('herramienta'));
    return p;
  }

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
    document.body.classList.remove('con-grafico-expandido');
    try { if (document.fullscreenElement) document.exitFullscreen().catch(function () {}); } catch (er) { /* sin API */ }
    if (v !== 'patron') est = null;
    marcarPestana(v === 'patron' || v === 'herramienta' ? 'biblioteca' : v);
    var herr = null;
    try {
      if (v === 'biblioteca') vistaBiblioteca();
      else if (v === 'patron') vistaDetalle(decodeURIComponent(partes[1] || ''));
      else if (v === 'herramienta') herr = vistaHerramienta(decodeURIComponent(partes[1] || ''));
      else if (v === 'practica') TE.practica.montar($app);
      else { v = 'ruta'; vistaRuta(); }
    } catch (err) {
      $app.innerHTML = '<p class="aviso">Algo falló al dibujar esta vista: ' + esc(err.message) + '</p>';
      if (window.console) console.error(err);
    }
    var titulo = v === 'patron' && est ? est.p.nombre : herr ? herr.nombre : v === 'biblioteca' ? 'Biblioteca' : v === 'practica' ? 'Práctica' : 'Ruta de aprendizaje';
    document.title = titulo + ' · TradingEstudio';
    var volverABiblio = v === 'biblioteca' && (vistaActual === 'patron' || vistaActual === 'herramienta');
    vistaActual = v;
    window.scrollTo(0, volverABiblio ? scrollBiblio : 0);
  }

  TE.ui = { esc: esc, sesgoTxt: sesgoTxt, tarjeta: tarjeta, mini: mini, enlace: enlace, barraZoom: barraZoom, zoomable: zoomable, conectarBotonesZoom: conectarBotonesZoom };

  // Si se registran patrones o secciones después de la carga (p. ej. contenido de pago tras el login),
  // vuelve a dibujar la vista actual sin mover el scroll.
  TE.app = {
    refrescar: function () {
      miniCache = {};
      var y = window.scrollY;
      enrutar();
      window.scrollTo(0, y);
    }
  };

  // ---------- instalar como app (PWA) ----------
  // Solo por http(s): en file:// (doble clic) no hay manifest ni service worker y no se muestra el botón.
  (function instalarApp() {
    if (!/^https?:$/.test(location.protocol)) return;
    var l = document.createElement('link');
    l.rel = 'manifest'; l.href = 'manifest.webmanifest';
    document.head.appendChild(l);
    if ('serviceWorker' in navigator) {
      window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () { /* sin SW la web sigue funcionando */ }); });
    }
    var $b = document.getElementById('b-instalar'), $ayuda = document.getElementById('ayuda-instalar');
    var instalada = (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) || navigator.standalone === true;
    if (!$b || instalada) return;
    var diferido = null;
    var ocultar = function () { $b.hidden = true; $ayuda.hidden = true; };
    // En Android el botón se ve siempre (Chrome puede tardar en ofrecer la instalación);
    // en escritorio solo cuando el navegador la ofrece.
    if (/Android/i.test(navigator.userAgent)) $b.hidden = false;
    window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); diferido = e; $b.hidden = false; });
    window.addEventListener('appinstalled', function () { diferido = null; ocultar(); });
    if (navigator.getInstalledRelatedApps) {
      navigator.getInstalledRelatedApps().then(function (apps) { if (apps && apps.length) ocultar(); }).catch(function () {});
    }
    $b.addEventListener('click', function () {
      if (diferido) {
        diferido.prompt();
        diferido.userChoice.then(function (r) { if (r && r.outcome === 'accepted') ocultar(); }).catch(function () {});
        diferido = null;
      } else {
        $ayuda.hidden = false;
      }
    });
    document.getElementById('b-ayuda-cerrar').addEventListener('click', function () { $ayuda.hidden = true; });
  })();

  window.addEventListener('hashchange', enrutar);
  enrutar();
})(globalThis.TE = globalThis.TE || {});
