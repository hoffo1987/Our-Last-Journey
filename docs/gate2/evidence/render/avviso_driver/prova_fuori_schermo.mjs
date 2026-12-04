// Prova: l'avviso del driver compare anche disegnando fuori schermo e copiando sul canvas visibile.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const varianti = {
  offscreenBitmap: `const off = new OffscreenCanvas(640,360); const gl = off.getContext('webgl2'); const out = cv.getContext('bitmaprenderer');
    const presenta = () => out.transferFromImageBitmap(off.transferToImageBitmap());`,
  hiddenDraw2d: `const src = document.createElement('canvas'); src.width=640; src.height=360; const gl = src.getContext('webgl2'); const out = cv.getContext('2d');
    const presenta = () => out.drawImage(src,0,0);`,
  offscreenDraw2d: `const off = new OffscreenCanvas(640,360); const gl = off.getContext('webgl2'); const out = cv.getContext('2d');
    const presenta = () => out.drawImage(off,0,0);`,
};
for (const [nome, codice] of Object.entries(varianti)) {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  const msgs = [];
  page.on('console', (m) => msgs.push(m.type() + ': ' + m.text().slice(0, 90)));
  page.on('pageerror', (e) => msgs.push('ERR ' + e.message));
  await page.setContent(`<canvas id=c width=640 height=360></canvas><script>
    const cv = document.getElementById('c');
    ${codice}
    let n=0; function f(){ gl.clearColor(n%2,0.3,0.5,1); gl.clear(gl.COLOR_BUFFER_BIT); presenta(); n++; if(n<40) requestAnimationFrame(f); else window.fatto=true; } f();
  </script>`);
  await page.waitForFunction(() => window.fatto, null, { timeout: 10000 }).catch(() => msgs.push('TIMEOUT'));
  await page.waitForTimeout(300);
  await page.screenshot({ path: `/tmp/v_${nome}.png` });
  console.log(nome, msgs.length, msgs[0] ?? '');
  await browser.close();
}
