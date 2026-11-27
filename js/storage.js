/* storage.js — progreso, errores y preferencias en localStorage (siempre con try/catch). */
(function (TE) {
  'use strict';
  var PREF = 'te:';
  var memoria = {};   // respaldo si localStorage no está disponible

  function leer(clave, def) {
    try {
      var s = globalThis.localStorage && globalThis.localStorage.getItem(PREF + clave);
      if (s != null) return JSON.parse(s);
    } catch (e) { /* sin acceso: usamos memoria */ }
    return Object.prototype.hasOwnProperty.call(memoria, clave) ? memoria[clave] : def;
  }
  function escribir(clave, valor) {
    memoria[clave] = valor;
    try { if (globalThis.localStorage) globalThis.localStorage.setItem(PREF + clave, JSON.stringify(valor)); } catch (e) { /* ignorar */ }
  }

  TE.storage = {
    leer: leer,
    escribir: escribir,

    estudiados: function () { return leer('estudiados', {}); },
    esEstudiado: function (id) { return !!leer('estudiados', {})[id]; },
    marcarEstudiado: function (id, si) {
      var m = leer('estudiados', {});
      if (si) m[id] = Date.now(); else delete m[id];
      escribir('estudiados', m);
    },

    errores: function () { return leer('errores', {}); },
    registrarError: function (id) {
      var m = leer('errores', {});
      m[id] = (m[id] || 0) + 1;
      escribir('errores', m);
    },
    quitarError: function (id) {
      var m = leer('errores', {});
      delete m[id];
      escribir('errores', m);
    },
    // un acierto resta un error pendiente (al llegar a 0 sale del repaso)
    reducirError: function (id) {
      var m = leer('errores', {});
      if (!m[id]) return;
      m[id] -= 1;
      if (m[id] <= 0) delete m[id];
      escribir('errores', m);
    },

    // estadísticas acumuladas de práctica: { aciertos, preguntas, mejorRacha }
    stats: function () { return leer('stats', { aciertos: 0, preguntas: 0, mejorRacha: 0 }); },
    guardarStats: function (s) { escribir('stats', s); },

    // reto diario: { fecha, respuestas: [{ id, ok1, ok2 }] }
    reto: function (fecha) {
      var r = leer('reto', null);
      return r && r.fecha === fecha ? r : { fecha: fecha, respuestas: [] };
    },
    guardarReto: function (r) { escribir('reto', r); },

    pref: function (clave, def) { return leer('pref:' + clave, def); },
    setPref: function (clave, valor) { escribir('pref:' + clave, valor); }
  };
})(globalThis.TE = globalThis.TE || {});
