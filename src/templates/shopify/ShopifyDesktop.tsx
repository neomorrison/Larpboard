import {
  House, Inbox, Tag, User, Target, Percent, FileText, Globe, ChartColumn, Store, Search, Bell, Settings,
  ChevronRight, Calendar, MonitorSmartphone, Plus, Package, CreditCard, ChevronDown, RefreshCw, Sparkles,
} from 'lucide-react';
import { LineChart, Donut } from '../../lib/charts';
import { compactMoney, money, num, pct, toNum } from '../../lib/data';
import type { Cfg } from '../types';
import { Delta, ShopifyBag, shopData, type ShopData } from './common';
import './shopify.css';

const BLUE = '#2c9cf5';
const PREV = '#a5d4fb';
const PALETTE = ['#2c9cf5', '#5fd3c9', '#8b7cf6', '#f5b14a', '#a5d4fb'];

export function TopBar({ c }: { c: Cfg }) {
  return (
    <div className="sd-top">
      <div className="sd-logo">
        <ShopifyBag size={24} />
        <span>shopify</span>
      </div>
      <div className="sd-search">
        <Search size={15} />
        <span>Search</span>
        <span className="sd-kbd">CTRL K</span>
      </div>
      <div className="sd-topright">
        <div className="sd-iconbtn"><Sparkles size={16} /></div>
        <div className="sd-iconbtn"><Bell size={16} /></div>
        <div className="sd-store">
          <div className="sd-avatar" style={{ background: c.avatarColor }}>{c.storeInitials}</div>
          {c.storeName}
        </div>
      </div>
    </div>
  );
}

export function SideNav({ c, active }: { c: Cfg; active: string }) {
  const items: [string, typeof House, string?][] = [
    ['Home', House],
    ['Orders', Inbox, toNum(c.ordersBadge) ? String(c.ordersBadge) : undefined],
    ['Products', Tag],
    ['Customers', User],
    ['Marketing', Target],
    ['Discounts', Percent],
    ['Content', FileText],
    ['Markets', Globe],
    ['Analytics', ChartColumn],
  ];
  return (
    <div className="sd-side">
      {items.map(([label, Icon, badge]) => (
        <div key={label} className={'sd-nav' + (active === label ? ' active' : '')}>
          <Icon size={16} strokeWidth={2} />
          {label}
          {badge && <span className="sd-badge">{badge}</span>}
        </div>
      ))}
      {active === 'Analytics' && (
        <div className="sd-subnav">
          <div>Reports</div>
          <div className={c.page === 'live' ? 'on' : ''}>Live View</div>
        </div>
      )}
      <div className="sd-navhead">Sales channels <ChevronRight size={14} /></div>
      <div className="sd-nav"><Store size={16} />Online Store</div>
      <div className="sd-nav"><MonitorSmartphone size={16} />Point of Sale</div>
      <div className="sd-navhead">Apps <ChevronRight size={14} /></div>
      <div className="sd-nav sd-muted"><Plus size={16} />Add</div>
      <div style={{ flex: 1 }} />
      <div className="sd-nav"><Settings size={16} />Settings</div>
    </div>
  );
}

function Card({ title, children, className = '', right }: { title?: string; children: React.ReactNode; className?: string; right?: React.ReactNode }) {
  return (
    <div className={'sd-card ' + className}>
      {title && (
        <div className="sd-card-head">
          <span className="sd-ct">{title}</span>
          {right}
        </div>
      )}
      {children}
    </div>
  );
}

function Legend({ d }: { d: ShopData }) {
  return (
    <div className="sd-legend">
      <span><i style={{ background: BLUE }} />{d.tl.periodText}</span>
      <span><i className="dash" style={{ borderColor: PREV }} />{d.tl.prevText}</span>
    </div>
  );
}

function Tile({ title, value, delta, cur, prev, d, fmt }: { title: string; value: string; delta: number; cur: number[]; prev: number[]; d: ShopData; fmt?: (v: number) => string }) {
  return (
    <Card title={title}>
      <div className="sd-tile-val">
        <span className="sd-big">{value}</span>
        <Delta v={delta} />
      </div>
      <LineChart width={246} height={74} series={[{ data: prev, color: PREV, dashed: true }, { data: cur, color: BLUE }]} yAxis={false} xAxis={false} grid={false} />
      <div className="sd-tile-foot">{d.tl.labels[0]} <span>{d.tl.labels[d.tl.labels.length - 1]}</span></div>
    </Card>
  );
}

function BarList({ rows, cur }: { rows: { name: string; value: number; change?: number }[]; cur: string }) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <div className="sd-barlist">
      {rows.map((r) => (
        <div key={r.name} className="sd-barrow">
          <div className="sd-barrow-top">
            <span className="sd-ellipsis">{r.name}</span>
            <span className="sd-barval">
              {money(r.value, cur)}
              {r.change !== undefined && <Delta v={r.change} size={12} />}
            </span>
          </div>
          <div className="sd-bar"><div style={{ width: `${(r.value / max) * 100}%` }} /></div>
        </div>
      ))}
    </div>
  );
}

