import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import { feature, mesh } from 'topojson-client';
import { geoEquirectangular, geoPath } from 'd3-geo';
import land50 from 'world-atlas/land-50m.json';
import countries110 from 'world-atlas/countries-110m.json';
import type { LiveSim } from './livesim';

export interface GlobeTheme {
  ocean: string;
  land: string;
  border: string;
  glow: string;
  visitor: string;
  cart: string;
  checkout: string;
  order: string;
  additive: boolean;
}

export const GLOBE_THEMES: Record<string, GlobeTheme> = {
  dark: { ocean: '#0f1d36', land: '#2a4570', border: '#3b5a8c', glow: '#3d7bff', visitor: '#4cc9ff', cart: '#b18cff', checkout: '#ffb547', order: '#4ff0a6', additive: true },
  light: { ocean: '#dde5ee', land: '#b3c1d2', border: '#9fb0c4', glow: '#8fb4ff', visitor: '#1f6fe0', cart: '#7a4ff0', checkout: '#e08a00', order: '#00a36c', additive: false },
};

const texCache = new Map<string, THREE.CanvasTexture>();

function landTexture(t: GlobeTheme) {
  const key = t.ocean + t.land + t.border;
  const hit = texCache.get(key);
  if (hit) return hit;
  const W = 4096, H = 2048;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext('2d')!;
  ctx.fillStyle = t.ocean;
  ctx.fillRect(0, 0, W, H);
  const proj = geoEquirectangular().scale(W / (2 * Math.PI)).translate([W / 2, H / 2]);
  const path = geoPath(proj, ctx);
  const topo = land50 as any;
  ctx.beginPath();
  path(feature(topo, topo.objects.land) as any);
  ctx.fillStyle = t.land;
  ctx.fill();
  const ctopo = countries110 as any;
  ctx.beginPath();
  path(mesh(ctopo, ctopo.objects.countries, (a: any, b: any) => a !== b) as any);
  ctx.strokeStyle = t.border;
  ctx.lineWidth = 2;
  ctx.stroke();
  const tex = new THREE.CanvasTexture(cv);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  texCache.set(key, tex);
  return tex;
}

export function latLonToVec(lat: number, lon: number, r = 1) {
  const phi = ((90 - lat) * Math.PI) / 180;
  const theta = ((lon + 180) * Math.PI) / 180;
  return new THREE.Vector3(-r * Math.sin(phi) * Math.cos(theta), r * Math.cos(phi), r * Math.sin(phi) * Math.sin(theta));
}

interface Props {
  width: number;
  height: number;
  sim: LiveSim;
  theme: GlobeTheme;
  focusLat: number;
  focusLon: number;
  zoom: number;
  autoRotate: boolean;
  dotSize: number;
  paused: boolean;
}

const MAX = 3000;
const Z = new THREE.Vector3(0, 0, 1);

