/* ============================================================
   XANDY DRIVE — 3D driving game (big screen / TV / laptop)
   Real-time 3D supercar, dusk circuit, phone remote support.
   ============================================================ */
import * as THREE from 'three';
import { GLTFLoader } from '../vendor/jsm/loaders/GLTFLoader.js';
import { DRACOLoader } from '../vendor/jsm/loaders/DRACOLoader.js';

/* ----------------------------- helpers ----------------------------- */
const clamp = THREE.MathUtils.clamp;
const lerp = THREE.MathUtils.lerp;
const $ = (id) => document.getElementById(id);

function toast(msg, ms = 2600) {
  const el = $('toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('show');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove('show'), ms);
}

/* ----------------------------- renderer ----------------------------- */
const canvas = $('scene');
const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.02;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.fog = new THREE.Fog(0x8a5a5e, 120, 620);

const camera = new THREE.PerspectiveCamera(62, window.innerWidth / window.innerHeight, 0.1, 1600);
camera.position.set(0, 4, -12);

window.addEventListener('resize', () => {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

/* ----------------------------- sky ----------------------------- */
const skyUniforms = {
  topColor: { value: new THREE.Color(0x0d1a3c) },
  horizonColor: { value: new THREE.Color(0xff8a4e) },
  bottomColor: { value: new THREE.Color(0x2a1a2c) },
  sunDir: { value: new THREE.Vector3(-0.62, 0.16, -0.42).normalize() },
  sunColor: { value: new THREE.Color(0xffd9a8) }
};
const sky = new THREE.Mesh(
  new THREE.SphereGeometry(900, 32, 18),
  new THREE.ShaderMaterial({
    uniforms: skyUniforms,
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    vertexShader: /* glsl */`
      varying vec3 vWorld;
      void main() {
        vec4 wp = modelMatrix * vec4(position, 1.0);
        vWorld = wp.xyz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: /* glsl */`
      varying vec3 vWorld;
      uniform vec3 topColor, horizonColor, bottomColor, sunDir, sunColor;
      void main() {
        vec3 d = normalize(vWorld);
        float h = d.y;
        vec3 col = mix(horizonColor, topColor, smoothstep(0.02, 0.55, h));
        col = mix(bottomColor, col, smoothstep(-0.15, 0.02, h));
        float sun = pow(max(dot(d, sunDir), 0.0), 42.0);
        float glow = pow(max(dot(d, sunDir), 0.0), 5.0);
        col += sunColor * (sun * 1.25 + glow * 0.30);
        gl_FragColor = vec4(col, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`
  })
);
sky.frustumCulled = false;
scene.add(sky);

/* environment reflections from the sky (so the car paint looks real) */
const pmrem = new THREE.PMREMGenerator(renderer);
const envScene = new THREE.Scene();
envScene.add(sky.clone());
scene.environment = pmrem.fromScene(envScene, 0.06).texture;

/* ----------------------------- lights ----------------------------- */
const sun = new THREE.DirectionalLight(0xffb37a, 2.7);
sun.position.set(-70, 55, -45);
sun.castShadow = true;
sun.shadow.mapSize.set(2048, 2048);
sun.shadow.camera.near = 1;
sun.shadow.camera.far = 220;
sun.shadow.camera.left = -45;
sun.shadow.camera.right = 45;
sun.shadow.camera.top = 45;
sun.shadow.camera.bottom = -45;
sun.shadow.bias = -0.00035;
sun.shadow.normalBias = 0.025;
scene.add(sun, sun.target);

scene.add(new THREE.HemisphereLight(0x6c7bd6, 0x3c2b20, 0.9));
const fill = new THREE.DirectionalLight(0x8899ff, 0.55);
fill.position.set(60, 40, 70);
scene.add(fill);

/* ----------------------------- track ----------------------------- */
const trackPoints = [];
for (let i = 0; i < 12; i++) {
  const a = (i / 12) * Math.PI * 2;
  const r = 96 + 22 * Math.sin(a * 2) + 12 * Math.cos(a * 3 + 0.8);
  trackPoints.push(new THREE.Vector3(Math.cos(a) * r, 0, Math.sin(a) * r));
}
const curve = new THREE.CatmullRomCurve3(trackPoints, true, 'catmullrom', 0.6);

const ROAD_HALF = 4.6;

function makeRoadTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#3b3b42';
  g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const v = Math.random() * 26 | 0;
    g.fillStyle = 'rgba(' + (58 + v) + ',' + (56 + v) + ',' + (62 + v) + ',0.24)';
    g.fillRect(Math.random() * 256, Math.random() * 256, 2 + Math.random() * 3, 2 + Math.random() * 3);
  }
  g.fillStyle = '#e9e6db';
  for (let y = 0; y < 256; y += 64) g.fillRect(123, y, 9, 36); // dashed centre line
  g.fillRect(12, 0, 6, 256);  // edge lines
  g.fillRect(238, 0, 6, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 62);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = renderer.capabilities.getMaxAnisotropy();
  return tex;
}

function ribbonGeometry(path, halfWidth, segments) {
  const pos = [], uv = [], idx = [], up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const p = path.getPointAt(t % 1);
    const tan = path.getTangentAt(t % 1).normalize();
    const side = new THREE.Vector3().crossVectors(tan, up).normalize();
    pos.push(p.x - side.x * halfWidth, 0.02, p.z - side.z * halfWidth);
    pos.push(p.x + side.x * halfWidth, 0.02, p.z + side.z * halfWidth);
    uv.push(0, t * 62, 1, t * 62);
    if (i < segments) {
      const a = i * 2;
      idx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2);
    }
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

const road = new THREE.Mesh(
  ribbonGeometry(curve, ROAD_HALF, 480),
  new THREE.MeshStandardMaterial({ map: makeRoadTexture(), roughness: 0.92, metalness: 0.06 })
);
road.receiveShadow = true;
scene.add(road);

/* start line */
{
  const p = curve.getPointAt(0);
  const tan = curve.getTangentAt(0).normalize();
  const line = new THREE.Mesh(
    new THREE.PlaneGeometry(ROAD_HALF * 1.9, 1.4),
    new THREE.MeshStandardMaterial({ color: 0xf2f0e8, roughness: 0.8 })
  );
  line.rotation.x = -Math.PI / 2;
  line.rotation.z = Math.atan2(tan.x, tan.z) + Math.PI / 2;
  line.position.set(p.x, 0.035, p.z);
  scene.add(line);
}

/* ground */
{
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(1400, 1400),
    new THREE.MeshStandardMaterial({ color: 0x27402a, roughness: 1, metalness: 0 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.02;
  ground.receiveShadow = true;
  scene.add(ground);
}

/* ---------------- cached track samples (nearest-point, laps, reset) ---------------- */
const SAMPLES = 360;
const samplePts = [], sampleTans = [];
for (let i = 0; i < SAMPLES; i++) {
  const t = i / SAMPLES;
  samplePts.push(curve.getPointAt(t));
  sampleTans.push(curve.getTangentAt(t).normalize());
}
function nearestSample(x, z) {
  let best = 0, bestD = Infinity;
  for (let i = 0; i < SAMPLES; i++) {
    const dx = samplePts[i].x - x, dz = samplePts[i].z - z;
    const d = dx * dx + dz * dz;
    if (d < bestD) { bestD = d; best = i; }
  }
  return { i: best, dist: Math.sqrt(bestD) };
}

/* ----------------------------- scenery ----------------------------- */
const colliders = []; // {x, z, r}

function makeBuildingTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 256;
  const g = c.getContext('2d');
  g.fillStyle = '#171a24';
  g.fillRect(0, 0, 128, 256);
  for (let y = 10; y < 246; y += 18) {
    for (let x = 8; x < 120; x += 16) {
      const lit = Math.random() < 0.42;
      g.fillStyle = lit ? (Math.random() < 0.5 ? '#ffc98a' : '#ffe0b0') : '#232838';
      g.fillRect(x, y, 10, 12);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function scatterScenery() {
  const buildingTex = makeBuildingTexture();
  const buildingMat = new THREE.MeshStandardMaterial({
    map: buildingTex, emissiveMap: buildingTex, emissive: 0xffb267, emissiveIntensity: 0.5,
    roughness: 0.86, metalness: 0.12
  });
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x5c4030, roughness: 1 });
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x2c5230, roughness: 1, flatShading: true });
  const lampPoleMat = new THREE.MeshStandardMaterial({ color: 0x2a2d36, roughness: 0.7, metalness: 0.55 });
  const lampHeadMat = new THREE.MeshStandardMaterial({ color: 0xffe6b8, emissive: 0xffd9a0, emissiveIntensity: 2.2, roughness: 0.5 });
  const coneMat = new THREE.MeshStandardMaterial({ color: 0xff6a1f, roughness: 0.65 });

  const rand = (a, b) => a + Math.random() * (b - a);
  let tries = 0;

  // buildings (outside + inside the loop)
  let placed = 0;
  while (placed < 56 && tries++ < 900) {
    const ang = Math.random() * Math.PI * 2;
    const rad = Math.random() < 0.55 ? rand(150, 300) : rand(16, 58);
    const x = Math.cos(ang) * rad, z = Math.sin(ang) * rad;
    const n = nearestSample(x, z);
    if (n.dist < 26) continue;
    const w = rand(9, 20), d = rand(9, 20), h = rand(9, 42);
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), buildingMat);
    b.position.set(x, h / 2, z);
    b.rotation.y = Math.random() * Math.PI;
    b.castShadow = true;
    b.receiveShadow = true;
    scene.add(b);
    colliders.push({ x, z, r: Math.max(w, d) * 0.62 });
    placed++;
  }

  // trees
  const trunkGeo = new THREE.CylinderGeometry(0.26, 0.38, 2.4, 6);
  const leafGeo = new THREE.ConeGeometry(2.3, 6.2, 7);
  placed = 0; tries = 0;
  while (placed < 90 && tries++ < 1400) {
    const ang = Math.random() * Math.PI * 2;
    const rad = rand(28, 320);
    const x = Math.cos(ang) * rad, z = Math.sin(ang) * rad;
    const n = nearestSample(x, z);
    if (n.dist < 13) continue;
    const trunk = new THREE.Mesh(trunkGeo, trunkMat);
    trunk.position.set(x, 1.2, z);
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    const s = rand(0.8, 1.5);
    leaf.position.set(x, 2.4 + 3.1 * s * 0.72, z);
    leaf.scale.setScalar(s);
    trunk.castShadow = leaf.castShadow = true;
    scene.add(trunk, leaf);
    colliders.push({ x, z, r: 0.9 });
    placed++;
  }

  // street lamps along the track
  const poleGeo = new THREE.CylinderGeometry(0.09, 0.13, 6.2, 6);
  const armGeo = new THREE.BoxGeometry(0.12, 0.12, 1.9);
  const headGeo = new THREE.BoxGeometry(0.55, 0.16, 1.0);
  for (let i = 0; i < 22; i++) {
    const t = (i / 22 + 0.011) % 1;
    const p = curve.getPointAt(t);
    const tan = curve.getTangentAt(t).normalize();
    const side = new THREE.Vector3(-tan.z, 0, tan.x).normalize().multiplyScalar(i % 2 ? 7.4 : -7.4);
    const x = p.x + side.x, z = p.z + side.z;
    const pole = new THREE.Mesh(poleGeo, lampPoleMat);
    pole.position.set(x, 3.1, z);
    pole.castShadow = true;
    const arm = new THREE.Mesh(armGeo, lampPoleMat);
    arm.position.set(x, 6.1, z);
    const head = new THREE.Mesh(headGeo, lampHeadMat);
    head.position.set(x, 6.0, z);
    scene.add(pole, arm, head);
    colliders.push({ x, z, r: 0.35 });
  }

  // traffic cones on one chicane
  const coneGeo = new THREE.ConeGeometry(0.3, 0.85, 8);
  for (let i = 0; i < 16; i++) {
    const t = (0.30 + i * 0.0065) % 1;
    const p = curve.getPointAt(t);
    const tan = curve.getTangentAt(t).normalize();
    const side = new THREE.Vector3(-tan.z, 0, tan.x).normalize()
      .multiplyScalar((i % 2 ? 1 : -1) * (2.1 + (i % 3) * 0.5));
    const cone = new THREE.Mesh(coneGeo, coneMat);
    cone.position.set(p.x + side.x, 0.43, p.z + side.z);
    cone.castShadow = true;
    scene.add(cone);
    colliders.push({ x: p.x + side.x, z: p.z + side.z, r: 0.32 });
  }
}
scatterScenery();

/* ----------------------------- glow sprites ----------------------------- */
function glowTexture(inner, outer) {
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const g = c.getContext('2d');
  const grad = g.createRadialGradient(64, 64, 4, 64, 64, 64);
  grad.addColorStop(0, inner);
  grad.addColorStop(1, outer);
  g.fillStyle = grad;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(c);
}
function makeGlow(color, size) {
  const spr = new THREE.Sprite(new THREE.SpriteMaterial({
    map: glowTexture(color, 'rgba(0,0,0,0)'),
    blending: THREE.AdditiveBlending,
    depthWrite: false,
    transparent: true
  }));
  spr.scale.setScalar(size);
  return spr;
}

/* ----------------------------- car ----------------------------- */
const carGroup = new THREE.Group();
scene.add(carGroup);

const wheels = [];      // {node, pivot, base, front, radius}
let spinSign = -1;      // +1 / -1 rolling rotation direction
let carReady = false;

const bodyMaterial = new THREE.MeshPhysicalMaterial({
  color: 0xd92b2b, metalness: 0.9, roughness: 0.36, clearcoat: 1, clearcoatRoughness: 0.06
});
bodyMaterial.name = 'Paint';
const detailsMaterial = new THREE.MeshStandardMaterial({ color: 0xf0f0f2, metalness: 1, roughness: 0.4 });
const glassMaterial = new THREE.MeshPhysicalMaterial({
  color: 0x222a33, metalness: 0.2, roughness: 0.06, transparent: true, opacity: 0.46
});
glassMaterial.name = 'Glass';

/* headlight / brakelight glow sprites (attached in carGroup space; car faces +Z) */
const headGlows = [makeGlow('rgba(255,232,190,0.85)', 1.35), makeGlow('rgba(255,232,190,0.85)', 1.35)];
const tailGlows = [makeGlow('rgba(255,60,30,0.8)', 1.0), makeGlow('rgba(255,60,30,0.8)', 1.0)];
headGlows[0].position.set(0.72, 0.78, 2.05);
headGlows[1].position.set(-0.72, 0.78, 2.05);
tailGlows[0].position.set(0.66, 0.84, -2.12);
tailGlows[1].position.set(-0.66, 0.84, -2.12);
headGlows.forEach((g) => { g.material.opacity = 0.55; });
tailGlows.forEach((g) => { g.material.opacity = 0.35; });
carGroup.add(...headGlows, ...tailGlows);

/* ----------------------------- supercar catalogue ----------------------------- */
/* Real licensed-model glbs only — the procedural fallback is player-only and
   NEVER spawns as a rival (no cartoon cars on the track). */
const CARS = [
  {
    id: 'ferrari', label: 'Ferrari 458 Italia', url: './models/ferrari.glb', flip: true, spinSign: -1,
    top: 62, boostTop: 78, accel: 15, boost: 21, steerMult: 1,
    palette: [0xd92b2b, 0x1c2733, 0xe8e9ec, 0x2b5fd9, 0xf2b33d, 0x141519]
  },
  {
    id: 'r8', label: 'Audi R8 V10 Plus', url: './models/audi_r8.glb', flip: false, spinSign: 1,
    top: 64, boostTop: 80, accel: 16, boost: 22, steerMult: 0.98,
    palette: [0xbdc3c9, 0x14224a, 0xd92b2b, 0x1c1d22, 0xf2f2f4, 0x1f7a4d]
  },
  {
    id: 'chiron', label: 'Bugatti Chiron', url: './models/bugatti_chiron.glb', flip: false, spinSign: 1,
    top: 70, boostTop: 88, accel: 18, boost: 24, steerMult: 0.92,
    palette: [0x16223d, 0xc9ced6, 0x2b5fd9, 0x6e1420, 0x101114]
  },
  {
    id: 'camaro', label: 'Chevrolet Camaro SS', url: './models/camaro_ss.glb', flip: false, spinSign: 1,
    top: 58, boostTop: 72, accel: 14, boost: 20, steerMult: 1.08,
    palette: [0xe2a233, 0x141519, 0xd92b2b, 0xe8e9ec, 0x2b3a52]
  }
];

const carTemplates = new Map();   // id -> processed template
let activeCar = CARS[0];
let carIndex = 0;
let carTemplate = null;           // active processed template {mounted, obj, flip, wheels, spinSign, paint, secondary}

/* ----------------------------- model processing ----------------------------- */
function processCarModel(model, cfg) {
  model.traverse((o) => { if (o.isMesh) o.castShadow = true; });

  const T = {
    id: cfg.id,
    obj: model,
    mounted: null,
    flip: !!cfg.flip,
    wheels: [],
    spinSign: cfg.spinSign != null ? cfg.spinSign : 1,
    paint: [],
    secondary: [],
    glass: [],
    head: [],
    tail: [],
    ferrari: false
  };

  // classify materials by name (works for the supercar pack + our shared mats)
  const seen = new Set();
  model.traverse((o) => {
    if (!o.isMesh || !o.material || seen.has(o.material)) return;
    seen.add(o.material);
    const name = (o.material.name || '').toLowerCase();
    if (name === 'paint') T.paint.push(o.material);
    else if (/secondary/.test(name)) T.secondary.push(o.material);
    else if (/glass/.test(name)) T.glass.push(o.material);
    else if (/headlight/.test(name)) T.head.push(o.material);
    else if (/taillight|brakelight/.test(name)) T.tail.push(o.material);
  });
  T.glass.forEach((m) => {
    m.transparent = true;
    if (m.opacity == null || m.opacity > 0.7) m.opacity = 0.5;
    m.needsUpdate = true;
  });
  T.head.forEach((m) => {
    if (m.emissive) { m.emissive.setHex(0xffd9a0); m.emissiveIntensity = 1.1; }
  });
  T.tail.forEach((m) => {
    if (m.emissive) { m.emissive.setHex(0xff2a1a); m.emissiveIntensity = 0.9; }
  });

  // wheels: pack format (Wheel_XX pivots with *_Spin children) or ferrari format
  const found = [];
  model.traverse((o) => {
    const n = (o.name || '').toLowerCase();
    if (/spin/.test(n)) return;
    if (!/^wheel_(f|r)(l|r)/.test(n)) return;
    const front = n.startsWith('wheel_f');
    const spinChild = o.children.find((c) => /spin/.test((c.name || '').toLowerCase()));
    if (spinChild) found.push({ pivot: o, node: spinChild, front, wrap: false });
    else if (/^wheel_(fl|fr|rl|rr)$/.test(n)) found.push({ pivot: null, node: o, front, wrap: true });
  });

  for (const f of found) {
    let pivot = f.pivot;
    if (f.wrap) {
      // ferrari: wrap the wheel group in a steering pivot
      const node = f.node;
      const parent = node.parent;
      pivot = new THREE.Group();
      pivot.position.copy(node.position);
      pivot.rotation.copy(node.rotation);
      parent.add(pivot);
      node.position.set(0, 0, 0);
      node.rotation.set(0, 0, 0);
      pivot.add(node);
    }
    // wheel radius from the spin mesh bounds
    let radius = 0.345;
    try {
      const box = new THREE.Box3().setFromObject(f.node);
      const s = new THREE.Vector3();
      box.getSize(s);
      const r = Math.max(s.x, s.y, s.z) / 2;
      if (r > 0.15 && r < 0.6) radius = r;
    } catch (e) { /* keep default */ }
    T.wheels.push({ node: f.node, pivot, base: f.node.rotation.x, front: f.front, radius });
  }

  // wheelbase + mounting
  model.updateWorldMatrix(true, true);
  if (T.wheels.length >= 4) {
    const fp = new THREE.Vector3(), rp = new THREE.Vector3();
    const front = T.wheels.find((w) => w.front), rear = T.wheels.find((w) => !w.front);
    if (front && rear) {
      front.pivot.getWorldPosition(fp);
      rear.pivot.getWorldPosition(rp);
      T.wheelbase = Math.abs(fp.z - rp.z) || Math.hypot(fp.x - rp.x, fp.z - rp.z);
    }
  }
  if (!T.wheelbase) T.wheelbase = 2.7;

  if (cfg.flip) {
    const modelFix = new THREE.Group();
    modelFix.rotation.y = Math.PI;
    modelFix.add(model);
    T.mounted = modelFix;
    T.ferrari = true;
  } else {
    T.mounted = model;
  }
  return T;
}

function setModelColor(hex) {
  const t = carTemplate;
  if (!t) return;
  t.paint.forEach((m) => m.color.setHex(hex));
  if (t.secondary.length) {
    const c = new THREE.Color(hex).multiplyScalar(0.32);
    t.secondary.forEach((m) => m.color.copy(c));
  }
}

function makeRivalObj(t, hex) {
  const outer = new THREE.Group();
  const inner = t.obj.clone(true);
  inner.traverse((o) => {
    if (!o.isMesh) return;
    o.castShadow = true;
    const name = (o.material && o.material.name || '').toLowerCase();
    if (name === 'paint' || (t.ferrari && o.name === 'body')) {
      o.material = o.material.clone();
      o.material.color.setHex(hex);
    } else if (/secondary/.test(name)) {
      o.material = o.material.clone();
      o.material.color.copy(new THREE.Color(hex).multiplyScalar(0.32));
    }
  });
  inner.rotation.y = t.flip ? Math.PI : 0;
  outer.add(inner);
  return outer;
}

function buildFallbackCar() {
  // Procedural stand-in — PLAYER ONLY if every real model fails to load.
  const g = new THREE.Group();
  const add = (geo, mat, x, y, z) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    g.add(m);
    return m;
  };
  const darkMat = new THREE.MeshStandardMaterial({ color: 0x15161a, roughness: 0.6, metalness: 0.5 });
  // built facing +Z (front of the car = +Z, matching carGroup travel direction)
  add(new THREE.BoxGeometry(2.0, 0.62, 4.4), bodyMaterial, 0, 0.62, 0);
  add(new THREE.BoxGeometry(1.72, 0.55, 2.1), bodyMaterial, 0, 1.16, -0.25);
  add(new THREE.BoxGeometry(1.62, 0.42, 1.6), glassMaterial, 0, 1.32, -0.18);
  add(new THREE.BoxGeometry(2.05, 0.16, 0.5), darkMat, 0, 0.42, 2.16);   // front splitter
  add(new THREE.BoxGeometry(2.05, 0.16, 0.5), darkMat, 0, 0.42, -2.16);  // rear diffuser
  const hl = new THREE.MeshStandardMaterial({ color: 0xfff4dd, emissive: 0xffe9c4, emissiveIntensity: 2.4 });
  const tl = new THREE.MeshStandardMaterial({ color: 0xff2a1a, emissive: 0xff2a1a, emissiveIntensity: 1.6 });
  add(new THREE.BoxGeometry(0.5, 0.16, 0.1), hl, 0.66, 0.82, 2.22);
  add(new THREE.BoxGeometry(0.5, 0.16, 0.1), hl, -0.66, 0.82, 2.22);
  add(new THREE.BoxGeometry(0.62, 0.14, 0.1), tl, 0.62, 0.86, -2.22);
  add(new THREE.BoxGeometry(0.62, 0.14, 0.1), tl, -0.62, 0.86, -2.22);

  const wheelGeo = new THREE.CylinderGeometry(0.37, 0.37, 0.28, 18);
  const wheelMat = new THREE.MeshStandardMaterial({ color: 0x101114, roughness: 0.85 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xb9bcc4, metalness: 1, roughness: 0.35 });
  const spots = [
    { x: 0.88, z: 1.42, front: true }, { x: -0.88, z: 1.42, front: true },
    { x: 0.88, z: -1.42, front: false }, { x: -0.88, z: -1.42, front: false }
  ];
  const T = {
    id: 'fallback', obj: g, mounted: g, flip: false, wheels: [], spinSign: 1,
    paint: [bodyMaterial], secondary: [], glass: [], head: [], tail: [], ferrari: false, wheelbase: 2.84
  };
  for (const s of spots) {
    const pivot = new THREE.Group();
    pivot.position.set(s.x, 0.37, s.z);
    const wheel = new THREE.Group();
    const tyre = new THREE.Mesh(wheelGeo, wheelMat);
    tyre.rotation.z = Math.PI / 2;
    tyre.castShadow = true;
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.30, 12), rimMat);
    rim.rotation.z = Math.PI / 2;
    wheel.add(tyre, rim);
    pivot.add(wheel);
    g.add(pivot);
    T.wheels.push({ node: wheel, pivot, base: 0, front: s.front, radius: 0.37 });
  }
  carTemplates.set('fallback', T);
  installPlayerCar(T);
  carReady = true;
}

function installPlayerCar(T) {
  // detach the previous body (keep blob + glow sprites), mount the new one
  if (carTemplate && carTemplate.mounted && carTemplate.mounted.parent === carGroup) {
    carGroup.remove(carTemplate.mounted);
  }
  carGroup.add(T.mounted);
  carTemplate = T;
  wheels.length = 0;
  T.wheels.forEach((w) => wheels.push(w));
  spinSign = T.spinSign;
  setModelColor(activeCar.palette[0]);
  const chip = $('car-name');
  if (chip) chip.textContent = (T.id === 'fallback') ? 'Backup car' : activeCar.label;
}

/* ----------------------------- car loading ----------------------------- */
const manager = new THREE.LoadingManager();
const progressEl = $('load-progress-fill');
const progressTxt = $('load-progress-text');
manager.onProgress = (url, loaded, total) => {
  const pct = total ? Math.round((loaded / total) * 100) : 50;
  if (progressEl) progressEl.style.width = pct + '%';
  if (progressTxt) progressTxt.textContent = pct + '%';
};

const dracoLoader = new DRACOLoader().setDecoderPath('./vendor/draco/');
const gltfLoader = new GLTFLoader(manager);
gltfLoader.setDRACOLoader(dracoLoader);

function loadCarGLB(cfg) {
  return new Promise((resolve, reject) => {
    let settled = false;
    const timer = setTimeout(() => {
      if (!settled) { settled = true; reject(new Error('timeout ' + cfg.id)); }
    }, 15000);
    try {
      gltfLoader.load(cfg.url, (gltf) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        try { resolve(processCarModel(gltf.scene, cfg)); }
        catch (e) { reject(e); }
      }, undefined, (err) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        reject(err || new Error('load ' + cfg.id));
      });
    } catch (e) {
      if (!settled) { settled = true; clearTimeout(timer); reject(e); }
    }
  });
}

let carDone = false;
function finishWithFallback() {
  if (carDone) return;
  carDone = true;
  buildFallbackCar();
  hideLoading();
  toast('Using the backup car — models could not load.');
}

async function startCars() {
  try {
    const T = await loadCarGLB(CARS[0]);
    carDone = true;
    carTemplates.set(CARS[0].id, T);
    installPlayerCar(T);
    carReady = true;
    hideLoading();
    toast(CARS[0].label + ' loaded ✓');
  } catch (e) {
    finishWithFallback();
    return;
  }
  // background-load the rest of the garage (sequential — gentle on mobile)
  (async () => {
    for (let i = 1; i < CARS.length; i++) {
      const cfg = CARS[i];
      try {
        const T = await loadCarGLB(cfg);
        carTemplates.set(cfg.id, T);
        upgradeRivalFor(cfg.id, T);
        // if the player is stuck on the backup car, adopt the first real car
        if (carTemplate && carTemplate.id === 'fallback') {
          activeCar = cfg;
          carIndex = i;
          installPlayerCar(T);
          spawnRivals();
          toast(cfg.label + ' ready ✓');
        }
      } catch (e) { /* skip this car */ }
    }
  })();
}
startCars();

function hideLoading() {
  spawnRivals();
  const el = $('loading');
  if (el) el.classList.add('done');
}

/* ----------------------------- rival cars (AI traffic on the loop) ----------------------------- */
const rivals = [];
const trackLen = curve.getLength();

function spawnRivals() {
  // Real licensed models only — the procedural fallback NEVER becomes a rival.
  if (!carTemplate || carTemplate.id === 'fallback' || rivals.length) return;
  const colors = [0x2b5fd9, 0xd8dde6, 0x1b1e24];
  for (let i = 0; i < 3; i++) {
    // each rival adopts one of the other real cars as soon as it finishes loading
    const wantCfg = CARS[(i + 1) % CARS.length];
    const t = carTemplates.get(wantCfg.id) || carTemplate;
    const outer = makeRivalObj(t, colors[i]);
    scene.add(outer);
    const collider = { x: 0, z: 0, r: 1.6 };
    colliders.push(collider);
    rivals.push({
      group: outer, collider, wantId: wantCfg.id, color: colors[i],
      t: 0.22 + i * 0.26,
      speed: 13.5 + i * 2.2,
      lane: i % 2 ? 2.1 : -2.1
    });
  }
}

function upgradeRivalFor(id, t) {
  const r = rivals.find((x) => x.wantId === id);
  if (!r) return;
  const outer = makeRivalObj(t, r.color);
  outer.position.copy(r.group.position);
  outer.rotation.copy(r.group.rotation);
  scene.remove(r.group);
  scene.add(outer);
  r.group = outer;
}

function updateRivals(dt) {
  for (const r of rivals) {
    r.t += (r.speed * dt) / trackLen;
    if (r.t >= 1) r.t -= 1;
    const p = curve.getPointAt(r.t);
    const tan = curve.getTangentAt(r.t).normalize();
    const x = p.x - tan.z * r.lane;
    const z = p.z + tan.x * r.lane;
    r.group.position.set(x, 0, z);
    r.group.rotation.y = Math.atan2(tan.x, tan.z);
    r.collider.x = x;
    r.collider.z = z;
  }
}

/* ----------------------------- minimap ----------------------------- */
const mapCanvas = $('minimap');
const mapCtx = mapCanvas ? mapCanvas.getContext('2d') : null;
const mapFit = { minX: 0, minZ: 0, scale: 1, ox: 0, oz: 0 };

function buildMapPts() {
  if (!mapCanvas) return;
  let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity;
  for (const p of samplePts) {
    minX = Math.min(minX, p.x); maxX = Math.max(maxX, p.x);
    minZ = Math.min(minZ, p.z); maxZ = Math.max(maxZ, p.z);
  }
  const pad = 16;
  const w = mapCanvas.width - pad * 2, h = mapCanvas.height - pad * 2;
  const scale = Math.min(w / (maxX - minX), h / (maxZ - minZ));
  mapFit.minX = minX; mapFit.minZ = minZ;
  mapFit.scale = scale;
  mapFit.ox = pad + (w - (maxX - minX) * scale) / 2;
  mapFit.oz = pad + (h - (maxZ - minZ) * scale) / 2;
}
buildMapPts();

function mapPos(x, z) {
  return [mapFit.ox + (x - mapFit.minX) * mapFit.scale, mapFit.oz + (z - mapFit.minZ) * mapFit.scale];
}

function drawMinimap() {
  if (!mapCtx) return;
  const w = mapCanvas.width, h = mapCanvas.height;
  mapCtx.clearRect(0, 0, w, h);
  mapCtx.beginPath();
  for (let i = 0; i < samplePts.length; i++) {
    const [x, y] = mapPos(samplePts[i].x, samplePts[i].z);
    if (i === 0) mapCtx.moveTo(x, y); else mapCtx.lineTo(x, y);
  }
  mapCtx.closePath();
  mapCtx.strokeStyle = 'rgba(217,178,106,0.85)';
  mapCtx.lineWidth = 6;
  mapCtx.stroke();
  mapCtx.strokeStyle = 'rgba(20,24,34,0.9)';
  mapCtx.lineWidth = 2.5;
  mapCtx.stroke();

  for (const r of rivals) {
    const [x, y] = mapPos(r.group.position.x, r.group.position.z);
    mapCtx.beginPath();
    mapCtx.arc(x, y, 3.6, 0, Math.PI * 2);
    mapCtx.fillStyle = '#6ea8ff';
    mapCtx.fill();
  }

  const [px, py] = mapPos(car.pos.x, car.pos.z);
  mapCtx.save();
  mapCtx.translate(px, py);
  mapCtx.rotate(Math.PI - car.heading); // map +Y = world +Z, so up-screen is world -Z
  mapCtx.beginPath();
  mapCtx.moveTo(0, -7);
  mapCtx.lineTo(5, 5);
  mapCtx.lineTo(-5, 5);
  mapCtx.closePath();
  mapCtx.fillStyle = '#d9b26a';
  mapCtx.fill();
  mapCtx.restore();
}

/* ----------------------------- input ----------------------------- */
const input = { steer: 0, throttle: 0, brake: 0, boost: false, handbrake: false, look: 0 };
const phone = { steer: 0, throttle: 0, brake: 0, boost: false, handbrake: false, look: 0, last: 0 };
const keys = Object.create(null);

window.addEventListener('keydown', (e) => {
  const k = e.key.toLowerCase();
  if ([' ', 'arrowup', 'arrowdown', 'arrowleft', 'arrowright'].includes(k)) e.preventDefault();
  keys[k] = true;
  if (k === 'r') resetCar();
  if (k === 'c') cycleColor();
  if (k === 'v') cycleCamera();
  if (k === 'h') playHorn();
  if (k === 'e') changeCar(1);
  if (k === 'q') changeCar(-1);
});
window.addEventListener('keyup', (e) => { keys[e.key.toLowerCase()] = false; });
function clearKeys() { for (const k in keys) keys[k] = false; }
window.addEventListener('blur', clearKeys);
document.addEventListener('visibilitychange', () => { if (document.hidden) clearKeys(); });

function readKeyboard() {
  const up = keys['w'] || keys['arrowup'];
  const down = keys['s'] || keys['arrowdown'];
  const left = keys['a'] || keys['arrowleft'];
  const right = keys['d'] || keys['arrowright'];
  return {
    steer: (right ? 1 : 0) - (left ? 1 : 0),
    throttle: up ? 1 : 0,
    brake: down ? 1 : 0,
    boost: !!keys['shift'],
    handbrake: !!keys[' '],
    look: 0
  };
}

function activeInput() {
  // Phone wins while it is streaming; keyboard otherwise.
  if (phone.last && performance.now() - phone.last < 2500) {
    return {
      steer: phone.steer, throttle: phone.throttle, brake: phone.brake,
      boost: phone.boost, handbrake: phone.handbrake, look: phone.look
    };
  }
  return readKeyboard();
}

/* ----------------------------- networking ----------------------------- */
const netStatusEl = $('net-status');
const roomCodeEl = $('room-code');
const pairUrlEl = $('pair-url');
const qrEl = $('qr');

function setNetStatus(kind, msg) {
  if (!netStatusEl) return;
  netStatusEl.dataset.kind = kind;
  const labels = {
    creating: 'Creating room…',
    ready: 'Waiting for phone…',
    connecting: 'Phone connecting…',
    connected: 'Phone connected ✓',
    error: msg || 'Connection problem'
  };
  netStatusEl.textContent = msg && kind === 'error' ? msg : (labels[kind] || msg || '');
  if (kind === 'connected') toast('Phone connected — you are driving!');
}

const controlUrl = () => new URL('control.html', location.href).href;

function drawQR(code) {
  if (!qrEl || typeof qrcode === 'undefined') return;
  try {
    const qr = qrcode(0, 'M');
    qr.addData(controlUrl() + '#' + code);
    qr.make();
    qrEl.innerHTML = qr.createSvgTag({ cellSize: 3, margin: 0, scalable: true });
  } catch (e) { /* ignore */ }
}

let host = null;
function startHosting() {
  if (typeof CarNet === 'undefined') {
    setNetStatus('error', 'Networking library failed to load.');
    return;
  }
  host = CarNet.host({
    onCode: (code) => {
      if (roomCodeEl) roomCodeEl.textContent = code;
      if (pairUrlEl) pairUrlEl.textContent = controlUrl().replace(/^https?:\/\//, '') + '#' + code;
      drawQR(code);
    },
    onStatus: setNetStatus,
    onStage: (text) => {
      const el = $('net-stage');
      if (el) el.textContent = text || '';
    },
    onInput: (msg) => {
      phone.steer = clamp(msg.s || 0, -1, 1);
      phone.throttle = clamp(msg.th || 0, 0, 1);
      phone.brake = clamp(msg.br || 0, 0, 1);
      phone.look = clamp(msg.lk || 0, -1, 1);
      phone.boost = !!msg.b;
      phone.handbrake = !!msg.hb;
      phone.last = performance.now();
    },
    onCommand: (msg) => {
      if (msg.c === 'reset') { resetCar(); toast('Car reset (from phone)'); }
      else if (msg.c === 'color') { if (msg.v !== undefined) setCarColor(msg.v); else cycleColor(); }
      else if (msg.c === 'cam') cycleCamera();
      else if (msg.c === 'horn') playHorn();
      else if (msg.c === 'sound') setMuted(msg.v !== 1);
      else if (msg.c === 'glance') { glanceDir = msg.v || 0; glanceT = 1.15; }
      else if (msg.c === 'car') changeCar(msg.v || 1);
    },
    onLatency: (ms) => {
      const el = $('net-ping');
      if (el) el.textContent = ms + ' ms';
    }
  });
}
startHosting();

/* ----------------------------- audio (engine / tyres / horn) ----------------------------- */
let actx = null;
let muted = false;
let engOsc1, engOsc2, engGain, engFilter, squealGain;
let lastInp = { throttle: 0, steer: 0, handbrake: false, brake: 0 };

function ensureAudio() {
  if (actx) {
    if (actx.state === 'suspended') actx.resume();
    return true;
  }
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    actx = new AC();

    engFilter = actx.createBiquadFilter();
    engFilter.type = 'lowpass';
    engFilter.frequency.value = 500;
    engGain = actx.createGain();
    engGain.gain.value = 0;
    engOsc1 = actx.createOscillator();
    engOsc1.type = 'sawtooth';
    engOsc1.frequency.value = 60;
    engOsc2 = actx.createOscillator();
    engOsc2.type = 'square';
    engOsc2.frequency.value = 30;
    engOsc2.detune.value = -14;
    engOsc1.connect(engFilter);
    engOsc2.connect(engFilter);
    engFilter.connect(engGain);
    engGain.connect(actx.destination);
    engOsc1.start();
    engOsc2.start();

    // tyre squeal = filtered noise
    const bufSize = actx.sampleRate * 2;
    const buffer = actx.createBuffer(1, bufSize, actx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufSize; i++) data[i] = Math.random() * 2 - 1;
    const noise = actx.createBufferSource();
    noise.buffer = buffer;
    noise.loop = true;
    const squealFilter = actx.createBiquadFilter();
    squealFilter.type = 'bandpass';
    squealFilter.frequency.value = 1500;
    squealFilter.Q.value = 5;
    squealGain = actx.createGain();
    squealGain.gain.value = 0;
    noise.connect(squealFilter);
    squealFilter.connect(squealGain);
    squealGain.connect(actx.destination);
    noise.start();
    return true;
  } catch (e) {
    actx = null;
    return false;
  }
}

function setMuted(m) {
  muted = !!m;
  const el = $('btn-sound');
  if (el) el.textContent = muted ? '🔇 MUTED' : '🔊 SOUND';
  if (!muted) ensureAudio();
  if (actx) {
    const t = actx.currentTime;
    if (engGain) engGain.gain.setTargetAtTime(muted ? 0 : 0.05, t, 0.1);
    if (squealGain) squealGain.gain.setTargetAtTime(0, t, 0.1);
  }
}

function updateAudio(inp) {
  lastInp = inp || lastInp;
  if (!actx || !engGain) return;
  const kmh = Math.abs(car.speed) * 3.6;
  const gear = Math.min(5, Math.floor(kmh / 38));
  const rpm01 = clamp(0.22 + ((kmh - gear * 38) / 38) * 0.78, 0.12, 1);
  const t = actx.currentTime;
  const vol = muted ? 0 : 1;
  const baseFreq = 46 + rpm01 * 175;
  engOsc1.frequency.setTargetAtTime(baseFreq, t, 0.06);
  engOsc2.frequency.setTargetAtTime(baseFreq * 0.5, t, 0.06);
  engFilter.frequency.setTargetAtTime(220 + rpm01 * 2400 + (lastInp.throttle || 0) * 700, t, 0.09);
  engGain.gain.setTargetAtTime(vol * (0.030 + rpm01 * 0.070 + (lastInp.throttle || 0) * 0.045), t, 0.12);

  const slide = Math.abs(lastInp.steer || 0) * Math.min(Math.abs(car.speed) / 22, 1);
  const squeal = clamp((lastInp.handbrake && Math.abs(car.speed) > 6 ? 0.75 : 0) + slide * 0.55 - 0.12, 0, 1);
  squealGain.gain.setTargetAtTime(vol * squeal * 0.20, t, 0.08);
}

function playHorn() {
  if (!ensureAudio() || muted) return;
  const t = actx.currentTime;
  [423, 528].forEach((f) => {
    const o = actx.createOscillator();
    o.type = 'square';
    o.frequency.value = f;
    const g = actx.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(0.11, t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, t + 0.42);
    o.connect(g);
    g.connect(actx.destination);
    o.start(t);
    o.stop(t + 0.5);
  });
}

// browsers need a user gesture before audio — hook the first tap/key
window.addEventListener('pointerdown', () => ensureAudio(), { once: true });
window.addEventListener('keydown', () => ensureAudio(), { once: true });

/* ----------------------------- car state ----------------------------- */
const car = {
  pos: new THREE.Vector3(0, 0, 0),
  heading: 0,
  speed: 0,
  steer: 0
};
let wheelSpin = 0;
let lapIndex = 0, lap = 1, lapStart = performance.now(), prevSample = 0;
let camMode = 0; // 0 chase, 1 far, 2 close
let glanceDir = 0, glanceT = 0, camLookYaw = 0, glanceOffset = 0;
let lastRumble = 0;
let bestLap = 0;
try { bestLap = parseFloat(localStorage.getItem('xd_best_lap') || '0') || 0; } catch (e) { bestLap = 0; }

let colorIdx = 0;

function setCarColor(hex) {
  if (hex === undefined || hex === null) {
    const pal = activeCar.palette;
    hex = pal[Math.floor(Math.random() * pal.length)];
  } else if (typeof hex === 'string') {
    hex = parseInt(String(hex).replace('#', '0x'), 16);
  }
  setModelColor(hex);
}
function cycleColor() {
  colorIdx = (colorIdx + 1) % activeCar.palette.length;
  setModelColor(activeCar.palette[colorIdx]);
}
function cycleCamera() {
  camMode = (camMode + 1) % 3;
  toast(['Chase camera', 'Far camera', 'Close camera'][camMode]);
}

let carSwitching = false;
async function changeCar(dir) {
  if (carSwitching) return;
  carSwitching = true;
  try {
    await changeCarInner(dir);
  } finally {
    carSwitching = false;
  }
}
async function changeCarInner(dir) {
  const next = (carIndex + dir + CARS.length) % CARS.length;
  const cfg = CARS[next];
  if (!carTemplates.has(cfg.id)) {
    toast('Loading ' + cfg.label + ' \u2026');
    try {
      const T = await loadCarGLB(cfg);
      carTemplates.set(cfg.id, T);
      upgradeRivalFor(cfg.id, T);
    } catch (e) {
      toast('Could not load ' + cfg.label);
      return;
    }
  }
  carIndex = next;
  activeCar = cfg;
  colorIdx = 0;
  installPlayerCar(carTemplates.get(cfg.id));
  toast(cfg.label + ' \u2713');
}

function resetCar() {
  const n = nearestSample(car.pos.x, car.pos.z);
  const p = samplePts[n.i], tan = sampleTans[n.i];
  car.pos.set(p.x, 0, p.z);
  car.heading = Math.atan2(tan.x, tan.z);
  car.speed = 0;
  car.steer = 0;
}

{
  // spawn on the start line
  const p = curve.getPointAt(0.001);
  const tan = curve.getTangentAt(0.001).normalize();
  car.pos.set(p.x, 0, p.z);
  car.heading = Math.atan2(tan.x, tan.z);
}

/* ----------------------------- physics ----------------------------- */
function stepPhysics(dt) {
  const inp = activeInput();

  // steering smoothing
  car.steer += (inp.steer - car.steer) * Math.min(1, dt * 7);
  const speedKmh = Math.abs(car.speed) * 3.6;
  const steerAuthority = clamp(1 - speedKmh / 240, 0.34, 1);
  const maxSteer = 0.58 * steerAuthority * (activeCar.steerMult || 1);

  const n = nearestSample(car.pos.x, car.pos.z);
  const offroad = n.dist > ROAD_HALF + 1.6;

  // longitudinal
  const topSpeed = inp.boost ? activeCar.boostTop : activeCar.top;
  let a = inp.throttle * (inp.boost ? activeCar.boost : activeCar.accel) * (1 - Math.min(Math.abs(car.speed) / topSpeed, 1));
  if (inp.brake > 0) {
    a -= car.speed > 0.4 ? inp.brake * 30 : inp.brake * 9.5; // brake / reverse
  }
  if (inp.handbrake) a -= Math.sign(car.speed) * 22;
  a -= car.speed * Math.abs(car.speed) * 0.0022;
  a -= car.speed * 0.16;
  if (offroad) a -= car.speed * 1.15;
  if (offroad && Math.abs(car.speed) > 8 && host && performance.now() - lastRumble > 1500) {
    lastRumble = performance.now();
    host.sendCommand('rumble', 35);
  }

  car.speed += a * dt;
  if (Math.abs(car.speed) < 0.06 && inp.throttle === 0 && inp.brake === 0) car.speed = 0;
  car.speed = clamp(car.speed, -14, topSpeed);

  // yaw (bicycle model)
  const wb = (carTemplate && carTemplate.wheelbase) || 2.7;
  const turnRate = (car.speed / wb) * Math.tan(car.steer * maxSteer);
  car.heading += turnRate * (inp.handbrake ? 1.35 : 1) * dt;

  // integrate
  car.pos.x += Math.sin(car.heading) * car.speed * dt;
  car.pos.z += Math.cos(car.heading) * car.speed * dt;

  // collisions (push out + damp)
  for (let i = 0; i < colliders.length; i++) {
    const c = colliders[i];
    const dx = car.pos.x - c.x, dz = car.pos.z - c.z;
    const rr = c.r + 1.25;
    const d2 = dx * dx + dz * dz;
    if (d2 < rr * rr && d2 > 0.0001) {
      const d = Math.sqrt(d2);
      const nx = dx / d, nz = dz / d;
      car.pos.x = c.x + nx * rr;
      car.pos.z = c.z + nz * rr;
      const into = car.speed * (Math.sin(car.heading) * nx + Math.cos(car.heading) * nz);
      if (into < 0) {
        car.speed *= 0.55;
        const impact = Math.abs(into);
        if (impact > 5 && host && performance.now() - lastRumble > 600) {
          lastRumble = performance.now();
          host.sendCommand('rumble', Math.min(160, 45 + impact * 6));
        }
      }
    }
  }

  // lap timing (crossing the start line going forward)
  lapIndex = n.i;
  if (prevSample > SAMPLES * 0.72 && lapIndex < SAMPLES * 0.28 && car.speed > 1) {
    const t = (performance.now() - lapStart) / 1000;
    if (bestLap === 0 || t < bestLap) {
      bestLap = t;
      try { localStorage.setItem('xd_best_lap', String(t)); } catch (e) {}
      toast('★ NEW BEST LAP — ' + t.toFixed(1) + 's');
    } else {
      toast('Lap ' + lap + ' — ' + t.toFixed(1) + 's');
    }
    lap++;
    lapStart = performance.now();
    if (host) host.sendCommand('lap', { n: lap });
  } else if (prevSample < SAMPLES * 0.28 && lapIndex > SAMPLES * 0.72 && car.speed > 1) {
    if (lap > 1) { lap--; }
  }
  prevSample = lapIndex;

  return { steerAngle: car.steer * maxSteer, offroad, inp };
}

/* ----------------------------- visuals ----------------------------- */
const camPos = new THREE.Vector3(0, 5, -14);
const camLook = new THREE.Vector3(0, 1, 0);
const tmpV = new THREE.Vector3();

function stepVisuals(dt, phys) {
  if (!carReady) return;

  carGroup.position.copy(car.pos);
  carGroup.rotation.y = car.heading;

  // wheels
  wheelSpin += (car.speed / 0.37) * dt;
  for (const w of wheels) {
    w.node.rotation.x = w.base + spinSign * wheelSpin * (0.37 / (w.radius || 0.37));
    if (w.front) w.pivot.rotation.y = phys.steerAngle;
  }

  // body roll: the body leans toward the OUTSIDE of the turn (top toward -X on a right turn)
  const roll = clamp(car.steer * Math.min(Math.abs(car.speed) / 30, 1) * 0.055, -0.06, 0.06);
  carGroup.rotation.z = lerp(carGroup.rotation.z, roll, Math.min(1, dt * 5));

  // brake lights
  const braking = phys.inp.brake > 0.1 || phys.inp.handbrake;
  for (const t of tailGlows) t.material.opacity = lerp(t.material.opacity, braking ? 1 : 0.35, Math.min(1, dt * 8));

  // headlight spots ride with the car
  const fwdX = Math.sin(car.heading), fwdZ = Math.cos(car.heading);
  const rgtX = Math.cos(car.heading), rgtZ = -Math.sin(car.heading);
  headlightL.position.set(car.pos.x + rgtX * 0.75, 0.75, car.pos.z + rgtZ * 0.75);
  headlightR.position.set(car.pos.x - rgtX * 0.75, 0.75, car.pos.z - rgtZ * 0.75);
  headlightL.target.position.set(car.pos.x + fwdX * 22 + rgtX * 2.2, 0, car.pos.z + fwdZ * 22 + rgtZ * 2.2);
  headlightR.target.position.set(car.pos.x + fwdX * 22 - rgtX * 2.2, 0, car.pos.z + fwdZ * 22 - rgtZ * 2.2);

  // sun follows the car so the shadow map stays sharp
  sun.position.set(car.pos.x - 70, 60, car.pos.z - 45);
  sun.target.position.copy(car.pos);
  sun.target.updateMatrixWorld();
  sky.position.set(car.pos.x, 0, car.pos.z);

  // camera (free-look via right stick + d-pad glances)
  camLookYaw = lerp(camLookYaw, (phys.inp.look || 0) * 1.25, Math.min(1, dt * 6));
  glanceT = Math.max(0, glanceT - dt);
  glanceOffset = lerp(glanceOffset, glanceT > 0 ? glanceDir * 1.05 : 0, Math.min(1, dt * 5));
  const lookYaw = camLookYaw + glanceOffset;
  const camDirX = Math.sin(car.heading + lookYaw), camDirZ = Math.cos(car.heading + lookYaw);
  const back = camMode === 1 ? 13.5 : camMode === 2 ? 5.6 : 8.6;
  const height = camMode === 1 ? 5.6 : camMode === 2 ? 2.3 : 3.5;
  tmpV.set(car.pos.x - camDirX * back + rgtX * car.steer * 1.3, height, car.pos.z - camDirZ * back + rgtZ * car.steer * 1.3);
  camPos.lerp(tmpV, 1 - Math.exp(-4.2 * dt));
  camPos.y = Math.max(camPos.y, 1.2);
  camera.position.copy(camPos);
  tmpV.set(car.pos.x + camDirX * 7, 1.15, car.pos.z + camDirZ * 7);
  camLook.lerp(tmpV, 1 - Math.exp(-6 * dt));
  camera.lookAt(camLook);
  const targetFov = 60 + Math.min(speedKmhGlobal * 0.05, 9) + (phys.inp.boost ? 7 : 0);
  camera.fov = lerp(camera.fov, targetFov, Math.min(1, dt * 2.6));
  camera.updateProjectionMatrix();
}

/* ----------------------------- HUD ----------------------------- */
const speedEl = $('speed');
const gearEl = $('gear');
const lapEl = $('lap-n');
const lapTimeEl = $('lap-t');
let speedKmhGlobal = 0;
let stateTimer = 0;

function updateHUD(dt) {
  const kmh = Math.round(Math.abs(car.speed) * 3.6);
  speedKmhGlobal = kmh;
  if (speedEl) speedEl.textContent = kmh;
  if (gearEl) {
    const v = car.speed;
    gearEl.textContent = v < -0.6 ? 'R' : Math.abs(v) < 0.6 ? 'N' : String(Math.min(6, 1 + Math.floor(kmh / 38)));
  }
  if (lapEl) lapEl.textContent = lap;
  if (lapTimeEl) {
    const t = (performance.now() - lapStart) / 1000;
    const m = Math.floor(t / 60), s = (t % 60).toFixed(1).padStart(4, '0');
    lapTimeEl.textContent = m + ':' + s;
  }
  const bestEl = $('lap-best');
  if (bestEl) {
    if (bestLap > 0) {
      const bm = Math.floor(bestLap / 60), bs = (bestLap % 60).toFixed(1).padStart(4, '0');
      bestEl.textContent = bm + ':' + bs;
    } else {
      bestEl.textContent = '—';
    }
  }

  // push state to the phone ~8x per second
  stateTimer += dt;
  if (stateTimer > 0.12 && host) {
    stateTimer = 0;
    host.sendState(kmh, gearEl ? gearEl.textContent : '');
  }
}

/* ----------------------------- main loop ----------------------------- */
let last = performance.now();
renderer.setAnimationLoop(() => {
  const nowT = performance.now();
  let dt = (nowT - last) / 1000;
  last = nowT;
  dt = clamp(dt, 0.0005, 0.05); // avoid huge jumps after tab switches

  const phys = stepPhysics(dt);
  updateRivals(dt);
  stepVisuals(dt, phys);
  updateHUD(dt);
  updateAudio(phys.inp);
  drawMinimap();
  renderer.render(scene, camera);
});

document.addEventListener('visibilitychange', () => { last = performance.now(); });

/* on-screen buttons */
const btnSound = $('btn-sound');
if (btnSound) btnSound.addEventListener('click', () => setMuted(!muted));
const btnReset = $('btn-reset');
if (btnReset) btnReset.addEventListener('click', () => { resetCar(); toast('Car reset'); });
const btnColor = $('btn-color');
if (btnColor) btnColor.addEventListener('click', cycleColor);
const btnCam = $('btn-cam');
if (btnCam) btnCam.addEventListener('click', cycleCamera);
const btnCar = $('btn-car');
if (btnCar) btnCar.addEventListener('click', () => changeCar(1));
const pairToggle = $('pair-toggle');
if (pairToggle) pairToggle.addEventListener('click', () => {
  $('pair-card').classList.toggle('collapsed');
});
