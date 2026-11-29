import { useId } from 'react';

export interface Line {
  data: number[];
  color: string;
  dashed?: boolean;
  width?: number;
  fill?: boolean;
  axis?: 'left' | 'right';
}

interface Props {
  width: number;
  height: number;
  series: Line[];
  labels?: string[];
  yTicks?: number;
  formatY?: (v: number) => string;
  formatY2?: (v: number) => string;
  grid?: boolean;
  xAxis?: boolean;
  yAxis?: boolean;
  font?: number;
  textColor?: string;
  gridColor?: string;
  xTickCount?: number;
  gridDash?: string;
  /** x-domain length when data is shorter (e.g. today-so-far) */
  points?: number;
}

function niceStep(raw: number) {
  if (raw <= 0) return 1;
  const e = Math.pow(10, Math.floor(Math.log10(raw)));
  const f = raw / e;
  const nf = f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10;
  return nf * e;
}

function scale(values: number[], ticks: number) {
  const max = Math.max(0, ...values);
  const step = niceStep((max || 1) / ticks);
  const top = step * Math.max(1, Math.ceil(max / step));
  return { top, step, count: Math.round(top / step) };
}

/** Monotone cubic path (no overshoot below the baseline). */
export function monotonePath(pts: [number, number][]) {
  const n = pts.length;
  if (n === 0) return '';
  if (n === 1) return `M${pts[0][0]},${pts[0][1]}`;
  const dx: number[] = [], m: number[] = [];
  for (let i = 0; i < n - 1; i++) {
    dx[i] = pts[i + 1][0] - pts[i][0];
    m[i] = (pts[i + 1][1] - pts[i][1]) / (dx[i] || 1);
  }
  const t: number[] = new Array(n);
  t[0] = m[0];
  t[n - 1] = m[n - 2];
  for (let i = 1; i < n - 1; i++) t[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2;
  for (let i = 0; i < n - 1; i++) {
    if (m[i] === 0) {
      t[i] = t[i + 1] = 0;
      continue;
    }
    const a = t[i] / m[i], b = t[i + 1] / m[i], s = a * a + b * b;
    if (s > 9) {
      const k = 3 / Math.sqrt(s);
      t[i] = k * a * m[i];
      t[i + 1] = k * b * m[i];
    }
  }
  let d = `M${pts[0][0].toFixed(2)},${pts[0][1].toFixed(2)}`;
  for (let i = 0; i < n - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], h = dx[i] / 3;
    d += `C${(x0 + h).toFixed(2)},${(y0 + t[i] * h).toFixed(2)},${(x1 - h).toFixed(2)},${(y1 - t[i + 1] * h).toFixed(2)},${x1.toFixed(2)},${y1.toFixed(2)}`;
  }
  return d;
}

export function LineChart({
  width,
  height,
  series,
  labels = [],
  yTicks = 4,
  formatY = (v) => String(v),
  formatY2 = (v) => String(v),
  grid = true,
  xAxis = true,
  yAxis = true,
  font = 11,
  textColor = '#616161',
  gridColor = '#ebebeb',
  xTickCount = 5,
  gridDash,
  points,
}: Props) {
  const uid = useId().replace(/:/g, '');
  const left = series.filter((s) => s.axis !== 'right');
  const right = series.filter((s) => s.axis === 'right');
  const L = scale(left.flatMap((s) => s.data), yTicks);
  const R = scale(right.flatMap((s) => s.data), L.count);
  const tickVals = Array.from({ length: L.count + 1 }, (_, i) => i * L.step);
  const charW = font * 0.6;
  const padL = yAxis ? Math.max(...tickVals.map((v) => formatY(v).length)) * charW + 10 : 0;
  const padR = yAxis && right.length ? Math.max(...tickVals.map((_, i) => formatY2((R.top / L.count) * i).length)) * charW + 10 : 4;
  const padT = 6;
  const padB = xAxis ? font + 12 : 2;
  const w = width - padL - padR;
  const h = height - padT - padB;
  const n = Math.max(points ?? 0, ...series.map((s) => s.data.length), 2);
  const x = (i: number) => padL + (i / (n - 1)) * w;
  const y = (v: number, top: number) => padT + (1 - v / top) * h;
  const baseY = padT + h;

  const xIdx = xAxis && labels.length
    ? Array.from(new Set(Array.from({ length: Math.min(xTickCount, n) }, (_, k) => Math.round((k * (n - 1)) / Math.max(1, Math.min(xTickCount, n) - 1)))))
    : [];

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} style={{ display: 'block', overflow: 'visible' }}>
      <defs>
        {series.map((s, i) => (
          <linearGradient key={i} id={`g${uid}${i}`} x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor={s.color} stopOpacity={0.22} />
            <stop offset="100%" stopColor={s.color} stopOpacity={0} />
          </linearGradient>
        ))}
      </defs>
      {grid &&
        tickVals.map((v, i) => (
          <line key={i} x1={padL} x2={padL + w} y1={y(v, L.top)} y2={y(v, L.top)} stroke={gridColor} strokeDasharray={gridDash} strokeWidth={1} />
        ))}
      {yAxis &&
        tickVals.map((v, i) => (
          <text key={i} x={padL - 8} y={y(v, L.top) + font * 0.35} textAnchor="end" fontSize={font} fill={textColor}>
            {formatY(v)}
          </text>
        ))}
      {yAxis && right.length > 0 &&
        tickVals.map((_, i) => {
          const v = (R.top / L.count) * i;
          return (
            <text key={i} x={padL + w + 8} y={y(v, R.top) + font * 0.35} textAnchor="start" fontSize={font} fill={textColor}>
              {formatY2(v)}
            </text>
          );
        })}
      {xIdx.map((i, k) => (
        <text
          key={i}
          x={x(i)}
          y={height - 2}
          textAnchor={k === 0 ? 'start' : k === xIdx.length - 1 ? 'end' : 'middle'}
          fontSize={font}
          fill={textColor}
        >
          {labels[i]}
        </text>
      ))}
      {series.map((s, si) => {
        const top = s.axis === 'right' ? R.top : L.top;
        const pts = s.data.map((v, i) => [x(i), y(v, top)] as [number, number]);
        const d = monotonePath(pts);
        return (
          <g key={si}>
            {s.fill && pts.length > 1 && (
              <path d={`${d}L${pts[pts.length - 1][0]},${baseY}L${pts[0][0]},${baseY}Z`} fill={`url(#g${uid}${si})`} />
            )}
            <path
              d={d}
              fill="none"
              stroke={s.color}
              strokeWidth={s.width ?? 2}
              strokeDasharray={s.dashed ? '4 4' : undefined}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </g>
        );
      })}
    </svg>
  );
}

export function Donut({ size, thickness, parts }: { size: number; thickness: number; parts: { value: number; color: string }[] }) {
  const r = (size - thickness) / 2;
  const c = 2 * Math.PI * r;
  const total = parts.reduce((a, p) => a + p.value, 0) || 1;
  let acc = 0;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} style={{ display: 'block' }}>
      {parts.map((p, i) => {
        const len = (p.value / total) * c;
        const gap = parts.length > 1 ? 2 : 0;
        const el = (
          <circle
            key={i}
            cx={size / 2}
            cy={size / 2}
            r={r}
            fill="none"
            stroke={p.color}
            strokeWidth={thickness}
            strokeDasharray={`${Math.max(0, len - gap)} ${c}`}
            strokeDashoffset={-acc}
            transform={`rotate(-90 ${size / 2} ${size / 2})`}
          />
        );
        acc += len;
        return el;
      })}
    </svg>
  );
}
