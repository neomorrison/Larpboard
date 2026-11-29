// Live traffic simulation: visitors arrive at weighted cities, browse, add to cart,
// check out and purchase. Rates are tuned so counts hover around the configured targets.
import { useEffect, useRef, useState } from 'react';
import { parseRows, rng, toNum } from './data';

export type VState = 'browsing' | 'cart' | 'checkout';
export interface Visitor { id: number; lat: number; lon: number; state: VState; born: number; city: string; returning: boolean }
export interface Pop { lat: number; lon: number; t0: number; kind: 'order' | 'arrive' }
export interface City { city: string; country: string; lat: number; lon: number; weight: number }

export interface SimCfg {
  visitors: number;
  ordersPerHour: number;
  cartPct: number;
  checkoutPct: number;
  aov: number;
  returningPct: number;
  speed: number;
  cities: City[];
}

export interface Snapshot {
  visitors: number;
  carts: number;
  checkout: number;
  purchased: number;
  orders: number;
  sales: number;
  sessions: number;
  returning: number;
  byCity: { name: string; count: number }[];
}

export function parseCities(text: string): City[] {
  return parseRows(text)
    .map((r) => ({ city: r[0], country: r[1] ?? '', lat: toNum(r[2]), lon: toNum(r[3]), weight: Math.max(0, toNum(r[4], 1)) }))
    .filter((c) => c.city && Number.isFinite(c.lat) && Number.isFinite(c.lon));
}

const DWELL = 150; // seconds a visitor stays on average

export class LiveSim {
  visitors: Visitor[] = [];
  pops: Pop[] = [];
  orders = 0;
  sales = 0;
  sessions = 0;
  purchasedTimes: number[] = [];
  clock = 0; // simulated seconds
  private r: () => number;
  private nextId = 1;
  private orderDebt = 0;

  constructor(public cfg: SimCfg, seed: number) {
    this.r = rng(seed);
    this.reset(seed);
  }

  reset(seed: number) {
    this.r = rng(seed);
    this.visitors = [];
    this.pops = [];
    this.orders = 0;
    this.sales = 0;
    this.sessions = 0;
    this.purchasedTimes = [];
    const n = Math.round(this.cfg.visitors);
    for (let i = 0; i < n; i++) this.spawn(-this.r() * DWELL);
    this.balanceStates(1);
    // a handful of recent purchases so the globe is never empty
    const recent = Math.max(1, Math.round(this.cfg.ordersPerHour / 6));
    for (let i = 0; i < recent; i++) {
      const c = this.pickCity();
      this.pops.push({ lat: c.lat, lon: c.lon, t0: -this.r() * 10, kind: 'order' });
      this.purchasedTimes.push(-this.r() * 600);
    }
  }

  private gauss() {
    return (this.r() + this.r() + this.r() - 1.5) / 1.5;
  }

  private pickCity(): { lat: number; lon: number; city: string } {
    const cs = this.cfg.cities;
    if (!cs.length) return { lat: 0, lon: 0, city: 'Unknown' };
    const total = cs.reduce((a, c) => a + c.weight, 0) || 1;
    let x = this.r() * total;
    let c = cs[0];
    for (const k of cs) {
      x -= k.weight;
      if (x <= 0) { c = k; break; }
    }
    const spread = 2.6;
    return { lat: c.lat + this.gauss() * spread, lon: c.lon + this.gauss() * spread * 1.3, city: c.city };
  }

  private spawn(born: number) {
    const c = this.pickCity();
    this.visitors.push({
      id: this.nextId++, lat: c.lat, lon: c.lon, city: c.city, state: 'browsing', born,
      returning: this.r() * 100 < this.cfg.returningPct,
    });
  }

  private balanceStates(k: number) {
    const n = this.visitors.length;
    const want = { cart: Math.round((n * this.cfg.cartPct) / 100), checkout: Math.round((n * this.cfg.checkoutPct) / 100) };
    for (const s of ['checkout', 'cart'] as const) {
      const have = this.visitors.filter((v) => v.state === s);
      const diff = want[s] - have.length;
      const moves = Math.ceil(Math.abs(diff) * k);
      for (let i = 0; i < moves; i++) {
        if (diff > 0) {
          const pool = this.visitors.filter((v) => v.state === (s === 'checkout' ? 'cart' : 'browsing'));
          const src = pool.length ? pool : this.visitors.filter((v) => v.state === 'browsing');
          if (src.length) src[Math.floor(this.r() * src.length)].state = s;
        } else if (diff < 0 && have.length) {
          have[Math.floor(this.r() * have.length)].state = s === 'checkout' ? 'cart' : 'browsing';
        }
      }
    }
  }

