import {
  Calendar, ChevronDown, CalendarRange, ArrowLeftRight, ChartColumn, Ellipsis, History, Plus, Mic, AudioLines,
  Rocket, CreditCard, MousePointer2,
} from 'lucide-react';
import { LineChart, Donut } from '../../lib/charts';
import { DotGlobe } from '../../lib/DotGlobe';
import { compactMoney, money, num, parseRows, pct, toNum } from '../../lib/data';
import type { Cfg } from '../types';
import { Delta, shopData, type ShopData } from './common';
import { AdminFrame, NaCard, SidekickBar, SidekickGlyph, adminSize } from './admin';
import './shopify.css';
import './desktop.css';

const BLUE = '#26A3DD';
const PREV = '#98C7DB';
const SPARK = '#13ACF0';
const PALETTE = ['#26A3DD', '#5fd3c9', '#8b7cf6', '#f5b14a', '#98C7DB'];

function Legend({ d }: { d: ShopData }) {
  return (
    <div className="nd-legend">
      <span><i style={{ background: BLUE }} />{d.tl.periodText}</span>
      <span><i style={{ background: PREV }} />{d.tl.prevText}</span>
    </div>
  );
}

function Metric({ title, value, delta, data }: { title: string; value: string; delta: number; data: number[] }) {
  return (
    <NaCard title={title} className="nd-metric">
      <div className="nd-mval">{value}<Delta v={delta} size={12} /></div>
      <div className="nd-spark">
        <LineChart width={96} height={26} series={[{ data, color: SPARK, width: 1.5 }]} yAxis={false} xAxis={false} grid={false} />
      </div>
    </NaCard>
  );
}

function BarList({ rows, fmt }: { rows: { name: string; value: number; change?: number }[]; fmt: (v: number) => string }) {
  const max = Math.max(...rows.map((r) => r.value), 1);
  return (
    <div className="nd-bars">
      {rows.map((r) => (
        <div key={r.name}>
          <div className="nd-bartop">
            <span className="na-ellipsis">{r.name}</span>
            <span className="nd-barval">{fmt(r.value)}{r.change !== undefined && <Delta v={r.change} size={11} />}</span>
          </div>
          <div className="nd-bar"><div style={{ width: `${(r.value / max) * 100}%` }} /></div>
        </div>
      ))}
    </div>
  );
}

function ChartCard({ title, value, delta, cur, prev, d, w, h, fmt, ticks, style }: {
  title: string; value: string; delta: number; cur: number[]; prev: number[]; d: ShopData; w: number; h: number; fmt: (v: number) => string; ticks: number; style?: React.CSSProperties;
}) {
  return (
    <NaCard title={title} style={style}>
      <div className="nd-big">{value}<Delta v={delta} size={12} /></div>
      <LineChart width={w} height={h} series={[{ data: prev, color: PREV, dashed: true, width: 1.6 }, { data: cur, color: BLUE, width: 2 }]} labels={d.tl.labels} formatY={fmt} xTickCount={ticks} />
      <Legend d={d} />
    </NaCard>
  );
}

