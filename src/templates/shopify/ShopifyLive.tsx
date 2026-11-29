import { useMemo } from 'react';
import { ChevronLeft, Plus, Minus, Search, Globe as GlobeIcon, Eye, Map, Maximize2, ShoppingCart, CreditCard, PackageCheck } from 'lucide-react';
import { Globe } from '../../lib/Globe';
import { LineChart } from '../../lib/charts';
import { DEFAULT_CITIES, parseCities, useLiveSim, type Snapshot } from '../../lib/livesim';
import { money, num, parseRows, series, toNum } from '../../lib/data';
import type { Cfg } from '../types';
import { AdminFrame, SidekickBar, adminSize } from './admin';
import { Phone, StatusBar } from './mobileParts';
import './mobile.css';
import './live.css';

const SPARK = '#13ACF0';
const COL_W = 494;

function useLive(c: Cfg) {
  const cities = useMemo(() => parseCities(c.cities), [c.cities]);
  const cfg = {
    visitors: Math.max(0, toNum(c.visitors)),
    ordersPerHour: Math.max(0, toNum(c.ordersPerHour)),
    cartPct: toNum(c.cartPct),
    checkoutPct: toNum(c.checkoutPct),
    aov: toNum(c.aov, 50),
    returningPct: toNum(c.returningPct),
    speed: toNum(c.speed, 1),
    cities,
  };
  const { sim, snap } = useLiveSim(cfg, toNum(c.seed, 1), !!c.paused);
  const hour = c.hour === '' || c.hour === undefined ? new Date().getHours() : Math.max(0, Math.min(23, toNum(c.hour)));
  const countryOf = new globalThis.Map(cities.map((x) => [x.city, x.country] as [string, string]));
  return { sim, snap, hour, countryOf };
}

function todaySeries(total: number, hour: number, seed: number) {
  const full = series({ total, points: 24, hourly: true, seed, noise: 0.25 });
  const upTo = full.slice(0, hour + 1);
  const sum = upTo.reduce((a, b) => a + b, 0) || 1;
  return upTo.map((v) => (v / sum) * total);
}

function globeProps(c: Cfg, sim: any) {
  return {
    sim,
    focusLat: toNum(c.focusLat),
    focusLon: toNum(c.focusLon),
    zoom: toNum(c.zoom, 1),
    autoRotate: !!c.autoRotate,
    paused: !!c.paused,
    shop: c.showPin ? { lat: toNum(c.shopLat), lon: toNum(c.shopLon) } : null,
  };
}

function HexIcon({ color = '#079EE1', size = 12 }: { color?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 12 12">
      <path d="M6 .8 10.5 3.4v5.2L6 11.2 1.5 8.6V3.4Z" fill={color} />
    </svg>
  );
}

// ---------------------------------------------------------------- desktop

function MetricCard({ label, value, data }: { label: string; value: string; data: number[] }) {
  return (
    <div className="na-card na-metric">
      <div className="na-ct">{label}</div>
      <div className="na-val">{value}</div>
      <div className="na-spark">
        <LineChart width={112} height={30} points={24} series={[{ data, color: SPARK, fill: false, width: 1.6 }]} yAxis={false} xAxis={false} grid={false} />
      </div>
    </div>
  );
}

function Behavior({ snap }: { snap: Snapshot }) {
  const items: [string, number][] = [
    ['Active carts', snap.carts],
    ['Checking out', snap.checkout],
    ['Purchased', snap.purchased],
  ];
  const max = Math.max(1, ...items.map((x) => x[1]));
  return (
    <div className="na-behavior">
      {items.map(([l, v]) => (
        <div key={l} className="na-bcol">
          <div className="na-blabel">{l}</div>
          <div className="na-bval">{num(v)}</div>
          <div className="na-bbar"><div style={{ height: v > 0 ? `${Math.max(4, (v / max) * 100)}%` : 0 }} /></div>
        </div>
      ))}
    </div>
  );
}

