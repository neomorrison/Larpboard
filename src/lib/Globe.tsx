// Live View globe, modelled on the one in Shopify admin (three.js, measured from the real page):
// - pale ocean sphere shaded pole to pole (#E6F4EE north, #B3D7F9 south)
// - land as H3 resolution-3 hexagons shrunk 20%, colour #D0E6F5 lit by a hemisphere light
//   (sky #6AFBD0 / ground #A3B4FF), so the north reads mint-teal and the south lilac-blue
// - a soft green-to-blue rim glow sprite behind the sphere
// - visitors as solid #079EE1 hexagons on the cell they are in
// - orders as purple arcs from the shop that land as purple disks (#6A42E9)
// - camera: 30° fov, globe radius 2, distance 9 (desktop) / 10 (mobile)
import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { LAND_HEX_B64 } from './landHexes';
import type { LiveSim, Visitor } from './livesim';

// Shopify renders with three r148 defaults: no colour management, linear output, raw hex colours.
THREE.ColorManagement.enabled = false;

const R = 2;
const LAND_TOP = R + 0.004;
const VISITOR_TOP = LAND_TOP * 1.001 + 0.0005;
export const SHOPIFY_GLOBE = {
  oceanNorth: '#E6F4EE',
  oceanSouth: '#B3D7F9',
  land: '#D0E6F5',
  lightSky: '#6AFBD0',
  lightGround: '#A3B4FF',
  visitor: '#079EE1',
  order: '#6A42E9',
  arcStart: '#A595DD',
  arcEnd: '#7444E0',
  pin: '#8C62FC',
};

export function latLonToVec(lat: number, lon: number, r = 1) {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((lon + 180) * Math.PI) / 180;
  return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));
}

// ---------- land cells ----------
interface Cell { lat: number; lon: number; verts: [number, number][] }
let CELLS: Cell[] | null = null;
let GRID: Map<string, number[]> | null = null;
function cells() {
  if (CELLS) return CELLS;
  const bin = atob(LAND_HEX_B64);
  const bytes = new Uint8Array(bin.length);
  for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
  const a = new Int16Array(bytes.buffer);
  const out: Cell[] = [];
  for (let i = 0; i < a.length; ) {
    const n = a[i++];
    const lat = a[i++] / 100, lon = a[i++] / 100;
    const verts: [number, number][] = [];
    for (let k = 0; k < n; k++) verts.push([a[i++] / 100, a[i++] / 100]);
    out.push({ lat, lon, verts });
  }
  CELLS = out;
  GRID = new Map();
  out.forEach((c, idx) => {
    const key = `${Math.floor(c.lat / 2)},${Math.floor(((c.lon + 540) % 360) / 2)}`;
    const list = GRID!.get(key);
    if (list) list.push(idx); else GRID!.set(key, [idx]);
  });
  return out;
}

/** Index of the land cell containing a point, or -1 over water (visitors at sea are not drawn). */
export function landCellAt(lat: number, lon: number) {
  const cs = cells();
  const by = Math.floor(lat / 2), bx = Math.floor(((lon + 540) % 360) / 2);
  let best = -1, bestD = 0.8 * 0.8;
  const cosLat = Math.cos((lat * Math.PI) / 180);
  for (let dy = -1; dy <= 1; dy++) {
    for (let dx = -1; dx <= 1; dx++) {
      const list = GRID!.get(`${by + dy},${(bx + dx + 180) % 180}`);
      if (!list) continue;
      for (const i of list) {
        let dl = cs[i].lon - lon;
        if (dl > 180) dl -= 360; else if (dl < -180) dl += 360;
        const d = (cs[i].lat - lat) ** 2 + (dl * cosLat) ** 2;
        if (d < bestD) { bestD = d; best = i; }
      }
    }
  }
  return best;
}