function Analytics({ c, d }: { c: Cfg; d: ShopData }) {
  const { W, H, PW } = adminSize(c, 1440, 1000);
  const contentW = PW - 32;
  const col = (contentW - 32) / 3;
  const m = (v: number) => money(v, d.cur);
  const yM = (v: number) => (v >= 1000 ? compactMoney(v, d.cur) : money(v, d.cur, 0));
  const yN = (v: number) => (v >= 1000 ? `${num(v / 1000, v % 1000 ? 1 : 0)}K` : num(v));
  const funnel = [
    { label: 'Sessions', v: 100, n: d.sessions },
    { label: 'Added to cart', v: toNum(c.addToCartRate), n: Math.round((d.sessions * toNum(c.addToCartRate)) / 100) },
    { label: 'Reached checkout', v: toNum(c.checkoutRate), n: Math.round((d.sessions * toNum(c.checkoutRate)) / 100) },
    { label: 'Completed checkout', v: d.conv, n: d.orders },
  ];
  const locations = parseRows(c.locations).map((r) => ({ name: r[0], value: toNum(r[1]) })).sort((a, b) => b.value - a.value).slice(0, 5);
  const socials = parseRows(c.socialRefs).map((r) => ({ name: r[0], value: toNum(r[1]) })).sort((a, b) => b.value - a.value).slice(0, 5);
  const chg = (i: number) => Math.round(d.ch.sales * (0.7 + ((i * 37) % 9) / 15));
  return (
    <AdminFrame c={c} page="Analytics" W={W} H={H}>
      <div className="nd-head">
        <ChartColumn size={15} strokeWidth={2} />
        <b>Analytics</b>
        <span className="nd-muted">Refreshed {c.refreshed}</span>
        <div style={{ flex: 1 }} />
        <span className="na-round"><Ellipsis size={15} /></span>
        <span className="nd-btn">Try targets<ChevronDown size={14} /></span>
        <span className="nd-btn dark">New exploration</span>
      </div>
      <div className="nd-scroll">
        <div className="nd-filters">
          <span className="nd-pill dot"><Calendar size={14} />{d.tl.rangeLabel}<ChevronDown size={14} /></span>
          <span className="nd-pill"><CalendarRange size={14} />{d.tl.prevText}<ChevronDown size={14} /></span>
          <span className="nd-pill"><ArrowLeftRight size={14} />{d.cur} {money(0, d.cur, 0).replace(/[\d.,\s]/g, '')}</span>
        </div>
        <div className="nd-grid4">
          <Metric title="Gross sales" value={m(d.breakdown[0].value)} delta={d.ch.sales} data={d.sales} />
          <Metric title="Returning customer rate" value={pct(toNum(c.returningRate), 2)} delta={d.ch.returning} data={d.convS} />
          <Metric title="Orders fulfilled" value={num(Math.round(d.orders * 0.97))} delta={d.ch.fulfilled} data={d.ordersS} />
          <Metric title="Orders" value={num(d.orders)} delta={d.ch.orders} data={d.ordersS} />
        </div>
        <div className="nd-row" style={{ gridTemplateColumns: `${col * 2 + 16}px ${col}px` }}>
          <ChartCard title="Total sales over time" value={m(d.total)} delta={d.ch.sales} cur={d.sales} prev={d.prevSales} d={d} w={col * 2 + 16 - 32} h={250} fmt={yM} ticks={8} style={{ height: 388 }} />
          <NaCard title="Total sales breakdown" style={{ height: 388 }}>
            <div className="nd-breakdown">
              {d.breakdown.map((b, i) => (
                <div key={b.label} className="nd-brow">
                  <span className="nd-link">{b.label === 'Returns' ? 'Sales reversals' : b.label}</span>
                  <b>{m(b.value)}</b>
                  <span className="nd-bchg">{Math.abs(b.value) < 0.005 ? '—' : <Delta v={i === 1 || i === 2 ? -chg(i) / 2 : chg(i)} size={11} />}</span>
                </div>
              ))}
            </div>
          </NaCard>
        </div>
        <div className="nd-row" style={{ gridTemplateColumns: `repeat(3, ${col}px)` }}>
          <NaCard title="Total sales by sales channel" style={{ height: 255 }}>
            <BarList fmt={m} rows={d.channels.map((r) => ({ name: r.name, value: r.amount, change: Math.round(d.ch.sales * (0.6 + r.share)) }))} />
          </NaCard>
          <ChartCard title="Average order value over time" value={m(d.aov)} delta={d.ch.aov} cur={d.aovS} prev={d.prevAovS} d={d} w={col - 32} h={128} fmt={(v) => money(v, d.cur, 0)} ticks={4} style={{ height: 255 }} />
          <NaCard title="Total sales by product" style={{ height: 255 }}>
            <BarList fmt={m} rows={d.products.slice(0, 5).map((p) => ({ name: p.name, value: p.revenue, change: p.change }))} />
          </NaCard>
        </div>
        <div className="nd-row" style={{ gridTemplateColumns: `repeat(3, ${col}px)` }}>
          <ChartCard title="Sessions over time" value={num(d.sessions)} delta={d.ch.sessions} cur={d.sessionsS} prev={d.prevSessionsS} d={d} w={col - 32} h={250} fmt={yN} ticks={4} style={{ height: 400 }} />
          <ChartCard title="Conversion rate over time" value={pct(d.conv, 2)} delta={d.ch.conv} cur={d.convS} prev={d.prevConvS} d={d} w={col - 32} h={250} fmt={(v) => pct(v, 1)} ticks={4} style={{ height: 400 }} />
          <NaCard title="Conversion rate breakdown" style={{ height: 400 }}>
            <div className="nd-big">{pct(d.conv, 2)}<Delta v={d.ch.conv} size={12} /></div>
            <div className="nd-funnel">
              {funnel.map((f, i) => (
                <div key={f.label} className="nd-fcol">
                  <div className="nd-flabel">{f.label}</div>
                  <div className="nd-fpct">{pct(f.v, 2)}</div>
                  <div className="nd-fn">{num(f.n)}</div>
                  <div className="nd-fbar"><div style={{ height: `${Math.max(3, f.v)}%` }} /></div>
                  {i > 0 && <Delta v={Math.round(d.ch.conv * (1.2 - i * 0.2))} size={11} />}
                </div>
              ))}
            </div>
          </NaCard>
        </div>
        <div className="nd-row" style={{ gridTemplateColumns: `repeat(3, ${col}px)` }}>
          <NaCard title="Sessions by device type" style={{ height: 343 }}>
            <div className="nd-donut">
              <Donut size={150} thickness={20} parts={d.devices.map((x, i) => ({ value: x.share, color: PALETTE[i % PALETTE.length] }))} />
              <div className="nd-dlegend">
                {d.devices.map((x, i) => (
                  <div key={x.name}>
                    <i style={{ background: PALETTE[i % PALETTE.length] }} />
                    <span>{x.name}</span>
                    <b>{num(Math.round(d.sessions * x.share))}</b>
                  </div>
                ))}
              </div>
            </div>
          </NaCard>
          <NaCard title="Sessions by location" style={{ height: 343 }}>
            <BarList fmt={(v) => num(v)} rows={locations} />
          </NaCard>
          <NaCard title="Total sales by social referrer" style={{ height: 343 }}>
            <BarList fmt={m} rows={socials} />
          </NaCard>
        </div>
      </div>
      {c.sidekick && <SidekickBar />}
    </AdminFrame>
  );
}

