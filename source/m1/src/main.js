// ============================================================================
// M1 performance test (WORLD-26): renderer, frame loop, benchmark, result line.
// Forward shading at a reduced internal resolution, temporal upscaling to the screen (ADR 0004). Every pipeline is
// created before the menu; nothing is allocated per frame except what WebGPU itself requires (encoder, views).
// ============================================================================
const $ = (id) => document.getElementById(id);
const canvas = $('c'), hud = $('i'), body = document.body;
const say = (m) => { $('s').textContent = m; return new Promise((r) => setTimeout(r, 0)); };
const fail = (m) => { throw new Error(m, { cause: 1 }); };
const qs = new URLSearchParams(location.search);
// ?skip=agents,shadows,mist,city,walkers,terrain,sky,post leaves systems out (to see what each one costs)
const SKIP = new Set((qs.get('skip') || '').split(','));

if (!navigator.gpu) fail('This test needs WebGPU. Open it in a current Google Chrome (or Safari 26).');
const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
if (!adapter) fail('No WebGPU adapter found.');
const hasTS = adapter.features.has('timestamp-query');
const device = await adapter.requestDevice({ requiredFeatures: hasTS ? ['timestamp-query'] : [] });
device.addEventListener('uncapturederror', (e) => console.error('GPU: ' + e.error.message));
device.lost.then((l) => { console.error('device lost', l.reason, l.message); if (l.reason !== 'destroyed') { body.className = 'l e'; $('s').textContent = 'The graphics device was lost (' + l.message + '). Reload the page to try again.'; } });
const ctx = canvas.getContext('webgpu'), FMT = navigator.gpu.getPreferredCanvasFormat();
ctx.configure({ device, format: FMT, alphaMode: 'opaque' });
const Q = device.queue, TU = GPUTextureUsage, BU = GPUBufferUsage, SS = GPUShaderStage;
const HDR = 'rgba16float', VEL = 'rg16float', DEPTH = 'depth32float';

// everything allocated on the GPU is counted, for the memory figure in the result line
let gpuBytes = 0;
const BPP = { rgba16float: 8, rg16float: 4, depth32float: 4 };
const mkTex = (w, h, format, usage, d = 1, dim) => { gpuBytes += w * h * d * BPP[format]; return device.createTexture({ size: [w, h, d], format, usage, dimension: dim }); };
const freeTex = (t) => { if (t) { gpuBytes -= t.width * t.height * t.depthOrArrayLayers * BPP[t.format]; t.destroy(); } };
const mkBuf = (size, usage, data) => {
  size = (size + 3) & ~3; gpuBytes += size;
  const b = device.createBuffer({ size, usage: usage | BU.COPY_DST });
  if (data) Q.writeBuffer(b, 0, data.buffer, data.byteOffset, data.byteLength);
  return b;
};

// ---------------------------------------------------------------- settings (High, ADR 0004)
const SCALE_MAX = 0.65, SCALE_MIN = 0.45, PIX_CAP = 2560 * 1600; // internal resolution range; output capped at the M1's panel
const N = 2000;                                                    // walkers drawn individually
const SHADOW = 2048, SPLITS = [24, 120, 600];                      // 3 x 2048 cascades
const FX = 160, FY = 90, FZ = 64, FOG_NEAR = 0.5, FOG_FAR = 1500;  // froxel grid
const FOVY = 60 * PI / 180, TANY = Math.tan(FOVY / 2), NEAR = 0.1;
const SUN = (() => { const el = 11 * PI / 180, az = 112 * PI / 180; return [cos(el) * sin(az), sin(el), -cos(el) * cos(az)]; })();

// ---------------------------------------------------------------- static resources
await say('Building the city block…');
const city = buildCity(), figs = buildFigures(), walk = buildWalkers(N);
const cityVB = mkBuf(city.vb.byteLength, BU.VERTEX, city.vb), cityIB = mkBuf(city.ib.byteLength, BU.INDEX, city.ib);
const figVB = mkBuf(figs.vb.byteLength, BU.VERTEX, figs.vb), figIB = mkBuf(figs.ib.byteLength, BU.INDEX, figs.ib);
const walkBuf = mkBuf(walk.W.byteLength, BU.STORAGE, walk.W), segBuf = mkBuf(walk.S.byteLength, BU.STORAGE, walk.S);
const visBuf = mkBuf(N * 3 * 4, BU.STORAGE);
// indirect arguments: full figure (indexed), simple figure (indexed), points (6 vertices); counts filled by the GPU
const ARGS0 = new Uint32Array([figs.full[0], 0, figs.full[1], 0, 0, figs.simple[0], 0, figs.simple[1], 0, 0, 6, 0, 0, 0]);
const argBuf = mkBuf(64, BU.STORAGE | BU.INDIRECT);

// terrain: one 32 x 32 patch (6144 indices) followed by its first quadrant (16 x 16, 1536 indices)
const PATCH = (() => {
  const ix = [];
  for (const n of [32, 16]) for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = j * 33 + i, b = a + 33; ix.push(a, b, a + 1, a + 1, b, b + 1); }
  return new Uint16Array(ix);
})();
const patchIB = mkBuf(PATCH.byteLength, BU.INDEX, PATCH);
const MAXN = 2048, instF = new Float32Array(MAXN * 4), instQ = new Float32Array(MAXN * 4);
const instFB = mkBuf(MAXN * 16, BU.VERTEX), instQB = mkBuf(MAXN * 16, BU.VERTEX);

const UB = new Float32Array(160), ubo = mkBuf(640, BU.UNIFORM);
const casUB = [0, 1, 2].map((c) => mkBuf(16, BU.UNIFORM, new Uint32Array([c, 0, 0, 0])));
const PB = new Float32Array(16), pubo = mkBuf(64, BU.UNIFORM);

