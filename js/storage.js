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

    pref: function (clave, def) { return leer('pref:' + clave, def); },
    setPref: function (clave, valor) { escribir('pref:' + clave, valor); }
  };
})(globalThis.TE = globalThis.TE || {});
