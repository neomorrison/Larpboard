import { Bell, Calendar, ChevronDown, Search } from 'lucide-react';
import { LineChart } from '../../lib/charts';
import { compactMoney, money, num, pct, toNum } from '../../lib/data';
import type { Cfg } from '../types';
import { Delta, shopData } from './common';
import { LockScreen, LOCK_H, LOCK_W } from './LockScreen';
import { Phone, StatusBar, TabBar } from './mobileParts';
import './shopify.css';
import './mobile.css';

const BLUE = '#2c9cf5';
const PREV = '#a5d4fb';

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

export function ShopifyMobile({ c }: { c: Cfg }) {
  if (c.view === 'notifications') return <Phone c={c} w={LOCK_W} h={LOCK_H}><LockScreen c={c} /></Phone>;
  return <Phone c={c}><Home c={c} /></Phone>;
}
