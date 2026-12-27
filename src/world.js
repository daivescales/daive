import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import * as S from './shapes.js';

export const GROUND = { red: '#d40d1a', black: '#0a0a0b', light: '#e4e4e8' };
const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = t => t * t * (3 - 2 * t);
const N = 700, DEBRIS = 40;

// Where each shape sits on screen: centre x, centre y, width, height, as fractions of the screen
const PLACES = {
  word: { l: [0, .115, .9, .56], p: [0, .15, .84, .5] },
  right: { l: [.215, -.01, .46, .72], p: [0, .17, .8, .42] },
  left: { l: [-.215, -.01, .46, .72], p: [0, .17, .8, .42] },
  centre: { l: [-.07, .105, .6, .54], p: [0, .13, .9, .44] },
  form: { l: [.27, 0, .32, .66], p: [0, .335, .5, .2] },
  foot: { l: [0, .06, .92, .6], p: [0, .13, .84, .5] },
};

const VERT = `
attribute vec3 aDim; attribute float aGlow; varying float vGlow;
vec3 blockPos(vec3 p, vec3 n){ float r=min(.11,.3*min(aDim.x,min(aDim.y,aDim.z))); return sign(p)*max(aDim*.5-r,vec3(0.))+n*r; }`;
const patch = (m, glow) => { m.onBeforeCompile = s => {
  s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\n' + VERT)
    .replace('#include <begin_vertex>', 'vec3 transformed = blockPos(position, normalize(position-sign(position)*.4)); vGlow=aGlow;');
  if (glow) s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vGlow;')
    .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\n totalEmissiveRadiance += diffuseColor.rgb*vGlow;');
}; return m; };

function studio(renderer) {
  const sc = new THREE.Scene(), pm = new THREE.PMREMGenerator(renderer);
  sc.background = new THREE.Color(.035, .035, .04);
  const strip = (x, y, z, w, h, k, c = '#fff') => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(c).multiplyScalar(k), side: 2 })); m.position.set(x, y, z); m.lookAt(0, 0, 0); sc.add(m); };
  strip(-6, 8, 5, 9, 3, 9); strip(9, 3, 3, 1.4, 9, 7); strip(-9, -1, 2, 1, 8, 4); strip(0, -8, 4, 10, 2, 1.6, '#ff3040'); strip(2, 2, 10, 5, 1.2, 2.4);
  const t = pm.fromScene(sc, .03).texture; pm.dispose(); return t;
}