const tShadow = mkTex(SHADOW, SHADOW, DEPTH, TU.RENDER_ATTACHMENT | TU.TEXTURE_BINDING, 3);
const shadowLayer = [0, 1, 2].map((c) => tShadow.createView({ dimension: '2d', baseArrayLayer: c, arrayLayerCount: 1 }));
const tFogA = mkTex(FX, FY, HDR, TU.STORAGE_BINDING | TU.TEXTURE_BINDING, FZ, '3d');
const tFogB = mkTex(FX, FY, HDR, TU.STORAGE_BINDING | TU.TEXTURE_BINDING, FZ, '3d');
const sLin = device.createSampler({ magFilter: 'linear', minFilter: 'linear' });
const sCmp = device.createSampler({ compare: 'less-equal', magFilter: 'linear', minFilter: 'linear' });

// ---------------------------------------------------------------- pipelines, all created before the menu
await say('Compiling shaders…');
const mod = (code) => device.createShaderModule({ code });
const VF = SS.VERTEX | SS.FRAGMENT;
const bglMain = device.createBindGroupLayout({ entries: [
  { binding: 0, visibility: VF, buffer: {} },
  { binding: 1, visibility: SS.FRAGMENT, sampler: {} },
  { binding: 2, visibility: SS.FRAGMENT, sampler: { type: 'comparison' } },
  { binding: 3, visibility: SS.FRAGMENT, texture: { sampleType: 'depth', viewDimension: '2d-array' } },
  { binding: 4, visibility: SS.FRAGMENT, texture: { viewDimension: '3d' } },
  { binding: 5, visibility: SS.VERTEX, buffer: { type: 'read-only-storage' } },
  { binding: 6, visibility: SS.VERTEX, buffer: { type: 'read-only-storage' } }] });
const bglShadow = device.createBindGroupLayout({ entries: [
  { binding: 0, visibility: SS.VERTEX, buffer: {} }, { binding: 1, visibility: SS.VERTEX, buffer: {} },
  { binding: 5, visibility: SS.VERTEX, buffer: { type: 'read-only-storage' } },
  { binding: 6, visibility: SS.VERTEX, buffer: { type: 'read-only-storage' } }] });
const plMain = device.createPipelineLayout({ bindGroupLayouts: [bglMain] }), plShadow = device.createPipelineLayout({ bindGroupLayouts: [bglShadow] });

const A = (shaderLocation, offset, format) => ({ shaderLocation, offset, format });
const vbCity = { arrayStride: 20, attributes: [A(0, 0, 'float32x3'), A(1, 12, 'snorm8x4'), A(2, 16, 'unorm8x4')] };
const vbFig = { arrayStride: 20, attributes: [A(0, 0, 'float32x3'), A(1, 12, 'snorm8x4'), A(2, 16, 'uint8x4')] };
const vbPos = { arrayStride: 20, attributes: [A(0, 0, 'float32x3')] };
const vbFigSh = { arrayStride: 20, attributes: [A(0, 0, 'float32x3'), A(2, 16, 'uint8x4')] };
const vbInst = { arrayStride: 16, stepMode: 'instance', attributes: [A(0, 0, 'float32x4')] };

const mTer = mod(W_TERRAIN), mCity = mod(W_CITY), mWalk = mod(W_WALK), mSky = mod(W_SKY), mSh = mod(W_SHADOW);
const mAg = mod(W_AGENTS), mMist = mod(W_MIST), mMistI = mod(W_MISTINT), mPost = mod(W_POST);
const main = (m, buffers, o = {}) => device.createRenderPipelineAsync({ layout: plMain,
  vertex: { module: m, entryPoint: o.vs || 'vs', buffers, constants: o.constants },
  fragment: { module: m, entryPoint: 'fs', targets: [{ format: HDR }, { format: VEL }] },
  primitive: { topology: 'triangle-list', cullMode: o.cull ?? 'back' },
  depthStencil: { format: DEPTH, depthWriteEnabled: !o.sky, depthCompare: o.sky ? 'greater-equal' : 'greater' } });
const shadow = (entry, buffers, constants) => device.createRenderPipelineAsync({ layout: plShadow,
  vertex: { module: mSh, entryPoint: entry, buffers, constants }, primitive: { topology: 'triangle-list', cullMode: 'none' },
  depthStencil: { format: DEPTH, depthWriteEnabled: true, depthCompare: 'less', depthBias: 2, depthBiasSlopeScale: 2 } });
const compute = (m, entryPoint) => device.createComputePipelineAsync({ layout: 'auto', compute: { module: m, entryPoint } });
const PIPES = ['terrain', 'city', 'walkers', 'walkers simple', 'walker points', 'sky', 'shadow city', 'shadow walkers', 'shadow walkers simple', 'agents', 'mist inject', 'mist integrate', 'post'];
const [pTer, pCity, pWalkF, pWalkS, pWalkP, pSky, pShCity, pShWalkF, pShWalkS, pAg, pInject, pInteg, pPost] = await Promise.all([
  main(mTer, [vbInst]), main(mCity, [vbCity]), main(mWalk, [vbFig], { constants: { LIST: 0 } }), main(mWalk, [vbFig], { constants: { LIST: N } }),
  main(mWalk, [], { vs: 'vsPt', constants: { LIST: 2 * N }, cull: 'none' }), main(mSky, [], { sky: 1, cull: 'none' }),
  shadow('vsCity', [vbPos]), shadow('vsWalk', [vbFigSh], { LIST: 0 }), shadow('vsWalk', [vbFigSh], { LIST: N }),
  compute(mAg, 'main'), compute(mMist, 'inject'), compute(mMistI, 'main'),
  device.createRenderPipelineAsync({ layout: 'auto', vertex: { module: mPost, entryPoint: 'vs' },
    fragment: { module: mPost, entryPoint: 'fs', targets: [{ format: HDR }, { format: FMT }] } })].map((p, k) => p.catch((e) => fail(`Pipeline "${PIPES[k]}": ${e.message}`))));