function Desktop({ c }: { c: Cfg }) {
  const { sim, snap, hour, countryOf } = useLive(c);
  const seed = toNum(c.seed, 1);
  const { W, H, PW, PH } = adminSize(c, 1680, 1050);
  const sales = toNum(c.totalSales) + snap.sales;
  const sessions = toNum(c.sessions) + snap.sessions;
  const orders = toNum(c.orders) + snap.orders;
  const products = parseRows(c.products).slice(0, 5);
  const totalCity = snap.byCity.reduce((a, x) => a + x.count, 0) || 1;
  const newV = Math.max(0, totalCity - snap.returning);
  return (
    <AdminFrame c={c} page="Live View" W={W} H={H}>
        <div className="na-globe" style={{ left: (COL_W + 16) / 2 }}>
          <Globe width={PW} height={PH} {...globeProps(c, sim)} />
        </div>
        <div className="na-col">
          <div className="na-head">
            <GlobeIcon size={14} strokeWidth={1.9} />
            <span>Live View</span>
            <span className="na-justnow"><i />Just now</span>
          </div>
          <div className="na-grid2">
            <MetricCard label="Visitors right now" value={num(snap.visitors)} data={todaySeries(snap.visitors * 6, hour, seed + 1)} />
            <MetricCard label="Total sales" value={money(sales, c.currency)} data={todaySeries(sales, hour, seed + 2)} />
            <MetricCard label="Sessions" value={num(sessions)} data={todaySeries(sessions, hour, seed + 3)} />
            <MetricCard label="Orders" value={num(orders)} data={todaySeries(orders, hour, seed + 4)} />
          </div>
          <div className="na-card na-bcard">
            <div className="na-ct">Customer behavior</div>
            <Behavior snap={snap} />
          </div>
          <div className="na-card na-list">
            <div className="na-ct">Sessions by location</div>
            <div className="na-rows">
              {snap.byCity.slice(0, 5).map((x) => (
                <div key={x.name} className="na-row">
                  <div className="na-rowtop">
                    <span className="na-ellipsis">{countryOf.get(x.name) ? `${countryOf.get(x.name)} · ${x.name}` : x.name}</span>
                    <span>{num(x.count)}</span>
                  </div>
                  <div className="na-bar"><div style={{ width: `${(x.count / (snap.byCity[0]?.count || 1)) * 100}%` }} /></div>
                </div>
              ))}
            </div>
          </div>
          <div className="na-card na-list">
            <div className="na-ct">New vs returning customers</div>
            <div className="na-split">
              <div style={{ flex: Math.max(1, newV) }} className="a" />
              <div style={{ flex: Math.max(1, snap.returning) }} className="b" />
            </div>
            <div className="na-splitlegend">
              <span><i className="a" />New <b>{num(newV)}</b></span>
              <span><i className="b" />Returning <b>{num(snap.returning)}</b></span>
            </div>
          </div>
          <div className="na-card na-list">
            <div className="na-ct">Total sales by product</div>
            <div className="na-rows tight">
              {products.map((p) => (
                <div key={p[0]} className="na-prow">
                  <span className="na-ellipsis">{p[0]}</span>
                  <span>{money(toNum(p[1]), c.currency)}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div className="na-tools">
          <div className="na-locsearch"><Search size={15} /><span>Search location</span></div>
          <span className="na-round"><Eye size={15} /></span>
          <span className="na-round"><Map size={15} /></span>
          <span className="na-round"><Maximize2 size={14} /></span>
        </div>
        <div className="na-legend">
          <span><i className="na-orderdot" />Orders</span>
          <span><HexIcon />Visitors right now</span>
        </div>
        <div className="na-zoom">
          <span><Plus size={16} /></span>
          <span className="dim"><Minus size={16} /></span>
        </div>
        {c.sidekick && <SidekickBar />}
    </AdminFrame>
  );
}

// ---------------------------------------------------------------- mobile

function MBehavior({ snap }: { snap: Snapshot }) {
  const items: [typeof ShoppingCart, string, number][] = [
    [ShoppingCart, 'Active carts', snap.carts],
    [CreditCard, 'Checking out', snap.checkout],
    [PackageCheck, 'Purchased', snap.purchased],
  ];
  return (
    <div className="lv-behavior">
      {items.map(([Icon, l, v]) => (
        <div key={l}>
          <div className="lv-blabel"><Icon size={14} />{l}</div>
          <div className="lv-bval">{num(v)}</div>
        </div>
      ))}
    </div>
  );
}

function Mobile({ c }: { c: Cfg }) {
  const { sim, snap, hour } = useLive(c);
  const seed = toNum(c.seed, 1);
  const sales = toNum(c.totalSales) + snap.sales;
  const sessions = toNum(c.sessions) + snap.sessions;
  const orders = toNum(c.orders) + snap.orders;
  return (
    <Phone c={c}>
      <StatusBar time={c.time} battery={toNum(c.battery, 80)} />
      <div className="sm-navbar">
        <ChevronLeft size={26} />
        <div className="sm-navtitle">Live View</div>
        <span className="sm-justnow lv-mjust"><i />Just now</span>
      </div>
      <div className="sm-scroll">
        <div className="lv-mglobe">
          <Globe width={358} height={340} distance={10} {...globeProps(c, sim)} />
          <div className="lv-mlegend">
            <span><i className="na-orderdot" />Orders</span>
            <span><HexIcon size={11} />Visitors</span>
          </div>
        </div>
        <div className="sm-card lv-mvis">
          <div>
            <div className="sm-ct">Visitors right now</div>
            <div className="sm-bignum">{num(snap.visitors)}</div>
          </div>
          <LineChart width={150} height={46} points={24} series={[{ data: todaySeries(snap.visitors * 6, hour, seed + 1), color: SPARK, fill: false, width: 1.8 }]} yAxis={false} xAxis={false} grid={false} />
        </div>
        <div className="sm-grid2">
          <div className="sm-card"><div className="sm-ct">Total sales</div><div className="sm-mval">{money(sales, c.currency)}</div></div>
          <div className="sm-card"><div className="sm-ct">Orders</div><div className="sm-mval">{num(orders)}</div></div>
          <div className="sm-card"><div className="sm-ct">Sessions</div><div className="sm-mval">{num(sessions)}</div></div>
          <div className="sm-card"><div className="sm-ct">Purchased</div><div className="sm-mval">{num(snap.purchased)}</div></div>
        </div>
        <div className="sm-card">
          <div className="sm-ct" style={{ marginBottom: 10 }}>Customer behavior</div>
          <MBehavior snap={snap} />
        </div>
      </div>
    </Phone>
  );
}

export function ShopifyLive({ c }: { c: Cfg }) {
  return c.device === 'mobile' ? <Mobile c={c} /> : <Desktop c={c} />;
}

export const liveDefaults = {
  device: 'desktop',
  storeName: 'Northwind Goods',
  storeInitials: 'NG',
  avatarColor: '#2f6bff',
  ordersBadge: 14,
  currency: 'USD',
  totalSales: 8421.36,
  sessions: 6182,
  orders: 131,
  hour: '',
  visitors: 184,
  ordersPerHour: 42,
  cartPct: 14,
  checkoutPct: 5,
  aov: 64,
  returningPct: 28,
  speed: 1,
  paused: false,
  seed: 21,
  cities: DEFAULT_CITIES,
  products: `Heavyweight Hoodie - Black, 2140.00
Everyday Crewneck - Oat, 1688.50
Wool Beanie - Charcoal, 1015.00
Logo Tee 3-Pack, 996.00
Canvas Tote, 412.00`,
  apps: `Flow
Judge.me Reviews
Klaviyo`,
  sidekick: true,
  focusLat: 30,
  focusLon: -90,
  zoom: 1,
  autoRotate: false,
  showPin: true,
  shopLat: 43.65,
  shopLon: -79.38,
  viewW: 1680,
  viewH: 1050,
  frame: false,
  time: '9:41',
  battery: 82,
};
