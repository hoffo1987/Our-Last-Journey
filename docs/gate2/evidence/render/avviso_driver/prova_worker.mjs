// Prova: i messaggi del driver GL di un contesto WebGL in un worker non arrivano alla console della pagina
// che Playwright ascolta. Sei gl.readPixels senza PBO (che fanno scrivere l'avviso «GPU stall due to ReadPixels»)
// danno 0 messaggi dal worker e 4 dalla pagina. Spostare il renderer in un worker non toglierebbe l'avviso:
// lo nasconderebbe al bot.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
for (const dove of ['worker', 'pagina-nascosto']) {
  const browser = await chromium.launch();
  const page = await browser.newPage({ viewport: { width: 640, height: 360 } });
  const msgs = [];
  page.on('console', (m) => msgs.push(m.type() + ': ' + m.text().slice(0, 100)));
  const corpo = "const gl=C.getContext('webgl2');gl.clearColor(1,0.3,0.5,1);gl.clear(gl.COLOR_BUFFER_BIT);const b=new Uint8Array(4);for(let i=0;i<6;i++)gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,b);";
  if (dove === 'worker') {
    await page.setContent(`<script>
      const src = "const C=new OffscreenCanvas(64,64);${corpo}postMessage(Array.from(b));";
      const w = new Worker(URL.createObjectURL(new Blob([src]))); w.onmessage=(e)=>{window.fatto=e.data};
    </script>`);
  } else {
    await page.setContent(`<canvas id=c width=64 height=64 style="display:none"></canvas><script>const C=document.getElementById('c');${corpo}window.fatto=Array.from(b);</script>`);
  }
  await page.waitForFunction(() => window.fatto, null, { timeout: 10000 });
  await page.waitForTimeout(400);
  console.log(dove, await page.evaluate(() => window.fatto), msgs.length, msgs[0] ?? '');
  await browser.close();
}