const bgMain = device.createBindGroup({ layout: bglMain, entries: [
  { binding: 0, resource: { buffer: ubo } }, { binding: 1, resource: sLin }, { binding: 2, resource: sCmp },
  { binding: 3, resource: tShadow.createView({ dimension: '2d-array' }) }, { binding: 4, resource: tFogB.createView() },
  { binding: 5, resource: { buffer: walkBuf } }, { binding: 6, resource: { buffer: visBuf } }] });
const bgShadow = casUB.map((cb) => device.createBindGroup({ layout: bglShadow, entries: [
  { binding: 0, resource: { buffer: ubo } }, { binding: 1, resource: { buffer: cb } },
  { binding: 5, resource: { buffer: walkBuf } }, { binding: 6, resource: { buffer: visBuf } }] }));
const bgAg = device.createBindGroup({ layout: pAg.getBindGroupLayout(0), entries: [
  { binding: 0, resource: { buffer: ubo } }, { binding: 1, resource: { buffer: walkBuf } }, { binding: 2, resource: { buffer: segBuf } },
  { binding: 3, resource: { buffer: visBuf } }, { binding: 4, resource: { buffer: argBuf } }] });
const bgInject = device.createBindGroup({ layout: pInject.getBindGroupLayout(0), entries: [
  { binding: 0, resource: { buffer: ubo } }, { binding: 1, resource: sCmp },
  { binding: 2, resource: tShadow.createView({ dimension: '2d-array' }) }, { binding: 3, resource: tFogA.createView() }] });
const bgInteg = device.createBindGroup({ layout: pInteg.getBindGroupLayout(0), entries: [
  { binding: 0, resource: { buffer: ubo } }, { binding: 1, resource: tFogA.createView() }, { binding: 2, resource: tFogB.createView() }] });

// ---------------------------------------------------------------- GPU timing: one begin/end pair per pass
// passes: 0 agents, 1-3 shadow cascades, 4 mist, 5 opaque, 6 upscale+post
const NP = 7, qSet = hasTS ? device.createQuerySet({ type: 'timestamp', count: NP * 2 }) : null;
const qResolve = hasTS ? device.createBuffer({ size: NP * 16, usage: BU.QUERY_RESOLVE | BU.COPY_SRC }) : null;
const slots = hasTS ? [0, 1, 2, 3].map(() => ({ b: device.createBuffer({ size: NP * 16, usage: BU.MAP_READ | BU.COPY_DST }), busy: false, run: 0 })) : [];
const tsw = (p) => (hasTS ? { querySet: qSet, beginningOfPassWriteIndex: p * 2, endOfPassWriteIndex: p * 2 + 1 } : undefined);
const GPU = new Float64Array(6); // last sample: total, agents, shadows, mist, opaque, post
let gpuSeq = 0;

// ---------------------------------------------------------------- render targets that follow the window size
let W = 0, H = 0, TW = 0, TH = 0, tCol, tVel, tDep, tHist = [], bgPost = [], viewCol, viewVel, viewDep, viewHist = [];
const passMain = { colorAttachments: [{ view: null, loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 0] }, { view: null, loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 0] }],
  depthStencilAttachment: { view: null, depthLoadOp: 'clear', depthStoreOp: 'store', depthClearValue: 0 }, timestampWrites: tsw(5) };
const passPost = { colorAttachments: [{ view: null, loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 1] }, { view: null, loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 1] }], timestampWrites: tsw(6) };
const passShadow = [0, 1, 2].map((c) => ({ colorAttachments: [], depthStencilAttachment: { view: shadowLayer[c], depthLoadOp: 'clear', depthStoreOp: 'store', depthClearValue: 1 }, timestampWrites: tsw(1 + c) }));
const passAg = { timestampWrites: tsw(0) }, passMist = { timestampWrites: tsw(4) };
function sizeTargets() {
  const dpr = devicePixelRatio || 1, cw = max(1, round(innerWidth * dpr)), ch = max(1, round(innerHeight * dpr));
  const k = min(1, sqrt(PIX_CAP / (cw * ch))), w = max(16, round(cw * k)), h = max(16, round(ch * k));
  if (w === W && h === H) return;
  W = canvas.width = w; H = canvas.height = h;
  TW = ceil(W * SCALE_MAX); TH = ceil(H * SCALE_MAX);
  for (const t of [tCol, tVel, tDep, ...tHist]) freeTex(t);
  const RT = TU.RENDER_ATTACHMENT | TU.TEXTURE_BINDING;
  tCol = mkTex(TW, TH, HDR, RT); tVel = mkTex(TW, TH, VEL, RT); tDep = mkTex(TW, TH, DEPTH, RT);
  tHist = [mkTex(W, H, HDR, RT), mkTex(W, H, HDR, RT)];
  viewCol = tCol.createView(); viewVel = tVel.createView(); viewDep = tDep.createView(); viewHist = tHist.map((t) => t.createView());
  passMain.colorAttachments[0].view = viewCol; passMain.colorAttachments[1].view = viewVel; passMain.depthStencilAttachment.view = viewDep;
  bgPost = [0, 1].map((k) => device.createBindGroup({ layout: pPost.getBindGroupLayout(0), entries: [
    { binding: 0, resource: { buffer: pubo } }, { binding: 1, resource: viewCol }, { binding: 2, resource: viewVel },
    { binding: 3, resource: viewDep }, { binding: 4, resource: viewHist[k] }, { binding: 5, resource: sLin }] }));
  resetHist = true;
}

