// ============================================================================
// Detail levels (ADR 0004, ADR 0010, WORLD-14 § K1) and the resolution governor.
// The level is chosen before anything is built; changing it in the menu reloads the page, so no pipeline is ever
// created during play. localStorage.continentLevel holds the user's choice; continentLoad is set while loading:
// still set on the next visit means that load crashed the tab, so this one starts a level lower.
// ============================================================================
const mob = matchMedia('(pointer:coarse)').matches, mem = navigator.deviceMemory;
const keep = (k, v) => { try { localStorage[k] = v; } catch {} };
let saved, crashed;
try { saved = localStorage.continentLevel; crashed = localStorage.continentLoad; } catch {}
const qsL = new URLSearchParams(location.search).get('level');
export let LV = qsL != null ? +qsL : saved != null ? +saved : mob ? (mem > 7 ? 1 : 2) : mem && mem <= 4 ? 2 : 0;
if (crashed && LV < 2 && qsL == null) { LV++; keep('continentLevel', LV); }
export const setLevel = (l) => { keep('continentLevel', l); location.reload(); };
export const loading = (on) => { try { if (on) localStorage.continentLoad = 1; else delete localStorage.continentLoad; } catch {} };

const T = [
  // High: M1 and newer Macs, desktops
  { name: 'High', scaleMax: 0.65, scaleMin: 0.45, outMin: 0.8, shadow: 2048, splits: [24, 120, 800], froxels: [160, 90, 64],
    coverR: [22, 50, 110], reedR: 110, cropR: 50, fringe: 60, treeNear: 150, treeEdge: 1500, treeL0: 60, treeL2: 600,
    ssr: 1, machFull: 300, animFull: 40, animSimple: 300 },
  // Medium: weak laptops, 8 GB phones
  { name: 'Medium', scaleMax: 0.55, scaleMin: 0.4, outMin: 0.75, shadow: 1536, splits: [20, 100, 500], froxels: [120, 68, 48],
    coverR: [16, 36, 80], reedR: 80, cropR: 36, fringe: 30, treeNear: 100, treeEdge: 1000, treeL0: 30, treeL2: 400,
    ssr: 1, machFull: 180, animFull: 25, animSimple: 180 },
  // Low: phones; must load on a phone
  { name: 'Low', scaleMax: 0.5, scaleMin: 0.35, outMin: 0.6, shadow: 1024, splits: [16, 70, 250], froxels: [0, 0, 0],
    coverR: [10, 22, 40], reedR: 40, cropR: 22, fringe: 0, treeNear: 50, treeEdge: 400, treeL0: 0, treeL2: 250,
    ssr: 0, machFull: 100, animFull: 15, animSimple: 100 },
];
export const QL = T[Math.max(0, Math.min(2, LV))];
export const LEVEL_NAMES = T.map((t) => t.name);

// Governor (amendment A ladder): internal resolution first (scaleMax -> scaleMin), then output resolution
// (1.0 -> outMin of the screen, the canvas is stretched by the browser). Targets the GPU frame time near 11 ms.
export class Governor {
  constructor() { this.scale = QL.scaleMax; this.out = 1; this.t = 0; this.g = 0; this.n = 0; this.f = 0; this.fn = 0; this.seq = 0; }
  step(dtr, gpu, seq) {
    this.t += dtr; this.f += dtr; this.fn++;
    if (seq !== this.seq) { this.seq = seq; this.g += gpu; this.n++; }
    if (this.t < 1000) return false;
    let k = 1;
    if (this.n) { const g = this.g / this.n; if (g > 12) k = Math.sqrt(11 / g); else if (g < 8.5) k = Math.sqrt(10 / g); }
    else if (this.f / this.fn > 17.5) k = 0.93; else if (this.f / this.fn < 15) k = 1.03;
    const before = this.out;
    if (k < 1 && this.scale <= QL.scaleMin + 1e-3) this.out = Math.max(QL.outMin, this.out * k);
    else if (k > 1 && this.out < 1) this.out = Math.min(1, this.out * k);
    else this.scale = Math.min(QL.scaleMax, Math.max(QL.scaleMin, this.scale * k));
    this.t = this.g = this.n = this.f = this.fn = 0;
    return before !== this.out;
  }
}
