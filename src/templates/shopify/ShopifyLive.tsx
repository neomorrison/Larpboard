import { useMemo } from 'react';
import { Calendar, ChevronLeft, Maximize2, Minus, Plus, ShoppingCart, CreditCard, PackageCheck } from 'lucide-react';
import { Globe, GLOBE_THEMES } from '../../lib/Globe';
import { LineChart } from '../../lib/charts';
import { DEFAULT_CITIES, parseCities, useLiveSim, type Snapshot } from '../../lib/livesim';
import { money, num, parseRows, series, toNum } from '../../lib/data';
import type { Cfg } from '../types';
import { TopBar, SideNav } from './ShopifyDesktop';
import { Phone, StatusBar } from './mobileParts';
import './shopify.css';
import './mobile.css';
import './live.css';

const BLUE = '#2c9cf5';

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
  const countryOf = new Map(cities.map((x) => [x.city, x.country]));
  return { sim, snap, hour, countryOf };
}

function todaySeries(total: number, hour: number, seed: number, integer = false) {
  const full = series({ total, points: 24, hourly: true, seed, noise: 0.25, integer });
  const upTo = full.slice(0, hour + 1);
  const sum = upTo.reduce((a, b) => a + b, 0) || 1;
  return upTo.map((v) => (v / sum) * total);
}

function Metric({ label, value, data, hour, big = false }: { label: string; value: string; data?: number[]; hour: number; big?: boolean }) {
  return (
    <div className="lv-metric">
      <div className="sd-ct">{label}</div>
      <div className={'lv-val' + (big ? ' big' : '')}>{value}</div>
      {data && (
        <LineChart width={big ? 300 : 138} height={big ? 54 : 40} points={24} series={[{ data, color: BLUE, fill: true, width: 1.8 }]} yAxis={false} xAxis={false} grid={false} />
      )}
      {!data && <div style={{ height: 40 }} />}
      {data && big && <div className="sd-tile-foot"><span>12 AM</span><span>{hour === 23 ? '11 PM' : 'Now'}</span></div>}
    </div>
  );
}