  step(dtReal: number) {
    const dt = dtReal * Math.max(0.1, this.cfg.speed);
    this.clock += dt;
    const target = this.cfg.visitors * (1 + 0.06 * Math.sin(this.clock / 45));
    // arrivals and departures
    const arrivals = (target / DWELL) * dt;
    let a = Math.floor(arrivals) + (this.r() < arrivals % 1 ? 1 : 0);
    while (a-- > 0) {
      this.spawn(this.clock);
      this.sessions++;
      if (this.r() < 0.35) {
        const v = this.visitors[this.visitors.length - 1];
        this.pops.push({ lat: v.lat, lon: v.lon, t0: this.clock, kind: 'arrive' });
      }
    }
    const pressure = this.visitors.length / Math.max(1, target);
    this.visitors = this.visitors.filter((v) => v.state !== 'browsing' || this.r() > (dt / DWELL) * pressure);
    // orders
    this.orderDebt += (this.cfg.ordersPerHour / 3600) * dt;
    while (this.orderDebt >= 1 || (this.orderDebt > 0 && this.r() < this.orderDebt * 0.15)) {
      this.orderDebt -= 1;
      const pool = this.visitors.filter((v) => v.state === 'checkout');
      const v = (pool.length ? pool : this.visitors)[Math.floor(this.r() * (pool.length || this.visitors.length))];
      if (!v) break;
      this.visitors = this.visitors.filter((x) => x !== v);
      this.orders++;
      this.sales += this.cfg.aov * (0.45 + this.r() * 1.2);
      this.purchasedTimes.push(this.clock);
      this.pops.push({ lat: v.lat, lon: v.lon, t0: this.clock, kind: 'order' });
    }
    this.orderDebt = Math.max(this.orderDebt, -1);
    this.balanceStates(Math.min(1, dt / 8));
    this.pops = this.pops.filter((p) => this.clock - p.t0 < (p.kind === 'order' ? 13 : 4));
    this.purchasedTimes = this.purchasedTimes.filter((t) => this.clock - t < 600);
  }

  snapshot(): Snapshot {
    const byCity = new Map<string, number>();
    let carts = 0, checkout = 0, returning = 0;
    for (const v of this.visitors) {
      byCity.set(v.city, (byCity.get(v.city) ?? 0) + 1);
      if (v.state === 'cart') carts++;
      if (v.state === 'checkout') checkout++;
      if (v.returning) returning++;
    }
    return {
      visitors: this.visitors.length,
      carts,
      checkout,
      purchased: this.purchasedTimes.length,
      orders: this.orders,
      sales: this.sales,
      sessions: this.sessions,
      returning,
      byCity: [...byCity.entries()].map(([name, count]) => ({ name, count })).sort((a, b) => b.count - a.count),
    };
  }
}

/** Runs a LiveSim and returns it plus a 1 Hz snapshot for the panels. */
export function useLiveSim(cfg: SimCfg, seed: number, paused: boolean) {
  const simRef = useRef<LiveSim>();
  if (!simRef.current) simRef.current = new LiveSim(cfg, seed);
  const sim = simRef.current;
  sim.cfg = cfg;
  const [snap, setSnap] = useState<Snapshot>(() => sim.snapshot());
  const key = JSON.stringify(cfg.cities) + seed + cfg.visitors;

  useEffect(() => {
    sim.reset(seed);
    setSnap(sim.snapshot());
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (paused) return;
    let last = performance.now();
    let acc = 0;
    const id = window.setInterval(() => {
      const now = performance.now();
      const dt = Math.min(0.5, (now - last) / 1000);
      last = now;
      sim.step(dt);
      acc += dt;
      if (acc >= 1) {
        acc = 0;
        setSnap(sim.snapshot());
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [paused, sim]);

  return { sim, snap };
}

export const DEFAULT_CITIES = `New York, United States, 40.71, -74.00, 14
Los Angeles, United States, 34.05, -118.24, 12
Chicago, United States, 41.88, -87.63, 7
Houston, United States, 29.76, -95.37, 6
Dallas, United States, 32.78, -96.80, 5
Miami, United States, 25.76, -80.19, 5
Atlanta, United States, 33.75, -84.39, 5
Seattle, United States, 47.61, -122.33, 4
Phoenix, United States, 33.45, -112.07, 4
Denver, United States, 39.74, -104.99, 3
Toronto, Canada, 43.65, -79.38, 6
Vancouver, Canada, 49.28, -123.12, 3
London, United Kingdom, 51.51, -0.13, 7
Manchester, United Kingdom, 53.48, -2.24, 2
Paris, France, 48.86, 2.35, 3
Berlin, Germany, 52.52, 13.40, 3
Amsterdam, Netherlands, 52.37, 4.90, 2
Sydney, Australia, -33.87, 151.21, 3
Melbourne, Australia, -37.81, 144.96, 2
Mexico City, Mexico, 19.43, -99.13, 2
São Paulo, Brazil, -23.55, -46.63, 2
Dubai, United Arab Emirates, 25.20, 55.27, 1
Tokyo, Japan, 35.68, 139.69, 1
Singapore, Singapore, 1.35, 103.82, 1
Lagos, Nigeria, 6.52, 3.38, 1`;
