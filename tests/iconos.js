/* tests/iconos.js — (dev) genera los PNG de icons/ a partir de icons/icon.svg.
   - icon-192.png / icon-512.png: esquinas redondeadas (purpose "any")
   - icon-maskable-512.png: fondo a sangre y dibujo dentro de la zona segura (purpose "maskable")
   - apple-touch-icon.png (180): fondo a sangre; iOS redondea solo
   Uso: node tests/iconos.js */
'use strict';
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright-core');

const DIR = path.join(__dirname, '..', 'icons');
const svg = fs.readFileSync(path.join(DIR, 'icon.svg'), 'utf8');
// variante a sangre: sin esquinas y con el dibujo reducido al 72 % (zona segura de los íconos maskable)
const aSangre = escala => svg
  .replace('rx="112"', 'rx="0"')
  .replace('<g id="dibujo"', `<g id="dibujo" transform="translate(256 256) scale(${escala}) translate(-256 -256)"`);

const SALIDAS = [
  { archivo: 'icon-192.png', lado: 192, svg: svg },
  { archivo: 'icon-512.png', lado: 512, svg: svg },
  { archivo: 'icon-maskable-512.png', lado: 512, svg: aSangre(0.72) },
  { archivo: 'apple-touch-icon.png', lado: 180, svg: aSangre(0.82) }
];

(async () => {
  let browser = null;
  for (const channel of ['msedge', 'chrome']) {
    try { browser = await chromium.launch({ channel, headless: true }); break; } catch (e) { /* siguiente */ }
  }
  if (!browser) throw new Error('No encontré Edge ni Chrome instalados.');
  const page = await browser.newPage();
  for (const s of SALIDAS) {
    await page.setViewportSize({ width: s.lado, height: s.lado });
    const marcado = s.svg.replace(/width="512" height="512"/, `width="${s.lado}" height="${s.lado}"`);
    await page.setContent(`<!doctype html><html><body style="margin:0;background:transparent">${marcado}</body></html>`);
    await page.locator('svg').screenshot({ path: path.join(DIR, s.archivo), omitBackground: true });
    console.log('✓ icons/' + s.archivo);
  }
  await browser.close();
})().catch(e => { console.error(e); process.exit(1); });