// ---------------------------------------------------------------- camera and matrices
// the camera: position, yaw (0 = north, -z), pitch; matrices are camera-relative
const cam = { x: 0, y: 0, z: 0, yaw: 0, pitch: 0 }, prevCam = new Float64Array(3);
const VPnj = new Float32Array(16), VPprev = new Float32Array(16), Pm = new Float32Array(16), Vm = new Float32Array(16), Tm = new Float32Array(16);
const BAS = new Float64Array(9); // right, up, forward
// ?scale=0.45..0.65 holds the internal resolution (screenshots); otherwise the governor moves it while walking
const FIXED = +qs.get('scale') || 0;
let scale = FIXED || SCALE_MAX, VW = 0, VH = 0, frameNo = 0, resetHist = true;
const mul = (o, a, b) => { for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } };
const lookAt = (px, py, pz, tx, ty, tz) => {
  const dx = tx - px, dy = ty - py, dz = tz - pz;
  cam.x = px; cam.y = py; cam.z = pz; cam.yaw = atan2(dx, -dz); cam.pitch = asin(dy / hypot(dx, dy, dz));
};
const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = floor(i / b); } return r; };
function matrices() {
  const cy = cos(cam.yaw), sy = sin(cam.yaw), cp = cos(cam.pitch), sp = sin(cam.pitch);
  // basis: right (0-2), up = right x forward (3-5), forward (6-8)
  BAS[0] = cy; BAS[1] = 0; BAS[2] = sy; BAS[6] = sy * cp; BAS[7] = sp; BAS[8] = -cy * cp;
  BAS[3] = BAS[1] * BAS[8] - BAS[2] * BAS[7]; BAS[4] = BAS[2] * BAS[6] - BAS[0] * BAS[8]; BAS[5] = BAS[0] * BAS[7] - BAS[1] * BAS[6];
  Vm.fill(0); Vm[15] = 1;
  for (let k = 0; k < 3; k++) { Vm[k * 4] = BAS[k]; Vm[k * 4 + 1] = BAS[3 + k]; Vm[k * 4 + 2] = -BAS[6 + k]; }
  const asp = VW / VH, tx = TANY * asp;
  // reverse-Z, infinite far plane
  Pm.fill(0); Pm[0] = 1 / tx; Pm[5] = 1 / TANY; Pm[11] = -1; Pm[14] = NEAR;
  mul(VPnj, Pm, Vm);
  const jx = halton((frameNo % 8) + 1, 2) - 0.5, jy = halton((frameNo % 8) + 1, 3) - 0.5;
  Pm[8] = -2 * jx / VW; Pm[9] = 2 * jy / VH;
  mul(Tm, Pm, Vm);
  UB.set(Tm, 0); UB.set(VPnj, 16); UB.set(VPprev, 32);
  UB[96] = cam.x; UB[97] = cam.y; UB[98] = cam.z; UB[99] = time;
  UB[100] = prevCam[0]; UB[101] = prevCam[1]; UB[102] = prevCam[2]; UB[103] = dt;
  for (let k = 0; k < 3; k++) { UB[104 + k] = BAS[k] * tx; UB[108 + k] = BAS[3 + k] * TANY; UB[112 + k] = BAS[6 + k]; }
  UB[116] = SUN[0]; UB[117] = SUN[1]; UB[118] = SUN[2];
  UB[120] = 2.8; UB[121] = 2.35; UB[122] = 1.8; UB[124] = 0.40; UB[125] = 0.48; UB[126] = 0.60;
  UB[128] = VW; UB[129] = VH; UB[130] = 1 / VW; UB[131] = 1 / VH;
  UB[132] = FOG_NEAR; UB[133] = FOG_FAR; UB[134] = 1 / log(FOG_FAR / FOG_NEAR); UB[135] = FZ;
  UB[136] = SPLITS[0]; UB[137] = SPLITS[1]; UB[138] = SPLITS[2];
  // frustum side planes from the unjittered matrix: left, right, bottom, top
  for (let p = 0; p < 4; p++) {
    const row = p >> 1, s = p & 1 ? -1 : 1; let l = 0;
    for (let k = 0; k < 4; k++) UB[140 + p * 4 + k] = VPnj[k * 4 + 3] + s * VPnj[k * 4 + row];
    l = hypot(UB[140 + p * 4], UB[141 + p * 4], UB[142 + p * 4]);
    for (let k = 0; k < 4; k++) UB[140 + p * 4 + k] /= l;
  }
  UB[156] = N;
  cascades(tx);
  PB[0] = VW; PB[1] = VH; PB[4] = TW; PB[5] = TH; PB[6] = 1 / TW; PB[7] = 1 / TH;
  PB[8] = W; PB[9] = H; PB[10] = 1 / W; PB[11] = 1 / H; PB[12] = jx; PB[13] = jy; PB[14] = resetHist ? 1 : 0; PB[15] = frameNo;
}
// Shadow cascades: a sphere around each slice of the view frustum, light-space centre snapped to whole texels so
// the shadows do not crawl as the camera moves. Light depth covers the sphere plus 300 m towards the sun.
const LX = (() => { const l = hypot(SUN[2], SUN[0]); return [SUN[2] / l, 0, -SUN[0] / l]; })();
const LY = [SUN[1] * LX[2] - SUN[2] * LX[1], SUN[2] * LX[0] - SUN[0] * LX[2], SUN[0] * LX[1] - SUN[1] * LX[0]];
function cascades(tx) {
  let n = NEAR;
  for (let c = 0; c < 3; c++) {
    const fz = SPLITS[c], mid = (n + fz) / 2;
    const r = ceil(hypot(fz - mid, fz * TANY, fz * tx) + 1);
    const wx = cam.x + BAS[6] * mid, wy = cam.y + BAS[7] * mid, wz = cam.z + BAS[8] * mid;
    const tex = 2 * r / SHADOW;
    const px = floor((wx * LX[0] + wy * LX[1] + wz * LX[2]) / tex) * tex, py = floor((wx * LY[0] + wy * LY[1] + wz * LY[2]) / tex) * tex;
    const pz = wx * SUN[0] + wy * SUN[1] + wz * SUN[2], D = r + 300;
    const o = 48 + c * 16;
    UB[o] = LX[0] / r; UB[o + 4] = LX[1] / r; UB[o + 8] = LX[2] / r; UB[o + 12] = (cam.x * LX[0] + cam.y * LX[1] + cam.z * LX[2] - px) / r;
    UB[o + 1] = LY[0] / r; UB[o + 5] = LY[1] / r; UB[o + 9] = LY[2] / r; UB[o + 13] = (cam.x * LY[0] + cam.y * LY[1] + cam.z * LY[2] - py) / r;
    UB[o + 2] = -SUN[0] / (2 * D); UB[o + 6] = -SUN[1] / (2 * D); UB[o + 10] = -SUN[2] / (2 * D);
    UB[o + 14] = (pz + D - (cam.x * SUN[0] + cam.y * SUN[1] + cam.z * SUN[2])) / (2 * D);
    UB[o + 3] = 0; UB[o + 7] = 0; UB[o + 11] = 0; UB[o + 15] = 1;
    n = fz;
  }
}

