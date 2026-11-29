// The faint dotted globe in the corner of the Shopify admin Home page.
// Shopify draws it with a cobe-style shader: 45k Fibonacci-lattice samples, kept where there is land,
// black dots fading toward the rim, a soft 15% black glow, green markers for live visitors.
// This draws the same thing on a 2D canvas so it exports cleanly.
import { useEffect, useRef } from 'react';
import { feature } from 'topojson-client';
import { geoEquirectangular, geoPath } from 'd3-geo';
import land110 from 'world-atlas/land-110m.json';

const SAMPLES = 45000;
let LAND_PTS: Float32Array | null = null; // x,y,z triples on the unit sphere (y up)

function landPoints() {
  if (LAND_PTS) return LAND_PTS;
  const W = 1024, H = 512;
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext('2d', { willReadFrequently: true })!;
  const proj = geoEquirectangular().scale(W / (2 * Math.PI)).translate([W / 2, H / 2]);
  const topo = land110 as any;
  ctx.beginPath();
  geoPath(proj, ctx)(feature(topo, topo.objects.land) as any);
  ctx.fillStyle = '#000';
  ctx.fill();
  const mask = ctx.getImageData(0, 0, W, H).data;
  const out: number[] = [];
  const golden = Math.PI * (3 - Math.sqrt(5));
  for (let i = 0; i < SAMPLES; i++) {
    const y = 1 - (2 * (i + 0.5)) / SAMPLES;
    const r = Math.sqrt(1 - y * y);
    const a = i * golden;
    const x = Math.cos(a) * r, z = Math.sin(a) * r;
    const lat = (Math.asin(y) * 180) / Math.PI;
    const lon = (Math.atan2(z, x) * 180) / Math.PI;
    const px = Math.floor(((lon + 180) / 360) * W) % W;
    const py = Math.min(H - 1, Math.floor(((90 - lat) / 180) * H));
    if (mask[(py * W + px) * 4 + 3] > 127) out.push(x, y, z);
  }
  LAND_PTS = new Float32Array(out);
  return LAND_PTS;
}

interface Props {
  size: number;
  lat: number;
  lon: number;
  markers?: { lat: number; lon: number }[];
}

export function DotGlobe({ size, lat, lon, markers = [] }: Props) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const cv = ref.current!;
    const dpr = 2;
    cv.width = size * dpr;
    cv.height = size * dpr;
    const ctx = cv.getContext('2d')!;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, size, size);
    const cx = size / 2, cy = size / 2;
    const R = (size / 2) * 0.8 * 0.95;

    // soft dark glow around the sphere
    const glow = ctx.createRadialGradient(cx, cy, R * 0.92, cx, cy, R * 1.28);
    glow.addColorStop(0, 'rgba(0,0,0,0.055)');
    glow.addColorStop(0.35, 'rgba(0,0,0,0.025)');
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, size, size);
    // sphere body: near white, a touch darker at the rim
    const body = ctx.createRadialGradient(cx - R * 0.25, cy - R * 0.25, R * 0.1, cx, cy, R);
    body.addColorStop(0, 'rgba(255,255,255,1)');
    body.addColorStop(0.85, 'rgba(252,252,252,1)');
    body.addColorStop(1, 'rgba(244,244,244,1)');
    ctx.fillStyle = body;
    ctx.beginPath();
    ctx.arc(cx, cy, R, 0, Math.PI * 2);
    ctx.fill();

    // rotate so (lat, lon) faces the viewer; sphere coords: lon measured with atan2(z, x)
    const lo = (lon * Math.PI) / 180, la = (lat * Math.PI) / 180;
    const cosLo = Math.cos(lo), sinLo = Math.sin(lo), cosLa = Math.cos(la), sinLa = Math.sin(la);
    const project = (x: number, y: number, z: number) => {
      const x1 = x * cosLo + z * sinLo; // towards the centre meridian
      const z1 = -x * sinLo + z * cosLo; // east
      const fwd = x1 * cosLa + y * sinLa; // towards the viewer
      const up = -x1 * sinLa + y * cosLa;
      return { sx: cx + z1 * R, sy: cy - up * R, depth: fwd };
    };
    const pts = landPoints();
    ctx.fillStyle = '#000';
    for (let i = 0; i < pts.length; i += 3) {
      const p = project(pts[i], pts[i + 1], pts[i + 2]);
      if (p.depth <= 0.02) continue;
      const rr = Math.hypot(p.sx - cx, p.sy - cy) / R;
      // depth-of-field wash: dots fade out toward the upper left, clearest lower right
      const t = Math.max(-1, Math.min(1, ((p.sx - cx) * 0.45 + (p.sy - cy) * 0.9) / R));
      const dof = 0.08 + 0.92 * Math.pow((t + 1) / 2, 1.6);
      const a = Math.min(1, Math.pow(p.depth, 1.1) * 0.62) * dof * (1 - 0.5 * Math.pow(rr, 3));
      ctx.globalAlpha = a;
      ctx.beginPath();
      ctx.arc(p.sx, p.sy, 0.72, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    ctx.fillStyle = 'rgb(0,170,79)';
    for (const m of markers) {
      const mla = (m.lat * Math.PI) / 180, mlo = (m.lon * Math.PI) / 180;
      const p = project(Math.cos(mla) * Math.cos(mlo), Math.sin(mla), Math.cos(mla) * Math.sin(mlo));
      if (p.depth <= 0.05) continue;
      ctx.beginPath();
      ctx.arc(p.sx, p.sy, 2.6, 0, Math.PI * 2);
      ctx.fill();
    }
  }, [size, lat, lon, JSON.stringify(markers)]);
  return <canvas ref={ref} style={{ width: size, height: size, display: 'block' }} />;
}
