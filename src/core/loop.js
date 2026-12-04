// Ciclo principale a passo fisso con disegno interpolato, e misura del costo JS per frame
// (target P2: p95 ≤ 6 ms con CPU rallentata 4×). La misura copre update + render del gioco,
// non il lavoro della GPU, che nel container non è misurabile (vedi TARGET, limiti noti).

export const STEP_MS = 1000 / 60;
const MAX_FRAME_MS = 250; // dopo una pausa (scheda in background) non si recuperano secoli di logica

export function createLoop({ update, render, now = () => performance.now(), raf = globalThis.requestAnimationFrame, caf = globalThis.cancelAnimationFrame, sampleSize = 600 } = {}) {
  let running = false;
  let handle = 0;
  let last = 0;
  let acc = 0;
  const samples = new Float64Array(sampleSize);
  let n = 0;

  function frame(t) {
    if (!running) return;
    handle = raf(frame);
    const start = now();
    let dt = t - last;
    last = t;
    if (dt > MAX_FRAME_MS) dt = MAX_FRAME_MS;
    acc += dt;
    while (acc >= STEP_MS) {
      update(STEP_MS / 1000);
      acc -= STEP_MS;
    }
    render(acc / STEP_MS);
    samples[n % sampleSize] = now() - start;
    n++;
  }

  return {
    start() {
      if (running) return;
      running = true;
      last = now();
      acc = 0;
      handle = raf(frame);
    },
    stop() {
      running = false;
      if (handle) caf?.(handle);
      handle = 0;
    },
    get running() { return running; },
    /** Statistiche del costo JS per frame sugli ultimi campioni. */
    stats() {
      const count = Math.min(n, sampleSize);
      if (!count) return { count: 0, p50: 0, p95: 0, max: 0 };
      const arr = Array.from(samples.subarray(0, count)).sort((a, b) => a - b);
      const q = (p) => arr[Math.min(count - 1, Math.floor(p * count))];
      return { count, p50: q(0.5), p95: q(0.95), max: arr[count - 1] };
    },
    resetStats() { n = 0; },
  };
}
