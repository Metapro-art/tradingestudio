/* practice.js — modo práctica (se completa en la Fase 4). */
(function (TE) {
  'use strict';

  TE.practica = {
    // Devuelve el HTML de la vista de práctica. En la Fase 4 se sustituye por el modo completo.
    vista: function () {
      return '<section class="vacio tarjeta">' +
        '<h1>Práctica</h1>' +
        '<p>Aquí podrás reconocer patrones en gráficos sin dibujo, adivinar hacia dónde va el precio, repasar tus errores y hacer el reto diario.</p>' +
        '<p class="sec">Disponible en una próxima fase. Mientras tanto, estudia los patrones en la Biblioteca.</p>' +
        '<a class="boton primario" href="#/biblioteca">Ir a la Biblioteca</a>' +
        '</section>';
    }
  };
})(globalThis.TE = globalThis.TE || {});
