/* Cerebro mecatrónico de MecaPsi: escena 3D fija detrás de la página.
   Hemisferio orgánico (psicología) y hemisferio de placas (mecatrónica) unidos por una tarjeta
   electrónica. El modelo sale de web/dev/blender/build_brain.py; las placas y las sinapsis son shaders.
   Al cargar se ensambla solo; con el scroll se abre, y el fondo cambia de color por capítulo. */
import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineSegmentsGeometry } from 'three/addons/lines/LineSegmentsGeometry.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

const MECA = window.MECA || (window.MECA = { scene: 'hero', how: 0, jitter: 0, pulse: 0 });
const BASE = new URL('../assets/', import.meta.url).href;
const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
const isMobile = () => innerWidth < 760;
const COOL = new THREE.Color('#41e0ff');
const WARM = new THREE.Color('#ff7a59');
const VIOLET = new THREE.Color('#8e7bff');
MECA.setAccent = (hex) => { if (hex) { COOL.set(hex); coolLight.color.copy(COOL); } };
const hdr = (c, k) => c.clone().multiplyScalar(k); // color por encima de 1: alimenta el bloom

const gpu = (() => {
  try {
    const g = document.createElement('canvas').getContext('webgl2');
    const e = g.getExtension('WEBGL_debug_renderer_info');
    return e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : '';
  } catch { return ''; }
})();
const LOW = isMobile() || (navigator.hardwareConcurrency || 8) <= 4 || /Intel|UHD|Iris|Mali|Adreno|PowerVR|SwiftShader|llvmpipe|Basic Render/i.test(gpu);
const Q = { dpr: Math.min(devicePixelRatio, LOW ? (isMobile() ? 1.25 : 1) : 1.75), samples: LOW ? 2 : 4, neurons: LOW ? 300 : 700, dust: LOW ? 360 : 900, step: 0 };
MECA.gpu = gpu; MECA.low = LOW;

const canvas = document.getElementById('core-canvas');
let renderer;
try {
  renderer = new THREE.WebGLRenderer({ canvas, antialias: false, stencil: false, powerPreference: 'high-performance' });
} catch (e) {
  document.documentElement.classList.add('no-webgl');
  throw e;
}
renderer.setPixelRatio(Q.dpr);
renderer.setSize(innerWidth, innerHeight);
renderer.toneMapping = THREE.ACESFilmicToneMapping;

const scene = new THREE.Scene();
scene.background = new THREE.Color('#05070f');
scene.fog = new THREE.FogExp2('#05070f', 0.03);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
new RGBELoader().load(BASE + 'studio.hdr', (tex) => { tex.mapping = THREE.EquirectangularReflectionMapping; scene.environment = tex; }, undefined, () => {});

const camera = new THREE.PerspectiveCamera(35, innerWidth / innerHeight, 0.1, 100);
camera.position.set(0, 0, 7.6);

const coolLight = new THREE.PointLight(COOL, 40, 14, 1.5); coolLight.position.set(3.6, 1.4, 2.8);
const warmLight = new THREE.PointLight(WARM, 40, 14, 1.5); warmLight.position.set(-3.6, -0.6, 2.8);
const rimLight = new THREE.PointLight(VIOLET, 30, 12, 1.5); rimLight.position.set(0, 2.6, -2.6);
const cursorLight = new THREE.PointLight('#ffffff', 8, 9, 2);
const keyLight = new THREE.DirectionalLight('#ffffff', 0.5); keyLight.position.set(1, 3, 5);
scene.add(coolLight, warmLight, rimLight, cursorLight, keyLight);

const root = new THREE.Group();
scene.add(root);
const brain = new THREE.Group();
root.add(brain);

// ── Materiales ──
const shared = { uTime: { value: 0 }, uGain: { value: 1 }, uFire: { value: 0 } };
const chrome = new THREE.MeshPhysicalMaterial({ color: '#a9b2bd', metalness: 1, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.05 });
const gunmetal = new THREE.MeshPhysicalMaterial({ color: '#4d5664', metalness: 1, roughness: 0.3, clearcoat: 0.4, clearcoatRoughness: 0.15 });
const copper = new THREE.MeshPhysicalMaterial({ color: '#d0794a', metalness: 1, roughness: 0.24, clearcoat: 0.6, clearcoatRoughness: 0.1 });