function cellFan(c: Cell, r: number, pos: number[]) {
  const ctr = latLonToVec(c.lat, c.lon, r);
  const vs = c.verts.map(([la, lo]) => latLonToVec(la, lo, r));
  for (let k = 0; k < vs.length; k++) {
    const a = vs[k], b = vs[(k + 1) % vs.length];
    // wind counter-clockwise as seen from outside the sphere
    const n = new THREE.Vector3().subVectors(a, ctr).cross(new THREE.Vector3().subVectors(b, ctr));
    if (n.dot(ctr) > 0) pos.push(ctr.x, ctr.y, ctr.z, a.x, a.y, a.z, b.x, b.y, b.z);
    else pos.push(ctr.x, ctr.y, ctr.z, b.x, b.y, b.z, a.x, a.y, a.z);
  }
}

let LAND_GEO: THREE.BufferGeometry | null = null;
function landGeometry() {
  if (LAND_GEO) return LAND_GEO;
  const pos: number[] = [];
  for (const c of cells()) cellFan(c, LAND_TOP, pos);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  LAND_GEO = g;
  return g;
}

const VISITOR_GEOS = new Map<number, THREE.BufferGeometry>();
function visitorGeometry(idx: number) {
  let g = VISITOR_GEOS.get(idx);
  if (!g) {
    const pos: number[] = [];
    cellFan(cells()[idx], VISITOR_TOP, pos);
    g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    VISITOR_GEOS.set(idx, g);
  }
  return g;
}

// ---------- textures ----------
const hex = (s: string) => new THREE.Color(s);

let GLOW: THREE.CanvasTexture | null = null;
/** Rim glow: green-teal on the left/top, blue on the right/bottom, fading out just past the rim. */
function glowTexture() {
  if (GLOW) return GLOW;
  const W = 768, H = 717; // 1.071 aspect like the 1499x1400 original
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext('2d')!;
  const img = ctx.createImageData(W, H);
  const cx = W * 0.5, cy = H * 0.49; // canvas y is down; sprite center is (.5, .51) from the bottom
  // Measured from the real glow every 30° of screen angle (0 = right, 90 = down):
  // opacity at the globe's rim (0-255) and colour. Strongest lower-right (blue) and upper-left (green).
  const RIM_ALPHA = [48, 85, 106, 83, 49, 40, 57, 85, 91, 60, 32, 28];
  const RIM_COLOR = [
    [86, 150, 232], [91, 151, 233], [86, 158, 224], [79, 163, 202], [71, 169, 175], [67, 176, 158],
    [65, 181, 149], [62, 178, 144], [64, 175, 159], [75, 170, 180], [74, 165, 195], [91, 159, 225],
  ];
  const lerpAt = (deg: number) => {
    const f = deg / 30, i0 = Math.floor(f) % 12, i1 = (i0 + 1) % 12, t = f - Math.floor(f);
    return {
      a: RIM_ALPHA[i0] + (RIM_ALPHA[i1] - RIM_ALPHA[i0]) * t,
      c: RIM_COLOR[i0].map((v, k) => v + (RIM_COLOR[i1][k] - v) * t),
    };
  };
  // the glow starts at the globe's rim (0.29 of the sprite height) and decays ~e-fold every 0.034
  const rim = 0.29 * H;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      const dx = x - cx, dy = y - cy;
      const d = (Math.hypot(dx, dy) - rim) / H;
      if (d > 0.11) continue;
      const deg = ((Math.atan2(dy, dx) * 180) / Math.PI + 360) % 360;
      const { a, c } = lerpAt(deg);
      const alpha = 1.12 * (d < 0 ? a : a * Math.exp(-d / 0.034) * Math.max(0, 1 - d / 0.11));
      const i = (y * W + x) * 4;
      img.data[i] = c[0]; img.data[i + 1] = c[1]; img.data[i + 2] = c[2];
      img.data[i + 3] = Math.round(alpha);
    }
  }
  ctx.putImageData(img, 0, 0);
  GLOW = new THREE.CanvasTexture(cv);
  return GLOW;
}

