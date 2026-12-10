// ============================================================================
// Renderer (WORLD-29): forward shading at a reduced internal resolution, temporal upscaling to the output
// (ADR 0004 + amendment A). Pass order per frame:
//   stream (clipmap strips, tree tiles) -> scatter (ground cover, tree cull, probes) -> 3 shadow cascades ->
//   mist froxels -> opaque -> water -> post pre-pass (compute) -> resolve (the only full-output pass)
// Positions on the GPU are relative to the render origin R (multiple of 1024 m, ADR 0002) and the matrices are
// camera-relative, so f32 is exact enough everywhere. Systems plug in through { compute, scatter, shadow, opaque }.
// ============================================================================
import { BU, TU, SS } from '../core/gpu.js';
import { U_, W_FRAME, SKIP_BITS } from './common.js';
import { W_POSTPRE, W_POST } from './post.js';
import { W_MIST, W_MISTINT } from '../atmosphere/mist.js';
import { terrainShaders } from '../terrain/terrain.js';
import { waterShader } from '../water/water.js';
import { createClipmap, createPatches } from '../terrain/clipmap.js';
import { QL, Governor } from '../quality/quality.js';

const HDR = 'rgba16float', VEL = 'rg16float', DEPTH = 'depth32float', NEAR = 0.1, PIX_CAP = 2560 * 1600;
const PASSES = ['stream', 'scatter', 'shadow 1', 'shadow 2', 'shadow 3', 'mist', 'opaque', 'water', 'post pre', 'post'];
export const NPASS = PASSES.length;

const W_SKYPASS = W_FRAME + /*wgsl*/`
struct SO { @builtin(position) pos: vec4f, @location(0) ndc: vec2f }
@vertex fn vs(@builtin(vertex_index) vi: u32) -> SO {
  let p = vec2f(f32(vi & 1u) * 4.0 - 1.0, f32(vi >> 1u) * 4.0 - 1.0);
  var o: SO; o.pos = vec4f(p, 0.0, 1.0); o.ndc = p; return o;
}
@fragment fn fs(i: SO) -> FOut {
  let dir = normalize(u.fwd.xyz + i.ndc.x * u.right.xyz + i.ndc.y * u.up.xyz);
  var c = skyCol(dir);
  let mu = dot(dir, u.sun.xyz);
  let disc = sstep((mu - 0.99996) * 30000.0) * (1.0 - 0.97 * u.zen.w * select(0.4, 1.0, u.cloud.w > 0.5));
  c += u.sunCol.rgb * disc * 40.0 * sstep(dir.y * 40.0 + 0.5);
  // the far haze lies over the horizon so the world has no visible edge
  let hz = exp(-max(dir.y, 0.0) * 9.0);
  c = mix(c, hazeColor(dir), hz * (1.0 - 0.6 * sstep(u.haze.x / 40000.0)));
  if (u.haze.z > 0.0) { let f = textureSampleLevel(tFog, sLin, vec3f(i.pos.xy * u.vpSize.zw, 1.0), 0.0); c = c * f.a + f.rgb; }
  var o: FOut;
  o.c = vec4f(c, 1.0);
  o.v = vel(u.vpNJ * vec4f(dir, 0.0), u.vpPrev * vec4f(dir, 0.0));
  return o;
}
`;

