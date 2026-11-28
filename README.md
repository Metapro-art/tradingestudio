# TradingEstudio

Web para estudiar patrones de trading: velas japonesas, formaciones chartistas, soportes/resistencias y rupturas.
Cada patrón tiene un gráfico de velas de ejemplo con el patrón dibujado (líneas, niveles, zonas, puntos y flecha de objetivo), explicado paso a paso, con su **confirmación** y su **invalidación**.

> Contenido educativo. No es asesoría financiera.

## Cómo abrirlo
- **En local:** doble clic en `index.html`. No necesita servidor ni instalación.
- **En línea:** https://metapro-art.github.io/tradingestudio/
- **En el celular, en la misma wifi:** `npx serve -l 3000` en esta carpeta y abre `http://<IP-del-PC>:3000`.
- **Como app en Android:** abre la URL en Chrome y toca **«Instalar app»** (arriba a la derecha) o, desde el menú ⋮, «Agregar a pantalla principal». Se abre a pantalla completa y funciona sin conexión.

## Qué incluye
- **75 lecciones** en 10 secciones: primeras señales, señales de dos velas, secuencias de velas, reversiones, continuaciones, niveles/rupturas, velas con mejor estadística, formaciones con mejor estadística (Bump-and-Run, Taza con Asa, Fondo Redondeado, Rectángulos y Doble Piso/Techo «Adán y Eva») y **contexto y confluencia** (estructura de mercado, BOS/CHoCH, filtro con EMA 50/200, pullback a la media, ruptura y retesteo, falsa ruptura, volumen en la ruptura, divergencia RSI, Fibonacci, multi-temporalidad y checklist de confluencia con semáforo) y **gestión de riesgo** con dos herramientas: calculadora de tamaño de posición y simulador de expectativa (Monte Carlo con semilla: mediana, peor 5 %, drawdown y rachas).
- **Indicadores en los gráficos de contexto:** EMA 20/50/200, panel de volumen con su media de 20 velas y panel RSI 14, calculados sobre un historial largo; la lección multi-temporalidad muestra el marco mayor y el menor sincronizados.
- **Zoom en los gráficos:** pellizco con dos dedos, desplazamiento, botones − + ⟲ y pantalla completa.
- **Lo que dicen los datos:** en los patrones medidos por T. Bulkowski (thepatternsite.com, acciones de EE. UU.), su frecuencia o su puesto en desempeño y en fallos, con la aclaración de qué significa.
- **R:R en cada ejemplo:** entrada, stop y objetivo dibujados en el paso 3, con la relación riesgo/beneficio calculada sobre el gráfico visible.
- **Orden por robustez** en la Biblioteca: primero los patrones con mejor dato.
- **Ruta de aprendizaje:** las secciones en orden, con progreso lección a lección; las herramientas también son pasos de la ruta.
- **Biblioteca:** tarjetas con miniatura, tipo y sesgo; buscador en español o inglés («hammer» encuentra Martillo) y filtros por sección, tipo, sesgo y nº de velas.
- **Detalle de cada patrón:** gráfico paso a paso (◀ ▶ o teclas ← →), reproducción vela a vela, escenario «Funciona / Falla», otro ejemplo, tooltip con apertura/máximo/mínimo/cierre, checklist de reglas comprobado sobre el ejemplo y patrones relacionados.
- **Práctica:** reconoce el patrón en un gráfico sin dibujo y elige hacia dónde iría el precio; aciertos, racha, repaso de errores y un reto diario de 5 preguntas (igual para todo el día).
- Tu progreso se guarda solo en tu navegador (localStorage).

## Desarrollo
La web no depende de Node. Node solo se usa para los tests:

```bash
npm install                 # instala playwright-core (solo para capturas)
node tests/validar.js       # valida todos los patrones con 200 semillas × 2 escenarios
node tests/capturas.js      # PNG de cada gráfico en tests/out/ (usa Edge o Chrome instalados)
node tests/iconos.js        # regenera los íconos PNG de la app desde icons/icon.svg
```
