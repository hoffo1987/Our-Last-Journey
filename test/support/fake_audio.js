// Contesto audio finto per i test in Node: registra ciò che il motore programma, non suona nulla.

function param(value = 1) {
  const p = {
    value,
    events: [],
    setValueAtTime(v, t) { p.events.push(['set', v, t]); p.value = v; },
    linearRampToValueAtTime(v, t) { p.events.push(['ramp', v, t]); p.value = v; },
    setTargetAtTime(v, t, c) { p.events.push(['target', v, t, c]); p.value = v; },
    cancelScheduledValues(t) { p.events.push(['cancel', t]); },
  };
  return p;
}

export function createFakeContext({ sampleRate = 44100, decode = null } = {}) {
  const ac = {
    sampleRate,
    currentTime: 0,
    state: 'running',
    destination: { name: 'uscita' },
    sources: [],
    gains: [],
    resume: async () => {},
    createGain() {
      const g = { gain: param(1), to: [], connect(n) { g.to.push(n); }, disconnect() { g.to = []; } };
      ac.gains.push(g);
      return g;
    },
    createStereoPanner() {
      const n = { pan: param(0), to: [], connect(x) { n.to.push(x); }, disconnect() { n.to = []; } };
      return n;
    },
    createBufferSource() {
      const s = {
        buffer: null, loop: false, loopStart: 0, loopEnd: 0, started: null, stopped: null, to: [],
        connect(n) { s.to.push(n); },
        start(when, offset = 0) { s.started = { when, offset }; },
        stop(when) { s.stopped = when; },
      };
      ac.sources.push(s);
      return s;
    },
    decodeAudioData(buf, ok, ko) {
      try {
        ok(decode ? decode(buf) : { length: buf.byteLength, sampleRate, duration: buf.byteLength / sampleRate });
      } catch (err) {
        ko(err);
      }
    },
  };
  return ac;
}

/** fetch finto: `files` è { url: ArrayBuffer | oggetto JSON }; ciò che manca risponde 404. */
export function createFakeFetch(files) {
  const calls = [];
  const fetchImpl = async (url) => {
    calls.push(url);
    if (!(url in files)) return { ok: false, status: 404 };
    const body = files[url];
    return { ok: true, status: 200, json: async () => body, arrayBuffer: async () => body };
  };
  fetchImpl.calls = calls;
  return fetchImpl;
}

export const tick = () => new Promise((r) => setTimeout(r, 0));
