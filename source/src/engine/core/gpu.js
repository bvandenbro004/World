// ============================================================================
// Device, memory accounting and the pipeline registry (WORLD-27).
// Every pipeline is started right after the device exists and awaited together with generation, so none is ever
// created during play (ADR 0004). All GPU allocations go through mkBuf / mkTex so the result line can report memory.
// ============================================================================
export const BU = globalThis.GPUBufferUsage, TU = globalThis.GPUTextureUsage, SS = globalThis.GPUShaderStage;

export async function initGPU(canvas, fail) {
  if (!navigator.gpu) fail('This world needs WebGPU. Open it in a current Google Chrome (or Safari 26).');
  const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
  if (!adapter) fail('No WebGPU adapter found.');
  const want = ['timestamp-query', 'rg11b10ufloat-renderable', 'float32-filterable'];
  const features = want.filter((f) => adapter.features.has(f));
  const lim = adapter.limits;
  const device = await adapter.requestDevice({
    requiredFeatures: features,
    requiredLimits: { maxStorageBuffersPerShaderStage: Math.min(10, lim.maxStorageBuffersPerShaderStage), maxSampledTexturesPerShaderStage: Math.min(16, lim.maxSampledTexturesPerShaderStage),
      maxStorageBufferBindingSize: Math.min(256 << 20, lim.maxStorageBufferBindingSize), maxBufferSize: Math.min(256 << 20, lim.maxBufferSize),
      maxComputeWorkgroupStorageSize: Math.min(16384, lim.maxComputeWorkgroupStorageSize) },
  });
  const ctx = canvas.getContext('webgpu'), format = navigator.gpu.getPreferredCanvasFormat();
  ctx.configure({ device, format, alphaMode: 'opaque' });
  const G = { adapter, device, ctx, format, Q: device.queue, has: (f) => features.includes(f), bytes: 0, pipes: [] };
  const BPP = { rgba16float: 8, rg16float: 4, r32float: 4, depth32float: 4, rgba32float: 16, rgba8unorm: 4, rg11b10ufloat: 4, r32uint: 4, rgba32uint: 16, rg32float: 8 };
  G.mkBuf = (size, usage, data) => {
    size = (size + 15) & ~15; G.bytes += size;
    const b = device.createBuffer({ size, usage: usage | BU.COPY_DST });
    if (data) G.Q.writeBuffer(b, 0, data.buffer, data.byteOffset, data.byteLength);
    return b;
  };
  G.mkTex = (w, h, format, usage, d = 1, dimension = '2d') => {
    G.bytes += w * h * d * (BPP[format] || 4);
    return device.createTexture({ size: [w, h, d], format, usage, dimension });
  };
  G.freeTex = (t) => { if (t) { G.bytes -= t.width * t.height * t.depthOrArrayLayers * (BPP[t.format] || 4); t.destroy(); } };
  // shader modules report their compile errors with the module's name and the offending line
  G.mod = (name, code) => {
    const m = device.createShaderModule({ label: name, code });
    m.getCompilationInfo?.().then((ci) => {
      for (const msg of ci.messages) if (msg.type === 'error') {
        const line = code.split('\n')[msg.lineNum - 1] || '';
        console.error(`WGSL ${name}:${msg.lineNum}:${msg.linePos} ${msg.message}\n  ${line.trim().slice(0, 200)}`);
      }
    });
    return m;
  };
  // pipelines: registered with a name, created asynchronously, all awaited before the menu
  G.render = (name, desc) => { const p = device.createRenderPipelineAsync({ label: name, ...desc }); G.pipes.push([name, p]); return p; };
  G.compute = (name, module, entryPoint, layout = 'auto', constants) => {
    const p = device.createComputePipelineAsync({ label: name, layout, compute: { module, entryPoint, constants } }); G.pipes.push([name, p]); return p;
  };
  G.allPipes = async () => {
    const r = await Promise.allSettled(G.pipes.map(([, p]) => p));
    r.forEach((x, k) => { if (x.status === 'rejected') fail(`Pipeline "${G.pipes[k][0]}": ${x.reason.message}`); });
    return r.map((x) => x.value);
  };
  return G;
}