// ---------------------------------------------------------------- terrain LOD selection (CDLOD quadtree, CPU)
// Leaf patches 8 m (0.25 m cells) up to a 32 km root; level L is drawn out to RANGE[L] = 3 x its patch size,
// odd vertices morph onto the next level in the last quarter of that range.
const LEVELS = 13, LEAF = 8, RANGE = new Float64Array(LEVELS);
for (let l = 0; l < LEVELS; l++) RANGE[l] = 3 * LEAF * 2 ** l;
let nF = 0, nQ = 0;
const nearSphere = (x, z, s, R) => {
  const dx = max(x - cam.x, 0, cam.x - x - s), dz = max(z - cam.z, 0, cam.z - z - s);
  return dx * dx + cam.y * cam.y + dz * dz <= R * R;
};
const inView = (x, z, s) => {
  for (let p = 0; p < 4; p++) {
    const o = 140 + p * 4, a = UB[o], b = UB[o + 1], c = UB[o + 2];
    const px = (a > 0 ? x + s : x) - cam.x, py = (b > 0 ? 6 : -1.5) - cam.y, pz = (c > 0 ? z + s : z) - cam.z;
    if (a * px + b * py + c * pz + UB[o + 3] < 0) return false;
  }
  return true;
};
const addF = (x, z, s, R) => { if (nF < MAXN) { const o = nF++ * 4; instF[o] = x; instF[o + 1] = z; instF[o + 2] = s / 32; instF[o + 3] = R; } };
const addQ = (x, z, c, R) => { if (nQ < MAXN) { const o = nQ++ * 4; instQ[o] = x; instQ[o + 1] = z; instQ[o + 2] = c; instQ[o + 3] = R; } };
function sel(x, z, s, L) {
  if (!nearSphere(x, z, s, RANGE[L])) return false;
  if (!inView(x, z, s)) return true;
  if (L === 0 || !nearSphere(x, z, s, RANGE[L - 1])) { addF(x, z, s, RANGE[L]); return true; }
  const h = s / 2;
  for (let q = 0; q < 4; q++) {
    const qx = x + (q & 1) * h, qz = z + (q >> 1) * h;
    if (!sel(qx, qz, h, L - 1) && inView(qx, qz, h)) addQ(qx, qz, s / 32, RANGE[L]);
  }
  return true;
}
function selectTerrain() {
  nF = nQ = 0;
  const s = LEAF * 2 ** (LEVELS - 1);
  if (!sel(-s / 2, -s / 2, s, LEVELS - 1)) addF(-s / 2, -s / 2, s, RANGE[LEVELS - 1]);
  if (nF) Q.writeBuffer(instFB, 0, instF, 0, nF * 4);
  if (nQ) Q.writeBuffer(instQB, 0, instQ, 0, nQ * 4);
}