function Analytics({ c, d }: { c: Cfg; d: ShopData }) {
  const m = (v: number) => money(v, d.cur);
  const yM = (v: number) => (v >= 1000 ? compactMoney(v, d.cur) : money(v, d.cur, 0));
  const funnel = [
    { label: 'Sessions', v: 100, n: d.sessions },
    { label: 'Added to cart', v: toNum(c.addToCartRate), n: Math.round((d.sessions * toNum(c.addToCartRate)) / 100) },
    { label: 'Reached checkout', v: toNum(c.checkoutRate), n: Math.round((d.sessions * toNum(c.checkoutRate)) / 100) },
    { label: 'Completed checkout', v: d.conv, n: d.orders },
  ];
  return (
    <>
      <div className="sd-pagehead">
        <div className="sd-h1">Analytics</div>
        <div className="sd-headright">
          <span className="sd-refreshed"><RefreshCw size={13} /> Last refreshed: {c.refreshed}</span>
          <span className="sd-btn">View reports</span>
          <span className="sd-btn dark">New exploration</span>
        </div>
      </div>
      <div className="sd-filters">
        <span className="sd-pill"><Calendar size={14} />{d.tl.rangeLabel}</span>
        <span className="sd-pill">Compare to: {d.tl.compareLabel}</span>
        <span className="sd-pill">{d.cur} {money(0, d.cur, 0).replace(/[\d.,\s]/g, '')}</span>
        {c.showLive && <span className="sd-pill live"><i />{num(toNum(c.liveVisitors))} live visitors</span>}
      </div>

      <div className="sd-grid4">
        <Tile d={d} title="Gross sales" value={m(d.breakdown[0].value)} delta={d.ch.sales} cur={d.sales} prev={d.prevSales} />
        <Tile d={d} title="Returning customer rate" value={pct(toNum(c.returningRate), 2)} delta={d.ch.returning} cur={d.convS.map((v) => v * 9)} prev={d.prevConvS.map((v) => v * 9)} />
        <Tile d={d} title="Orders fulfilled" value={num(Math.round(d.orders * 0.97))} delta={d.ch.fulfilled} cur={d.ordersS} prev={d.prevOrdersS} />
        <Tile d={d} title="Orders" value={num(d.orders)} delta={d.ch.orders} cur={d.ordersS} prev={d.prevOrdersS} />
      </div>

      <div className="sd-grid3">
        <Card title="Total sales over time" className="span2">
          <div className="sd-tile-val"><span className="sd-big">{m(d.total)}</span><Delta v={d.ch.sales} /></div>
          <LineChart width={736} height={250} series={[{ data: d.prevSales, color: PREV, dashed: true }, { data: d.sales, color: BLUE, fill: true }]} labels={d.tl.labels} formatY={yM} xTickCount={6} />
          <Legend d={d} />
        </Card>
        <Card title="Total sales breakdown">
          <div className="sd-breakdown">
            {d.breakdown.map((b) => (
              <div key={b.label} className={'sd-brow' + (b.strong ? ' strong' : '')}>
                <span className={b.strong ? '' : 'sd-link'}>{b.label}</span>
                <span>{m(b.value)}</span>
              </div>
            ))}
          </div>
        </Card>
      </div>

      <div className="sd-grid3">
        <Card title="Total sales by sales channel">
          <BarList cur={d.cur} rows={d.channels.map((r) => ({ name: r.name, value: r.amount, change: Math.round(d.ch.sales * (0.6 + r.share)) }))} />
        </Card>
        <Card title="Average order value over time">
          <div className="sd-tile-val"><span className="sd-big">{m(d.aov)}</span><Delta v={d.ch.aov} /></div>
          <LineChart width={344} height={190} series={[{ data: d.prevAovS, color: PREV, dashed: true }, { data: d.aovS, color: BLUE }]} labels={d.tl.labels} formatY={(v) => money(v, d.cur, 0)} xTickCount={3} />
        </Card>
        <Card title="Total sales by product">
          <BarList cur={d.cur} rows={d.products.slice(0, 5).map((p) => ({ name: p.name, value: p.revenue, change: p.change }))} />
        </Card>
      </div>

      <div className="sd-grid3">
        <Card title="Sessions over time">
          <div className="sd-tile-val"><span className="sd-big">{num(d.sessions)}</span><Delta v={d.ch.sessions} /></div>
          <LineChart width={344} height={190} series={[{ data: d.prevSessionsS, color: PREV, dashed: true }, { data: d.sessionsS, color: BLUE }]} labels={d.tl.labels} formatY={(v) => (v >= 1000 ? `${num(v / 1000, v % 1000 ? 1 : 0)}K` : num(v))} xTickCount={3} />
        </Card>
        <Card title="Conversion rate breakdown">
          <div className="sd-tile-val"><span className="sd-big">{pct(d.conv, 2)}</span><Delta v={d.ch.conv} /></div>
          <div className="sd-funnel">
            {funnel.map((f) => (
              <div key={f.label} className="sd-frow">
                <div>
                  <div className="sd-flabel">{f.label}</div>
                  <div className="sd-fsub">{num(f.n)} sessions</div>
                </div>
                <div className="sd-fval">{pct(f.v, 2)}</div>
              </div>
            ))}
          </div>
        </Card>
        <Card title="Sessions by device type">
          <div className="sd-donut">
            <Donut size={150} thickness={22} parts={d.devices.map((x, i) => ({ value: x.share, color: PALETTE[i % PALETTE.length] }))} />
            <div className="sd-dlegend">
              {d.devices.map((x, i) => (
                <div key={x.name}>
                  <i style={{ background: PALETTE[i % PALETTE.length] }} />
                  <span>{x.name}</span>
                  <b>{num(Math.round(d.sessions * x.share))}</b>
                </div>
              ))}
            </div>
          </div>
        </Card>
      </div>
    </>
  );
}