export function createRenderer(G, canvas, region, opt) {
  const { device } = G, Q = G.Q;
  const VF = SS.VERTEX | SS.FRAGMENT | SS.COMPUTE;
  // ------------------------------------------------ frame bind group layout (W_FRAME group 0)
  const frameBGL = device.createBindGroupLayout({ entries: [
    { binding: 0, visibility: VF, buffer: {} },
    { binding: 1, visibility: VF, sampler: {} },
    { binding: 2, visibility: VF, sampler: { type: 'comparison' } },
    { binding: 3, visibility: VF, texture: { sampleType: 'depth', viewDimension: '2d-array' } },
    { binding: 4, visibility: VF, texture: { viewDimension: '3d' } },
    { binding: 5, visibility: VF, texture: { sampleType: 'unfilterable-float', viewDimension: '2d-array' } },
    { binding: 6, visibility: VF, texture: { viewDimension: '2d-array' } },
    { binding: 7, visibility: VF, texture: { viewDimension: '2d-array' } },
    { binding: 8, visibility: VF, texture: { viewDimension: '2d-array' } },
    { binding: 9, visibility: VF, sampler: {} },
    { binding: 10, visibility: VF, buffer: { type: 'read-only-storage' } }] });
  const UB = new Float32Array(U_.size), UBi = new Int32Array(UB.buffer), UBu = new Uint32Array(UB.buffer);
  const ubo = G.mkBuf(U_.size * 4, BU.UNIFORM);
  const machBuf = G.mkBuf(33 * 16, BU.STORAGE), MB = new Float32Array(33 * 4);
  const sLin = device.createSampler({ magFilter: 'linear', minFilter: 'linear' });
  const sRep = device.createSampler({ magFilter: 'linear', minFilter: 'linear', addressModeU: 'repeat', addressModeV: 'repeat' });
  const sCmp = device.createSampler({ compare: 'less-equal', magFilter: 'linear', minFilter: 'linear' });
  const SHADOW = QL.shadow;
  const tShadow = G.mkTex(SHADOW, SHADOW, DEPTH, TU.RENDER_ATTACHMENT | TU.TEXTURE_BINDING, 3);
  const shadowLayer = [0, 1, 2].map((c) => tShadow.createView({ dimension: '2d', baseArrayLayer: c, arrayLayerCount: 1 }));
  const [FX, FY, FZ] = QL.froxels[0] ? QL.froxels : [8, 8, 2];
  const tFogA = G.mkTex(FX, FY, HDR, TU.STORAGE_BINDING | TU.TEXTURE_BINDING, FZ, '3d');
  const tFogB = G.mkTex(FX, FY, HDR, TU.STORAGE_BINDING | TU.TEXTURE_BINDING, FZ, '3d');
  const dumSh = G.mkTex(1, 1, DEPTH, TU.TEXTURE_BINDING | TU.RENDER_ATTACHMENT, 3), dumFog = G.mkTex(1, 1, HDR, TU.TEXTURE_BINDING, 1, '3d');
  const clip = createClipmap(G, region), patches = createPatches(G);
  const frameBG = (sh, fog) => device.createBindGroup({ layout: frameBGL, entries: [
    { binding: 0, resource: { buffer: ubo } }, { binding: 1, resource: sLin }, { binding: 2, resource: sCmp },
    { binding: 3, resource: sh.createView({ dimension: '2d-array' }) }, { binding: 4, resource: fog.createView() },
    ...clip.views.map((v, k) => ({ binding: 5 + k, resource: v })), { binding: 9, resource: sRep }, { binding: 10, resource: { buffer: machBuf } }] });
  const bgMain = frameBG(tShadow, tFogB), bgShadow = frameBG(dumSh, dumFog);
  const bglCas = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: SS.VERTEX, buffer: {} }] });
  const casBG = [0, 1, 2].map((c) => device.createBindGroup({ layout: bglCas, entries: [{ binding: 0, resource: { buffer: G.mkBuf(16, BU.UNIFORM, new Uint32Array([c, 0, 0, 0])) } }] }));
  const histFmt = G.has('rg11b10ufloat-renderable') ? 'rg11b10ufloat' : HDR;
  const fmt = {
    targets: [{ format: HDR }, { format: VEL }], cull: 'back',
    depth: { format: DEPTH, depthWriteEnabled: true, depthCompare: 'greater' },
    shadowDepth: { format: DEPTH, depthWriteEnabled: true, depthCompare: 'less', depthBias: 2, depthBiasSlopeScale: 2.5 },
  };
  // ------------------------------------------------ pipelines
  const tsh = terrainShaders(region);
  const mG = G.mod('terrain', tsh.ground), mGS = G.mod('terrain shadow', tsh.shadow);
  const lay = (...l) => device.createPipelineLayout({ bindGroupLayouts: l });
  G.render('terrain', { layout: lay(frameBGL), vertex: { module: mG, entryPoint: 'vs', buffers: [patches.vbInst] },
    fragment: { module: mG, entryPoint: 'fs', targets: fmt.targets }, primitive: { topology: 'triangle-list', cullMode: 'none' }, depthStencil: fmt.depth });
  G.render('terrain shadow', { layout: lay(frameBGL, bglCas), vertex: { module: mGS, entryPoint: 'vs', buffers: [patches.vbInst] },
    primitive: { topology: 'triangle-list', cullMode: 'none' }, depthStencil: fmt.shadowDepth });
  const mSky = G.mod('sky', W_SKYPASS);
  G.render('sky', { layout: lay(frameBGL), vertex: { module: mSky, entryPoint: 'vs' }, fragment: { module: mSky, entryPoint: 'fs', targets: fmt.targets },
    primitive: { topology: 'triangle-list' }, depthStencil: { format: DEPTH, depthWriteEnabled: false, depthCompare: 'greater-equal' } });
  const bglWat = device.createBindGroupLayout({ entries: [{ binding: 0, visibility: SS.FRAGMENT, texture: {} }, { binding: 1, visibility: SS.FRAGMENT, texture: { sampleType: 'depth' } }] });
  const mW = G.mod('water', waterShader(region));
  G.render('water', { layout: lay(frameBGL, bglWat), vertex: { module: mW, entryPoint: 'vs', buffers: [patches.vbInst] },
    fragment: { module: mW, entryPoint: 'fs', targets: [{ format: HDR }] }, primitive: { topology: 'triangle-list', cullMode: 'none' },
    depthStencil: { format: DEPTH, depthWriteEnabled: false, depthCompare: 'greater' } });
  const mInj = G.mod('mist inject', W_MIST), mInt = G.mod('mist integrate', W_MISTINT);
  G.compute('mist inject', mInj, 'inject'); G.compute('mist integrate', mInt, 'main');
  const mPre = G.mod('post pre', W_POSTPRE), mPost = G.mod('post', W_POST);
  G.compute('post pre', mPre, 'main');
  G.render('post', { layout: 'auto', vertex: { module: mPost, entryPoint: 'vs' }, fragment: { module: mPost, entryPoint: 'fs', targets: [{ format: histFmt }, { format: G.format }] } });
  const PB = new Float32Array(20), pubo = G.mkBuf(80, BU.UNIFORM);
  // systems (region decides which): each may have ready / stream / scatter / shadow / opaque
  const systems = opt.systems(frameBGL, fmt);
  // ------------------------------------------------ GPU timing
  const hasTS = G.has('timestamp-query');
  const qSet = hasTS ? device.createQuerySet({ type: 'timestamp', count: NPASS * 2 }) : null;
  const qRes = hasTS ? device.createBuffer({ size: NPASS * 16, usage: BU.QUERY_RESOLVE | BU.COPY_SRC }) : null;
  const tsSlots = hasTS ? [0, 1, 2, 3].map(() => ({ b: device.createBuffer({ size: NPASS * 16, usage: BU.MAP_READ | BU.COPY_DST }), busy: false, tag: 0 })) : [];
  const tsw = (k) => (hasTS ? { querySet: qSet, beginningOfPassWriteIndex: k * 2, endOfPassWriteIndex: k * 2 + 1 } : undefined);
  const GPU = new Float64Array(NPASS + 1); let gpuSeq = 0, gpuTag = 0;
  function readTimes(s) {
    const a = new BigUint64Array(s.b.getMappedRange());
    const t0 = a[0], t1 = a[NPASS * 2 - 1];
    const tot = Number(t1 - t0) / 1e6;
    if (tot > 0 && tot < 1000) {
      GPU[0] = tot; for (let k = 0; k < NPASS; k++) GPU[k + 1] = Math.max(0, Number(a[k * 2 + 1] - a[k * 2]) / 1e6);
      gpuSeq++; opt.onGpu?.(GPU, s.tag);
    }
    s.b.unmap(); s.busy = false;
  }
  // ------------------------------------------------ targets that follow the window
  let W = 0, H = 0, TW = 0, TH = 0, VW = 0, VH = 0, tCol, tVel, tDep, tWat, tPre, tLo, tHi, tHist = [], bgPre, bgPost = [], bgWat, ping = 0, resetHist = true;
  const passMain = { colorAttachments: [{ view: null, loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 0] }, { view: null, loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 0] }],
    depthStencilAttachment: { view: null, depthLoadOp: 'clear', depthStoreOp: 'store', depthClearValue: 0 }, timestampWrites: tsw(6) };
  const passWater = { colorAttachments: [{ view: null, loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 0] }],
    depthStencilAttachment: { view: null, depthReadOnly: true }, timestampWrites: tsw(7) };
  const passPost = { colorAttachments: [{ view: null, loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 1] }, { view: null, loadOp: 'clear', storeOp: 'store', clearValue: [0, 0, 0, 1] }], timestampWrites: tsw(9) };
  const passShadow = [0, 1, 2].map((c) => ({ colorAttachments: [], depthStencilAttachment: { view: shadowLayer[c], depthLoadOp: 'clear', depthStoreOp: 'store', depthClearValue: 1 }, timestampWrites: tsw(2 + c) }));
  const passStream = { timestampWrites: tsw(0) }, passScatter = { timestampWrites: tsw(1) }, passMist = { timestampWrites: tsw(5) }, passPre = { timestampWrites: tsw(8) };
  let PP, PPOST;
  const gov = new Governor();
  function sizeTargets() {
    const dpr = devicePixelRatio || 1, sw = Math.max(1, Math.round(innerWidth * dpr * gov.out)), sh = Math.max(1, Math.round(innerHeight * dpr * gov.out));
    const k = Math.min(1, Math.sqrt(PIX_CAP / (sw * sh))), w = Math.max(16, Math.round(sw * k)), h = Math.max(16, Math.round(sh * k));
    if (w === W && h === H) return;
    W = canvas.width = w; H = canvas.height = h;
    TW = Math.ceil(W * QL.scaleMax); TH = Math.ceil(H * QL.scaleMax);
    for (const t of [tCol, tVel, tDep, tWat, tPre, tLo, tHi, ...tHist]) G.freeTex(t);
    const RT = TU.RENDER_ATTACHMENT | TU.TEXTURE_BINDING, ST = TU.STORAGE_BINDING | TU.TEXTURE_BINDING;
    tCol = G.mkTex(TW, TH, HDR, RT); tVel = G.mkTex(TW, TH, VEL, RT); tDep = G.mkTex(TW, TH, DEPTH, RT); tWat = G.mkTex(TW, TH, HDR, RT);
    tPre = G.mkTex(TW, TH, HDR, ST); tLo = G.mkTex(TW, TH, HDR, ST); tHi = G.mkTex(TW, TH, HDR, ST);
    tHist = [G.mkTex(W, H, histFmt, RT), G.mkTex(W, H, histFmt, RT)];
    const v = (t) => t.createView();
    passMain.colorAttachments[0].view = v(tCol); passMain.colorAttachments[1].view = v(tVel); passMain.depthStencilAttachment.view = v(tDep);
    passWater.colorAttachments[0].view = v(tWat); passWater.depthStencilAttachment.view = v(tDep);
    bgWat = device.createBindGroup({ layout: bglWat, entries: [{ binding: 0, resource: v(tCol) }, { binding: 1, resource: v(tDep) }] });
    bgPre = device.createBindGroup({ layout: PP.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: pubo } }, { binding: 1, resource: v(tCol) }, { binding: 2, resource: v(tWat) },
      { binding: 3, resource: v(tVel) }, { binding: 4, resource: v(tDep) }, { binding: 5, resource: v(tPre) }, { binding: 6, resource: v(tLo) }, { binding: 7, resource: v(tHi) }] });
    bgPost = [0, 1].map((k) => device.createBindGroup({ layout: PPOST.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: pubo } }, { binding: 1, resource: v(tPre) },
      { binding: 2, resource: v(tLo) }, { binding: 3, resource: v(tHi) }, { binding: 4, resource: v(tHist[k]) }, { binding: 5, resource: sLin }] }));
    resetHist = true;
  }
  // ------------------------------------------------ camera, sun, matrices
  // world camera (f64): x, y, z metres, yaw (0 = north, -z; clockwise), pitch; fov is horizontal (spec: 75 deg)
  const cam = { x: 0, y: 2, z: 0, yaw: 0, pitch: 0, fovX: (75 * Math.PI) / 180 };
  const R = [0, 0], prev = new Float64Array(3);
  const VPnj = new Float32Array(16), VPprev = new Float32Array(16), Pm = new Float32Array(16), Vm = new Float32Array(16), Tm = new Float32Array(16);
  const BAS = new Float64Array(9);
  let frameNo = 0, time = 0, dt = 0.016, climate = null, skipBits = 0, scale = QL.scaleMax;
  const mul = (o, a, b) => { for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++) { let s = 0; for (let k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } };
  const halton = (i, b) => { let f = 1, r = 0; while (i > 0) { f /= b; r += f * (i % b); i = Math.floor(i / b); } return r; };
  const SUN = [0, 1, 0], LX = [1, 0, 0], LY = [0, 0, 1];
  function setSun() {
    const c = climate, az = (c.sunAz * Math.PI) / 180, el = (c.sunAlt * Math.PI) / 180;
    SUN[0] = Math.cos(el) * Math.sin(az); SUN[1] = Math.sin(el); SUN[2] = -Math.cos(el) * Math.cos(az);
    const l = Math.hypot(SUN[2], SUN[0]); LX[0] = SUN[2] / l; LX[1] = 0; LX[2] = -SUN[0] / l;
    LY[0] = SUN[1] * LX[2] - SUN[2] * LX[1]; LY[1] = SUN[2] * LX[0] - SUN[0] * LX[2]; LY[2] = SUN[0] * LX[1] - SUN[1] * LX[0];
  }
  function cascades(cx, cy, cz, tx, ty) {
    let n = NEAR; const SP = QL.splits;
    for (let c = 0; c < 3; c++) {
      const fz = SP[c], mid = (n + fz) / 2, r = Math.ceil(Math.hypot(fz - mid, fz * ty, fz * tx) + 1);
      const wx = cx + BAS[6] * mid, wy = cy + BAS[7] * mid, wz = cz + BAS[8] * mid, tex = (2 * r) / SHADOW;
      const px = Math.floor((wx * LX[0] + wy * LX[1] + wz * LX[2]) / tex) * tex, py = Math.floor((wx * LY[0] + wy * LY[1] + wz * LY[2]) / tex) * tex;
      const pz = wx * SUN[0] + wy * SUN[1] + wz * SUN[2], D = r + (c === 2 ? 600 : 250), o = U_.sh + c * 16;
      UB[o] = LX[0] / r; UB[o + 4] = LX[1] / r; UB[o + 8] = LX[2] / r; UB[o + 12] = (cx * LX[0] + cy * LX[1] + cz * LX[2] - px) / r;
      UB[o + 1] = LY[0] / r; UB[o + 5] = LY[1] / r; UB[o + 9] = LY[2] / r; UB[o + 13] = (cx * LY[0] + cy * LY[1] + cz * LY[2] - py) / r;
      UB[o + 2] = -SUN[0] / (2 * D); UB[o + 6] = -SUN[1] / (2 * D); UB[o + 10] = -SUN[2] / (2 * D);
      UB[o + 14] = (pz + D - (cx * SUN[0] + cy * SUN[1] + cz * SUN[2])) / (2 * D);
      UB[o + 3] = 0; UB[o + 7] = 0; UB[o + 11] = 0; UB[o + 15] = 1;
      n = fz;
    }
  }
  function uniforms() {
    // render origin: follow the camera in 1024 m steps; history is reset when it moves
    const rx = Math.round(cam.x / 1024) * 1024, rz = Math.round(cam.z / 1024) * 1024;
    if (rx !== R[0] || rz !== R[1]) { const dx = rx - R[0], dz = rz - R[1]; R[0] = rx; R[1] = rz; prev[0] -= dx; prev[2] -= dz; }
    const cx = cam.x - R[0], cy = cam.y, cz = cam.z - R[1];
    const cyw = Math.cos(cam.yaw), syw = Math.sin(cam.yaw), cp = Math.cos(cam.pitch), sp = Math.sin(cam.pitch);
    BAS[0] = cyw; BAS[1] = 0; BAS[2] = syw; BAS[6] = syw * cp; BAS[7] = sp; BAS[8] = -cyw * cp;
    BAS[3] = BAS[1] * BAS[8] - BAS[2] * BAS[7]; BAS[4] = BAS[2] * BAS[6] - BAS[0] * BAS[8]; BAS[5] = BAS[0] * BAS[7] - BAS[1] * BAS[6];
    Vm.fill(0); Vm[15] = 1;
    for (let k = 0; k < 3; k++) { Vm[k * 4] = BAS[k]; Vm[k * 4 + 1] = BAS[3 + k]; Vm[k * 4 + 2] = -BAS[6 + k]; }
    const tx = Math.tan(cam.fovX / 2), ty = tx * VH / VW;
    Pm.fill(0); Pm[0] = 1 / tx; Pm[5] = 1 / ty; Pm[11] = -1; Pm[14] = NEAR;
    mul(VPnj, Pm, Vm);
    const jx = halton((frameNo % 8) + 1, 2) - 0.5, jy = halton((frameNo % 8) + 1, 3) - 0.5;
    Pm[8] = (-2 * jx) / VW; Pm[9] = (2 * jy) / VH;
    mul(Tm, Pm, Vm);
    if (resetHist) VPprev.set(VPnj);
    UB.set(Tm, U_.vp); UB.set(VPnj, U_.vpNJ); UB.set(VPprev, U_.vpPrev);
    UB[U_.cam] = cx; UB[U_.cam + 1] = cy; UB[U_.cam + 2] = cz; UB[U_.cam + 3] = time;
    if (resetHist) { prev[0] = cx; prev[1] = cy; prev[2] = cz; }
    UB[U_.camPrev] = prev[0]; UB[U_.camPrev + 1] = prev[1]; UB[U_.camPrev + 2] = prev[2]; UB[U_.camPrev + 3] = dt;
    for (let k = 0; k < 3; k++) { UB[U_.right + k] = BAS[k] * tx; UB[U_.up + k] = BAS[3 + k] * ty; UB[U_.fwd + k] = BAS[6 + k]; }
    const c = climate, day = Math.max(0, Math.min(1, (c.sunAlt + 4) / 8));
    UB.set(SUN, U_.sun); UB[U_.sun + 3] = c.direct ? day : 0;
    UB.set(c.sunCol, U_.sunCol); UB[U_.sunCol + 3] = c.exposure;
    UB.set(c.sky, U_.sky); UB[U_.sky + 3] = c.bounce;
    UB[U_.vpSize] = VW; UB[U_.vpSize + 1] = VH; UB[U_.vpSize + 2] = 1 / VW; UB[U_.vpSize + 3] = 1 / VH;
    const fN = 0.5, fF = 1200; UB[U_.fog] = fN; UB[U_.fog + 1] = fF; UB[U_.fog + 2] = 1 / Math.log(fF / fN); UB[U_.fog + 3] = FZ;
    UB[U_.splits] = QL.splits[0]; UB[U_.splits + 1] = QL.splits[1]; UB[U_.splits + 2] = QL.splits[2]; UB[U_.splits + 3] = SHADOW;
    for (let p = 0; p < 4; p++) {
      const row = p >> 1, s = p & 1 ? -1 : 1, o = U_.planes + p * 4;
      for (let k = 0; k < 4; k++) UB[o + k] = VPnj[k * 4 + 3] + s * VPnj[k * 4 + row];
      const l = Math.hypot(UB[o], UB[o + 1], UB[o + 2]); for (let k = 0; k < 4; k++) UB[o + k] /= l;
    }
    UB[U_.origin] = R[0]; UB[U_.origin + 1] = R[1]; UB[U_.origin + 3] = 1 / (2 * 6371000);
    UB.set(c.zen, U_.zen); UB[U_.zen + 3] = c.cover;
    UB.set(c.hor, U_.hor); UB[U_.hor + 3] = c.cloudBase;
    UB.set(c.cloudCol, U_.cloud); UB[U_.cloud + 3] = c.cloudType;
    const wa = (c.windFrom * Math.PI) / 180; // wind blows from this heading
    UB[U_.wind] = -Math.sin(wa); UB[U_.wind + 1] = Math.cos(wa); UB[U_.wind + 2] = c.windSpeed; UB[U_.wind + 3] = time;
    UB[U_.haze] = c.vis; UB[U_.haze + 1] = c.clear; UB[U_.haze + 2] = (skipBits & SKIP_BITS.mist) || !QL.froxels[0] ? 0 : c.mist; UB[U_.haze + 3] = c.mistDepth;
    const pl = opt.player(); UB[U_.player] = pl[0] - R[0]; UB[U_.player + 1] = pl[1]; UB[U_.player + 2] = pl[2] - R[1]; UB[U_.player + 3] = pl[3];
    UB[U_.misc] = frameNo; UBu[U_.misc + 1] = skipBits; UB[U_.misc + 2] = c.interior; UB[U_.misc + 3] = day;
    UB.set(c.hazeCol, U_.hazeCol); UB[U_.hazeCol + 3] = c.glow;
    clip.writeUniforms(UBi, R[0], R[1]);
    cascades(cx, cy, cz, tx, ty);
    PB[0] = VW; PB[1] = VH; PB[4] = TW; PB[5] = TH; PB[6] = 1 / TW; PB[7] = 1 / TH;
    PB[8] = W; PB[9] = H; PB[10] = 1 / W; PB[11] = 1 / H; PB[12] = jx; PB[13] = jy; PB[14] = resetHist ? 1 : 0; PB[15] = frameNo; PB[16] = c.exposure;
    return [cx, cy, cz];
  }
  // ------------------------------------------------ one frame
  const F = { cam: [0, 0, 0], R, UB, planesOff: U_.planes, time: 0, dt: 0, skip: 0, frame: 0, bg: null };
  function render(budget = 160000) {
    VW = Math.max(8, Math.min(TW, Math.round(W * scale))); VH = Math.max(8, Math.min(TH, Math.round(H * scale)));
    const c3 = uniforms();
    F.bg = bgMain; F.cam = c3; F.time = time; F.dt = dt; F.skip = skipBits; F.frame = frameNo; F.world = [cam.x, cam.y, cam.z];
    const pend = clip.plan(cam.x, cam.z, (skipBits & SKIP_BITS.gen) ? 0 : budget);
    for (const s of systems) s.frame?.(F, MB);
    Q.writeBuffer(machBuf, 0, MB);
    Q.writeBuffer(ubo, 0, UB); Q.writeBuffer(pubo, 0, PB);
    // terrain patches: the view, then all around for the shadows
    const [nF, nQ] = patches.select(c3[0], c3[1], c3[2], UB, U_.planes, true); patches.upload(0, 0);
    const [sF, sQ] = (skipBits & SKIP_BITS.shadows) ? [0, 0] : patches.select(c3[0], c3[1], c3[2], UB, U_.planes, false, QL.splits[2] + 200, 60);
    patches.upload(1536, 1536);
    const e = device.createCommandEncoder();
    let cp = e.beginComputePass(passStream);
    clip.encode(cp);
    for (const s of systems) s.stream?.(cp, F);
    cp.end();
    cp = e.beginComputePass(passScatter);
    for (const s of systems) s.scatter?.(cp, F);
    cp.end();
    for (let k = 0; k < 3; k++) {
      const p = e.beginRenderPass(passShadow[k]);
      if (!(skipBits & SKIP_BITS.shadows) && climate.direct) {
        p.setBindGroup(0, bgShadow);
        p.setPipeline(PS.gsh); p.setBindGroup(1, casBG[k]); patches.draw(p, sF, sQ, 1536, 1536);
        for (const s of systems) s.shadow?.(p, k, casBG[k], F);
      }
      p.end();
    }
    cp = e.beginComputePass(passMist);
    if (UB[U_.haze + 2] > 0) {
      cp.setPipeline(PS.inj); cp.setBindGroup(0, PS.bgInj); cp.dispatchWorkgroups(Math.ceil(FX / 8), Math.ceil(FY / 8), FZ);
      cp.setPipeline(PS.int); cp.setBindGroup(0, PS.bgInt); cp.dispatchWorkgroups(Math.ceil(FX / 8), Math.ceil(FY / 8), 1);
    }
    cp.end();
    const p = e.beginRenderPass(passMain);
    p.setViewport(0, 0, VW, VH, 0, 1); p.setScissorRect(0, 0, VW, VH);
    p.setBindGroup(0, bgMain);
    for (const s of systems) s.opaque?.(p, F);
    p.setBindGroup(0, bgMain);
    p.setPipeline(PS.ground); patches.draw(p, nF, nQ, 0, 0);
    for (const s of systems) s.late?.(p, F);
    p.setPipeline(PS.sky); p.setBindGroup(0, bgMain); p.draw(3);
    p.end();
    const w = e.beginRenderPass(passWater);
    if (!(skipBits & SKIP_BITS.water)) {
      w.setViewport(0, 0, VW, VH, 0, 1); w.setScissorRect(0, 0, VW, VH);
      w.setPipeline(PS.water); w.setBindGroup(0, bgMain); w.setBindGroup(1, bgWat); patches.draw(w, nF, nQ, 0, 0);
    }
    w.end();
    cp = e.beginComputePass(passPre);
    cp.setPipeline(PP); cp.setBindGroup(0, bgPre); cp.dispatchWorkgroups(Math.ceil(VW / 8), Math.ceil(VH / 8));
    cp.end();
    passPost.colorAttachments[0].view = tHist[ping ^ 1].createView();
    passPost.colorAttachments[1].view = G.ctx.getCurrentTexture().createView();
    const q = e.beginRenderPass(passPost);
    q.setPipeline(PPOST); q.setBindGroup(0, bgPost[ping]); q.draw(3);
    q.end();
    ping ^= 1;
    for (const s of systems) s.encoderEnd?.(e, F);
    let slot = null;
    for (const s of tsSlots) if (!s.busy) { slot = s; break; }
    if (slot) { e.resolveQuerySet(qSet, 0, NPASS * 2, qRes, 0); e.copyBufferToBuffer(qRes, 0, slot.b, 0, NPASS * 16); }
    Q.submit([e.finish()]);
    if (slot) { slot.busy = true; slot.tag = gpuTag; slot.b.mapAsync(GPUMapMode.READ).then(() => readTimes(slot), () => (slot.busy = false)); }
    for (const s of systems) s.after?.(F);
    VPprev.set(VPnj); prev[0] = c3[0]; prev[1] = c3[1]; prev[2] = c3[2];
    resetHist = false; frameNo++;
    return { pending: pend, patches: nF + nQ };
  }
  const PS = {};
  return {
    cam, GPU, gov, frameBGL, fmt, clip, hasTS, PASSES,
    get frameNo() { return frameNo; }, get size() { return [W, H, VW, VH]; }, get gpuSeq() { return gpuSeq; },
    set tag(t) { gpuTag = t; },
    // load (amendment A): the generator pipeline first, then the clipmap is filled around the camera while the
    // other pipelines compile; returns the split in ms
    async ready() {
      const t0 = performance.now();
      await clip.ready();
      const tg0 = performance.now();
      const gen = (async () => {
        for (let k = 0; k < 64; k++) {
          const pend = clip.plan(cam.x, cam.z, 6e6);
          if (!clip.dispatches && !pend) break;
          const e = device.createCommandEncoder(), c = e.beginComputePass(); clip.encode(c); c.end(); Q.submit([e.finish()]);
          await Q.onSubmittedWorkDone();
        }
        return performance.now() - tg0;
      })();
      const pp = await G.allPipes();
      const tPipes = performance.now() - t0;
      const get = (n) => pp[G.pipes.findIndex((x) => x[0] === n)];
      PS.ground = get('terrain'); PS.gsh = get('terrain shadow'); PS.sky = get('sky'); PS.water = get('water');
      PS.inj = get('mist inject'); PS.int = get('mist integrate'); PP = get('post pre'); PPOST = get('post');
      PS.bgInj = device.createBindGroup({ layout: PS.inj.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: ubo } }, { binding: 1, resource: sCmp },
        { binding: 2, resource: tShadow.createView({ dimension: '2d-array' }) }, { binding: 3, resource: clip.views[0] }, { binding: 4, resource: clip.views[2] }, { binding: 5, resource: clip.views[3] }, { binding: 6, resource: tFogA.createView() }] });
      PS.bgInt = device.createBindGroup({ layout: PS.int.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: ubo } }, { binding: 1, resource: tFogA.createView() }, { binding: 2, resource: tFogB.createView() }] });
      for (const s of systems) await s.ready?.();
      const tGen = await gen;
      sizeTargets();
      return { pipes: tPipes, gen: tGen };
    },
    render, sizeTargets,
    setClimate(c) { climate = c; setSun(); },
    get climate() { return climate; },
    step(d) { dt = d; time += d; },
    get time() { return time; }, set time(t) { time = t; },
    setScale(s) { scale = s; }, get scale() { return scale; },
    setSkip(b) { skipBits = b; },
    resetHistory() { resetHist = true; },
    origin: R,
  };
}
