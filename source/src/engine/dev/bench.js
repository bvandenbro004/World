// ============================================================================
// Benchmark (WORLD-45, ADR 0004 `B`): a fixed route of legs flown or held with the resolution fixed, measured per
// leg and in total. GPU time from the renderer's timestamp queries (tagged with the leg's run id so late samples
// of a leg are not mixed into the next), frame and main-thread times from the frame loop. The result is one line
// the user copies back into the chat. Engine code: the route, the drive of the camera and the title come from the
// region.
// ============================================================================
const LOGN = 1 << 16;
const stat = (a, n) => {
  if (!n) return null;
  const s = Float64Array.from(a.subarray(0, n)).sort(); let sum = 0; for (let i = 0; i < n; i++) sum += s[i];
  return { avg: sum / n, p99: s[Math.min(n - 1, Math.floor(n * 0.99))], max: s[n - 1], n };
};
// ADR 0004 + WORLD-14 K1 sign-off: GPU avg <= 13.0 ms, p99 <= 16.7 ms, no frame over 33 ms (counted as > 34 ms),
// main-thread JS <= 6 ms. Planned frame 9.8 ms.
export const SIGNOFF = { avg: 13, p99: 16.7, hitch: 34, js: 6, plan: 9.8 };

// legs: [{ name, dur (s, measured), warm (s, not measured), enter(): Promise (jump, settle), drive(t, dt) }]
export function createBench({ legs, renderer, npass }) {
  const fr = new Float32Array(LOGN), cpu = new Float32Array(LOGN), g = Array.from({ length: npass + 1 }, () => new Float32Array(LOGN));
  let nFr = 0, nG = 0, run = 0, b = null;
  const legStats = [];
  // all samples of every leg, for the totals
  const allFr = new Float32Array(LOGN * 2), allCpu = new Float32Array(LOGN * 2), allG = Array.from({ length: npass + 1 }, () => new Float32Array(LOGN * 2));
  let nAF = 0, nAG = 0;
  function onGpu(G, tag) {
    if (!b || b.phase !== 'run' || tag !== run || nG >= LOGN) return;
    for (let k = 0; k <= npass; k++) { g[k][nG] = G[k]; if (nAG < allG[k].length) allG[k][nAG] = G[k]; }
    nG++; nAG++;
  }
  function frame(dtr, js) {
    if (!b || b.phase !== 'run') return;
    if (nFr < LOGN) { fr[nFr] = dtr; cpu[nFr++] = js; }
    if (nAF < allFr.length) { allFr[nAF] = dtr; allCpu[nAF++] = js; }
  }
  function closeLeg() {
    const L = legs[b.i];
    legStats.push({ name: L.name, fr: stat(fr, nFr), cpu: stat(cpu, nFr), g: g.map((a) => stat(a, nG)), hitch: fr.subarray(0, nFr).filter((x) => x > SIGNOFF.hitch).length });
  }
  async function enter() {
    const L = legs[b.i];
    b.phase = 'enter';
    await L.enter?.();
    b.phase = 'warm'; b.t = 0;
  }
  return {
    get running() { return !!b && b.phase !== 'done'; },
    get progress() {
      if (!b) return '';
      const L = legs[b.i];
      return b.phase === 'run' ? `Measuring ${b.i + 1} of ${legs.length} (${L.name}) · ${Math.min(b.t, L.dur).toFixed(0)} / ${L.dur} s` : 'Getting ready… keep hands off mouse and keyboard';
    },
    onGpu, frame,
    start() { b = { i: 0, phase: 'enter', t: 0, done: null }; legStats.length = 0; nAF = nAG = 0; enter(); return new Promise((r) => (b.done = r)); },
    // per frame, before render: advances the route; dt is the simulation step (s)
    step(dt) {
      if (!b) return;
      const L = legs[b.i];
      if (b.phase === 'enter' || b.phase === 'done') return;
      b.t += dt;
      if (b.phase === 'warm') { L.drive(0, 0); if (b.t >= (L.warm ?? 1.5)) { b.phase = 'run'; b.t = 0; nFr = nG = 0; run++; renderer.tag = run; } return; }
      if (b.phase === 'run') {
        L.drive(Math.min(b.t, L.dur), dt);
        if (b.t >= L.dur) { b.phase = 'drain'; b.t = 0; }
        return;
      }
      if (b.phase === 'drain' && b.t > 0.3) {
        closeLeg(); run++; renderer.tag = run;
        if (++b.i < legs.length) enter();
        else { b.phase = 'done'; b.done({ legs: legStats.slice(), fr: stat(allFr, nAF), cpu: stat(allCpu, nAF), g: allG.map((a) => stat(a, nAG)),
          hitch: allFr.subarray(0, nAF).filter((x) => x > SIGNOFF.hitch).length }); }
      }
    },
  };
}

// the copyable line; info: { title, level, screen, internal, mem, load, browser, gpu, platform, passes, hasTS }
export function resultLine(r, info) {
  // a stat is null when a leg got no sample (a leg shorter than one frame, or no timestamp queries): print n/a
  const f = (x) => (x == null ? 'n/a' : x.toFixed(1)), f2 = (x) => (x == null ? 'n/a' : x.toFixed(2));
  const G = r.g[0];
  let verdict;
  if (!info.hasTS || !G) verdict = (r.fr?.avg ?? Infinity) <= 17.2 && !r.hitch ? 'NO GPU TIMER (use Chrome); frames smooth' : 'NO GPU TIMER (use Chrome)';
  else {
    const ok = G.avg <= SIGNOFF.avg && G.p99 <= SIGNOFF.p99 && !r.hitch && (r.cpu?.avg ?? 0) <= SIGNOFF.js;
    verdict = ok ? (G.avg <= SIGNOFF.plan ? 'PASS' : 'PASS (over the 9.8 ms plan)') : 'FAIL';
  }
  const legs = r.legs.map((L) => `${L.name} ` + (L.g[0] ? `GPU ${f(L.g[0].avg)}/${f(L.g[0].p99)}/${f(L.g[0].max)}` : 'GPU n/a') + ` frame ${f(L.fr?.avg)}/${f(L.fr?.max)} over34 ${L.hitch}`).join('; ');
  const pass = G ? info.passes.map((p, k) => `${p} ${f2(r.g[k + 1]?.avg)}`).join(', ') : 'n/a';
  const tot = G ? `GPU avg ${f(G.avg)} p99 ${f(G.p99)} max ${f(G.max)} ms` : 'GPU n/a';
  const line = `${info.title} | ${verdict} | screen ${info.screen} | ${info.level} | int ${info.internal} | ${tot} | frame avg ${f(r.fr?.avg)} p99 ${f(r.fr?.p99)} max ${f(r.fr?.max)} ms, over 34 ms ${r.hitch} | JS avg ${f(r.cpu?.avg)} max ${f(r.cpu?.max)} ms | legs: ${legs} | passes (avg ms): ${pass} | GPU mem ${info.mem} MB | load ${info.load} | ${info.browser} | ${info.gpu} | ${info.platform}`;
  return { line, verdict };
}
