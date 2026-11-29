// Seeded, deterministic data generation + formatting helpers.

export function rng(seed: number) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Number from any loose input: "12k", "$1.2m", "45%", "" → fallback. */
export function toNum(v: unknown, fallback = 0): number {
  if (typeof v === 'number') return Number.isFinite(v) ? v : fallback;
  if (typeof v !== 'string') return fallback;
  const s = v.trim().toLowerCase().replace(/[$€£¥%\s_]/g, '').replace(/,/g, '');
  const m = s.match(/^(-?\d*\.?\d+)([km]?)$/);
  if (!m) return fallback;
  const n = parseFloat(m[1]);
  return m[2] === 'k' ? n * 1e3 : m[2] === 'm' ? n * 1e6 : n;
}

export const TRENDS = [
  { value: 'growth', label: 'Steady growth' },
  { value: 'rocket', label: 'Hockey stick' },
  { value: 'steady', label: 'Flat' },
  { value: 'spike', label: 'Viral spike' },
  { value: 'decline', label: 'Cooling off' },
  { value: 'wave', label: 'Weekly waves' },
];

export const RANGES = [
  { value: 'today', label: 'Today' },
  { value: 'yesterday', label: 'Yesterday' },
  { value: '7', label: 'Last 7 days' },
  { value: '30', label: 'Last 30 days' },
  { value: '90', label: 'Last 90 days' },
];

export const CURRENCIES = ['USD', 'CAD', 'EUR', 'GBP', 'AUD', 'NZD', 'JPY', 'INR', 'BRL', 'MXN'].map((c) => ({
  value: c,
  label: c,
}));

function shape(trend: string, x: number, i: number): number {
  switch (trend) {
    case 'rocket':
      return 0.15 + 2.2 * Math.pow(x, 2.4);
    case 'steady':
      return 1;
    case 'spike':
      return 0.7 + 2.6 * Math.exp(-Math.pow(x - 0.72, 2) / 0.006) + 0.3 * x;
    case 'decline':
      return 1.5 - 0.9 * x;
    case 'wave':
      return 1 + 0.35 * Math.sin((i / 7) * Math.PI * 2);
    default:
      return 0.55 + 0.9 * x;
  }
}

/** Hour-of-day traffic curve: quiet overnight, lunch bump, evening peak. */
function diurnal(h: number) {
  return 0.1 + Math.exp(-Math.pow((h - 20) / 3.6, 2)) + 0.55 * Math.exp(-Math.pow((h - 12.5) / 2.6, 2));
}

export interface SeriesOpts {
  total: number;
  points: number;
  trend?: string;
  noise?: number;
  seed?: number;
  integer?: boolean;
  hourly?: boolean;
}

/** A series of `points` values summing to `total`, shaped by `trend`. */
export function series({ total, points, trend = 'growth', noise = 0.25, seed = 1, integer = false, hourly = false }: SeriesOpts): number[] {
  const r = rng(seed);
  const raw = Array.from({ length: points }, (_, i) => {
    const x = points === 1 ? 1 : i / (points - 1);
    const base = hourly ? diurnal(i) * (0.85 + 0.3 * x) : shape(trend, x, i);
    return Math.max(0.03, base * (1 + noise * (r() * 2 - 1)));
  });
  const sum = raw.reduce((a, b) => a + b, 0);
  const scaled = raw.map((v) => (v / sum) * total);
  if (!integer) return scaled;
  const floors = scaled.map(Math.floor);
  let rem = Math.round(total) - floors.reduce((a, b) => a + b, 0);
  const order = scaled.map((v, i) => [v - floors[i], i]).sort((a, b) => b[0] - a[0]);
  for (let k = 0; k < order.length && rem > 0; k++, rem--) floors[order[k][1]]++;
  return floors;
}

/** Series hovering around an average value (rates, AOV) instead of summing to a total. */
export function levelSeries(avg: number, points: number, seed: number, noise = 0.18): number[] {
  return series({ total: avg * points, points, trend: 'steady', noise, seed });
}

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const FULL_MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

export function parseDate(s?: string): Date {
  const m = (s || '').match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (m) return new Date(+m[1], +m[2] - 1, +m[3]);
  const d = new Date();
  return new Date(d.getFullYear(), d.getMonth(), d.getDate());
}