export function Globe(props: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const live = useRef(props);
  live.current = props;

  useEffect(() => {
    const host = hostRef.current!;
    const { width, height, theme } = live.current;
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1) * 1.5);
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    host.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(30, width / height, 0.1, 100);

    scene.add(new THREE.AmbientLight(0xffffff, 2.1));
    const sun = new THREE.DirectionalLight(0xffffff, 1.2);
    sun.position.set(-2, 2, 3);
    scene.add(sun);

    const tilt = new THREE.Group();
    const spin = new THREE.Group();
    tilt.add(spin);
    scene.add(tilt);

    const globe = new THREE.Mesh(new THREE.SphereGeometry(1, 128, 96), new THREE.MeshLambertMaterial({ map: landTexture(theme) }));
    spin.add(globe);

    const glow = new THREE.Mesh(
      new THREE.SphereGeometry(1.1, 64, 48),
      new THREE.ShaderMaterial({
        uniforms: { c: { value: new THREE.Color(theme.glow) }, a: { value: theme.additive ? 0.75 : 0.45 } },
        vertexShader: 'varying vec3 vN; void main(){ vN = normalize(normalMatrix * normal); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }',
        fragmentShader: 'uniform vec3 c; uniform float a; varying vec3 vN; void main(){ float d = clamp(-dot(vN, vec3(0.0,0.0,1.0)) / 0.42, 0.0, 1.0); float i = pow(d, 3.2); gl_FragColor = vec4(c, i * a); }',
        side: THREE.BackSide,
        blending: theme.additive ? THREE.AdditiveBlending : THREE.NormalBlending,
        transparent: true,
        depthWrite: false,
      }),
    );
    scene.add(glow);

    const dotGeo = new THREE.CircleGeometry(1, 20);
    const dots = new THREE.InstancedMesh(dotGeo, new THREE.MeshBasicMaterial({ toneMapped: false }), MAX);
    const halos = new THREE.InstancedMesh(
      dotGeo,
      new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.22, depthWrite: false, toneMapped: false }),
      MAX,
    );
    dots.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    halos.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    spin.add(halos);
    spin.add(dots);

    const ringGeo = new THREE.RingGeometry(0.82, 1, 48);
    const beamGeo = new THREE.CylinderGeometry(1, 1, 1, 8, 1, true);
    beamGeo.translate(0, 0.5, 0);
    beamGeo.rotateX(Math.PI / 2);
    const pool: { ring: THREE.Mesh; beam: THREE.Mesh }[] = [];
    const getPop = (i: number) => {
      while (pool.length <= i) {
        const ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }));
        const beam = new THREE.Mesh(beamGeo, new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false, toneMapped: false, blending: theme.additive ? THREE.AdditiveBlending : THREE.NormalBlending }));
        spin.add(ring);
        spin.add(beam);
        pool.push({ ring, beam });
      }
      return pool[i];
    };

    const colors = {
      browsing: new THREE.Color(theme.visitor),
      cart: new THREE.Color(theme.cart),
      checkout: new THREE.Color(theme.checkout),
      order: new THREE.Color(theme.order),
      arrive: new THREE.Color(theme.visitor),
    };
    const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), s = new THREE.Vector3(), p = new THREE.Vector3();
    let angle = 0;
    let last = performance.now();
    let lastFrame = 0;

    const render = () => {
      const now = performance.now();
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      lastFrame = now;
      const P = live.current;
      const minDim = Math.min(P.width, P.height);
      camera.position.set(0, 0, 1 / (Math.tan((15 * Math.PI) / 180) * ((0.84 * minDim) / P.height) * Math.max(0.3, P.zoom)));
      camera.lookAt(0, 0, 0);
      if (P.autoRotate && !P.paused) angle += dt * 0.05;
      const theta = ((P.focusLon + 180) * Math.PI) / 180;
      spin.rotation.y = Math.PI / 2 - theta - angle;
      tilt.rotation.x = (P.focusLat * Math.PI) / 180;

      const sim = P.sim;
      const n = Math.min(MAX, sim.visitors.length);
      const size = 0.0058 * P.dotSize;
      for (let i = 0; i < n; i++) {
        const v = sim.visitors[i];
        p.copy(latLonToVec(v.lat, v.lon, 1.002));
        q.setFromUnitVectors(Z, p.clone().normalize());
        const age = Math.min(1, Math.max(0, (sim.clock - v.born) / 0.6));
        const k = v.state === 'browsing' ? 1 : 1.25;
        s.setScalar(size * k * (0.4 + 0.6 * age));
        m4.compose(p, q, s);
        dots.setMatrixAt(i, m4);
        dots.setColorAt(i, colors[v.state]);
        p.multiplyScalar(1.0005);
        s.multiplyScalar(2.4);
        m4.compose(p, q, s);
        halos.setMatrixAt(i, m4);
        halos.setColorAt(i, colors[v.state]);
      }
      dots.count = n;
      halos.count = n;
      dots.instanceMatrix.needsUpdate = true;
      halos.instanceMatrix.needsUpdate = true;
      if (dots.instanceColor) dots.instanceColor.needsUpdate = true;
      if (halos.instanceColor) halos.instanceColor.needsUpdate = true;

      let used = 0;
      for (const pop of sim.pops) {
        const t = (sim.clock - pop.t0) / (pop.kind === 'order' ? 3.2 : 1.8);
        if (t < 0 || t > 1) continue;
        const { ring, beam } = getPop(used++);
        const n0 = latLonToVec(pop.lat, pop.lon, 1).normalize();
        q.setFromUnitVectors(Z, n0);
        const col = colors[pop.kind];
        const rm = ring.material as THREE.MeshBasicMaterial;
        ring.visible = true;
        ring.position.copy(n0).multiplyScalar(1.003);
        ring.quaternion.copy(q);
        const rs = (pop.kind === 'order' ? 0.055 : 0.026) * P.dotSize * (0.2 + Math.pow(t, 0.6));
        ring.scale.setScalar(rs);
        rm.color.copy(col);
        rm.opacity = (1 - t) * 0.95;
        const bm = beam.material as THREE.MeshBasicMaterial;
        beam.visible = pop.kind === 'order';
        if (beam.visible) {
          beam.position.copy(n0);
          beam.quaternion.copy(q);
          const h = 0.16 * Math.sin(Math.min(1, t * 1.4) * Math.PI);
          beam.scale.set(0.0035 * P.dotSize, 0.0035 * P.dotSize, Math.max(0.001, h));
          bm.color.copy(col);
          bm.opacity = (1 - t) * 0.9;
        }
      }
      for (let i = used; i < pool.length; i++) {
        pool[i].ring.visible = false;
        pool[i].beam.visible = false;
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
      renderer.dispose();
      host.removeChild(renderer.domElement);
    };
  }, [props.theme]);

  useEffect(() => {
    (hostRef.current as any)?.__resize?.();
  }, [props.width, props.height]);

  return <div ref={hostRef} style={{ width: props.width, height: props.height, lineHeight: 0 }} />;
}