function Behavior({ snap }: { snap: Snapshot }) {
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

function GlobeLegend() {
  return (
    <div className="lv-legend">
      <span><i className="v" />Visitors</span>
      <span><i className="c" />Active carts</span>
      <span><i className="k" />Checking out</span>
      <span><i className="o" />Purchases</span>
    </div>
  );
}

function globeProps(c: Cfg, sim: any) {
  return {
    sim,
    theme: GLOBE_THEMES[c.globeTheme] ?? GLOBE_THEMES.dark,
    focusLat: toNum(c.focusLat),
    focusLon: toNum(c.focusLon),
    zoom: toNum(c.zoom, 1),
    autoRotate: !!c.autoRotate,
    dotSize: toNum(c.dotSize, 1),
    paused: !!c.paused,
  };
}

function Desktop({ c }: { c: Cfg }) {
  const { sim, snap, hour, countryOf } = useLive(c);
  const seed = toNum(c.seed, 1);
  const sales = toNum(c.totalSales) + snap.sales;
  const sessions = toNum(c.sessions) + snap.sessions;
  const orders = toNum(c.orders) + snap.orders;
  const products = parseRows(c.products).slice(0, 4);
  const totalCity = snap.byCity.reduce((a, x) => a + x.count, 0) || 1;
  const dark = c.globeTheme !== 'light';
  return (
    <div className="sd lv">
      <TopBar c={c} />
      <div className="sd-body">
        <SideNav c={{ ...c, page: 'live' }} active="Analytics" />
        <div className="sd-main">
          <div className="sd-pagehead">
            <div className="lv-title">
              <div className="sd-h1">Live View</div>
              <span className="sd-pill live"><i />Just now</span>
            </div>
            <div className="sd-headright">
              <span className="sd-pill"><Calendar size={14} />Today</span>
              <span className="sd-btn"><Maximize2 size={14} style={{ marginRight: 6 }} />Fullscreen</span>
            </div>
          </div>
          <div className="lv-grid">
            <div className="lv-col">
              <div className="sd-card">
                <Metric big label="Visitors right now" value={num(snap.visitors)} hour={hour} data={todaySeries(snap.visitors * 6, hour, seed + 1)} />
              </div>
              <div className="lv-2">
                <div className="sd-card"><Metric label="Total sales" value={money(sales, c.currency)} hour={hour} data={todaySeries(sales, hour, seed + 2)} /></div>
                <div className="sd-card"><Metric label="Sessions" value={num(sessions)} hour={hour} data={todaySeries(sessions, hour, seed + 3)} /></div>
                <div className="sd-card"><Metric label="Orders" value={num(orders)} hour={hour} data={todaySeries(orders, hour, seed + 4)} /></div>
                <div className="sd-card"><Metric label="Page views" value={num(Math.round(sessions * toNum(c.pagesPerSession, 3.4)))} hour={hour} data={todaySeries(sessions * 3, hour, seed + 5)} /></div>
              </div>
              <div className="sd-card">
                <div className="sd-card-head"><span className="sd-ct">Customer behavior</span></div>
                <Behavior snap={snap} />
              </div>
              <div className="sd-card">
                <div className="sd-card-head"><span className="sd-ct">Sessions by location</span></div>
                <div className="sd-barlist">
                  {snap.byCity.slice(0, 5).map((x) => (
                    <div key={x.name} className="sd-barrow">
                      <div className="sd-barrow-top">
                        <span className="sd-ellipsis">{countryOf.get(x.name) ? `${countryOf.get(x.name)} · ${x.name}` : x.name}</span>
                        <span className="sd-barval">{num(x.count)}</span>
                      </div>
                      <div className="sd-bar"><div style={{ width: `${(x.count / snap.byCity[0].count) * 100}%` }} /></div>
                    </div>
                  ))}
                </div>
              </div>
              <div className="sd-card">
                <div className="sd-card-head"><span className="sd-ct">New vs returning customers</span></div>
                <div className="lv-split">
                  <div style={{ flex: Math.max(1, totalCity - snap.returning) }} className="a" />
                  <div style={{ flex: Math.max(1, snap.returning) }} className="b" />
                </div>
                <div className="lv-splitlegend">
                  <span><i className="a" />New <b>{num(totalCity - snap.returning)}</b></span>
                  <span><i className="b" />Returning <b>{num(snap.returning)}</b></span>
                </div>
              </div>
              <div className="sd-card">
                <div className="sd-card-head"><span className="sd-ct">Top products</span></div>
                <div className="sd-todo">
                  {products.map((p) => (
                    <div key={p[0]} className="sd-todorow">
                      <div className="sd-thumb">{p[0].slice(0, 1)}</div>
                      <span className="sd-ellipsis">{p[0]}</span>
                      <b>{num(Math.max(1, Math.round(toNum(p[1]) / 18)))} sold</b>
                    </div>
                  ))}
                </div>
              </div>
            </div>
            <div className={'lv-globecard' + (dark ? ' dark' : '')}>
              <Globe width={772} height={940} {...globeProps(c, sim)} />
              <div className="lv-zoom"><span><Plus size={16} /></span><span><Minus size={16} /></span></div>
              <GlobeLegend />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function Mobile({ c }: { c: Cfg }) {
  const { sim, snap, hour } = useLive(c);
  const seed = toNum(c.seed, 1);
  const sales = toNum(c.totalSales) + snap.sales;
  const sessions = toNum(c.sessions) + snap.sessions;
  const orders = toNum(c.orders) + snap.orders;
  const dark = c.globeTheme !== 'light';
  return (
    <Phone c={c}>
      <StatusBar time={c.time} battery={toNum(c.battery, 80)} />
      <div className="sm-navbar">
        <ChevronLeft size={26} />
        <div className="sm-navtitle">Live View</div>
        <span className="sm-justnow"><i />Just now</span>
      </div>
      <div className="sm-scroll">
        <div className={'lv-mglobe' + (dark ? ' dark' : '')}>
          <Globe width={358} height={330} {...globeProps(c, sim)} />
        </div>
        <div className="sm-card lv-mvis">
          <div>
            <div className="sm-ct">Visitors right now</div>
            <div className="sm-bignum">{num(snap.visitors)}</div>
          </div>
          <LineChart width={150} height={46} points={24} series={[{ data: todaySeries(snap.visitors * 6, hour, seed + 1), color: BLUE, fill: true, width: 1.8 }]} yAxis={false} xAxis={false} grid={false} />
        </div>
        <div className="sm-grid2">
          <div className="sm-card"><div className="sm-ct">Total sales</div><div className="sm-mval">{money(sales, c.currency)}</div></div>
          <div className="sm-card"><div className="sm-ct">Orders</div><div className="sm-mval">{num(orders)}</div></div>
          <div className="sm-card"><div className="sm-ct">Sessions</div><div className="sm-mval">{num(sessions)}</div></div>
          <div className="sm-card"><div className="sm-ct">Purchased</div><div className="sm-mval">{num(snap.purchased)}</div></div>
        </div>
        <div className="sm-card">
          <div className="sm-ct" style={{ marginBottom: 10 }}>Customer behavior</div>
          <Behavior snap={snap} />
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
  avatarColor: '#9be3bf',
  ordersBadge: 14,
  currency: 'USD',
  totalSales: 8421.36,
  sessions: 6182,
  orders: 131,
  pagesPerSession: 3.4,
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
  products: `Heavyweight Hoodie - Black, 214
Everyday Crewneck - Oat, 188
Wool Beanie - Charcoal, 203
Logo Tee 3-Pack, 166`,
  globeTheme: 'dark',
  focusLat: 28,
  focusLon: -60,
  zoom: 1,
  autoRotate: true,
  dotSize: 1,
  frame: false,
  time: '9:41',
  battery: 82,
};