function HomePage({ c, d }: { c: Cfg; d: ShopData }) {
  const metrics = [
    { key: 'sessions', label: 'Sessions', value: num(d.sessions), delta: d.ch.sessions, cur: d.sessionsS, prev: d.prevSessionsS, fmt: (v: number) => (v >= 1000 ? `${num(v / 1000, 1)}K` : num(v)) },
    { key: 'sales', label: 'Total sales', value: money(d.total, d.cur), delta: d.ch.sales, cur: d.sales, prev: d.prevSales, fmt: (v: number) => (v >= 1000 ? compactMoney(v, d.cur) : money(v, d.cur, 0)) },
    { key: 'orders', label: 'Orders', value: num(d.orders), delta: d.ch.orders, cur: d.ordersS, prev: d.prevOrdersS, fmt: (v: number) => num(v) },
    { key: 'conv', label: 'Conversion rate', value: pct(d.conv, 2), delta: d.ch.conv, cur: d.convS, prev: d.prevConvS, fmt: (v: number) => pct(v, 1) },
  ];
  const sel = metrics.find((m) => m.key === c.homeMetric) ?? metrics[1];
  const todo: [typeof Inbox, string][] = [
    [Inbox, `${num(toNum(c.ordersBadge))} orders to fulfill`],
    [CreditCard, `${num(toNum(c.paymentsToCapture))} payments to capture`],
    [Package, `${num(toNum(c.lowStock))} products low in stock`],
  ];
  return (
    <div className="sd-home">
      <div className="sd-filters">
        <span className="sd-pill"><Calendar size={14} />{d.tl.rangeLabel}</span>
        <span className="sd-pill">All channels</span>
        <div style={{ flex: 1 }} />
        {c.showLive && <span className="sd-pill live"><i />{num(toNum(c.liveVisitors))} live visitors</span>}
      </div>
      <Card>
        <div className="sd-mtabs">
          {metrics.map((m) => (
            <div key={m.key} className={'sd-mtab' + (m.key === sel.key ? ' on' : '')}>
              <div className="sd-ct">{m.label}</div>
              <div className="sd-mval">
                <span>{m.value}</span>
                <Delta v={m.delta} />
              </div>
            </div>
          ))}
          <div className="sd-mtab-more"><ChevronDown size={16} /></div>
        </div>
        <div style={{ padding: '18px 4px 4px' }}>
          <LineChart width={960} height={290} series={[{ data: sel.prev, color: PREV, dashed: true }, { data: sel.cur, color: BLUE, fill: true }]} labels={d.tl.labels} formatY={sel.fmt} xTickCount={7} />
          <Legend d={d} />
        </div>
      </Card>
      <div className="sd-grid2">
        <Card title="Things to do next">
          <div className="sd-todo">
            {todo.map(([Icon, t]) => (
              <div key={t} className="sd-todorow">
                <Icon size={16} />
                <span>{t}</span>
                <ChevronRight size={16} className="sd-chev" />
              </div>
            ))}
          </div>
        </Card>
        <Card title="Top products">
          <div className="sd-todo">
            {d.products.slice(0, 3).map((p) => (
              <div key={p.name} className="sd-todorow">
                <div className="sd-thumb">{p.name.slice(0, 1)}</div>
                <span className="sd-ellipsis">{p.name}</span>
                <b>{money(p.revenue, d.cur)}</b>
              </div>
            ))}
          </div>
        </Card>
      </div>
    </div>
  );
}

export function ShopifyDesktop({ c }: { c: Cfg }) {
  const d = shopData(c);
  return (
    <div className="sd">
      <TopBar c={c} />
      <div className="sd-body">
        <SideNav c={c} active={c.page === 'home' ? 'Home' : 'Analytics'} />
        <div className="sd-main">
          <div className="sd-wrap">{c.page === 'home' ? <HomePage c={c} d={d} /> : <Analytics c={c} d={d} />}</div>
        </div>
      </div>
    </div>
  );
}
