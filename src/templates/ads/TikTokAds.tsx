import { Bell, ChevronDown, CircleHelp, Plus, Search, Calendar, Columns3, FileDown, Filter, Music2, Pencil, Copy } from 'lucide-react';
import { LineChart } from '../../lib/charts';
import { isoDate, jitter, money, num, parseRows, series, timeline, toNum, compact } from '../../lib/data';
import type { Cfg } from '../types';
import './tiktok.css';

const TEAL = '#25c3c3';
const PINK = '#fe2c55';

type Key = 'cost' | 'impressions' | 'clicks' | 'ctr' | 'conversions' | 'cpa' | 'cpc' | 'roas';

export function TikTokAds({ c }: { c: Cfg }) {
  const seed = toNum(c.seed, 1);
  const cur = c.currency;
  const tl = timeline(c.range, c.endDate);
  const cpm = toNum(c.cpm, 8), ctr = toNum(c.ctr, 1.2) / 100, cvr = toNum(c.cvr, 3) / 100, aov = toNum(c.aov, 50);
  const rows = parseRows(c.campaigns).map((r, i) => {
    const name = r[0] || `Campaign ${i + 1}`;
    const status = (r[1] || 'active').toLowerCase();
    const budget = toNum(r[2]);
    const spend = toNum(r[3]);
    const impressions = Math.round((spend / (cpm * jitter(seed, name + 'm', 0.8, 1.25))) * 1000);
    const clicks = Math.round(impressions * ctr * jitter(seed, name + 't', 0.75, 1.3));
    const conversions = Math.round(clicks * cvr * jitter(seed, name + 'v', 0.7, 1.35));
    const revenue = conversions * aov * jitter(seed, name + 'r', 0.9, 1.1);
    return { name, status, budget, spend, impressions, clicks, conversions, revenue };
  });
  const T = rows.reduce(
    (a, r) => ({ spend: a.spend + r.spend, impressions: a.impressions + r.impressions, clicks: a.clicks + r.clicks, conversions: a.conversions + r.conversions, revenue: a.revenue + r.revenue }),
    { spend: 0, impressions: 0, clicks: 0, conversions: 0, revenue: 0 },
  );
  const p = { points: tl.points, trend: c.trend, noise: toNum(c.noise, 0.25), hourly: tl.hourly };
  const S: Record<Key, number[]> = (() => {
    const cost = series({ ...p, total: T.spend, seed });
    const impressions = series({ ...p, total: T.impressions, seed: seed + 1, integer: true });
    const clicks = series({ ...p, total: T.clicks, seed: seed + 2, integer: true });
    const conversions = series({ ...p, total: T.conversions, seed: seed + 3, integer: true });
    return {
      cost, impressions, clicks, conversions,
      ctr: clicks.map((v, i) => (impressions[i] ? (v / impressions[i]) * 100 : 0)),
      cpa: cost.map((v, i) => (conversions[i] ? v / conversions[i] : 0)),
      cpc: cost.map((v, i) => (clicks[i] ? v / clicks[i] : 0)),
      roas: cost.map((v, i) => (v ? (conversions[i] * aov) / v : 0)),
    };
  })();
  const metrics: { key: Key; label: string; value: string; fmt: (v: number) => string }[] = [
    { key: 'cost', label: 'Cost', value: money(T.spend, cur), fmt: (v) => compact(v) },
    { key: 'impressions', label: 'Impressions', value: num(T.impressions), fmt: (v) => compact(v) },
    { key: 'clicks', label: 'Clicks (destination)', value: num(T.clicks), fmt: (v) => compact(v) },
    { key: 'ctr', label: 'CTR (destination)', value: `${((T.clicks / (T.impressions || 1)) * 100).toFixed(2)}%`, fmt: (v) => `${v.toFixed(1)}%` },
    { key: 'conversions', label: 'Conversions', value: num(T.conversions), fmt: (v) => compact(v) },
    { key: 'cpa', label: 'Cost per conversion', value: money(T.spend / (T.conversions || 1), cur), fmt: (v) => v.toFixed(0) },
    { key: 'roas', label: 'Payment completion ROAS', value: (T.revenue / (T.spend || 1)).toFixed(2), fmt: (v) => v.toFixed(1) },
  ];
  const A = metrics.find((m) => m.key === c.metricA) ?? metrics[0];
  const B = metrics.find((m) => m.key === c.metricB) ?? metrics[4];
  const range = tl.hourly ? `${isoDate(tl.end)}` : `${isoDate(tl.start)} ~ ${isoDate(tl.end)}`;

  return (
    <div className="tt">
      <div className="tt-top">
        <div className="tt-logo">
          <span className="tt-note"><Music2 size={16} strokeWidth={2.6} /></span>
          <b>TikTok</b><span className="tt-dot">:</span><span>Ads Manager</span>
        </div>
        <nav className="tt-nav">
          {['Dashboard', 'Campaign', 'Tools', 'Analytics', 'Assets'].map((t) => (
            <span key={t} className={t === 'Campaign' ? 'on' : ''}>{t}{t !== 'Dashboard' && t !== 'Campaign' && <ChevronDown size={14} />}</span>
          ))}
        </nav>
        <div className="tt-right">
          <CircleHelp size={18} />
          <Bell size={18} />
          <div className="tt-acct">
            <div className="tt-av" style={{ background: c.avatarColor }}>{String(c.accountName).slice(0, 1)}</div>
            <div>
              <div className="tt-acctname">{c.accountName}</div>
              <div className="tt-acctid">ID: {c.accountId}</div>
            </div>
            <ChevronDown size={15} />
          </div>
        </div>
      </div>
      <div className="tt-body">
        <div className="tt-subhead">
          <div className="tt-levels">
            {['Campaign', 'Ad group', 'Ad'].map((l) => (
              <span key={l} className={l === c.level ? 'on' : ''}>{l}</span>
            ))}
          </div>
          <div className="tt-date"><Calendar size={15} />{range}<span className="tt-tz">{c.timezone}</span><ChevronDown size={15} /></div>
        </div>

        <div className="tt-card">
          <div className="tt-cardtitle">Overview <ChevronDown size={15} /></div>
          <div className="tt-metrics">
            {metrics.slice(0, 6).map((m) => {
              const sel = m.key === A.key ? 'a' : m.key === B.key ? 'b' : '';
              return (
                <div key={m.key} className={'tt-metric ' + sel}>
                  <div className="tt-mlabel">{m.label}</div>
                  <div className="tt-mval">{m.value}</div>
                </div>
              );
            })}
          </div>
          <div className="tt-chart">
            <LineChart
              width={1336}
              height={230}
              series={[{ data: S[A.key], color: TEAL, width: 2.2 }, { data: S[B.key], color: PINK, width: 2.2, axis: 'right' }]}
              labels={tl.labels}
              formatY={A.fmt}
              formatY2={B.fmt}
              xTickCount={Math.min(tl.points, 8)}
              textColor="#8a8b91"
              gridColor="#eeeff2"
              gridDash="3 3"
            />
          </div>
          <div className="tt-legend">
            <span><i style={{ background: TEAL }} />{A.label}</span>
            <span><i style={{ background: PINK }} />{B.label}</span>
          </div>
        </div>

        <div className="tt-card">
          <div className="tt-toolbar">
            <span className="tt-btn primary"><Plus size={16} />Create</span>
            <span className="tt-btn"><Pencil size={14} />Edit</span>
            <span className="tt-btn"><Copy size={14} />Duplicate</span>
            <span className="tt-btn">More<ChevronDown size={14} /></span>
            <div className="tt-search"><Search size={15} />Search by name or ID</div>
            <div style={{ flex: 1 }} />
            <span className="tt-btn ghost"><Filter size={14} />Filters</span>
            <span className="tt-btn ghost"><Columns3 size={14} />Custom columns</span>
            <span className="tt-btn ghost"><FileDown size={14} /></span>
          </div>
          <table className="tt-table">
            <thead>
              <tr>
                <th style={{ width: 52 }}>On/Off</th>
                <th>Campaign name</th>
                <th style={{ width: 110 }}>Status</th>
                <th className="r" style={{ width: 110 }}>Budget</th>
                <th className="r" style={{ width: 110 }}>Cost</th>
                <th className="r" style={{ width: 80 }}>CPC</th>
                <th className="r" style={{ width: 80 }}>CPM</th>
                <th className="r" style={{ width: 110 }}>Impressions</th>
                <th className="r" style={{ width: 90 }}>Clicks</th>
                <th className="r" style={{ width: 76 }}>CTR</th>
                <th className="r" style={{ width: 104 }}>Conversions</th>
                <th className="r" style={{ width: 104 }}>CPA</th>
                <th className="r" style={{ width: 100 }}>ROAS</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => {
                const on = r.status !== 'inactive' && r.status !== 'off';
                const label = { active: 'Delivering', learning: 'Learning', inactive: 'Inactive', off: 'Inactive', review: 'In review', limited: 'Not delivering' }[r.status] ?? 'Delivering';
                return (
                  <tr key={i}>
                    <td><span className={'tt-switch' + (on ? ' on' : '')}><i /></span></td>
                    <td><span className="tt-name">{r.name}</span></td>
                    <td><span className={'tt-status ' + r.status}><i />{label}</span></td>
                    <td className="r">{r.budget ? <>{money(r.budget, cur)}<div className="tt-sub">Daily</div></> : <span className="tt-sub">-</span>}</td>
                    <td className="r">{money(r.spend, cur)}</td>
                    <td className="r">{money(r.spend / (r.clicks || 1), cur)}</td>
                    <td className="r">{money((r.spend / (r.impressions || 1)) * 1000, cur)}</td>
                    <td className="r">{num(r.impressions)}</td>
                    <td className="r">{num(r.clicks)}</td>
                    <td className="r">{((r.clicks / (r.impressions || 1)) * 100).toFixed(2)}%</td>
                    <td className="r">{num(r.conversions)}</td>
                    <td className="r">{r.conversions ? money(r.spend / r.conversions, cur) : '-'}</td>
                    <td className="r">{r.spend ? (r.revenue / r.spend).toFixed(2) : '-'}</td>
                  </tr>
                );
              })}
              <tr className="tt-total">
                <td />
                <td>Total of {rows.length} campaigns</td>
                <td />
                <td className="r">-</td>
                <td className="r">{money(T.spend, cur)}</td>
                <td className="r">{money(T.spend / (T.clicks || 1), cur)}</td>
                <td className="r">{money((T.spend / (T.impressions || 1)) * 1000, cur)}</td>
                <td className="r">{num(T.impressions)}</td>
                <td className="r">{num(T.clicks)}</td>
                <td className="r">{((T.clicks / (T.impressions || 1)) * 100).toFixed(2)}%</td>
                <td className="r">{num(T.conversions)}</td>
                <td className="r">{money(T.spend / (T.conversions || 1), cur)}</td>
                <td className="r">{(T.revenue / (T.spend || 1)).toFixed(2)}</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}

export const tiktokDefaults = {
  accountName: 'Northwind Goods',
  accountId: '7301948562047381506',
  avatarColor: '#2b2b2b',
  level: 'Campaign',
  timezone: 'UTC-08:00',
  currency: 'USD',
  range: '7',
  endDate: '',
  trend: 'growth',
  noise: 0.25,
  seed: 5,
  cpm: 7.8,
  ctr: 1.35,
  cvr: 3.2,
  aov: 54,
  metricA: 'cost',
  metricB: 'conversions',
  campaigns: `Spark Ads - Creator Whitelist, active, 800, 6840.12
Smart+ Catalog Sales, active, 500, 4211.90
UGC Testing - Hooks v3, learning, 200, 1290.55
Retargeting - VTA 7d, inactive, 150, 612.30`,
};
