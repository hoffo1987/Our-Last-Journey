// Prova: in questo Chromium headless ogni canvas WebGL visibile fa scrivere al driver quattro avvisi
// «GPU stall due to ReadPixels», qualunque siano gli attributi del contesto. Un browser nuovo per variante.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const varianti = {
  base: [`{}`, ''],
  preserve: [`{preserveDrawingBuffer:true}`, ''],
  lowpower: [`{powerPreference:'low-power'}`, ''],
  nodepth: [`{depth:false,stencil:false,antialias:false,alpha:false}`, ''],
  desync: [`{desynchronized:true}`, ''],
  hidden: [`{}`, 'cv.style.display="none";'],
  premult: [`{premultipliedAlpha:false}`, ''],
  willRead: [`{willReadFrequently:true}`, ''],
};
for (const [nome, [attr, extra]] of Object.entries(varianti)) {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  const msgs = [];
  page.on('console', (m) => msgs.push(m.type() + ': ' + m.text().slice(0, 90)));
  page.on('pageerror', (e) => msgs.push('ERR ' + e.message));
  await page.setContent(`<canvas id=c width=640 height=360></canvas><script>
    const cv = document.getElementById('c'); ${extra}
    const gl = cv.getContext('webgl2', ${attr});
    let n=0; function f(){ gl.clearColor(n%2,0.3,0.5,1); gl.clear(gl.COLOR_BUFFER_BIT); n++; if(n<40) requestAnimationFrame(f); else window.fatto=true; } f();
  </script>`);
  await page.waitForFunction(() => window.fatto, null, { timeout: 10000 }).catch(() => msgs.push('TIMEOUT'));
  await page.waitForTimeout(300);
  console.log(nome, msgs.length, msgs[0] ?? '');
  await browser.close();
}