// ---------------------------------------------------------------- one frame on the GPU
let ping = 0;
function render() {
  VW = max(8, min(TW, round(W * scale))); VH = max(8, min(TH, round(H * scale)));
  matrices();
  Q.writeBuffer(ubo, 0, UB); Q.writeBuffer(pubo, 0, PB); Q.writeBuffer(argBuf, 0, ARGS0);
  selectTerrain();
  const e = device.createCommandEncoder();
  // agents: move, cull, sort into the three LOD lists
  let c = e.beginComputePass(passAg);
  if (!SKIP.has('agents')) { c.setPipeline(pAg); c.setBindGroup(0, bgAg); c.dispatchWorkgroups(ceil(N / 64)); }
  c.end();
  // shadow cascades: city block and near walkers
  for (let k = 0; k < 3; k++) {
    const p = e.beginRenderPass(passShadow[k]);
    if (SKIP.has('shadows')) { p.end(); continue; }
    p.setPipeline(pShCity); p.setBindGroup(0, bgShadow[k]); p.setVertexBuffer(0, cityVB); p.setIndexBuffer(cityIB, 'uint32'); p.drawIndexed(city.ib.length);
    if (k < 2) {
      p.setVertexBuffer(0, figVB); p.setIndexBuffer(figIB, 'uint32');
      p.setPipeline(pShWalkF); p.drawIndexedIndirect(argBuf, 0);
      p.setPipeline(pShWalkS); p.drawIndexedIndirect(argBuf, 20);
    }
    p.end();
  }
  // mist: light every froxel, then integrate front to back
  c = e.beginComputePass(passMist);
  if (!SKIP.has('mist')) {
    c.setPipeline(pInject); c.setBindGroup(0, bgInject); c.dispatchWorkgroups(FX / 8, ceil(FY / 8), FZ);
    c.setPipeline(pInteg); c.setBindGroup(0, bgInteg); c.dispatchWorkgroups(FX / 8, ceil(FY / 8), 1);
  }
  c.end();
  // opaque forward pass at the internal resolution
  const p = e.beginRenderPass(passMain);
  p.setViewport(0, 0, VW, VH, 0, 1); p.setScissorRect(0, 0, VW, VH);
  p.setBindGroup(0, bgMain);
  if (!SKIP.has('city')) { p.setPipeline(pCity); p.setVertexBuffer(0, cityVB); p.setIndexBuffer(cityIB, 'uint32'); p.drawIndexed(city.ib.length); }
  if (!SKIP.has('walkers')) {
    p.setVertexBuffer(0, figVB); p.setIndexBuffer(figIB, 'uint32');
    p.setPipeline(pWalkF); p.drawIndexedIndirect(argBuf, 0);
    p.setPipeline(pWalkS); p.drawIndexedIndirect(argBuf, 20);
    p.setPipeline(pWalkP); p.drawIndirect(argBuf, 40);
  }
  if (!SKIP.has('terrain')) {
    p.setPipeline(pTer); p.setIndexBuffer(patchIB, 'uint16');
    if (nF) { p.setVertexBuffer(0, instFB); p.drawIndexed(6144, nF); }
    if (nQ) { p.setVertexBuffer(0, instQB); p.drawIndexed(1536, nQ, 6144); }
  }
  if (!SKIP.has('sky')) { p.setPipeline(pSky); p.draw(3); }
  p.end();
  // temporal upscale to the screen, tonemap and grain, writing the new history at the same time
  passPost.colorAttachments[0].view = viewHist[ping ^ 1];
  passPost.colorAttachments[1].view = ctx.getCurrentTexture().createView();
  const q = e.beginRenderPass(passPost);
  if (!SKIP.has('post')) { q.setPipeline(pPost); q.setBindGroup(0, bgPost[ping]); q.draw(3); }
  q.end();
  ping ^= 1;
  let slot = null;
  for (let k = 0; k < slots.length; k++) if (!slots[k].busy) { slot = slots[k]; break; }
  if (slot) { e.resolveQuerySet(qSet, 0, NP * 2, qResolve, 0); e.copyBufferToBuffer(qResolve, 0, slot.b, 0, NP * 16); }
  Q.submit([e.finish()]);
  if (slot) { slot.busy = true; slot.run = logging ? runId : 0; slot.b.mapAsync(GPUMapMode.READ).then(() => readTimes(slot), () => (slot.busy = false)); }
  VPprev.set(VPnj); prevCam[0] = cam.x; prevCam[1] = cam.y; prevCam[2] = cam.z;
  resetHist = false; frameNo++;
}
function readTimes(s) {
  const a = new Uint32Array(s.b.getMappedRange()), t = (i) => a[i * 2 + 1] * 4294967296 + a[i * 2];
  const total = t(13) - t(0);
  if (total > 0 && total < 1e9) {
    GPU[0] = total / 1e6; GPU[1] = max(t(1) - t(0), 0) / 1e6; GPU[2] = max(t(7) - t(2), 0) / 1e6;
    GPU[3] = max(t(9) - t(8), 0) / 1e6; GPU[4] = max(t(11) - t(10), 0) / 1e6; GPU[5] = max(t(13) - t(12), 0) / 1e6;
  }
  s.b.unmap(); s.busy = false;
  if (!(total > 0 && total < 1e9)) return;
  gpuSeq++;
  if (s.run && s.run === runId) logGpuSample();
}

// ---------------------------------------------------------------- frame loop, controls, governor
let time = 0, dt = 0, last = 0, mode = 'menu', showHud = false;
const keys = new Set();
let mdx = 0, mdy = 0;
// dynamic resolution while walking: keep the GPU near 11 ms by moving between 0.65 and 0.45 of the screen
let govT = 0, govF = 0, govFN = 0, govG = 0, govGN = 0, govSeq = 0;
function governor(dtr) {
  govT += dtr; govF += dtr; govFN++;
  if (gpuSeq !== govSeq) { govSeq = gpuSeq; govG += GPU[0]; govGN++; }
  if (govT < 1000) return;
  let k = 1;
  if (govGN) { const g = govG / govGN; if (g > 12) k = sqrt(11 / g); else if (g < 9) k = sqrt(10.5 / g); }
  else if (govF / govFN > 17.5) k = 0.93;
  scale = min(SCALE_MAX, max(SCALE_MIN, scale * k));
  govT = govF = govFN = govG = govGN = 0;
}

let hudT = 0, hudN = 0, hudMax = 0;
function frame(now) {
  requestAnimationFrame(frame);
  const t0 = performance.now();
  const dtr = last ? now - last : 16.7; last = now;
  dt = min(dtr / 1000, 0.1); time += dt;
  sizeTargets();
  if (mode === 'bench') benchStep(dtr);
  else {
    if (mode === 'walk') {
      cam.yaw += mdx * 0.0022; cam.pitch = min(1.5, max(-1.5, cam.pitch - mdy * 0.0022)); mdx = mdy = 0;
      const sp = (keys.has('ShiftLeft') || keys.has('ShiftRight') ? 40 : 6) * dt;
      const fw = (keys.has('KeyW') ? 1 : 0) - (keys.has('KeyS') ? 1 : 0), rt = (keys.has('KeyD') ? 1 : 0) - (keys.has('KeyA') ? 1 : 0), up = (keys.has('KeyE') ? 1 : 0) - (keys.has('KeyQ') ? 1 : 0);
      const cy = cos(cam.yaw), sy = sin(cam.yaw), cp = cos(cam.pitch), spi = sin(cam.pitch);
      cam.x += (sy * cp * fw + cy * rt) * sp; cam.y += (spi * fw + up) * sp; cam.z += (-cy * cp * fw + sy * rt) * sp;
      cam.y = max(cam.y, 1.2);
    }
    if (!FIXED) governor(dtr);
  }
  render();
  const cpu = performance.now() - t0;
  if (mode === 'bench' && logging) logFrame(dtr, cpu);
  if (showHud) {
    hudN++; hudT += dtr; hudMax = max(hudMax, dtr);
    if (hudT > 500) {
      hud.textContent = `${(hudN * 1000 / hudT).toFixed(0)} fps  worst ${hudMax.toFixed(1)} ms  GPU ${hasTS ? GPU[0].toFixed(2) + ' ms' : 'n/a'}  JS ${cpu.toFixed(2)} ms\n`
        + (hasTS ? `agents ${GPU[1].toFixed(2)}  shadows ${GPU[2].toFixed(2)}  mist ${GPU[3].toFixed(2)}  opaque ${GPU[4].toFixed(2)}  post ${GPU[5].toFixed(2)}\n` : '')
        + `${W}x${H} -> internal ${VW}x${VH} (${(scale * 100).toFixed(0)}%)  terrain patches ${nF}+${nQ}  pos ${cam.x.toFixed(0)} ${cam.y.toFixed(1)} ${cam.z.toFixed(0)}`;
      hudT = hudN = hudMax = 0;
    }
  }
}