function HomeCardArt({ i }: { i: number }) {
  if (i % 3 === 0)
    return (
      <div className="nh-art sky">
        <div className="nh-win"><i /><i /><i /></div>
        <Rocket size={58} strokeWidth={1.4} className="nh-rocket" />
      </div>
    );
  if (i % 3 === 1)
    return (
      <div className="nh-art gray">
        <div className="nh-pay a"><CreditCard size={26} /></div>
        <div className="nh-pay b"><span>PAY</span></div>
        <div className="nh-pay c"><i /><i /></div>
      </div>
    );
  return (
    <div className="nh-art gray">
      <div className="nh-url"><span /><em>.com</em></div>
      <MousePointer2 size={28} className="nh-cursor" fill="#fff" />
    </div>
  );
}

function HomePage({ c, d }: { c: Cfg; d: ShopData }) {
  const { W, H, PW } = adminSize(c, 1440, 960);
  const metrics = [
    { label: 'Sessions', value: num(d.sessions), data: d.sessionsS },
    { label: 'Total sales', value: money(d.total, d.cur, 0), data: d.sales },
    { label: 'Orders', value: num(d.orders), data: d.ordersS },
    { label: 'Conversion rate', value: pct(d.conv, 2), data: d.convS },
  ];
  const tasks = parseRows(c.tasks).map((r) => ({ label: r[0], n: r[1] }));
  const cards = parseRows(c.homeCards).map((r) => ({ title: r[0], body: r[1] ?? '', button: r[2] ?? 'Open' }));
  const globeSize = Math.round(Math.max(469, 0.4725 * W));
  const markers = parseRows(c.visitorSpots).map((r) => ({ lat: toNum(r[0]), lon: toNum(r[1]) }));
  return (
    <AdminFrame c={c} page="Home" W={W} H={H}>
      <div className="nh-globe" style={{ width: globeSize, height: globeSize, right: -Math.round(0.083 * W), top: -145 }}>
        <DotGlobe size={globeSize} lat={toNum(c.globeLat, 22)} lon={toNum(c.globeLon, -78)} markers={c.showLive ? markers : []} />
      </div>
      <div className="nh-strip">
        <span className="nh-range">{d.tl.rangeLabel} · All channels</span>
        <div className="nh-metrics">
          {metrics.map((x) => (
            <div key={x.label} className="nh-metric">
              <div className="nh-mlabel">{x.label}</div>
              <div className="nh-mval">
                {x.value}
                <LineChart width={34} height={12} series={[{ data: x.data, color: '#8a8a8a', width: 1.2 }]} yAxis={false} xAxis={false} grid={false} />
              </div>
            </div>
          ))}
        </div>
        {c.showLive && <span className="nh-live">Live visitors <b>{num(toNum(c.liveVisitors))}</b><i /></span>}
      </div>
      <div className="nh-center" style={{ width: PW }}>
        <div className="nh-greet">{c.greeting1}<br />{c.greeting2}</div>
        <div className="nh-prompt">
          <span className="nh-ph">Work with Sidekick</span>
          <div className="nh-promptrow">
            <SidekickGlyph />
            <div style={{ flex: 1 }} />
            <span className="nh-recents"><History size={15} />Recents</span>
            <i className="na-sksep" />
            <Plus size={16} />
            <Mic size={15} />
            <AudioLines size={15} />
          </div>
        </div>
        {tasks.length > 0 && (
          <div className="nh-tasks">
            {tasks.map((t) => (
              <span key={t.label} className="nh-task">{t.label}{t.n && <em>{t.n}</em>}</span>
            ))}
          </div>
        )}
        {cards.length > 0 && (
          <div className="nh-cards">
            {cards.slice(0, 3).map((k, i) => (
              <div key={k.title} className="nh-card">
                <HomeCardArt i={i} />
                <div className="nh-ctitle">{k.title}</div>
                <div className="nh-cbody">{k.body}</div>
                <span className="nh-cbtn">{k.button}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </AdminFrame>
  );
}
export function ShopifyDesktop({ c }: { c: Cfg }) {
  const d = shopData(c);
  return c.page === 'home' ? <HomePage c={c} d={d} /> : <Analytics c={c} d={d} />;
}
