// Lock screen wallpapers. The iOS 26 defaults are Apple's images, loaded at runtime from a public
// mirror through the wsrv.nl image proxy (which adds CORS headers so the canvas can blur them and
// the PNG export can read them). Nothing of Apple's is bundled in this repo. The painted ones are
// Larpboard originals that work offline.
import { useEffect, useState } from 'react';

/** Proxy a public image through wsrv.nl: adds CORS and resizes on the fly. */
export const proxied = (url: string, w?: number, h?: number) =>
  `https://wsrv.nl/?url=${encodeURIComponent(url.replace(/^https?:\/\//, ''))}${w ? `&w=${w}` : ''}${h ? `&h=${h}&fit=cover` : ''}&output=jpg&q=92`;

const ICL = (id: number) => `https://www.iclarified.com/images/news/97554/${id}/${id}.jpg`;
/** Official iOS 26 Lock Screen wallpapers (source: iclarified.com/97554). */
export const IOS_WALLPAPERS: Record<string, { label: string; url: string }> = {
  'sky-dark': { label: 'iOS 26 Sky (dark)', url: ICL(465555) },
  'sky-light': { label: 'iOS 26 Sky (light)', url: ICL(465552) },
  'shadow-dark': { label: 'iOS 26 Shadow (dark)', url: ICL(466594) },
  'shadow-light': { label: 'iOS 26 Shadow (light)', url: ICL(466592) },
  'halo-dark': { label: 'iOS 26 Halo (dark)', url: ICL(466604) },
  'halo-light': { label: 'iOS 26 Halo (light)', url: ICL(466603) },
  'dusk-dark': { label: 'iOS 26 Dusk (dark)', url: ICL(466610) },
  'dusk-light': { label: 'iOS 26 Dusk (light)', url: ICL(466609) },
};

type Blob = [x: number, y: number, r: number, color: string, alpha: number];
interface Spec { label: string; base: [number, string][]; blobs: Blob[]; bands?: [y: number, h: number, color: string, alpha: number, tilt: number][] }

export const WALLPAPER_SPECS: Record<string, Spec> = {
  liquid: {
    label: 'Liquid Blue',
    base: [[0, '#021034'], [0.45, '#0a2f86'], [1, '#04103a']],
    blobs: [[0.15, 0.2, 0.55, '#2f7bff', 0.75], [0.9, 0.45, 0.5, '#36c3ff', 0.6], [0.3, 0.85, 0.6, '#5b3dff', 0.55], [0.7, 0.05, 0.35, '#7fd4ff', 0.35]],
    bands: [[0.38, 0.16, '#9fd8ff', 0.28, -0.18], [0.62, 0.1, '#ffffff', 0.12, 0.12]],
  },
  sky: {
    label: 'Sky',
    base: [[0, '#1c5fd6'], [0.55, '#5aa2f2'], [1, '#c9e3ff']],
    blobs: [[0.2, 0.75, 0.5, '#ffffff', 0.45], [0.85, 0.9, 0.45, '#e8f2ff', 0.5], [0.8, 0.15, 0.4, '#2a4fd0', 0.4]],
  },
  sunrise: {
    label: 'Sunrise',
    base: [[0, '#1b1e5e'], [0.4, '#7b2f86'], [0.72, '#ef6a62'], [1, '#ffc36e']],
    blobs: [[0.8, 0.3, 0.45, '#ff6fa8', 0.5], [0.15, 0.6, 0.5, '#ff9a5a', 0.45], [0.5, 1, 0.5, '#ffe29a', 0.5]],
  },
  aurora: {
    label: 'Aurora',
    base: [[0, '#030c14'], [0.5, '#06302d'], [1, '#04121b']],
    blobs: [[0.2, 0.35, 0.55, '#16c79a', 0.55], [0.85, 0.25, 0.45, '#6a4cff', 0.45], [0.55, 0.75, 0.55, '#0fa3b1', 0.45]],
    bands: [[0.3, 0.2, '#5fffc8', 0.18, 0.25]],
  },
  bloom: {
    label: 'Bloom',
    base: [[0, '#2a0838'], [0.5, '#6d1b6e'], [1, '#1c0a3a']],
    blobs: [[0.75, 0.3, 0.55, '#ff4fb4', 0.6], [0.2, 0.7, 0.55, '#a14bff', 0.55], [0.6, 0.9, 0.4, '#ff9ad0', 0.35]],
  },
  graphite: {
    label: 'Graphite',
    base: [[0, '#0b0b0d'], [0.6, '#24252b'], [1, '#3a3c44']],
    blobs: [[0.8, 0.2, 0.5, '#5a5d68', 0.35], [0.2, 0.85, 0.5, '#2c2e36', 0.5]],
  },
};