addEventListener('keydown', (e) => {
  keys.add(e.code);
  if (e.repeat) return;
  if (e.code === 'KeyH') { showHud = !showHud; hud.textContent = ''; }
  if (mode === 'bench') return;
  if (/^Digit[1-6]$/.test(e.code)) { view(e.code.charCodeAt(5) - 48); }
  if (e.code === 'KeyB' && mode === 'walk') startBench();
});
addEventListener('keyup', (e) => keys.delete(e.code));
addEventListener('blur', () => keys.clear());
addEventListener('mousemove', (e) => { if (document.pointerLockElement === canvas) { mdx += e.movementX; mdy += e.movementY; } });
canvas.addEventListener('click', () => { if (mode === 'walk') canvas.requestPointerLock?.(); });
document.addEventListener('pointerlockchange', () => { if (!document.pointerLockElement && mode === 'walk') ui('menu'); });

// ---------------------------------------------------------------- benchmark
// Two passes of the same 40 s route: at the High start resolution (0.65 of the screen) and at the floor (0.45).
// Resolution is held fixed in each; the first 2 s of each pass warm up and are not measured.
const LOGN = 1 << 15, logFr = new Float32Array(LOGN), logCpu = new Float32Array(LOGN), logG = Array.from({ length: 6 }, () => new Float32Array(LOGN));
let nFr = 0, nG = 0, logging = false, runId = 0, routeT = 0, bench = null;
const ROUTE_SPEED = +qs.get('routeSpeed') || 1, RP = new Float64Array(6);
const BENCH_SCALES = (qs.get('scales') || '0.65,0.45').split(',').map(Number);
function logFrame(dtr, cpu) { if (nFr < LOGN) { logFr[nFr] = dtr; logCpu[nFr++] = cpu; } }
function logGpuSample() { if (nG < LOGN) { for (let k = 0; k < 6; k++) logG[k][nG] = GPU[k]; nG++; } }
const stat = (a, n) => {
  if (!n) return null;
  const s = a.slice(0, n).sort(); let sum = 0; for (let i = 0; i < n; i++) sum += s[i];
  return { avg: sum / n, p99: s[min(n - 1, floor(n * 0.99))], max: s[n - 1], n };
};
function startBench() {
  document.exitPointerLock?.();
  const fs = document.documentElement.requestFullscreen || document.documentElement.webkitRequestFullscreen;
  if (!qs.has('nofs')) try { fs?.call(document.documentElement)?.catch?.(() => 0); } catch {}
  bench = { i: 0, phase: 'settle', t: 0, runs: [], key: -2 };
  ui('bench');
}
function benchStep(dtr) {
  const b = bench;
  b.t += dtr;
  if (b.phase === 'settle') { routeAt(0, RP); camRoute(); if (b.t > 1500) { b.phase = 'warm'; b.t = 0; scale = BENCH_SCALES[b.i]; resetHist = true; time = 0; } }
  else if (b.phase === 'warm') { routeT = 0; routeAt(0, RP); camRoute(); if (b.t > 2000) { b.phase = 'run'; nFr = nG = 0; runId++; logging = true; } }
  else if (b.phase === 'run') {
    routeT += min(dtr / 1000, 0.1) * ROUTE_SPEED;
    routeAt(min(routeT, ROUTE_T), RP); camRoute();
    if (routeT >= ROUTE_T) { b.phase = 'drain'; b.t = 0; logging = false; }
  } else if (b.phase === 'drain') {
    // late GPU samples of the run still arrive for a few frames
    if (b.t > 300) {
      b.runs.push({ scale: BENCH_SCALES[b.i], vw: VW, vh: VH, fr: stat(logFr, nFr), cpu: stat(logCpu, nFr), g: logG.map((a) => stat(a, nG)),
        hitch: Array.prototype.filter.call(logFr.subarray(0, nFr), (x) => x > 34).length });
      runId++;
      if (++b.i < BENCH_SCALES.length) { b.phase = 'warm'; b.t = 0; scale = BENCH_SCALES[b.i]; resetHist = true; }
      else { b.phase = 'done'; finishBench(); }
    }
  }
  // the progress line changes once a second, so the page is only touched then
  const key = b.phase === 'run' ? b.i * 100 + floor(routeT) : -1;
  if (b.phase !== 'done' && key !== b.key) b.key = key, $('bp').textContent = b.phase === 'run' ? `Measuring ${b.i + 1} of ${BENCH_SCALES.length} (internal resolution ${round(BENCH_SCALES[b.i] * 100)}%) · ${min(routeT, ROUTE_T).toFixed(0)} / ${ROUTE_T} s` : 'Getting ready… keep hands off mouse and keyboard';
}
const camRoute = () => lookAt(RP[0], RP[1], RP[2], RP[3], RP[4], RP[5]);
const view = (n) => { lookAt(...VIEWS[n - 1][0], ...VIEWS[n - 1][1]); resetHist = true; };

