import { ArrowDownRight, ArrowUpRight } from 'lucide-react';
import { jitter, parseRows, series, timeline, toNum, levelSeries, type Timeline } from '../../lib/data';
import type { Cfg } from '../types';

export function Delta({ v, size = 13 }: { v: number; size?: number }) {
  const up = v >= 0;
  const Icon = up ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={'sh-delta ' + (up ? 'up' : 'down')} style={{ fontSize: size }}>
      <Icon size={size + 1} strokeWidth={2.4} />
      {Math.abs(v) < 10 && Math.abs(v) % 1 !== 0 ? Math.abs(v).toFixed(1) : Math.abs(v).toFixed(0)}%
    </span>
  );
}

export function ShopifyBag({ size = 22, color = '#95bf47', s: sColor = '#fff' }: { size?: number; color?: string; s?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24">
      <path d="M5.2 7.5h13.6l1.2 13.2a1 1 0 0 1-1 1.1H5a1 1 0 0 1-1-1.1z" fill={color} />
      <path d="M8.6 9.2V6.6a3.4 3.4 0 0 1 6.8 0v2.6" fill="none" stroke={color} strokeWidth="1.8" strokeLinecap="round" />
      <path d="M13.4 12.1c-.5-.3-1.1-.4-1.6-.4-1.2 0-1.9.7-1.9 1.5 0 1.9 3 1.6 3 3.1 0 .6-.5 1.1-1.4 1.1-.7 0-1.4-.3-1.8-.6" fill="none" stroke={sColor} strokeWidth="1.3" strokeLinecap="round" />
    </svg>
  );
}

export interface ShopData {
  tl: Timeline;
  cur: string;
  total: number;
  orders: number;
  sessions: number;
  conv: number;
  aov: number;
  ch: { sales: number; orders: number; sessions: number; conv: number; aov: number; returning: number; fulfilled: number };
  sales: number[];
  prevSales: number[];
  sessionsS: number[];
  prevSessionsS: number[];
  ordersS: number[];
  prevOrdersS: number[];
  convS: number[];
  prevConvS: number[];
  aovS: number[];
  prevAovS: number[];
  products: { name: string; units: number; revenue: number; change: number }[];
  channels: { name: string; share: number; amount: number }[];
  devices: { name: string; share: number }[];
  breakdown: { label: string; value: number; strong?: boolean }[];
}

/** One coherent dataset (sales, sessions, orders, conversion) shared by every Shopify view. */
export function shopData(c: Cfg): ShopData {
  const tl = timeline(c.range, c.endDate);
  const seed = toNum(c.seed, 1);
  const noise = toNum(c.noise, 0.25);
  const total = toNum(c.totalSales);
  const orders = Math.round(toNum(c.orders));
  const sessions = Math.round(toNum(c.sessions));
  const chSales = toNum(c.salesChange), chOrders = toNum(c.ordersChange), chSess = toNum(c.sessionsChange);
  const conv = sessions ? (orders / sessions) * 100 : 0;
  const aov = orders ? total / orders : 0;
  const chConv = ((1 + chOrders / 100) / (1 + chSess / 100) - 1) * 100;
  const chAov = ((1 + chSales / 100) / (1 + chOrders / 100) - 1) * 100;
  const p = { points: tl.points, noise, hourly: tl.hourly };
  const sales = series({ ...p, total, trend: c.trend, seed });
  const prevSales = series({ ...p, total: total / (1 + chSales / 100), trend: 'steady', seed: seed + 11 });
  const sessionsS = series({ ...p, total: sessions, trend: c.trend, seed: seed + 2, integer: true });
  const prevSessionsS = series({ ...p, total: sessions / (1 + chSess / 100), trend: 'steady', seed: seed + 13, integer: true });
  const ordersS = series({ ...p, total: orders, trend: c.trend, seed: seed + 3, integer: true });
  const prevOrdersS = series({ ...p, total: orders / (1 + chOrders / 100), trend: 'steady', seed: seed + 14, integer: true });
  const convS = levelSeries(conv, tl.points, seed + 4);
  const prevConvS = levelSeries(conv / (1 + chConv / 100), tl.points, seed + 15);
  const aovS = levelSeries(aov, tl.points, seed + 5, 0.12);
  const prevAovS = levelSeries(aov / (1 + chAov / 100), tl.points, seed + 16, 0.12);

  const products = parseRows(c.products)
    .map((r) => {
      const units = toNum(r[1]);
      return { name: r[0], units, revenue: units * toNum(r[2]), change: Math.round(jitter(seed, r[0], -12, 48)) };
    })
    .sort((a, b) => b.revenue - a.revenue);

  const chRows = parseRows(c.channels).map((r) => ({ name: r[0], share: toNum(r[1]) }));
  const chSum = chRows.reduce((a, r) => a + r.share, 0) || 1;
  const channels = chRows.map((r) => ({ ...r, share: r.share / chSum, amount: (total * r.share) / chSum }));
  const devRows = parseRows(c.devices).map((r) => ({ name: r[0], share: toNum(r[1]) }));
  const devSum = devRows.reduce((a, r) => a + r.share, 0) || 1;
  const devices = devRows.map((r) => ({ ...r, share: r.share / devSum }));

  const d = toNum(c.discountRate) / 100, ret = toNum(c.returnRate) / 100, s = toNum(c.shippingRate) / 100, t = toNum(c.taxRate) / 100;
  const gross = total / (1 - d - ret + s + t || 1);
  const breakdown = [
    { label: 'Gross sales', value: gross },
    { label: 'Discounts', value: -gross * d },
    { label: 'Returns', value: -gross * ret },
    { label: 'Net sales', value: gross * (1 - d - ret), strong: true },
    { label: 'Shipping charges', value: gross * s },
    { label: 'Return fees', value: 0 },
    { label: 'Taxes', value: gross * t },
    { label: 'Total sales', value: total, strong: true },
  ];

  return {
    tl, cur: c.currency, total, orders, sessions, conv, aov,
    ch: {
      sales: chSales, orders: chOrders, sessions: chSess, conv: chConv, aov: chAov,
      returning: Math.round(jitter(seed, 'ret', -6, 14)), fulfilled: chOrders + Math.round(jitter(seed, 'ful', -3, 3)),
    },
    sales, prevSales, sessionsS, prevSessionsS, ordersS, prevOrdersS, convS, prevConvS, aovS, prevAovS,
    products, channels, devices, breakdown,
  };
}

export const shopifyDataDefaults = {
  currency: 'USD',
  range: '30',
  endDate: '',
  trend: 'growth',
  noise: 0.3,
  seed: 7,
  totalSales: 48213.57,
  salesChange: 34,
  sessions: 61240,
  sessionsChange: 21,
  orders: 912,
  ordersChange: 29,
  products: `Heavyweight Hoodie - Black, 214, 64
Everyday Crewneck - Oat, 188, 48
Cargo Joggers - Olive, 141, 58
Logo Tee 3-Pack, 166, 39
Wool Beanie - Charcoal, 203, 24`,
  channels: `Online Store, 61
Facebook & Instagram, 22
TikTok, 12
Google & YouTube, 5`,
  devices: `Mobile, 78
Desktop, 19
Tablet, 3`,
};