export const WALLPAPER_OPTIONS = [
  ...Object.entries(IOS_WALLPAPERS).map(([value, s]) => ({ value, label: s.label })),
  ...Object.entries(WALLPAPER_SPECS).map(([value, s]) => ({ value, label: `Larpboard ${s.label}` })),
  { value: 'custom', label: 'Custom (upload below)' },
];

function paint(spec: Spec, W: number, H: number) {
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext('2d')!;
  const g = ctx.createLinearGradient(0, 0, W * 0.25, H);
  for (const [o, c] of spec.base) g.addColorStop(o, c);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const layer = document.createElement('canvas');
  layer.width = W;
  layer.height = H;
  const l = layer.getContext('2d')!;
  for (const [x, y, r, c, a] of spec.blobs) {
    const rg = l.createRadialGradient(x * W, y * H, 0, x * W, y * H, r * W * 1.4);
    rg.addColorStop(0, c);
    rg.addColorStop(1, c + '00');
    l.globalAlpha = a;
    l.fillStyle = rg;
    l.fillRect(0, 0, W, H);
  }
  l.globalAlpha = 1;
  for (const [y, h, c, a, tilt] of spec.bands ?? []) {
    l.save();
    l.translate(W / 2, y * H);
    l.rotate(tilt);
    const bg = l.createLinearGradient(0, -h * H, 0, h * H);
    bg.addColorStop(0, c + '00');
    bg.addColorStop(0.5, c);
    bg.addColorStop(1, c + '00');
    l.globalAlpha = a;
    l.fillStyle = bg;
    l.fillRect(-W, -h * H, W * 2, h * H * 2);
    l.restore();
  }
  ctx.filter = `blur(${Math.round(W * 0.03)}px)`;
  ctx.drawImage(layer, 0, 0);
  ctx.filter = 'none';
  // fine grain so gradients don't band
  const img = ctx.getImageData(0, 0, W, H);
  let s = 1234567;
  for (let i = 0; i < img.data.length; i += 4) {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    const n = ((s >> 16) % 7) - 3;
    img.data[i] += n;
    img.data[i + 1] += n;
    img.data[i + 2] += n;
  }
  ctx.putImageData(img, 0, 0);
  return cv;
}

function blurred(src: CanvasImageSource, W: number, H: number) {
  const cv = document.createElement('canvas');
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext('2d')!;
  // overdraw past the edges so the blur doesn't pull in transparency
  ctx.filter = `blur(${Math.round(W * 0.06)}px) saturate(1.7)`;
  ctx.drawImage(src, -W * 0.08, -H * 0.08, W * 1.16, H * 1.16);
  return cv.toDataURL('image/jpeg', 0.86);
}

function coverImage(url: string, W: number, H: number): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const cv = document.createElement('canvas');
      cv.width = W;
      cv.height = H;
      const k = Math.max(W / img.width, H / img.height);
      const w = img.width * k, h = img.height * k;
      cv.getContext('2d')!.drawImage(img, (W - w) / 2, (H - h) / 2, w, h);
      resolve(cv);
    };
    img.onerror = reject;
    img.src = url;
  });
}

export interface Wallpaper { sharp: string; blur: string }
const cache = new Map<string, Wallpaper>();

/** Sharp + pre-blurred wallpaper data URLs at 2x the screen size. */
export function useWallpaper(key: string, custom: string, w: number, h: number): Wallpaper | null {
  const id = key === 'custom' && custom ? `custom:${custom.length}:${custom.slice(-64)}` : key in IOS_WALLPAPERS || key in WALLPAPER_SPECS ? key : 'sky-dark';
  const [wp, setWp] = useState<Wallpaper | null>(() => cache.get(`${id}@${w}x${h}`) ?? null);
  useEffect(() => {
    const ck = `${id}@${w}x${h}`;
    const hit = cache.get(ck);
    if (hit) {
      setWp(hit);
      return;
    }
    let alive = true;
    const W = w * 2, H = h * 2;
    const make = async () => {
      const cv = id.startsWith('custom:')
        ? await coverImage(custom, W, H)
        : id in IOS_WALLPAPERS
          ? await coverImage(proxied(IOS_WALLPAPERS[id].url, W, H), W, H)
          : paint(WALLPAPER_SPECS[id], W, H);
      const out = { sharp: cv.toDataURL('image/jpeg', 0.92), blur: blurred(cv, W, H) };
      cache.set(ck, out);
      if (alive) setWp(out);
    };
    make().catch(() => undefined);
    return () => {
      alive = false;
    };
  }, [id, w, h]); // eslint-disable-line react-hooks/exhaustive-deps
  return wp;
}