export const shortDate = (d: Date) => `${MONTHS[d.getMonth()]} ${d.getDate()}`;
export const longDate = (d: Date) => `${MONTHS[d.getMonth()]} ${d.getDate()}, ${d.getFullYear()}`;
export const isoDate = (d: Date) =>
  `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const lockDate = (d: Date) => `${DAYS[d.getDay()]}, ${FULL_MONTHS[d.getMonth()]} ${d.getDate()}`;
const addDays = (d: Date, n: number) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);

function span(a: Date, b: Date) {
  if (a.getFullYear() === b.getFullYear()) return `${shortDate(a)}–${shortDate(b)}, ${b.getFullYear()}`;
  return `${longDate(a)}–${longDate(b)}`;
}

export interface Timeline {
  labels: string[];
  points: number;
  hourly: boolean;
  rangeLabel: string;
  periodText: string;
  prevText: string;
  compareLabel: string;
  start: Date;
  end: Date;
}

export function hourLabel(h: number) {
  const hh = h % 12 === 0 ? 12 : h % 12;
  return `${hh} ${h < 12 ? 'AM' : 'PM'}`;
}

export function timeline(range: string, endDate?: string): Timeline {
  let end = parseDate(endDate);
  const rangeLabel = RANGES.find((r) => r.value === range)?.label ?? 'Last 30 days';
  if (range === 'today' || range === 'yesterday') {
    if (range === 'yesterday') end = addDays(end, -1);
    const prev = addDays(end, -1);
    return {
      labels: Array.from({ length: 24 }, (_, h) => hourLabel(h)),
      points: 24,
      hourly: true,
      rangeLabel,
      periodText: longDate(end),
      prevText: longDate(prev),
      compareLabel: range === 'today' ? 'Yesterday' : 'Previous day',
      start: end,
      end,
    };
  }
  const n = Math.max(2, toNum(range, 30));
  const start = addDays(end, -(n - 1));
  const pEnd = addDays(start, -1);
  const pStart = addDays(pEnd, -(n - 1));
  return {
    labels: Array.from({ length: n }, (_, i) => shortDate(addDays(start, i))),
    points: n,
    hourly: false,
    rangeLabel,
    periodText: span(start, end),
    prevText: span(pStart, pEnd),
    compareLabel: 'Previous period',
    start,
    end,
  };
}

export function money(n: number, cur = 'USD', dec?: number) {
  const o: Intl.NumberFormatOptions = { style: 'currency', currency: cur };
  if (dec !== undefined) {
    o.minimumFractionDigits = dec;
    o.maximumFractionDigits = dec;
  }
  try {
    return new Intl.NumberFormat('en-US', o).format(n);
  } catch {
    return new Intl.NumberFormat('en-US', { ...o, currency: 'USD' }).format(n);
  }
}

export function compactMoney(n: number, cur = 'USD') {
  try {
    return new Intl.NumberFormat('en-US', { style: 'currency', currency: cur, notation: 'compact', maximumFractionDigits: 1 }).format(n);
  } catch {
    return '$' + compact(n);
  }
}

export const num = (n: number, dec = 0) =>
  new Intl.NumberFormat('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }).format(n);

export const compact = (n: number) =>
  new Intl.NumberFormat('en-US', { notation: 'compact', maximumFractionDigits: 1 }).format(n);

export const pct = (n: number, dec = 1) => `${n.toFixed(dec)}%`;

/** Rows from a textarea: one per line, cells split by `|` (if present) or `,`. `#` lines are comments. */
export function parseRows(text: unknown): string[][] {
  return String(text ?? '')
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l && !l.startsWith('#'))
    .map((l) => (l.includes('|') ? l.split('|') : l.split(',')).map((c) => c.trim()));
}

/** Deterministic pseudo-random number in [lo, hi] for a named slot. */
export function jitter(seed: number, key: string, lo: number, hi: number) {
  let h = seed * 2654435761;
  for (let i = 0; i < key.length; i++) h = Math.imul(h ^ key.charCodeAt(i), 16777619);
  return lo + rng(h >>> 0)() * (hi - lo);
}