// Corteza: materia orgánica con borde luminoso y sinapsis que recorren la superficie
function cortexMaterial() {
  const m = LOW
    ? new THREE.MeshStandardMaterial({ color: '#f0604a', roughness: 0.4 })
    : new THREE.MeshPhysicalMaterial({ color: '#f0604a', roughness: 0.42, clearcoat: 0.75, clearcoatRoughness: 0.28, sheen: 1, sheenColor: new THREE.Color('#ff9d80'), sheenRoughness: 0.5, iridescence: 0.5, iridescenceIOR: 1.4, iridescenceThicknessRange: [200, 520] });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared, { uWarm: { value: WARM }, uViolet: { value: VIOLET } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vObj; uniform float uTime, uGain, uFire; uniform vec3 uWarm, uViolet;')
      .replace('#include <emissivemap_fragment>', /* glsl */`#include <emissivemap_fragment>
        {
          float fres = pow(1.0 - abs(dot(normalize(vNormal), normalize(vViewPosition))), 2.6);
          float n = sin(vObj.x*5.0 + uTime*0.7) * sin(vObj.y*4.0 - uTime*0.5) * sin(vObj.z*6.0 + uTime*0.4);
          float wave = smoothstep(0.3, 0.75, n);
          vec3 tint = mix(uWarm, uViolet, smoothstep(-0.5, 0.9, vObj.y));
          totalEmissiveRadiance += tint * uGain * (fres*0.85 + wave*(0.32 + uFire*1.5));
        }`);
  };
  return m;
}

