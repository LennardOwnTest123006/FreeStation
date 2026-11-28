/* FreeStation GPU: schnelle Grafik für Spiele über WebGPU.
 * WebGPU läuft je nach System auf Vulkan, Direct3D 12 oder Metal. Es gibt kein WebGL.
 *
 *   FSGPU.create2D(canvas) -> Promise<R2D>   2D-Formen mit weichen Kanten und Leuchten (Notlösung: Canvas2D)
 *   FSGPU.create3D(canvas) -> Promise<R3D>   3D-Würfelwelt mit Licht, Nebel und 4x-Kantenglättung (perspektivisch oder isometrisch)
 *
 * R2D: begin(bg) · view(scale, ox, oy) · rect(x,y,w,h,color,radius,glow) · circle(x,y,r,color,glow)
 *      shape(kind,x,y,size,color,rot,glow) · end()        kind: box circle triangle diamond ring plus star hex
 * R3D: begin({eye,target,fov,ortho,bg,fog,light}) · cube(x,y,z, sx,sy,sz, color, emissive, rotY) · end()
 * Farben: '#rrggbb' oder [r,g,b,a] (0..1). Koordinaten in 2D: CSS-Pixel des Canvas.
 */
(function () {
  'use strict';
  var KINDS = { box: 0, circle: 1, triangle: 2, diamond: 3, ring: 4, plus: 5, star: 6, hex: 7 };
  var cache = {};
  function col(c) {
    if (Array.isArray(c)) return c.length === 4 ? c : [c[0], c[1], c[2], 1];
    if (cache[c]) return cache[c];
    var h = c.replace('#', ''), a = h.length === 8 ? parseInt(h.slice(6, 8), 16) / 255 : 1;
    return (cache[c] = [parseInt(h.slice(0, 2), 16) / 255, parseInt(h.slice(2, 4), 16) / 255, parseInt(h.slice(4, 6), 16) / 255, a]);
  }
  function fit(canvas) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = Math.max(1, Math.round(canvas.clientWidth * dpr)), h = Math.max(1, Math.round(canvas.clientHeight * dpr));
    var changed = canvas.width !== w || canvas.height !== h;
    if (changed) { canvas.width = w; canvas.height = h; }
    return changed;
  }
  var gpuPromise = null;
  function getDevice() {
    if (gpuPromise) return gpuPromise;
    gpuPromise = (async function () {
      if (!navigator.gpu) throw new Error('WebGPU ist nicht verfügbar');
      var adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
      if (!adapter) throw new Error('Keine passende Grafikkarte gefunden');
      var device = await adapter.requestDevice();
      var info = adapter.info || {};
      return { adapter: adapter, device: device, format: navigator.gpu.getPreferredCanvasFormat(),
        label: ['WebGPU', info.vendor, info.architecture, info.description].filter(Boolean).join(' · ') };
    })();
    return gpuPromise;
  }

  /* ---------------- 2D ---------------- */
  var WGSL2D = `
struct U { size: vec2f, pad: vec2f };
@group(0) @binding(0) var<uniform> u: U;
struct VIn { @location(0) center: vec2f, @location(1) half: vec2f, @location(2) color: vec4f, @location(3) p: vec4f };
struct VOut { @builtin(position) pos: vec4f, @location(0) local: vec2f, @location(1) half: vec2f, @location(2) color: vec4f, @location(3) p: vec4f };
@vertex fn vs(@builtin(vertex_index) vi: u32, i: VIn) -> VOut {
  var corners = array<vec2f, 6>(vec2f(-1.0, -1.0), vec2f(1.0, -1.0), vec2f(-1.0, 1.0), vec2f(-1.0, 1.0), vec2f(1.0, -1.0), vec2f(1.0, 1.0));
  let ext = i.half + vec2f(i.p.y * 2.5 + 2.0);
  let local = corners[vi] * ext;
  let s = sin(i.p.w); let c = cos(i.p.w);
  let w = i.center + vec2f(local.x * c - local.y * s, local.x * s + local.y * c);
  var o: VOut;
  o.pos = vec4f(w.x / u.size.x * 2.0 - 1.0, 1.0 - w.y / u.size.y * 2.0, 0.0, 1.0);
  o.local = local; o.half = i.half; o.color = i.color; o.p = i.p;
  return o;
}
fn sdBox(p: vec2f, b: vec2f, r: f32) -> f32 { let q = abs(p) - b + vec2f(r); return length(max(q, vec2f(0.0))) + min(max(q.x, q.y), 0.0) - r; }
fn sdTri(p0: vec2f, r: f32) -> f32 {
  let k = sqrt(3.0); var p = p0; p.x = abs(p.x) - r; p.y = p.y + r / k;
  if (p.x + k * p.y > 0.0) { p = vec2f(p.x - k * p.y, -k * p.x - p.y) / 2.0; }
  p.x = p.x - clamp(p.x, -2.0 * r, 0.0); return -length(p) * sign(p.y);
}
fn sdStar(p0: vec2f, r: f32, rf: f32) -> f32 {
  let k1 = vec2f(0.809016994, -0.587785252); let k2 = vec2f(-k1.x, k1.y);
  var p = vec2f(abs(p0.x), p0.y);
  p = p - 2.0 * max(dot(k1, p), 0.0) * k1; p = p - 2.0 * max(dot(k2, p), 0.0) * k2;
  p.x = abs(p.x); p.y = p.y - r;
  let ba = rf * vec2f(-k1.y, k1.x) - vec2f(0.0, 1.0);
  let h = clamp(dot(p, ba) / dot(ba, ba), 0.0, r);
  return length(p - ba * h) * sign(p.y * ba.x - p.x * ba.y);
}
fn sdHex(p0: vec2f, r: f32) -> f32 {
  let k = vec3f(-0.866025404, 0.5, 0.577350269); var p = abs(p0);
  p = p - 2.0 * min(dot(k.xy, p), 0.0) * k.xy; p = p - vec2f(clamp(p.x, -k.z * r, k.z * r), r);
  return length(p) * sign(p.y);
}
@fragment fn fs(i: VOut) -> @location(0) vec4f {
  let kind = i32(i.p.z + 0.5);
  let r = min(i.half.x, i.half.y);
  let up = vec2f(i.local.x, -i.local.y);
  var d = 0.0;
  switch kind {
    case 0: { d = sdBox(i.local, i.half, min(i.p.x, r)); }
    case 1: { d = length(i.local) - r; }
    case 2: { d = sdTri(up, r * 0.86); }
    case 3: { d = (abs(i.local.x) + abs(i.local.y) - r) * 0.7071; }
    case 4: { d = abs(length(i.local) - r * 0.7) - r * 0.3; }
    case 5: { d = min(sdBox(i.local, vec2f(r, r * 0.32), r * 0.08), sdBox(i.local, vec2f(r * 0.32, r), r * 0.08)); }
    case 6: { d = sdStar(up, r, 0.45); }
    default: { d = sdHex(i.local, r * 0.9); }
  }
  let aa = max(fwidth(d), 0.0001);
  var a = (1.0 - smoothstep(-aa, aa, d)) * i.color.a;
  if (i.p.y > 0.0) { a = max(a, exp(-max(d, 0.0) / (i.p.y * 0.5)) * 0.5 * i.color.a); }
  return vec4f(i.color.rgb * a, a);
}`;

  function R2DGPU(canvas, g) {
    var device = g.device, ctx = canvas.getContext('webgpu');
    ctx.configure({ device: device, format: g.format, alphaMode: 'opaque' });
    var mod = device.createShaderModule({ code: WGSL2D });
    var pipe = device.createRenderPipeline({
      layout: 'auto',
      vertex: { module: mod, entryPoint: 'vs', buffers: [{ arrayStride: 48, stepMode: 'instance', attributes: [
        { shaderLocation: 0, offset: 0, format: 'float32x2' }, { shaderLocation: 1, offset: 8, format: 'float32x2' },
        { shaderLocation: 2, offset: 16, format: 'float32x4' }, { shaderLocation: 3, offset: 32, format: 'float32x4' }] }] },
      fragment: { module: mod, entryPoint: 'fs', targets: [{ format: g.format, blend: {
        color: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' }, alpha: { srcFactor: 'one', dstFactor: 'one-minus-src-alpha' } } }] },
      primitive: { topology: 'triangle-list' },
    });
    var ubuf = device.createBuffer({ size: 16, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    var bind = device.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: ubuf } }] });
    var cap = 4096, data = new Float32Array(cap * 12), n = 0, vbuf = null, bg = [0, 0, 0, 1], S = 1, OX = 0, OY = 0;
    function ensure() {
      if (!vbuf || vbuf.size < cap * 48) { if (vbuf) vbuf.destroy(); vbuf = device.createBuffer({ size: cap * 48, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST }); }
    }
    function push(x, y, hw, hh, c, radius, glow, kind, rot) {
      if (n >= cap) { cap *= 2; var nd = new Float32Array(cap * 12); nd.set(data); data = nd; }
      var o = n * 12, cc = col(c);
      data[o] = x * S + OX; data[o + 1] = y * S + OY; data[o + 2] = hw * S; data[o + 3] = hh * S;
      data[o + 4] = cc[0]; data[o + 5] = cc[1]; data[o + 6] = cc[2]; data[o + 7] = cc[3];
      data[o + 8] = (radius || 0) * S; data[o + 9] = (glow || 0) * S; data[o + 10] = kind; data[o + 11] = rot || 0; n++;
    }
    var api = {
      backend: g.label, gpu: true,
      get width() { return canvas.clientWidth; }, get height() { return canvas.clientHeight; },
      begin: function (c) { fit(canvas); n = 0; bg = col(c || '#000000'); S = 1; OX = 0; OY = 0; },
      view: function (s, ox, oy) { S = s; OX = ox; OY = oy; },
      rect: function (x, y, w, h, c, radius, glow) { push(x + w / 2, y + h / 2, w / 2, h / 2, c, radius, glow, 0, 0); },
      circle: function (x, y, r, c, glow) { push(x, y, r, r, c, 0, glow, 1, 0); },
      shape: function (kind, x, y, size, c, rot, glow) { push(x, y, size, size, c, 0, glow, KINDS[kind] || 0, rot); },
      end: function () {
        ensure();
        var dpr = canvas.width / Math.max(1, canvas.clientWidth);
        for (var i = 0; i < n; i++) { var o = i * 12; data[o] *= dpr; data[o + 1] *= dpr; data[o + 2] *= dpr; data[o + 3] *= dpr; data[o + 8] *= dpr; data[o + 9] *= dpr; }
        device.queue.writeBuffer(ubuf, 0, new Float32Array([canvas.width, canvas.height, 0, 0]));
        if (n) device.queue.writeBuffer(vbuf, 0, data, 0, n * 12);
        var enc = device.createCommandEncoder();
        var pass = enc.beginRenderPass({ colorAttachments: [{ view: ctx.getCurrentTexture().createView(), loadOp: 'clear', storeOp: 'store',
          clearValue: { r: bg[0], g: bg[1], b: bg[2], a: 1 } }] });
        if (n) { pass.setPipeline(pipe); pass.setBindGroup(0, bind); pass.setVertexBuffer(0, vbuf); pass.draw(6, n); }
        pass.end(); device.queue.submit([enc.finish()]);
      },
    };
    return api;
  }

  // Notlösung, wenn der Rechner kein WebGPU hat: gleiche Befehle mit Canvas2D.
  function R2DCanvas(canvas) {
    var c2 = canvas.getContext('2d'), S = 1, OX = 0, OY = 0;
    function css(c) { var a = col(c); return 'rgba(' + Math.round(a[0] * 255) + ',' + Math.round(a[1] * 255) + ',' + Math.round(a[2] * 255) + ',' + a[3] + ')'; }
    function glowOn(c, g) { c2.shadowColor = css(c); c2.shadowBlur = (g || 0) * S * 1.4; }
    function path(kind, r) {
      c2.beginPath();
      if (kind === 'circle') c2.arc(0, 0, r, 0, 7);
      else if (kind === 'triangle') { c2.moveTo(0, -r); c2.lineTo(r * 0.9, r * 0.7); c2.lineTo(-r * 0.9, r * 0.7); }
      else if (kind === 'diamond') { c2.moveTo(0, -r); c2.lineTo(r, 0); c2.lineTo(0, r); c2.lineTo(-r, 0); }
      else if (kind === 'ring') { c2.arc(0, 0, r, 0, 7); c2.arc(0, 0, r * 0.4, 0, 7, true); }
      else if (kind === 'plus') { var t = r * 0.32; c2.rect(-r, -t, 2 * r, 2 * t); c2.rect(-t, -r, 2 * t, 2 * r); }
      else if (kind === 'star' || kind === 'hex') {
        var pts = kind === 'star' ? 10 : 6;
        for (var i = 0; i < pts; i++) { var ang = -Math.PI / 2 + i * Math.PI * 2 / pts, rr = kind === 'star' && i % 2 ? r * 0.45 : r; c2[i ? 'lineTo' : 'moveTo'](Math.cos(ang) * rr, Math.sin(ang) * rr); }
      } else c2.rect(-r, -r, 2 * r, 2 * r);
      c2.closePath();
    }
    return {
      backend: 'Canvas2D (Notlösung, kein WebGPU)', gpu: false,
      get width() { return canvas.clientWidth; }, get height() { return canvas.clientHeight; },
      begin: function (c) {
        fit(canvas); var dpr = canvas.width / Math.max(1, canvas.clientWidth);
        c2.setTransform(dpr, 0, 0, dpr, 0, 0); c2.shadowBlur = 0; c2.fillStyle = css(c || '#000'); c2.fillRect(0, 0, canvas.clientWidth, canvas.clientHeight); S = 1; OX = 0; OY = 0;
      },
      view: function (s, ox, oy) { S = s; OX = ox; OY = oy; },
      rect: function (x, y, w, h, c, radius, glow) {
        glowOn(c, glow); c2.fillStyle = css(c); c2.beginPath();
        if (c2.roundRect) c2.roundRect(x * S + OX, y * S + OY, w * S, h * S, (radius || 0) * S); else c2.rect(x * S + OX, y * S + OY, w * S, h * S);
        c2.fill(); c2.shadowBlur = 0;
      },
      circle: function (x, y, r, c, glow) { glowOn(c, glow); c2.fillStyle = css(c); c2.beginPath(); c2.arc(x * S + OX, y * S + OY, r * S, 0, 7); c2.fill(); c2.shadowBlur = 0; },
      shape: function (kind, x, y, size, c, rot, glow) {
        c2.save(); c2.translate(x * S + OX, y * S + OY); c2.rotate(rot || 0); glowOn(c, glow); c2.fillStyle = css(c);
        path(kind, size * S); c2.fill('evenodd'); c2.restore();
      },
      end: function () {},
    };
  }

  /* ---------------- 3D ---------------- */
  var WGSL3D = `
struct U { vp: mat4x4f, light: vec4f, fogColor: vec4f, fog: vec4f, eye: vec4f };
@group(0) @binding(0) var<uniform> u: U;
struct VIn { @location(0) pos: vec3f, @location(1) nrm: vec3f, @location(2) ipos: vec3f, @location(3) iscale: vec3f, @location(4) icolor: vec4f, @location(5) iparam: vec2f };
struct VOut { @builtin(position) pos: vec4f, @location(0) n: vec3f, @location(1) world: vec3f, @location(2) color: vec4f, @location(3) em: f32 };
@vertex fn vs(v: VIn) -> VOut {
  let s = sin(v.iparam.x); let c = cos(v.iparam.x);
  let p = v.pos * v.iscale;
  let rp = vec3f(p.x * c + p.z * s, p.y, -p.x * s + p.z * c);
  var o: VOut;
  o.world = rp + v.ipos;
  o.pos = u.vp * vec4f(o.world, 1.0);
  o.n = vec3f(v.nrm.x * c + v.nrm.z * s, v.nrm.y, -v.nrm.x * s + v.nrm.z * c);
  o.color = v.icolor; o.em = v.iparam.y;
  return o;
}
@fragment fn fs(i: VOut) -> @location(0) vec4f {
  let n = normalize(i.n);
  let l = normalize(u.light.xyz);
  let diff = max(dot(n, l), 0.0);
  let v = normalize(u.eye.xyz - i.world);
  let h = normalize(l + v);
  let spec = pow(max(dot(n, h), 0.0), 48.0) * 0.35;
  let amb = 0.32 + 0.18 * n.y;
  var c = i.color.rgb * (amb + diff * 0.78) + vec3f(spec) + i.color.rgb * i.em;
  c = c + vec3f(pow(1.0 - max(dot(n, v), 0.0), 3.0) * 0.18);
  c = c / max(1.0, max(c.r, max(c.g, c.b))); // hell, aber farbtreu: Orange bleibt Orange
  let f = clamp((length(u.eye.xyz - i.world) - u.fog.x) / max(u.fog.y - u.fog.x, 0.001), 0.0, 1.0);
  return vec4f(mix(c, u.fogColor.rgb, f * f), 1.0);
}`;
  function cubeVerts() {
    var F = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [[-1, 0, 0], [0, 1, 0], [0, 0, -1]], [[0, 1, 0], [0, 0, 1], [1, 0, 0]],
      [[0, -1, 0], [0, 0, -1], [1, 0, 0]], [[0, 0, 1], [1, 0, 0], [0, 1, 0]], [[0, 0, -1], [0, 1, 0], [1, 0, 0]]];
    var out = [];
    F.forEach(function (f) {
      var n = f[0], a = f[1], b = f[2];
      var q = [[-1, -1], [1, -1], [1, 1], [-1, -1], [1, 1], [-1, 1]];
      q.forEach(function (st) {
        out.push((n[0] + a[0] * st[0] + b[0] * st[1]) * 0.5, (n[1] + a[1] * st[0] + b[1] * st[1]) * 0.5, (n[2] + a[2] * st[0] + b[2] * st[1]) * 0.5, n[0], n[1], n[2]);
      });
    });
    return new Float32Array(out);
  }
  var M = {
    persp: function (fovy, asp, near, far) { var f = 1 / Math.tan(fovy / 2), m = new Float32Array(16); m[0] = f / asp; m[5] = f; m[10] = far / (near - far); m[11] = -1; m[14] = near * far / (near - far); return m; },
    ortho: function (l, r, b, t, n, f) { var m = new Float32Array(16); m[0] = 2 / (r - l); m[5] = 2 / (t - b); m[10] = 1 / (n - f); m[12] = (l + r) / (l - r); m[13] = (t + b) / (b - t); m[14] = n / (n - f); m[15] = 1; return m; },
    look: function (e, t, up) {
      var z = norm([e[0] - t[0], e[1] - t[1], e[2] - t[2]]), x = norm(cross(up, z)), y = cross(z, x);
      return new Float32Array([x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -dot(x, e), -dot(y, e), -dot(z, e), 1]);
    },
    mul: function (a, b) { var o = new Float32Array(16); for (var c = 0; c < 4; c++) for (var r = 0; r < 4; r++) { var s = 0; for (var k = 0; k < 4; k++) s += a[k * 4 + r] * b[c * 4 + k]; o[c * 4 + r] = s; } return o; },
  };
  function norm(v) { var l = Math.hypot(v[0], v[1], v[2]) || 1; return [v[0] / l, v[1] / l, v[2] / l]; }
  function cross(a, b) { return [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]]; }
  function dot(a, b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }

  function R3D(canvas, g) {
    var device = g.device, ctx = canvas.getContext('webgpu'), SAMPLES = 4;
    ctx.configure({ device: device, format: g.format, alphaMode: 'opaque' });
    var mod = device.createShaderModule({ code: WGSL3D });
    var pipe = device.createRenderPipeline({
      layout: 'auto',
      vertex: { module: mod, entryPoint: 'vs', buffers: [
        { arrayStride: 24, attributes: [{ shaderLocation: 0, offset: 0, format: 'float32x3' }, { shaderLocation: 1, offset: 12, format: 'float32x3' }] },
        { arrayStride: 48, stepMode: 'instance', attributes: [
          { shaderLocation: 2, offset: 0, format: 'float32x3' }, { shaderLocation: 3, offset: 12, format: 'float32x3' },
          { shaderLocation: 4, offset: 24, format: 'float32x4' }, { shaderLocation: 5, offset: 40, format: 'float32x2' }] }] },
      fragment: { module: mod, entryPoint: 'fs', targets: [{ format: g.format }] },
      primitive: { topology: 'triangle-list', cullMode: 'back' },
      depthStencil: { format: 'depth24plus', depthWriteEnabled: true, depthCompare: 'less' },
      multisample: { count: SAMPLES },
    });
    var verts = cubeVerts();
    var vb = device.createBuffer({ size: verts.byteLength, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST });
    device.queue.writeBuffer(vb, 0, verts);
    var ubuf = device.createBuffer({ size: 128, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
    var bind = device.createBindGroup({ layout: pipe.getBindGroupLayout(0), entries: [{ binding: 0, resource: { buffer: ubuf } }] });
    var cap = 2048, data = new Float32Array(cap * 12), n = 0, ib = null, msaa = null, depth = null, cam = null;
    function targets() {
      if (fit(canvas) || !msaa) {
        if (msaa) { msaa.destroy(); depth.destroy(); }
        msaa = device.createTexture({ size: [canvas.width, canvas.height], sampleCount: SAMPLES, format: g.format, usage: GPUTextureUsage.RENDER_ATTACHMENT });
        depth = device.createTexture({ size: [canvas.width, canvas.height], sampleCount: SAMPLES, format: 'depth24plus', usage: GPUTextureUsage.RENDER_ATTACHMENT });
      }
    }
    return {
      backend: g.label, gpu: true,
      get width() { return canvas.clientWidth; }, get height() { return canvas.clientHeight; },
      begin: function (c) { cam = c; n = 0; targets(); },
      cube: function (x, y, z, sx, sy, sz, color, emissive, rotY) {
        if (n >= cap) { cap *= 2; var nd = new Float32Array(cap * 12); nd.set(data); data = nd; }
        var o = n * 12, cc = col(color);
        data[o] = x; data[o + 1] = y; data[o + 2] = z; data[o + 3] = sx; data[o + 4] = sy; data[o + 5] = sz;
        data[o + 6] = cc[0]; data[o + 7] = cc[1]; data[o + 8] = cc[2]; data[o + 9] = cc[3]; data[o + 10] = rotY || 0; data[o + 11] = emissive || 0; n++;
      },
      end: function () {
        var asp = canvas.width / canvas.height, proj;
        if (cam.ortho) proj = M.ortho(-cam.ortho * asp, cam.ortho * asp, -cam.ortho, cam.ortho, 0.1, 400);
        else proj = M.persp((cam.fov || 60) * Math.PI / 180, asp, 0.1, 400);
        var vp = M.mul(proj, M.look(cam.eye, cam.target, cam.up || [0, 1, 0]));
        var bg = col(cam.bg || '#000000'), light = cam.light || [0.4, 1, 0.3], fog = cam.fog || [60, 200];
        var u = new Float32Array(32); u.set(vp, 0); u.set([light[0], light[1], light[2], 0], 16); u.set([bg[0], bg[1], bg[2], 1], 20);
        u.set([fog[0], fog[1], 0, 0], 24); u.set([cam.eye[0], cam.eye[1], cam.eye[2], 1], 28);
        device.queue.writeBuffer(ubuf, 0, u);
        if (!ib || ib.size < cap * 48) { if (ib) ib.destroy(); ib = device.createBuffer({ size: cap * 48, usage: GPUBufferUsage.VERTEX | GPUBufferUsage.COPY_DST }); }
        if (n) device.queue.writeBuffer(ib, 0, data, 0, n * 12);
        var enc = device.createCommandEncoder();
        var pass = enc.beginRenderPass({
          colorAttachments: [{ view: msaa.createView(), resolveTarget: ctx.getCurrentTexture().createView(), loadOp: 'clear', storeOp: 'discard', clearValue: { r: bg[0], g: bg[1], b: bg[2], a: 1 } }],
          depthStencilAttachment: { view: depth.createView(), depthLoadOp: 'clear', depthClearValue: 1, depthStoreOp: 'discard' },
        });
        if (n) { pass.setPipeline(pipe); pass.setBindGroup(0, bind); pass.setVertexBuffer(0, vb); pass.setVertexBuffer(1, ib); pass.draw(36, n); }
        pass.end(); device.queue.submit([enc.finish()]);
      },
    };
  }

  // Notlösung ohne WebGPU (z. B. Handy-WebView): gleiche 3D-Befehle, gezeichnet mit Canvas2D (Maler-Algorithmus, flaches Licht).
  function R3DCanvas(canvas) {
    var c2 = canvas.getContext('2d'), list = [], cam = null;
    var FACES = [[[1, 0, 0], [[1, -1, -1], [1, 1, -1], [1, 1, 1], [1, -1, 1]]], [[-1, 0, 0], [[-1, -1, 1], [-1, 1, 1], [-1, 1, -1], [-1, -1, -1]]],
      [[0, 1, 0], [[-1, 1, -1], [-1, 1, 1], [1, 1, 1], [1, 1, -1]]], [[0, -1, 0], [[-1, -1, 1], [-1, -1, -1], [1, -1, -1], [1, -1, 1]]],
      [[0, 0, 1], [[-1, -1, 1], [1, -1, 1], [1, 1, 1], [-1, 1, 1]]], [[0, 0, -1], [[1, -1, -1], [-1, -1, -1], [-1, 1, -1], [1, 1, -1]]]];
    return {
      backend: 'Canvas2D (Notlösung, kein WebGPU)', gpu: false,
      get width() { return canvas.clientWidth; }, get height() { return canvas.clientHeight; },
      begin: function (c) { cam = c; list.length = 0; },
      cube: function (x, y, z, sx, sy, sz, color, emissive, rotY) { list.push({ x: x, y: y, z: z, sx: sx, sy: sy, sz: sz, c: col(color), em: emissive || 0, r: rotY || 0 }); },
      end: function () {
        fit(canvas); var dpr = canvas.width / Math.max(1, canvas.clientWidth), W = canvas.clientWidth, H = canvas.clientHeight;
        c2.setTransform(dpr, 0, 0, dpr, 0, 0);
        var bg = col(cam.bg || '#000000'), light = norm(cam.light || [0.4, 1, 0.3]), fog = cam.fog || [60, 200], asp = canvas.width / canvas.height, eye = cam.eye;
        c2.fillStyle = 'rgb(' + Math.round(bg[0] * 255) + ',' + Math.round(bg[1] * 255) + ',' + Math.round(bg[2] * 255) + ')'; c2.fillRect(0, 0, W, H);
        var proj = cam.ortho ? M.ortho(-cam.ortho * asp, cam.ortho * asp, -cam.ortho, cam.ortho, 0.1, 400) : M.persp((cam.fov || 60) * Math.PI / 180, asp, 0.1, 400);
        var vp = M.mul(proj, M.look(eye, cam.target, cam.up || [0, 1, 0]));
        function P(v) { var cw = vp[3] * v[0] + vp[7] * v[1] + vp[11] * v[2] + vp[15]; if (cw < 0.05) return null;
          return [((vp[0] * v[0] + vp[4] * v[1] + vp[8] * v[2] + vp[12]) / cw * 0.5 + 0.5) * W, (1 - ((vp[1] * v[0] + vp[5] * v[1] + vp[9] * v[2] + vp[13]) / cw * 0.5 + 0.5)) * H]; }
        for (var i = 0; i < list.length; i++) { var q = list[i]; q.d = Math.hypot(q.x - eye[0], q.y - eye[1], q.z - eye[2]); }
        list.sort(function (a, b) { return b.d - a.d; });
        for (var k = 0; k < list.length; k++) {
          var q = list[k], sn = Math.sin(q.r), cs = Math.cos(q.r), f = Math.min(1, Math.max(0, (q.d - fog[0]) / Math.max(fog[1] - fog[0], 0.001))); f *= f;
          for (var fi = 0; fi < 6; fi++) {
            var nm = FACES[fi][0], n = [nm[0] * cs + nm[2] * sn, nm[1], -nm[0] * sn + nm[2] * cs];
            var ctr = [q.x, q.y, q.z];
            if (dot(n, [eye[0] - ctr[0] - n[0] * q.sx * 0.5, eye[1] - ctr[1] - n[1] * q.sy * 0.5, eye[2] - ctr[2] - n[2] * q.sz * 0.5]) <= 0) continue;
            var pts = [], ok = true;
            for (var vi = 0; vi < 4; vi++) { var cv = FACES[fi][1][vi], lx = cv[0] * q.sx * 0.5, ly = cv[1] * q.sy * 0.5, lz = cv[2] * q.sz * 0.5;
              var pp = P([q.x + lx * cs + lz * sn, q.y + ly, q.z - lx * sn + lz * cs]); if (!pp) { ok = false; break; } pts.push(pp); }
            if (!ok) continue;
            var diff = Math.max(dot(n, light), 0), br = 0.32 + 0.18 * n[1] + diff * 0.78, r = q.c[0] * (br + q.em), g = q.c[1] * (br + q.em), b = q.c[2] * (br + q.em), m = Math.max(1, r, g, b);
            r = r / m; g = g / m; b = b / m;
            r = r + (bg[0] - r) * f; g = g + (bg[1] - g) * f; b = b + (bg[2] - b) * f;
            var colr = 'rgb(' + Math.round(r * 255) + ',' + Math.round(g * 255) + ',' + Math.round(b * 255) + ')';
            c2.beginPath(); c2.moveTo(pts[0][0], pts[0][1]); c2.lineTo(pts[1][0], pts[1][1]); c2.lineTo(pts[2][0], pts[2][1]); c2.lineTo(pts[3][0], pts[3][1]); c2.closePath();
            c2.fillStyle = colr; c2.fill(); c2.strokeStyle = colr; c2.lineWidth = 0.8; c2.stroke();
          }
        }
      },
    };
  }

  window.FSGPU = {
    create2D: function (canvas) {
      return getDevice().then(function (g) { return R2DGPU(canvas, g); }).catch(function (e) {
        console.warn('FreeStation: ' + e.message + ', nutze Canvas2D'); return R2DCanvas(canvas);
      });
    },
    create3D: function (canvas) {
      return getDevice().then(function (g) { return R3D(canvas, g); }).catch(function (e) { console.warn('FreeStation: ' + e.message + ', nutze Canvas2D (3D)'); return R3DCanvas(canvas); });
    },
    available: function () { return !!navigator.gpu; },
  };
})();