let PIN: THREE.CanvasTexture | null = null;
function pinTexture() {
  if (PIN) return PIN;
  const S = 4, W = 26 * S, H = 40 * S;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const c = cv.getContext('2d')!;
  c.scale(S, S);
  const g = c.createLinearGradient(0, 0, 0, 40);
  g.addColorStop(0, '#9670FD');
  g.addColorStop(1, '#7F4AFA');
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(13, 39);
  c.bezierCurveTo(10, 33, 2, 25, 2, 15);
  c.arc(13, 13.5, 11, Math.PI * 0.94, Math.PI * 2.06);
  c.bezierCurveTo(24, 25, 16, 33, 13, 39);
  c.closePath();
  c.shadowColor = 'rgba(60,20,160,.35)';
  c.shadowBlur = 3;
  c.fill();
  c.shadowColor = 'transparent';
  c.fillStyle = '#fff';
  c.beginPath();
  c.arc(13, 13.5, 4.2, 0, Math.PI * 2);
  c.fill();
  PIN = new THREE.CanvasTexture(cv);
  return PIN;
}

// ---------- shaders ----------
const OCEAN_VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const OCEAN_FS = `uniform vec3 skyColor; uniform vec3 groundColor; varying vec2 vUv;
void main(){ gl_FragColor = vec4(mix(groundColor, skyColor, vUv.y), 1.0); }`;
// MeshPhong under a single HemisphereLight (legacy lights) reduces to color * mix(ground, sky, 0.5*n.y+0.5),
// with n in world space; the light is fixed to the globe's axis, so object-space y is the same thing.
const LAND_VS = `uniform vec3 color; uniform vec3 sky; uniform vec3 ground; varying vec3 vC;
void main(){ vec3 n = normalize(position); vC = color * mix(ground, sky, 0.5 * n.y + 0.5);
gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`;
const LAND_FS = `varying vec3 vC; void main(){ gl_FragColor = vec4(vC, 1.0); }`;
const DISK_FS = `uniform vec3 color; uniform float grow; uniform float alpha; varying vec2 vUv;
void main(){ float d = length(vUv - 0.5) * 2.0;
  float inner = 1.0 - smoothstep(0.52 * grow - 0.06, 0.52 * grow, d);
  float ring = (1.0 - smoothstep(0.94 * grow - 0.06, 0.94 * grow, d)) * 0.32;
  float a = max(inner, ring) * alpha; if (a < 0.003) discard;
  gl_FragColor = vec4(mix(vec3(1.0), color, max(inner, 0.78)), a); }`;

interface Props {
  width: number;
  height: number;
  sim: LiveSim;
  focusLat: number;
  focusLon: number;
  zoom: number;
  /** camera distance at zoom 1 (Shopify: 9 desktop, 10 mobile) */
  distance?: number;
  autoRotate: boolean;
  paused: boolean;
  shop?: { lat: number; lon: number } | null;
}

const ARC_TRAVEL = 1.25; // sim seconds for the arc head to reach the order
const DISK_LIFE = 9.5;
const ARC_SEG = 80, ARC_RAD = 6;
const Z_AXIS = new THREE.Vector3(0, 0, 1);