// ADR 0004 frame targets on the M1 floor: GPU <= 13.0 ms average, p99 <= 16.7 ms, no frame over 33 ms (counted as
// over 34 ms, i.e. more than two refreshes at 60 Hz), main-thread JS <= 6 ms. Built here: terrain, settlements,
// agents, shadows, mist/sky, post = 8.3 ms of budget + 1.0 headroom. Not built: ground cover 2.0, water reflections
// 1.0, streaming 0.7 = 3.7 ms, so the built systems must average <= 9.3 ms to leave room for them.
const BUILT = 9.3;
function judge(r) {
  if (!r.g[0]) return { ok: r.fr.avg <= 17.2 && r.hitch === 0 && r.cpu.avg <= 6, room: null };
  return { ok: r.g[0].avg <= 13 && r.g[0].p99 <= 16.7 && r.hitch === 0 && r.cpu.avg <= 6, room: r.g[0].avg <= BUILT };
}
function finishBench() {
  const f = (x) => x.toFixed(1), f2 = (x) => x.toFixed(2);
  const runs = bench.runs.map((r) => ({ ...r, j: judge(r) }));
  const hi = runs[0], lo = runs[1];
  let verdict;
  if (!hasTS) verdict = 'NO GPU TIMER (use Chrome)';
  else if (hi.j.ok) verdict = hi.j.room ? 'PASS' : 'PASS but no room for unbuilt systems';
  else if (lo && lo.j.ok) verdict = lo.j.room ? 'PASS only at floor resolution 0.45' : 'PASS only at floor 0.45, no room for unbuilt systems';
  else verdict = 'FAIL';
  const ua = navigator.userAgent;
  const browser = /Chrome\//.test(ua) ? 'Chrome ' + ua.match(/Chrome\/(\d+)/)[1] : /Safari\//.test(ua) ? 'Safari ' + ((ua.match(/Version\/([\d.]+)/) || [])[1] || '?') : ua.slice(0, 60);
  const info = adapter.info || {};
  const gpuName = [info.vendor, info.architecture, info.description].filter(Boolean).join(' ') || 'unknown GPU';
  const run = (r) => `int ${f2(r.scale)} ${r.vw}x${r.vh}: ` + (r.g[0] ? `GPU avg ${f(r.g[0].avg)} p99 ${f(r.g[0].p99)} max ${f(r.g[0].max)} ms (agents ${f2(r.g[1].avg)} shadows ${f2(r.g[2].avg)} mist ${f2(r.g[3].avg)} opaque ${f2(r.g[4].avg)} post ${f2(r.g[5].avg)}); ` : 'GPU n/a; ')
    + `frame avg ${f(r.fr.avg)} p99 ${f(r.fr.p99)} max ${f(r.fr.max)} ms, over 34 ms ${r.hitch}; JS avg ${f(r.cpu.avg)} max ${f(r.cpu.max)} ms; ${r.j.ok ? 'ok' : 'miss'}`;
  const line = `WORLD-26 M1 test v1 | ${verdict} | screen ${W}x${H} (dpr ${devicePixelRatio}) | High | ${runs.map(run).join(' | ')} | GPU mem ${round(gpuBytes / 1048576)} MB | load ${f(loadMs / 1000)} s | ${browser} | ${gpuName} | ${navigator.platform}`;
  $('rv').textContent = verdict;
  $('rv').className = /^PASS$/.test(verdict) ? 'ok' : /^PASS/.test(verdict) ? 'meh' : 'bad';
  $('rt').value = line;
  console.log(line);
  window.__m1.result = line;
  scale = FIXED || SCALE_MAX;
  document.exitFullscreen?.().catch?.(() => 0);
  ui('result');
}

// ---------------------------------------------------------------- menu
function ui(m) {
  mode = m;
  body.className = m === 'walk' ? 'g' : m === 'bench' ? 'g b' : m;
  if (m !== 'walk') document.exitPointerLock?.();
}
$('go').onclick = startBench;
$('again').onclick = startBench;
const walkIn = () => { ui('walk'); canvas.requestPointerLock?.(); };
$('walk').onclick = walkIn; $('walk2').onclick = walkIn;
$('copy').onclick = async () => {
  const t = $('rt'); t.select();
  try { await navigator.clipboard.writeText(t.value); } catch { document.execCommand('copy'); }
  $('copy').textContent = 'Copied';
  setTimeout(() => ($('copy').textContent = 'Copy result'), 1500);
};
addEventListener('keydown', (e) => { if (e.code === 'Escape' && mode === 'walk') ui('menu'); });

// headless hooks: ?view=1..6 starts walking at that viewpoint; window.__m1 drives the camera
window.__m1 = {
  result: '', frames: () => frameNo,
  view,
  route: (t) => { routeAt(t, RP); camRoute(); },
  hud: (on) => { showHud = on; if (!on) hud.textContent = ''; },
};

// draw the first frames and wait for the GPU before the menu appears
await say('Warming up…');
sizeTargets(); view(1);
for (let k = 0; k < 3; k++) render();
await Q.onSubmittedWorkDone();
const loadMs = performance.now();
$('st').textContent = `${city.houses} houses, ${(city.tris / 1000).toFixed(0)}k city triangles, ${N} walkers · loaded in ${(loadMs / 1000).toFixed(1)} s` + (hasTS ? '' : ' · no GPU timer in this browser: use Chrome');
if (qs.has('view')) { __m1.view(+qs.get('view') || 1); ui('walk'); body.className = 'g'; }
else if (qs.has('bench')) startBench();
else ui('menu');
requestAnimationFrame(frame);
