// The engine's integer hash must agree bit for bit between JS and WGSL (ADR 0010: trees, canopy shell, trunk
// collision and viewpoint snapping all use it). Runs the WGSL form in headless Chromium (WebGPU) on 65,536 inputs
// and compares with the JS form. Usage: node test/hash-agree.mjs [path to chrome]
import { pcg, h2u, h3u, W_HASH } from '../src/engine/core/hash.js';
const chromePath = process.argv[2] || process.env.CHROME || '/opt/pw-browsers/chromium-1243/chrome-linux64/chrome';
const pw = await import(process.env.PLAYWRIGHT || 'playwright').catch(() => import('/opt/node22/lib/node_modules/playwright/index.mjs'));
const N = 65536;
const code = W_HASH + `
@group(0) @binding(0) var<storage, read_write> o: array<u32>;
@compute @workgroup_size(64) fn main(@builtin(global_invocation_id) id: vec3u) {
  let i = id.x; let x = i32(i) - 30000; let y = i32(i * 7u) - 200000;
  o[i * 3u] = pcg(i * 2654435761u);
  o[i * 3u + 1u] = h2u(x, y);
  o[i * 3u + 2u] = h3u(x, y, i32(i % 977u) - 400);
}`;
const b = await pw.chromium.launch({ executablePath: chromePath, headless: true, args: ['--enable-unsafe-webgpu', '--enable-features=Vulkan', '--use-angle=vulkan', '--ignore-gpu-blocklist'] });
const p = await b.newPage();
await p.goto('file://' + new URL('.', import.meta.url).pathname); // a secure context, so navigator.gpu exists
const gpu = await p.evaluate(async ({ code, N }) => {
  const a = await navigator.gpu.requestAdapter(), d = await a.requestDevice();
  const m = d.createShaderModule({ code }), pipe = d.createComputePipeline({ layout: 'auto', compute: { module: m, entryPoint: 'main' } });
  const buf = d.createBuffer({ size: N * 12, usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_SRC }), rb = d.createBuffer({ size: N * 12, usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST });
  const e = d.createCommandEncoder(), c = e.beginComputePass();
  c.setPipeline(pipe); c.setBindGroup(0, d.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: buf } }] })); c.dispatchWorkgroups(N / 64); c.end();
  e.copyBufferToBuffer(buf, 0, rb, 0, N * 12); d.queue.submit([e.finish()]);
  await rb.mapAsync(GPUMapMode.READ);
  return Array.from(new Uint32Array(rb.getMappedRange()));
}, { code, N });
await b.close();
let bad = 0;
for (let i = 0; i < N; i++) {
  const x = i - 30000, y = ((i * 7) | 0) - 200000;
  const want = [pcg(Math.imul(i, 2654435761) >>> 0), h2u(x, y), h3u(x, y, (i % 977) - 400)];
  for (let k = 0; k < 3; k++) if (gpu[i * 3 + k] !== want[k] && bad++ < 5) console.log(`mismatch i=${i} k=${k}: wgsl ${gpu[i * 3 + k]} js ${want[k]}`);
}
console.log(bad ? `FAIL: ${bad} of ${N * 3} differ` : `ok: ${N * 3} hashes agree`);
process.exit(bad ? 1 : 0);