// Casco: placas de Voronoi con bisel, uniones luminosas y pulsos de datos (distancia a la frontera, Quilez)
function platingMaterial() {
  const m = LOW
    ? new THREE.MeshStandardMaterial({ color: '#16202e', metalness: 1, roughness: 0.28 })
    : new THREE.MeshPhysicalMaterial({ color: '#16202e', metalness: 1, roughness: 0.28, clearcoat: 0.7, clearcoatRoughness: 0.12 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, shared, { uCool: { value: COOL } });
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vObj;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvObj = position;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', /* glsl */`#include <common>
        varying vec3 vObj; uniform float uTime, uGain; uniform vec3 uCool; uniform mat3 normalMatrix;
        vec3 hash3(vec3 p){ p=vec3(dot(p,vec3(127.1,311.7,74.7)),dot(p,vec3(269.5,183.3,246.1)),dot(p,vec3(113.5,271.9,124.6))); return fract(sin(p)*43758.5453123); }
        void plates(vec3 x, out float seam, out vec3 dir, out vec3 id){
          vec3 n=floor(x), f=fract(x), r1=vec3(0.0), r2=vec3(0.0), g1=vec3(0.0); float d1=8.0, d2=8.0;
          for(int k=-1;k<=1;k++)for(int j=-1;j<=1;j++)for(int i=-1;i<=1;i++){
            vec3 g=vec3(float(i),float(j),float(k)); vec3 r=g+hash3(n+g)-f; float d=dot(r,r);
            if(d<d1){ d2=d1; r2=r1; d1=d; r1=r; g1=g; } else if(d<d2){ d2=d; r2=r; }
          }
          seam=(sqrt(d2)-sqrt(d1))*0.5; dir=normalize(r2-r1+vec3(0.00001)); id=n+g1;
        }`)
      .replace('#include <color_fragment>', /* glsl */`#include <color_fragment>
        float pSeam; vec3 pDir, pId;
        plates(vObj*3.1, pSeam, pDir, pId);
        vec3 pRnd = hash3(pId);
        float pGroove = smoothstep(0.0, 0.03, pSeam);
        diffuseColor.rgb *= (0.7 + pRnd.x*0.75) * (0.12 + pGroove*0.88);`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(0.16, 0.44, pRnd.y);')
      .replace('#include <normal_fragment_maps>', /* glsl */`#include <normal_fragment_maps>
        normal = normalize(normal + normalMatrix*pDir * smoothstep(0.075, 0.012, pSeam) * 0.95);`)
      .replace('#include <emissivemap_fragment>', /* glsl */`#include <emissivemap_fragment>
        {
          float line = smoothstep(0.016, 0.006, pSeam);
          float sweep = smoothstep(0.2, 0.0, abs(fract(vObj.y*0.34 + vObj.z*0.2 - uTime*0.15) - 0.5));
          float blink = step(0.93, fract(pRnd.z + floor(uTime*0.9)*0.137));
          totalEmissiveRadiance += uCool * uGain * (line*(1.1 + sweep*6.0) + blink*pGroove*0.1);
        }`);
  };
  return m;
}

// Puntos luminosos suaves (neuronas, sinapsis, paquetes de datos, polvo)
function glowMaterial({ wobble = 0, scale = 30 } = {}) {
  return new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 }, uPx: { value: Q.dpr }, uGain: { value: 1 }, uJit: { value: 0 }, uWobble: { value: wobble }, uScale: { value: scale } },
    vertexShader: /* glsl */`
      attribute float aSize; varying vec3 vC; varying float vTw;
      uniform float uTime, uPx, uJit, uWobble, uScale;
      void main(){
        vC = color;
        vec3 p = position + vec3(sin(uTime*3.0+position.y*20.0), cos(uTime*2.7+position.x*18.0), sin(uTime*2.1+position.z*15.0)) * uWobble * (1.0 + uJit*4.0);
        vec4 mv = modelViewMatrix * vec4(p, 1.0);
        vTw = 0.72 + 0.28*sin(uTime*2.2 + position.x*9.0 + position.z*5.0);
        gl_PointSize = aSize * uPx * (uScale / -mv.z);
        gl_Position = projectionMatrix * mv;
      }`,
    fragmentShader: /* glsl */`
      varying vec3 vC; varying float vTw; uniform float uGain;
      void main(){
        vec2 d = gl_PointCoord - 0.5; float r2 = dot(d, d) * 4.0;
        if (r2 > 1.0) discard;
        gl_FragColor = vec4(vC * uGain * vTw, exp(-r2 * 5.0) * 0.55 + exp(-r2 * 42.0));
      }`,
    vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
  });
}
function pointsGeo(positions, colors, sizes) {
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  g.setAttribute('color', new THREE.BufferAttribute(colors, 3));
  g.setAttribute('aSize', new THREE.BufferAttribute(sizes, 1));
  return g;
}
const lineMats = [];
function fatLines(positions, colors, { width = 1, opacity = 1 } = {}) {
  const g = new LineSegmentsGeometry();
  g.setPositions(positions);
  g.setColors(colors);
  const m = new LineMaterial({ linewidth: width, vertexColors: true, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending });
  m.resolution.set(innerWidth, innerHeight);
  lineMats.push(m);
  return new LineSegments2(g, m);
}

// Aros de engrane detrás del cerebro: la firma mecánica de la silueta
function gearGeometry(rOut, rIn, teeth, toothH, depth) {
  const s = new THREE.Shape(), step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a = i * step;
    [[a, rOut], [a + step * 0.1, rOut + toothH * 0.85], [a + step * 0.16, rOut + toothH], [a + step * 0.34, rOut + toothH], [a + step * 0.4, rOut + toothH * 0.85], [a + step * 0.5, rOut]]
      .forEach(([ang, r], j) => { const x = Math.cos(ang) * r, y = Math.sin(ang) * r; i === 0 && j === 0 ? s.moveTo(x, y) : s.lineTo(x, y); });
    s.absarc(0, 0, rOut, a + step * 0.5, a + step, false);
  }
  const hole = new THREE.Path(); hole.absarc(0, 0, rIn, 0, Math.PI * 2, true); s.holes.push(hole);
  const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.006, bevelSegments: 2, curveSegments: 32 });
  g.center();
  return g;
}
const haloSteel = new THREE.MeshStandardMaterial({ color: '#3b4656', metalness: 0.9, roughness: 0.5, envMapIntensity: 0.55 });
const haloCopper = new THREE.MeshStandardMaterial({ color: '#a8603c', metalness: 0.9, roughness: 0.5, envMapIntensity: 0.55 });
const halos = [];
[{ ro: 1.5, ri: 1.45, t: 76, th: 0.05, mat: haloSteel, rot: [0.2, -0.25, 0], speed: 0.1 }, { ro: 1.74, ri: 1.7, t: 96, th: 0.045, mat: haloCopper, rot: [-0.3, 0.16, 0.2], speed: -0.075 }].forEach(({ ro, ri, t, th, mat, rot, speed }) => {
  const g = new THREE.Mesh(gearGeometry(ro, ri, t, th, 0.045), mat);
  g.rotation.set(...rot);
  g.position.z = -0.5;
  g.userData.speed = speed;
  halos.push(g); root.add(g);
});

// ── Módulos de pruebas en órbita ──
const orbit = new THREE.Group();
orbit.rotation.set(1.18, 0, 0.28);
root.add(orbit);
const ORBIT_R = 2.75;
const ringMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.1, 1.2, 1.3), transparent: true, opacity: 0.35 });
orbit.add(new THREE.Mesh(new THREE.TorusGeometry(ORBIT_R, 0.0035, 6, 300), ringMat));

function plcTexture() {
  const S = 512, c = document.createElement('canvas'); c.width = c.height = S;
  const x = c.getContext('2d');
  x.fillStyle = '#04121a'; x.fillRect(0, 0, S, S);
  x.strokeStyle = x.fillStyle = '#41e0ff'; x.lineWidth = 15; x.lineCap = 'round';
  x.beginPath(); x.moveTo(256, 125); x.lineTo(256, 387); x.moveTo(125, 256); x.lineTo(387, 256); x.stroke();
  const sq = (cx, cy) => { x.beginPath(); x.roundRect(cx - 29, cy - 29, 58, 58, 9); x.fill(); };
  sq(116, 256); sq(396, 256);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  return t;
}
const modules = [];
{
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.7, 0.06, 4, 0.06), new THREE.MeshPhysicalMaterial({ color: '#0b0f14', metalness: 0.4, roughness: 0.18, clearcoat: 1 })));
  const front = new THREE.Mesh(new THREE.PlaneGeometry(0.6, 0.6), new THREE.MeshBasicMaterial({ map: plcTexture(), color: new THREE.Color(2.2, 2.2, 2.2) }));
  front.position.z = 0.031;
  const back = front.clone(); back.position.z = -0.031; back.rotation.y = Math.PI;
  g.add(front, back);
  modules.push({ obj: g, a: 0.3, spin: 0.5 });
}
const corsiCubes = [];
{
  const g = new THREE.Group();
  const cubeGeo = new RoundedBoxGeometry(0.16, 0.16, 0.16, 3, 0.035);
  for (let i = 0; i < 9; i++) {
    const m = new THREE.Mesh(cubeGeo, new THREE.MeshPhysicalMaterial({ color: '#1c2027', metalness: 0.3, roughness: 0.28, clearcoat: 1, emissive: WARM, emissiveIntensity: 0 }));
    m.position.set(((i % 3) - 1) * 0.23, (Math.floor(i / 3) - 1) * 0.23, ((i * 37) % 10) * 0.012 - 0.06);
    corsiCubes.push(m); g.add(m);
  }
  modules.push({ obj: g, a: 0.3 + Math.PI * 0.66, spin: 0.35 });
}
{
  const g = new THREE.Group();
  g.add(new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), new THREE.MeshPhysicalMaterial({ color: '#ffffff', roughness: 0.05, transmission: isMobile() ? 0 : 1, thickness: 0.4, iridescence: 1, flatShading: true, envMapIntensity: 1.6 })));
  g.add(new THREE.Mesh(new THREE.SphereGeometry(0.03, 12, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(5, 5, 6.5) })));
  modules.push({ obj: g, a: 0.3 + Math.PI * 1.33, spin: 0.6 });
}
modules.forEach((m) => orbit.add(m.obj));

// ── Atmósfera y polvo ──
const atmoMat = new THREE.ShaderMaterial({
  uniforms: { uCool: { value: COOL }, uWarm: { value: WARM }, uGain: { value: 1 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: /* glsl */`
    varying vec2 vUv; uniform vec3 uCool, uWarm; uniform float uGain;
    void main(){
      vec2 p = vUv - 0.5; float r2 = dot(p, p);
      vec3 c = mix(uWarm, uCool, smoothstep(-0.18, 0.18, p.x));
      gl_FragColor = vec4(c*(exp(-r2*30.0)*0.14 + exp(-r2*110.0)*0.1)*uGain, 1.0);
    }`,
  transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
});
const atmo = new THREE.Mesh(new THREE.PlaneGeometry(14, 14), atmoMat);
atmo.position.z = -1.8;
root.add(atmo);

const D = Q.dust;
const dPos = new Float32Array(D * 3), dCol = new Float32Array(D * 3), dSize = new Float32Array(D);
for (let i = 0; i < D; i++) {
  dPos[i * 3] = (Math.random() - 0.5) * 30; dPos[i * 3 + 1] = (Math.random() - 0.5) * 20; dPos[i * 3 + 2] = -Math.random() * 16 - 1;
  new THREE.Color('#8fa3c8').multiplyScalar(0.25 + Math.random() * 0.5).toArray(dCol, i * 3);
  dSize[i] = 1 + Math.random() * 3;
}
const dustMat = glowMaterial({ wobble: 0.05, scale: 40 });
const dust = new THREE.Points(pointsGeo(dPos, dCol, dSize), dustMat);
scene.add(dust);

// ── Modelo ──
const parts = { ready: false };
let neuronMat, sparkMat, sparks, sparkGeo, sPos, synapses, edges, neuro, fibers, packets = [], packetGeo, pkPos, pkCol, packetMat, bridges = [];
const traceGlow = new THREE.Color('#ffb45e');

function buildNeurons(cortexMesh) {
  const sampler = new MeshSurfaceSampler(cortexMesh).build();
  const N = Q.neurons, p = new THREE.Vector3(), n = new THREE.Vector3();
  neuro = [];
  for (let i = 0; i < N; i++) { sampler.sample(p, n); neuro.push(p.clone().addScaledVector(n, 0.03 + Math.random() * 0.05)); }
  const nPos = new Float32Array(N * 3), nCol = new Float32Array(N * 3), nSize = new Float32Array(N);
  const warmWhite = new THREE.Color('#ffe6cc');
  neuro.forEach((v, i) => {
    v.toArray(nPos, i * 3);
    const soma = i % 21 === 0;
    hdr(WARM.clone().lerp(warmWhite, Math.random() * 0.5), soma ? 4 : 1.2 + Math.random() * 1.2).toArray(nCol, i * 3);
    nSize[i] = soma ? 3.4 : 0.6 + Math.random() * 1.3;
  });
  neuronMat = glowMaterial({ wobble: 0.006 });
  const pts = new THREE.Points(pointsGeo(nPos, nCol, nSize), neuronMat);
  edges = [];
  for (let i = 0; i < N; i++) {
    let found = 0;
    for (let j = i + 1; j < N && found < 2; j++) if (neuro[i].distanceToSquared(neuro[j]) < 0.034) { edges.push([i, j]); found++; }
  }
  const ePos = new Float32Array(edges.length * 6), eCol = new Float32Array(edges.length * 6);
  edges.forEach(([a, b], k) => {
    neuro[a].toArray(ePos, k * 6); neuro[b].toArray(ePos, k * 6 + 3);
    const c = hdr(WARM, 0.6 + Math.random() * 0.9);
    c.toArray(eCol, k * 6); c.toArray(eCol, k * 6 + 3);
  });
  const axons = fatLines(ePos, eCol, { width: 0.9, opacity: 0.5 });
  const S = isMobile() ? 36 : 70;
  sPos = new Float32Array(S * 3);
  const sCol = new Float32Array(S * 3), sSize = new Float32Array(S).fill(2.4);
  for (let i = 0; i < S; i++) new THREE.Color(7, 5, 4).toArray(sCol, i * 3);
  synapses = Array.from({ length: S }, () => ({ e: (Math.random() * edges.length) | 0, t: Math.random(), sp: 0.6 + Math.random() * 1.4 }));
  sparkGeo = pointsGeo(sPos, sCol, sSize);
  sparkMat = glowMaterial();
  sparks = new THREE.Points(sparkGeo, sparkMat);
  cortexMesh.add(pts, axons, sparks);
}

// Cables de datos: la tarjeta sigue unida a ambos hemisferios cuando se abren
function buildFibers() {
  const pos = [], col = [];
  for (let i = 0; i < 18; i++) {
    const side = i % 2 ? 1 : -1;
    const a = new THREE.Vector3(side * 0.02, -0.34 + (i % 9) * 0.085, 0.42 - (i % 5) * 0.2);
    const b = new THREE.Vector3(side * 1.25, -0.48 + ((i * 7) % 11) * 0.1, 0.5 - ((i * 3) % 8) * 0.17);
    const ctrl = new THREE.Vector3(side * 0.65, (a.y + b.y) / 2 + 0.34, (a.z + b.z) / 2 + 0.22);
    const curve = new THREE.QuadraticBezierCurve3(a, ctrl, b);
    bridges.push(curve);
    const pts = curve.getPoints(24), tint = side > 0 ? COOL : WARM;
    for (let k = 1; k < pts.length; k++) {
      pos.push(...pts[k - 1].toArray(), ...pts[k].toArray());
      hdr(tint, 0.9).toArray(col, col.length);
      hdr(tint, 0.9).toArray(col, col.length);
    }
  }
  fibers = fatLines(pos, col, { width: 1.4, opacity: 0 });
  brain.add(fibers);
  const P = bridges.length;
  pkPos = new Float32Array(P * 3); pkCol = new Float32Array(P * 3);
  packets = bridges.map(() => ({ t: Math.random(), sp: 0.3 + Math.random() * 0.4 }));
  packetGeo = pointsGeo(pkPos, pkCol, new Float32Array(P).fill(2.8));
  packetMat = glowMaterial();
  brain.add(new THREE.Points(packetGeo, packetMat));
}

const draco = new DRACOLoader().setDecoderPath('https://cdn.jsdelivr.net/npm/three@0.169.0/examples/jsm/libs/draco/gltf/');
new GLTFLoader().setDRACOLoader(draco).load(BASE + 'mecapsi_brain.glb', (gltf) => {
  const g = gltf.scene;
  g.traverse((o) => {
    if (!o.isMesh) return;
    if (o.material.name === 'cortex') o.material = cortexMaterial();
    else if (o.name === 'Plating' || o.material.name === 'plating') o.material = o.name === 'Plating' ? platingMaterial() : gunmetal;
    if (o.material.name === 'gold') { o.material.emissive = traceGlow.clone(); o.material.emissiveIntensity = 0; parts.gold = o.material; }
  });
  brain.add(g);
  const get = (n) => g.getObjectByName(n);
  Object.assign(parts, { cortex: get('Cortex'), plating: get('Plating'), servo: get('Servo'), horn: get('ServoHorn'), gears: ['GearA', 'GearB', 'GearC'].map(get), spine: get('Spine'), pcb: get('PCB') });
  parts.servoX = parts.servo.position.x;
  parts.gearX = parts.gears.map((o) => o.position.x);
  parts.gearV = [1, -1.75, -1.4];
  buildNeurons(parts.cortex);
  buildFibers();
  parts.ready = true;
  parts.bornAt = performance.now();
  document.documentElement.classList.add('gl-ready');
  draco.dispose();
  addEventListener('mp-intro-done', () => { parts.bornAt = performance.now(); });
}, undefined, () => document.documentElement.classList.add('no-webgl'));

// ── Post-procesado ──
const rt = new THREE.WebGLRenderTarget(innerWidth * Q.dpr, innerHeight * Q.dpr, { type: THREE.HalfFloatType, samples: Q.samples });
const composer = new EffectComposer(renderer, rt);
composer.setPixelRatio(Q.dpr);
composer.setSize(innerWidth, innerHeight);
composer.addPass(new RenderPass(scene, camera));
const bloom = new UnrealBloomPass(new THREE.Vector2(innerWidth / 2, innerHeight / 2), 0.5, 0.5, 1.5);
composer.addPass(bloom);
composer.addPass(new OutputPass());
const lens = new ShaderPass({
  uniforms: { tDiffuse: { value: null }, uCA: { value: isMobile() ? 0.0012 : 0.003 } },
  vertexShader: 'varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
  fragmentShader: /* glsl */`
    uniform sampler2D tDiffuse; uniform float uCA; varying vec2 vUv;
    void main(){
      vec2 d = vUv - 0.5; vec2 off = d * uCA * dot(d, d) * 4.0;
      gl_FragColor = vec4(texture2D(tDiffuse, vUv + off).r, texture2D(tDiffuse, vUv).g, texture2D(tDiffuse, vUv - off).b, 1.0);
    }`,
});
if (!LOW) composer.addPass(lens);
bloom.setSize(innerWidth / 2, innerHeight / 2);

// ── Capítulos: cada sección tiene encuadre, apertura y color de fondo ──
const P = (x, y, s, ry, rx, open, dim, bg, orb = 0) => ({ x, y, s, ry, rx, open, dim, orb, fire: 0, bg: new THREE.Color(bg) });
const PRESETS = {
  hero:      P(2.05, -0.02, 1.08, 0.3, 0.1, 0, 1, '#05070f'),
  manifesto: P(2.5, 0, 0.92, -0.2, 0.24, 0.1, 0.62, '#120c3a'),
  how:       P(1.32, 0, 1, 0, 0.1, 0, 1, '#05070f'),
  tests:     P(3.75, 1.3, 0.8, 0.5, 0.2, 0.25, 0.4, '#141a63', 1),
  tele:      P(-3.8, -1.3, 0.85, -0.55, 0.1, 0.1, 0.42, '#06403f'),
  product:   P(3.9, 1.45, 0.72, 0.2, 0.3, 0.45, 0.32, '#23125e'),
  report:    P(3.9, -1.4, 0.8, 0.5, 0.15, 0, 0.34, '#0b2a52'),
  plans:     P(3.9, 1.5, 0.75, -0.5, 0.1, 0, 0.36, '#4a1540'),
  road:      P(3.8, 1.4, 0.72, 0.4, 0.1, 0.25, 0.36, '#14206a'),
  ethics:    P(-3.9, 1.4, 0.8, 0, 0.1, 0, 0.32, '#07222f'),
  faq:       P(3.9, -1.4, 0.8, 0.3, 0, 0, 0.3, '#131846'),
  final:     P(0, 0.06, 1.24, 0.2, 0.1, 0.22, 0.95, '#05070f'),
  // Panel del psicólogo: el cerebro reacciona a la tarjeta bajo el puntero
  panel:         P(0.42, 0.36, 0.9, 0.3, 0.1, 0, 1, '#05070f'),
  'panel-plc':   P(0.42, 0.36, 0.96, -0.72, 0.1, 0.34, 1, '#05121c'),
  'panel-corsi': P(0.42, 0.36, 0.96, 0.95, 0.1, 0.34, 1, '#1c0a0c'),
  'panel-bright':P(0.42, 0.36, 1, 0.3, 0.12, 0.9, 1, '#2a1c05'),
  'panel-orbit': P(0, -0.3, 0.74, 0.3, 0.1, 0.12, 1, '#05070f'),
  'panel-dim':   P(0.42, 0.36, 0.86, 0.3, 0.1, 0, 0.35, '#05070f'),
};
const cur = { ...PRESETS[MECA.scene] || PRESETS.hero, dim: 0, orb: 0 };
delete cur.bg;
const bgNow = new THREE.Color('#05070f');
const mouse = new THREE.Vector2(), mouseS = new THREE.Vector2();
addEventListener('pointermove', (e) => mouse.set(e.clientX / innerWidth * 2 - 1, -(e.clientY / innerHeight) * 2 + 1), { passive: true });

function applySize() {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Q.dpr);
  renderer.setSize(innerWidth, innerHeight);
  composer.setPixelRatio(Q.dpr);
  composer.setSize(innerWidth, innerHeight);
  bloom.setSize(innerWidth / 2, innerHeight / 2);
  [neuronMat, sparkMat, packetMat, dustMat].forEach((m) => m && (m.uniforms.uPx.value = Q.dpr));
  lineMats.forEach((m) => m.resolution.set(innerWidth, innerHeight));
}
addEventListener('resize', applySize);

let visible = true;
document.addEventListener('visibilitychange', () => { visible = !document.hidden; });

const smooth = (a, b, v) => { const t = Math.min(1, Math.max(0, (v - a) / (b - a))); return t * t * (3 - 2 * t); };
const L = (a, b, k) => a + (b - a) * k;
// Recorrido de "Anatomía": mecatrónica, tarjeta y psicología
function anatomy(p, out) {
  const a = smooth(0.02, 0.26, p), b = smooth(0.36, 0.56, p), c = smooth(0.7, 0.9, p);
  out.open = L(L(0, 0.78, a), 0.42, c) + b * (1 - c) * 0.22;
  out.ry = L(L(L(0.34, -0.62, a), -0.92, b), 0.78, c);
  out.rx = L(0.1, 0.16, b);
  out.s = L(L(0.96, 1.1, b), 1.02, c);
  out.x = L(1.7, 1.46, b);
  out.fire = c;
  out.traces = b * (1 - c);
}

const corsiSeq = [1, 6, 3, 8, 0];
const clock = new THREE.Clock();
const perf = { t: 0, n: 0, slow: 0 };
function frame() {
  requestAnimationFrame(frame);
  if (MECA.stopped) return;
  if (!visible || MECA.paused) { clock.getDelta(); perf.t = perf.t && performance.now(); perf.n = 0; return; }
  const dt = Math.min(clock.getDelta(), 0.05);
  const t = clock.elapsedTime * (reduced ? 0.2 : 1);

  // Calidad adaptativa: baja resolución, apaga bloom y, si no alcanza, deja la imagen fija
  perf.n++;
  const now = performance.now();
  if (parts.ready && !perf.t) { perf.t = now + 2500; perf.n = 0; } // no medir la compilación inicial
  if (perf.t && now - perf.t >= 2000) {
    const fps = (perf.n * 1000) / (now - perf.t);
    MECA.fps = Math.round(fps);
    perf.t = now; perf.n = 0;
    if (fps < 20 && document.hasFocus()) {
      perf.slow++;
      if (Q.dpr > 1) { Q.dpr = Math.max(1, Q.dpr - 0.25); applySize(); }
      else if (bloom.enabled) { bloom.enabled = false; }
      else if (fps < 15 && perf.slow >= 3) {
        MECA.stopped = true;
        document.documentElement.classList.add('no-webgl');
        return;
      }
      MECA.step = ++Q.step;
    }
  }

  const base = PRESETS[MECA.scene] || PRESETS.hero;
  const p = { ...base, traces: 0 };
  if (MECA.scene === 'how') anatomy(MECA.how || 0, p);
  if (isMobile()) {
    p.x = 0;
    if (MECA.scene === 'hero') { p.y = 1.06; p.s *= 0.56; p.dim = 0.9; }
    else if (MECA.scene === 'how') { p.y = 0.86; p.s *= 0.56; }
    else if (MECA.scene === 'final') { p.y = 0.8; p.s *= 0.6; }
    else if (MECA.scene.startsWith('panel')) { p.y = 1.15; p.s *= 0.62; }
    else { p.s *= 0.6; p.dim *= 0.6; }
  }
  const k = 1 - Math.pow(0.0015, dt);
  for (const key of ['x', 'y', 's', 'ry', 'rx', 'open', 'dim', 'fire', 'orb']) cur[key] = L(cur[key], p[key], k * 0.9);
  bgNow.lerp(base.bg, k * 0.6);
  scene.background.copy(bgNow);
  scene.fog.color.copy(bgNow);
  mouseS.lerp(mouse, 1 - Math.pow(0.02, dt));
  MECA.pulse = Math.max(0, (MECA.pulse || 0) - dt * 1.8);
  const jit = Math.min(1, (MECA.jitter || 0) / 85);
  const dim = cur.dim;

  // Ensamblado inicial: las piezas llegan desde fuera
  let open = cur.open;
  if (parts.ready) {
    const born = reduced ? 1 : window.MPIntro && !window.MPIntro.done ? 0 : smooth(0, 1900, performance.now() - parts.bornAt);
    open = Math.max(open, (1 - born) * 1.15);
    const spread = open * 1.28;
    parts.cortex.position.x = -spread;
    parts.plating.position.x = spread;
    parts.servo.position.x = parts.servoX + spread * 0.46;
    parts.gears.forEach((g, i) => {
      g.position.x = parts.gearX[i] + spread * 0.34;
      g.rotation.x += dt * parts.gearV[i] * (0.8 + jit * 2);
    });
    parts.horn.rotation.x = Math.sin(t * 1.3) * 0.7;
    parts.spine.position.y = -0.72 - open * 0.18 + 0.0;
    if (parts.gold) parts.gold.emissiveIntensity = (p.traces || 0) * (1.6 + Math.sin(t * 5) * 0.5);

    shared.uTime.value = t;
    shared.uGain.value = 0.35 + 0.65 * dim;
    shared.uFire.value = cur.fire + MECA.pulse * 0.5;
    neuronMat.uniforms.uTime.value = sparkMat.uniforms.uTime.value = packetMat.uniforms.uTime.value = t;
    neuronMat.uniforms.uJit.value = jit;
    neuronMat.uniforms.uGain.value = sparkMat.uniforms.uGain.value = packetMat.uniforms.uGain.value = (0.3 + 0.7 * dim) * (0.55 + cur.fire * 0.9) + MECA.pulse * 0.6;
    const opened = smooth(0.22, 0.6, open);
    fibers.material.opacity = 0.75 * opened * (0.3 + 0.7 * dim);
    packetMat.uniforms.uGain.value *= opened;
    fibers.scale.x = Math.max(0.01, open);

    synapses.forEach((s, i) => {
      s.t += dt * s.sp * (1 + jit * 3 + cur.fire * 2);
      if (s.t > 1) { s.t = 0; s.e = (Math.random() * edges.length) | 0; }
      const [a, b] = edges[s.e] || [0, 0];
      sPos[i * 3] = L(neuro[a].x, neuro[b].x, s.t);
      sPos[i * 3 + 1] = L(neuro[a].y, neuro[b].y, s.t);
      sPos[i * 3 + 2] = L(neuro[a].z, neuro[b].z, s.t);
    });
    sparkGeo.attributes.position.needsUpdate = true;
    const tmp = new THREE.Vector3();
    packets.forEach((pk, i) => {
      pk.t = (pk.t + dt * pk.sp) % 1;
      bridges[i].getPoint(pk.t, tmp);
      tmp.x *= Math.max(0.01, open);
      tmp.toArray(pkPos, i * 3);
      hdr(i % 2 ? COOL : WARM, 5).toArray(pkCol, i * 3);
    });
    packetGeo.attributes.position.needsUpdate = true;
    packetGeo.attributes.color.needsUpdate = true;
  }

  root.position.set(cur.x, cur.y, 0);
  root.scale.setScalar(cur.s * (1 + Math.sin(t * 0.8) * 0.006));
  brain.rotation.y = cur.ry + Math.sin(t * 0.25) * 0.05 + mouseS.x * 0.22;
  brain.rotation.x = cur.rx - mouseS.y * 0.12;
  root.rotation.x = mouseS.y * 0.05;

  halos.forEach((g) => { g.rotation.z += dt * g.userData.speed * (1 + jit * 2); });
  atmoMat.uniforms.uGain.value = dim;
  ringMat.opacity = 0.35 * cur.orb;
  bloom.strength = 0.26 + 0.34 * dim + MECA.pulse * 0.3;
  scene.environmentIntensity = 0.2 + 0.5 * dim;
  scene.environmentRotation.y = t * 0.05;
  coolLight.intensity = warmLight.intensity = 26 * dim;
  rimLight.intensity = 24 * dim;
  renderer.toneMappingExposure = 0.6 + 0.35 * dim;

  orbit.rotation.z = 0.28 + t * 0.06;
  orbit.visible = cur.orb > 0.02 && !isMobile();
  orbit.scale.setScalar(0.6 + cur.orb * 0.4);
  modules.forEach((m) => {
    const a = m.a + t * 0.18;
    m.obj.position.set(Math.cos(a) * ORBIT_R, Math.sin(a) * ORBIT_R, 0);
    m.obj.rotation.set(-orbit.rotation.x, t * m.spin, 0);
  });
  const lit = corsiSeq[Math.floor(t * 1.4) % corsiSeq.length];
  corsiCubes.forEach((c, i) => { c.material.emissiveIntensity = L(c.material.emissiveIntensity, i === lit ? 6 : 0, 0.15); });

  cursorLight.position.set(mouseS.x * 4, mouseS.y * 2.5, 2.5);
  cursorLight.intensity = 8 * dim;
  dustMat.uniforms.uTime.value = t;
  dust.rotation.y = t * 0.01;
  dust.position.y = (window.scrollY || 0) * 0.0012;

  MECA.frames = (MECA.frames || 0) + 1;
  composer.render();
}
frame();