export function createWorld(canvas, { still = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1.05;
  renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(26, 1, 1, 200);
  const Z = 60; cam.position.z = Z;
  scene.environment = studio(renderer); scene.environmentIntensity = 1.1;
  const key = new THREE.DirectionalLight('#fff', 2.6); key.position.set(-14, 22, 26); key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 5; key.shadow.bias = -.0006; key.shadow.normalBias = .04;
  scene.add(key, key.target, new THREE.HemisphereLight('#fff', '#701018', .5));

  // The ground: when it changes colour, the new one arrives as squares
  const ground = new THREE.ShaderMaterial({
    depthTest: false, depthWrite: false,
    uniforms: { a: { value: new THREE.Vector3() }, b: { value: new THREE.Vector3() }, p: { value: 0 }, asp: { value: 1 }, n: { value: 9 }, m: { value: new THREE.Vector2() } },
    vertexShader: 'varying vec2 v; void main(){ v=uv; gl_Position=vec4(position.xy,1.,1.); }',
    fragmentShader: `varying vec2 v; uniform vec3 a,b; uniform float p,asp,n; uniform vec2 m;
      float h(vec2 x){ return fract(sin(dot(x,vec2(12.9898,78.233)))*43758.5453); }
      void main(){ vec2 g=vec2(v.x*asp,v.y)*n, c=floor(g), f=abs(fract(g)-.5);
        float o=(c.y+.5)/n*.62+h(c)*.38, k=clamp((p*1.5-o)/.5,0.,1.); k=k*k*(3.-2.*k);
        float s=step(max(f.x,f.y),k*.5+(k>.995?.01:0.)); vec3 col=mix(a,b,s);
        float l=1.-length((v-.5-m*.06)*vec2(asp,1.)*.9); col*=.9+.16*clamp(l,0.,1.); col+=(h(gl_FragCoord.xy)-.5)/255.;
        gl_FragColor=vec4(col,1.); }`,
  });
  const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), ground); quad.frustumCulled = false; quad.renderOrder = -10; scene.add(quad);
  const wallShadow = new THREE.Mesh(new THREE.PlaneGeometry(160, 90), new THREE.ShadowMaterial({ opacity: .34 })); wallShadow.position.z = -5; wallShadow.receiveShadow = true; scene.add(wallShadow);

  // Blocks. Corners stay the same radius at any size: position holds the corner, the size is an attribute
  const geo = new RoundedBoxGeometry(1, 1, 1, 2, .1);
  const block = n => {
    const g = geo.clone(), dim = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3), glow = new THREE.InstancedBufferAttribute(new Float32Array(n), 1);
    dim.setUsage(THREE.DynamicDrawUsage); glow.setUsage(THREE.DynamicDrawUsage); g.setAttribute('aDim', dim); g.setAttribute('aGlow', glow);
    const m = new THREE.InstancedMesh(g, patch(new THREE.MeshStandardMaterial({ roughness: .27, metalness: .1 }), true), n);
    m.customDepthMaterial = patch(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }));
    m.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(n * 3), 3); m.instanceColor.setUsage(THREE.DynamicDrawUsage);
    m.frustumCulled = false; m.castShadow = m.receiveShadow = true; scene.add(m); return { m, dim, glow };
  };
  const B = block(N), F = block(DEBRIS); F.m.castShadow = false;

  // Turn a shape into flat arrays, one slot per block. Spare slots hide inside a neighbour, so blocks split and merge
  function bake(sh) {
    const it = sh.items.slice().sort((a, b) => (a.x - b.x) + (S.rnd() - .5) * 9), c = it.length;
    if (c > N) console.warn('too many blocks', c);
    const o = { n: c, sh, pos: new Float32Array(N * 3), q: new Float32Array(N * 4), dim: new Float32Array(N * 3), col: new Float32Array(N * 3), g: new Float32Array(N), bob: new Float32Array(N), k: new Float32Array(N).fill(-1), up: new Float32Array(N), max: 0 };
    let last = -1;
    for (let i = 0; i < N; i++) {
      const j = Math.floor(i * c / N), e = it[j], real = j !== last; last = j;
      o.pos.set([e.x, e.y, e.z], i * 3); o.q.set([e.q.x, e.q.y, e.q.z, e.q.w], i * 4); o.col.set(e.c, i * 3);
      o.dim.set(real ? [e.w, e.h, e.d] : [0, 0, 0], i * 3); o.g[i] = e.g; o.bob[i] = e.b;
      if (e.k !== null) { o.k[i] = e.k; o.max = Math.max(o.max, e.k + 1); }
      o.up[i] = clamp((e.y + sh.size[1] / 2) / sh.size[1]);
    }
    return o;
  }

  let W = 1, H = 1, portrait = false, viewW = 1, viewH = 1, stops = [], cache = {};
  const make = {
    word: () => S.word(portrait), foot: () => S.word(portrait), controller: S.controller, tower: S.tower, play: S.play, box: S.box, crowd: S.crowd, page: S.page, stairs: S.stairs, wall: S.wall,
  };
  const shape = n => cache[n] ||= bake(make[n]());

  // per block randomness, the same for the whole visit
  const R = new Float32Array(N * 6); for (let i = 0; i < R.length; i++) R[i] = S.rnd();
  // the scatter everything flies in from
  const scatter = bake({ size: [40, 24], items: Array.from({ length: N }, () => ({ x: (S.rnd() - .5) * 60, y: (S.rnd() - .5) * 34, z: 14 + S.rnd() * 50, w: .9, h: .9, d: .9, c: [.02, .02, .022], q: new THREE.Quaternion().random(), g: 0, b: 0, k: null })), rot: [0, 0, 0], sway: 0 });

  const ptr = { x: 0, y: 0, tx: 0, ty: 0, on: 0, ton: 0 }, shocks = [];
  const st = { at: 0, to: 0, intro: still ? 1 : 0, form: 0, formTo: 0, done: 0, doneTo: 0, vel: 0, lift: 0, on: true };
  const qA = new THREE.Quaternion(), qB = new THREE.Quaternion(), qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), qs = new THREE.Quaternion(), e3 = new THREE.Euler(), va = new THREE.Vector3(), vb = new THREE.Vector3(), ax = new THREE.Vector3(), mat = new THREE.Matrix4(), one = new THREE.Vector3(1, 1, 1);
  const cW = new THREE.Color(S.PAPER), cR = new THREE.Color(S.RED);

  let headline = 0; // where the hero text starts, so the letters never touch it
  const place = name => {
    if (name === 'word' && portrait && headline) { const a = 74 / H, b = headline / H - .03, h = Math.max(.12, b - a); return { x: 0, y: (.5 - (a + b) / 2) * viewH, w: .84 * viewW, h: Math.min(h, .5) * viewH }; }
    const [x, y, w, h] = PLACES[name][portrait ? 'p' : 'l']; return { x: x * viewW, y: (y + (name === 'form' ? st.lift : 0)) * viewH, w: w * viewW, h: h * viewH };
  };
  const poseOf = (stop, o, q, t, out) => {
    const sh = o.sh, r = place(stop.place), s = Math.min(r.w / sh.size[0], r.h / sh.size[1]);
    const sw = still ? 0 : sh.sway;
    e3.set(sh.rot[0] - ptr.y * sw * .7 + Math.sin(t * .5) * sw * .1, sh.rot[1] + ptr.x * sw + Math.sin(t * .37) * sw * .25 + (still ? 0 : sh.spin || 0) * t, sh.rot[2]);
    q.setFromEuler(e3); out.x = r.x; out.y = r.y; out.s = s;
  };
  const pA = {}, pB = {};

  function resize() {
    const w = innerWidth, h = Math.max(innerHeight, canvas.clientHeight || 0);
    if (w === W && Math.abs(h - H) < 2) return;
    W = w; H = h; const was = portrait; portrait = W / H < .85;
    if (was !== portrait) { delete cache.word; delete cache.foot; }
    cam.aspect = W / H; cam.updateProjectionMatrix(); viewH = 2 * Z * Math.tan(cam.fov * Math.PI / 360); viewW = viewH * cam.aspect;
    renderer.setSize(W, H, false); setRatio();
    const c = key.shadow.camera; c.left = -viewW * .62; c.right = viewW * .62; c.top = viewH * .7; c.bottom = -viewH * .7; c.near = 1; c.far = 110; c.updateProjectionMatrix();
    ground.uniforms.asp.value = W / H; ground.uniforms.n.value = portrait ? 14 : 9;
  }
  let ratio = Math.min(devicePixelRatio, 1.75);
  const setRatio = () => { renderer.setPixelRatio(ratio); };

  const deb = Array.from({ length: DEBRIS }, () => ({ x: S.rnd() - .5, y: S.rnd(), z: -4 + S.rnd() * 30, s: .16 + S.rnd() ** 3 * .75, r: S.rnd() * 6, v: .2 + S.rnd() * .5, c: S.rnd(), a: 0 }));
  let drift = 0;
  const hex = c => { const k = new THREE.Color(c); return [k.r, k.g, k.b]; };
  const srgb = Object.fromEntries(Object.entries(GROUND).map(([k, v]) => [k, new THREE.Vector3(...[1, 3, 5].map(i => parseInt(v.slice(i, i + 2), 16) / 255))]));
  const debCol = { red: [hex(S.INK), hex('#a30812')], black: [hex(S.RED), hex(S.IRON)], light: [hex(S.INK), hex(S.RED)] };

  // where block i of a shape is right now
  const L = { s: 1, g: 0, w: 0 };
  const load = (i, t, o, pose, q, v, qq) => {
    const a3 = i * 3, a4 = i * 4, r = i * 6;
    v.set(o.pos[a3], o.pos[a3 + 1], o.pos[a3 + 2]); qq.set(o.q[a4], o.q[a4 + 1], o.q[a4 + 2], o.q[a4 + 3]);
    let s = pose.s, g = o.g[i], tint = 0;
    const b = o.bob[i];
    if (b && !still) { if (b >= 40) { v.z += Math.sin(t * 2.4) * .25; } else if (b >= 10) v.y += Math.max(0, Math.sin(t * 3.2 - (b - 10) * 1.05)) ** 3 * .95; else v.y += Math.sin(t * 1.1 + b * 1.7) * .45; }
    if (o.k[i] >= 0) { // application wall: placed blocks sit in the D, the rest float round it
      let u = clamp(st.form * (o.max + 26) - o.k[i], 0, 26) / 26; u = 1 - (1 - u) ** 3; const w = 1 - u;
      const an = R[r + 1] * 6.28 + t * (.05 + R[r + 2] * .08) * (still ? 0 : 1), rr = 9 + R[r + 3] * 5;
      v.x += (Math.cos(an) * rr - v.x) * w; v.y += (Math.sin(an) * rr * 1.05 - v.y) * w; v.z += ((R[r + 4] - .5) * 16 - v.z) * w;
      qs.setFromAxisAngle(ax.set(R[r] - .5, R[r + 1] - .5, R[r + 2] - .5).normalize(), w * (3 + (still ? 0 : t * .4))); qq.multiply(qs);
      tint = w; s = pose.s; g += u * st.done * .35; v.z += st.done * Math.sin(st.done * 3.14) * 6 * R[r + 5];
    }
    v.multiplyScalar(pose.s).applyQuaternion(q); v.x += pose.x; v.y += pose.y; qq.premultiply(q); L.s = s; L.g = g; L.w = tint;
  };

  function frame(dt, t) {
    const k = still ? 1 : 1 - Math.exp(-dt * 7);
    st.at += (st.to - st.at) * k; if (Math.abs(st.to - st.at) < 1e-4) st.at = st.to;
    if (st.intro < 1) st.intro = Math.min(1, st.intro + dt / 2.1);
    st.form += (st.formTo - st.form) * (still ? 1 : 1 - Math.exp(-dt * 3.2)); st.done += (st.doneTo - st.done) * (still ? 1 : 1 - Math.exp(-dt * 3));
    ptr.x += (ptr.tx - ptr.x) * k; ptr.y += (ptr.ty - ptr.y) * k; ptr.on += (ptr.ton - ptr.on) * k; st.vel *= Math.exp(-dt * 5);

    const i0 = clamp(Math.floor(st.at), 0, stops.length - 1), i1 = Math.min(i0 + 1, stops.length - 1), P = clamp(st.at - i0);
    const sA = stops[i0], sB = stops[i1], first = st.intro < 1 && st.at < .02;
    const A = first ? scatter : shape(sA.shape), C = first ? shape(sA.shape) : shape(sB.shape), pp = first ? st.intro : P;
    if (first) { qA.identity(); pA.x = pA.y = 0; pA.s = 1; poseOf(sA, C, qB, t, pB); } else { poseOf(sA, A, qA, t, pA); poseOf(sB, C, qB, t, pB); }

    ground.uniforms.a.value.copy(srgb[sA.ground]); ground.uniforms.b.value.copy(srgb[sB.ground]); ground.uniforms.p.value = first || sA.ground === sB.ground ? 0 : clamp((P - .12) / .76);
    ground.uniforms.m.value.set(ptr.x, ptr.y); wallShadow.material.opacity = [sA, sB][Math.round(P)].ground === 'light' ? .2 : .36;

    const px = ptr.x * viewW / 2, py = ptr.y * viewH / 2, rad = viewH * .1, flash = (P > .5 ? C : A).sh?.flash === S.PAPER ? cW : cR;
    for (let j = shocks.length - 1; j >= 0; j--) if ((shocks[j].t += dt) > 1.6) shocks.splice(j, 1);
    const M = B.m.instanceMatrix.array, D = B.dim.array, G = B.glow.array, Q = B.m.instanceColor.array;
    const spread = first ? 1.5 : .9;

    for (let i = 0; i < N; i++) {
      const a3 = i * 3, a4 = i * 4, r = i * 6;
      const delay = first ? C.up[i] * .6 + R[r] * .4 : C.up[i] * .55 + R[r] * .45;
      let e = clamp(pp * (1 + spread) - delay * spread); e = first ? 1 - (1 - e) ** 4 : smooth(smooth(e));
      const mid = first ? 0 : Math.sin(Math.PI * e);

      load(i, t, A, pA, qA, va, qa); const s1 = L.s, g1 = L.g, w1 = L.w; load(i, t, C, pB, qB, vb, qb); const s2 = L.s, g2 = L.g, w2 = L.w;
      va.lerp(vb, e); qa.slerp(qb, e);
      if (mid > .001) {
        va.x += (R[r + 1] - .5) * mid * viewH * .42; va.y += (R[r + 2] - .5) * mid * viewH * .34; va.z += (.15 + R[r + 3]) * mid * 13;
        qs.setFromAxisAngle(ax.set(R[r + 1] - .5, R[r + 2] - .5, R[r + 3] - .5).normalize(), e * Math.PI * 2 * (R[r + 4] > .5 ? 1 : -1)); qa.multiply(qs);
      }
      let hot = 0;
      if (ptr.on > .01) { const dx = va.x - px, dy = va.y - py, f = Math.exp(-(dx * dx + dy * dy) / (rad * rad)) * ptr.on * (1 - mid); va.z += f * 2.6; hot = f; }
      for (const k of shocks) { const dx = va.x - k.x, dy = va.y - k.y, d = Math.hypot(dx, dy), u = (d - k.t * 34) / 2.6, f = Math.exp(-u * u) * (1 - k.t / 1.6) * k.p; va.z += f * 5; hot = Math.max(hot, f); }

      const d1 = s1 * (1 - w1 * .45), d2 = s2 * (1 - w2 * .45);
      D[a3] = A.dim[a3] * d1 * (1 - e) + C.dim[a3] * d2 * e; D[a3 + 1] = A.dim[a3 + 1] * d1 * (1 - e) + C.dim[a3 + 1] * d2 * e; D[a3 + 2] = A.dim[a3 + 2] * d1 * (1 - e) + C.dim[a3 + 2] * d2 * e;
      mat.compose(va, qa, one).toArray(M, i * 16);
      hot = clamp(hot * 1.15);
      const f = w1 * (1 - e) + w2 * e, dn = (A.k[i] >= 0 || C.k[i] >= 0) ? st.done * .94 : 0;
      for (let c = 0; c < 3; c++) {
        let v = A.col[a3 + c] * (1 - e) + C.col[a3 + c] * e; if (f) v *= 1 - f * .9;
        const red = c ? (c === 1 ? cR.g : cR.b) : cR.r, fl = c ? (c === 1 ? flash.g : flash.b) : flash.r;
        v += (red - v) * dn; Q[a3 + c] = v + (fl - v) * hot;
      }
      G[i] = g1 * (1 - e) + g2 * e + hot * .25;
    }
    for (const a of [B.m.instanceMatrix, B.m.instanceColor, B.dim, B.glow]) a.needsUpdate = true;

    // loose blocks in the air, pushed by the scroll
    drift += dt * .012 + st.vel * dt * .25; const gr = [sA, sB][Math.round(P)].ground, dc = debCol[gr], rp = place([sA, sB][Math.round(P)].place);
    deb.forEach((d, i) => {
      const y = ((d.y + drift * (1 + d.z * .05)) % 1 + 1) % 1, wide = 1 + d.z * -.012;
      va.set(d.x * viewW * 1.1 * wide, (y - .5) * viewH * 1.25 * wide, d.z); qa.setFromAxisAngle(ax.set(d.x, .4, d.c - .5).normalize(), d.r + (still ? 0 : t * d.v));
      mat.compose(va, qa, one).toArray(F.m.instanceMatrix.array, i * 16);
      // at rest they stay around the shape and off the words; between shapes they fill the air
      const near = Math.max(Math.abs(va.x - rp.x) / (rp.w * .62), Math.abs(va.y - rp.y) / (rp.h * .62));
      d.a += ((near < 1 ? 1 : Math.sin(Math.PI * P) ** 2) - d.a) * k; const s = d.s * d.a * (first ? st.intro : 1) * (portrait ? .7 : 1); F.dim.array.fill(s, i * 3, i * 3 + 3); F.m.instanceColor.array.set(dc[d.c > .4 ? 0 : 1], i * 3);
    });
    F.m.instanceMatrix.needsUpdate = F.m.instanceColor.needsUpdate = F.dim.needsUpdate = true;
    renderer.render(scene, cam);
  }

  // step the quality down on slow devices
  let slow = 0, seen = 0;
  function watch(dt) { if (++seen < 50 || dt > .2) return; slow = slow * .95 + (dt > .024 ? 1 : 0) * .05; if (slow > .6) { slow = 0; seen = 0; if (ratio > 1) { ratio = Math.max(1, ratio - .4); setRatio(); renderer.setSize(W, H, false); } else if (key.shadow.mapSize.x > 1024) { key.shadow.mapSize.set(1024, 1024); key.shadow.map?.dispose(); key.shadow.map = null; } } }

  let raf = 0, last = 0, clock = 0;
  const loop = now => { raf = requestAnimationFrame(loop); const dt = Math.min((now - last) / 1000, .05), real = (now - last) / 1000; last = now; if (!st.on || document.hidden) return; clock += dt; frame(dt, clock); watch(real); };

  const api = {
    st, resize, headline(px) { headline = px; },
    setStops(s) { stops = s; }, 
    start() { resize(); s0(); },
    once() { resize(); frame(.016, 2); },
    pointer(x, y, on) { ptr.tx = x / innerWidth * 2 - 1; ptr.ty = 1 - y / innerHeight * 2; ptr.ton = on ? 1 : 0; },
    shock(x, y, p = 1) { if (still) return; shocks.push({ x: (x / innerWidth - .5) * viewW, y: (.5 - y / innerHeight) * viewH, t: 0, p }); if (shocks.length > 4) shocks.shift(); },
    form(p) { st.formTo = p; }, done() { st.doneTo = 1; const r = place('form'); shocks.push({ x: r.x, y: r.y, t: 0, p: 1.4 }); },
    warm() { stops.forEach(s => shape(s.shape)); },
  };
  const s0 = () => { last = performance.now(); raf = requestAnimationFrame(loop); };
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); cancelAnimationFrame(raf); document.documentElement.classList.add('no-gl'); });
  return api;
}
