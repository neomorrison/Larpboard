import { Bell, Calendar, ChevronDown, Search, Lock, Flashlight, Camera } from 'lucide-react';
import { LineChart } from '../../lib/charts';
import { compactMoney, lockDate, money, num, parseDate, pct, rng, toNum } from '../../lib/data';
import type { Cfg } from '../types';
import { Delta, ShopifyBag, shopData } from './common';
import { Phone, StatusBar, TabBar } from './mobileParts';
import './shopify.css';
import './mobile.css';

const BLUE = '#2c9cf5';
const PREV = '#a5d4fb';

export const WALLPAPERS: Record<string, string> = {
  dusk: 'linear-gradient(170deg, #2b1d5c 0%, #7a3b8f 38%, #e0716b 72%, #f6b26b 100%)',
  ocean: 'linear-gradient(165deg, #031b3d 0%, #0b4f8a 45%, #1aa3c8 80%, #8fe3e8 100%)',
  graphite: 'linear-gradient(170deg, #0d0d0f 0%, #2a2b31 55%, #4a4c55 100%)',
  forest: 'linear-gradient(170deg, #07261c 0%, #145a3c 50%, #5aa36b 85%, #c9e3a0 100%)',
  sunset: 'linear-gradient(175deg, #1c2a6b 0%, #c2456c 50%, #ff9a5a 85%, #ffd27a 100%)',
};

function Home({ c }: { c: Cfg }) {
  const d = shopData(c);
  const yM = (v: number) => (v >= 1000 ? compactMoney(v, d.cur) : money(v, d.cur, 0));
  return (
    <>
      <StatusBar time={c.time} battery={toNum(c.battery, 80)} />
      <div className="sm-header">
        <div className="sm-storebtn">
          <div className="sm-avatar" style={{ background: c.avatarColor }}>{c.storeInitials}</div>
          {c.storeName}
          <ChevronDown size={16} />
        </div>
        <div className="sm-hicons"><Search size={22} /><Bell size={22} /></div>
      </div>
      <div className="sm-pills">
        <span className="sm-pill"><Calendar size={15} />{d.tl.rangeLabel}</span>
        <span className="sm-pill">All channels</span>
      </div>
      <div className="sm-scroll">
        <div className="sm-card">
          <div className="sm-ct">Total sales</div>
          <div className="sm-bignum">{money(d.total, d.cur)}<Delta v={d.ch.sales} size={14} /></div>
          <div style={{ marginTop: 12 }}>
            <LineChart width={330} height={150} series={[{ data: d.prevSales, color: PREV, dashed: true }, { data: d.sales, color: BLUE, fill: true }]} labels={d.tl.labels} formatY={yM} xTickCount={3} font={10.5} />
          </div>
        </div>
        <div className="sm-grid2">
          <div className="sm-card"><div className="sm-ct">Sessions</div><div className="sm-mval">{num(d.sessions)}<Delta v={d.ch.sessions} size={12} /></div></div>
          <div className="sm-card"><div className="sm-ct">Orders</div><div className="sm-mval">{num(d.orders)}<Delta v={d.ch.orders} size={12} /></div></div>
          <div className="sm-card"><div className="sm-ct">Conversion rate</div><div className="sm-mval">{pct(d.conv, 2)}<Delta v={d.ch.conv} size={12} /></div></div>
          <div className="sm-card"><div className="sm-ct">Avg. order value</div><div className="sm-mval">{money(d.aov, d.cur)}<Delta v={d.ch.aov} size={12} /></div></div>
        </div>
        {c.showLive && (
          <div className="sm-card sm-live"><i />{num(toNum(c.liveVisitors))} visitors right now<span>Live View</span></div>
        )}
        <div className="sm-card">
          <div className="sm-ct">Top products</div>
          {d.products.slice(0, 3).map((p) => (
            <div key={p.name} className="sm-prow">
              <div className="sd-thumb">{p.name.slice(0, 1)}</div>
              <span className="sd-ellipsis">{p.name}</span>
              <b>{money(p.revenue, d.cur)}</b>
            </div>
          ))}
        </div>
      </div>
      <TabBar active="Home" badge={toNum(c.ordersBadge)} />
    </>
  );
}

function fill(tpl: string, vars: Record<string, string>) {
  return tpl.replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? `{${k}}`);
}

function Notifications({ c }: { c: Cfg }) {
  const r = rng(toNum(c.seed, 1) * 31 + 7);
  const n = Math.max(1, Math.min(8, toNum(c.notifCount, 5)));
  const aov = toNum(c.notifAov, 60), spread = toNum(c.notifSpread, 0.4);
  const start = toNum(c.startOrder, 1001), step = toNum(c.minutesApart, 3);
  const channels = String(c.notifChannels || 'Online Store').split(',').map((s) => s.trim()).filter(Boolean);
  const notes = Array.from({ length: n }, (_, i) => {
    const amount = Math.max(5, aov * (1 + spread * (r() * 2 - 1)));
    const items = 1 + Math.floor(r() * r() * 4);
    const mins = i * step + (i ? Math.floor(r() * step) : 0);
    const when = i === 0 ? 'now' : mins < 60 ? `${mins}m ago` : `${Math.floor(mins / 60)}h ago`;
    const vars = {
      store: c.storeName,
      order: String(start - i),
      amount: money(amount, c.currency),
      items: `${items} item${items > 1 ? 's' : ''}`,
      channel: channels[Math.floor(r() * channels.length)] ?? 'Online Store',
    };
    return { title: fill(c.notifTitle, vars), body: fill(c.notifBody, vars), when };
  });
  const stack = toNum(c.stackMore) > 0;
  return (
    <div className="ls" style={{ background: WALLPAPERS[c.wallpaper] ?? WALLPAPERS.dusk }}>
      <StatusBar time={c.time} battery={toNum(c.battery, 80)} light />
      <div className="ls-lock"><Lock size={20} /></div>
      <div className="ls-date">{c.lockDate || lockDate(parseDate(c.endDate))}</div>
      <div className="ls-clock">{c.time}</div>
      <div className="ls-list">
        {notes.map((x, i) => (
          <div key={i} className={'ls-note' + (stack && i === notes.length - 1 ? ' ls-stack' : '')}>
            <div className="ls-icon"><ShopifyBag size={26} color="#fff" /></div>
            <div className="ls-text">
              <div className="ls-row">
                <span className="ls-title">{x.title}</span>
                <span className="ls-when">{x.when}</span>
              </div>
              <div className="ls-body">{x.body}</div>
            </div>
          </div>
        ))}
      </div>
      <div className="ls-bottom">
        <div className="ls-btn"><Flashlight size={22} /></div>
        <div className="ls-btn"><Camera size={22} /></div>
      </div>
      <div className="sm-homebar" />
    </div>
  );
}

export function ShopifyMobile({ c }: { c: Cfg }) {
  return <Phone c={c}>{c.view === 'notifications' ? <Notifications c={c} /> : <Home c={c} />}</Phone>;
}
