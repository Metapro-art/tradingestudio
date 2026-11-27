# TradingEstudio

Web para estudiar patrones de trading: velas japonesas, formaciones chartistas, soportes/resistencias y rupturas.
Cada patrón tiene un gráfico de velas de ejemplo con el patrón dibujado (líneas, niveles, zonas, puntos y flecha de objetivo), explicado paso a paso, con su **confirmación** y su **invalidación**.

> Contenido educativo. No es asesoría financiera.

## Cómo abrirlo
- **En local:** doble clic en `index.html`. No necesita servidor ni instalación.
- **En línea:** https://metapro-art.github.io/tradingestudio/

## Qué incluye
- **49 patrones** en 6 secciones: primeras señales, señales de dos velas, secuencias de velas, reversiones, continuaciones y niveles/rupturas.
- **Biblioteca:** tarjetas con miniatura, tipo y sesgo.
- **Detalle de cada patrón:** gráfico paso a paso (◀ ▶ o teclas ← →), reproducción vela a vela, escenario «Funciona / Falla», otro ejemplo, tooltip con apertura/máximo/mínimo/cierre y checklist de reglas comprobado sobre el ejemplo.
- Próximamente: ruta de aprendizaje con progreso, filtros y buscador, práctica, repaso de errores y reto diario.

## Desarrollo
La web no depende de Node. Node solo se usa para los tests:

```bash
npm install                 # instala playwright-core (solo para capturas)
node tests/validar.js       # valida todos los patrones con 200 semillas × 2 escenarios
node tests/capturas.js      # PNG de cada gráfico en tests/out/ (usa Edge o Chrome instalados)
```