export function Globe(props: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const live = useRef(props);
  live.current = props;

  useEffect(() => {
    const host = hostRef.current!;
    const { width, height } = live.current;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.max(2, window.devicePixelRatio || 1));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.LinearSRGBColorSpace;
    renderer.setClearColor(0x000000, 0);
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, width / height, 0.1, 100);

    const glow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTexture(), depthWrite: false, transparent: true }));
    glow.scale.set(6.9 * 1.055, 6.9, 1);
    glow.center.set(0.5, 0.51);
    glow.renderOrder = -1;
    scene.add(glow);

    const tilt = new THREE.Group();
    const spin = new THREE.Group();
    tilt.add(spin);
    scene.add(tilt);

    const ocean = new THREE.Mesh(
      new THREE.SphereGeometry(R + 0.001, 160, 120),
      new THREE.ShaderMaterial({
        uniforms: { skyColor: { value: hex(SHOPIFY_GLOBE.oceanNorth) }, groundColor: { value: hex(SHOPIFY_GLOBE.oceanSouth) } },
        vertexShader: OCEAN_VS,
        fragmentShader: OCEAN_FS,
      }),
    );
    spin.add(ocean);

    const land = new THREE.Mesh(
      landGeometry(),
      new THREE.ShaderMaterial({
        uniforms: {
          color: { value: hex(SHOPIFY_GLOBE.land) },
          sky: { value: hex(SHOPIFY_GLOBE.lightSky) },
          ground: { value: hex(SHOPIFY_GLOBE.lightGround) },
        },
        vertexShader: LAND_VS,
        fragmentShader: LAND_FS,
      }),
    );
    spin.add(land);

    // visitors: one mesh per occupied land cell
    const visitorMat = new THREE.MeshBasicMaterial({ color: hex(SHOPIFY_GLOBE.visitor) });
    const visitorMeshes = new Map<number, THREE.Mesh>();
    const visitorCell = new WeakMap<Visitor, number>();

    // orders: arcs + disks
    const diskGeo = new THREE.PlaneGeometry(1, 1);
    const diskPool: THREE.Mesh[] = [];
    const getDisk = (i: number) => {
      while (diskPool.length <= i) {
        const m = new THREE.Mesh(
          diskGeo,
          new THREE.ShaderMaterial({
            uniforms: { color: { value: hex(SHOPIFY_GLOBE.order) }, grow: { value: 1 }, alpha: { value: 1 } },
            vertexShader: OCEAN_VS,
            fragmentShader: DISK_FS,
            transparent: true,
            depthWrite: false,
          }),
        );
        spin.add(m);
        diskPool.push(m);
      }
      return diskPool[i];
    };
    const arcMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false });
    const arcs = new Map<object, THREE.Mesh>();
    const buildArc = (a: THREE.Vector3, b: THREE.Vector3) => {
      const ang = a.angleTo(b);
      const h = 0.3 + (1.432 - 0.3) * (ang / Math.PI);
      const pts: THREE.Vector3[] = [];
      const na = a.clone().normalize(), nb = b.clone().normalize();
      for (let i = 0; i <= ARC_SEG; i++) {
        const s = i / ARC_SEG;
        const v = new THREE.Vector3().copy(na).multiplyScalar(Math.sin((1 - s) * ang)).addScaledVector(nb, Math.sin(s * ang));
        if (ang > 1e-4) v.divideScalar(Math.sin(ang)); else v.copy(na);
        pts.push(v.normalize().multiplyScalar(LAND_TOP + h * Math.sin(Math.PI * s) * 0.55));
      }
      const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), ARC_SEG, 0.0042, ARC_RAD, false);
      const c0 = hex(SHOPIFY_GLOBE.arcStart), c1 = hex(SHOPIFY_GLOBE.arcEnd);
      const n = geo.attributes.position.count;
      const col = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) {
        const s = Math.floor(i / (ARC_RAD + 1)) / ARC_SEG;
        const c = c0.clone().lerp(c1, s);
        col.set([c.r, c.g, c.b], i * 3);
      }
      geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
      const m = new THREE.Mesh(geo, arcMat);
      spin.add(m);
      return m;
    };

    const pin = new THREE.Sprite(new THREE.SpriteMaterial({ map: pinTexture(), sizeAttenuation: false, depthTest: false, transparent: true }));
    pin.center.set(0.5, 0.02);
    pin.renderOrder = 10;
    spin.add(pin);

    let angle = 0;
    let last = performance.now();
    let lastFrame = 0;
    const tmp = new THREE.Vector3();

    const render = () => {
      const now = performance.now();
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      lastFrame = now;
      const P = live.current;
      camera.position.set(0, 0, (P.distance ?? 9) / Math.max(0.3, P.zoom));
      camera.lookAt(0, 0, 0);
      if (P.autoRotate && !P.paused) angle += dt * 0.05;
      const theta = ((P.focusLon + 180) * Math.PI) / 180;
      spin.rotation.y = Math.PI / 2 - theta - angle;
      tilt.rotation.x = (P.focusLat * Math.PI) / 180;
      scene.updateMatrixWorld();

      const sim = P.sim;
      // visitors
      const want = new Set<number>();
      for (const v of sim.visitors) {
        let idx = visitorCell.get(v);
        if (idx === undefined) {
          idx = landCellAt(v.lat, v.lon);
          visitorCell.set(v, idx);
        }
        if (idx >= 0) want.add(idx);
      }
      for (const [idx, m] of visitorMeshes) {
        if (!want.has(idx)) {
          spin.remove(m);
          visitorMeshes.delete(idx);
        }
      }
      for (const idx of want) {
        if (!visitorMeshes.has(idx)) {
          const m = new THREE.Mesh(visitorGeometry(idx), visitorMat);
          spin.add(m);
          visitorMeshes.set(idx, m);
        }
      }

      // orders
      const shop = P.shop ? latLonToVec(P.shop.lat, P.shop.lon, LAND_TOP) : null;
      let used = 0;
      const liveArcs = new Set<object>();
      for (const pop of sim.pops) {
        if (pop.kind !== 'order') continue;
        const age = sim.clock - pop.t0;
        const hitAt = shop ? ARC_TRAVEL : 0;
        const dest = latLonToVec(pop.lat, pop.lon, 1);
        if (shop && age >= 0 && age < ARC_TRAVEL * 2) {
          let arc = arcs.get(pop);
          if (!arc) {
            arc = buildArc(shop, dest.clone().multiplyScalar(LAND_TOP));
            arcs.set(pop, arc);
          }
          liveArcs.add(pop);
          const head = Math.min(1, age / ARC_TRAVEL);
          const tail = Math.max(0, (age - ARC_TRAVEL) / ARC_TRAVEL);
          const per = ARC_RAD * 6;
          const s0 = Math.floor(tail * ARC_SEG), s1 = Math.ceil(head * ARC_SEG);
          arc.geometry.setDrawRange(s0 * per, Math.max(0, s1 - s0) * per);
        }
        const dAge = age - hitAt;
        if (dAge < 0 || dAge > DISK_LIFE) continue;
        const d = getDisk(used++);
        d.visible = true;
        d.position.copy(dest).multiplyScalar(VISITOR_TOP + 0.001);
        d.quaternion.setFromUnitVectors(Z_AXIS, tmp.copy(dest).normalize());
        d.scale.setScalar(0.05);
        const mu = (d.material as THREE.ShaderMaterial).uniforms;
        mu.grow.value = 0.35 + 0.65 * (1 - Math.pow(1 - Math.min(1, dAge / 0.25), 3));
        mu.alpha.value = Math.min(1, (DISK_LIFE - dAge) / 0.6);
      }
      for (let i = used; i < diskPool.length; i++) diskPool[i].visible = false;
      for (const [k, m] of arcs) {
        if (!liveArcs.has(k)) {
          spin.remove(m);
          m.geometry.dispose();
          arcs.delete(k);
        }
      }

      // shop pin (hidden on the far side)
      pin.visible = !!shop;
      if (shop) {
        pin.position.copy(shop);
        tmp.copy(shop).applyMatrix4(spin.matrixWorld).normalize();
        const facing = tmp.dot(camera.position.clone().normalize());
        pin.visible = facing > 0.12;
        // 26x40 px on a full-size globe, scaled down with it on small canvases
        const k = ((2 * Math.tan((15 * Math.PI) / 180)) / P.height) * Math.min(1, Math.max(0.55, P.height / 900));
        pin.scale.set(26 * k, 40 * k, 1);
      }

      renderer.render(scene, camera);
    };

    let raf = 0;
    const loop = () => {
      render();
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    render();
    // Background tabs and some embedded browsers throttle rAF; keep frames coming.
    const watchdog = window.setInterval(() => {
      if (performance.now() - lastFrame > 200) render();
    }, 200);

    const resize = () => {
      const P = live.current;
      renderer.setSize(P.width, P.height);
      camera.aspect = P.width / P.height;
      camera.updateProjectionMatrix();
    };
    (host as any).__resize = resize;

    return () => {
      cancelAnimationFrame(raf);
      window.clearInterval(watchdog);
      for (const m of arcs.values()) m.geometry.dispose();
      renderer.dispose();
      host.removeChild(renderer.domElement);
    };
  }, []);

  useEffect(() => {
    (hostRef.current as any)?.__resize?.();
  }, [props.width, props.height]);

  return <div ref={hostRef} style={{ width: props.width, height: props.height, lineHeight: 0 }} />;
}
