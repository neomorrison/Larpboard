import {
  Folder, LayoutGrid, RectangleHorizontal, Search, ChevronDown, Plus, Copy, Pencil, FlaskConical, Columns3,
  ChartColumn, FileDown, RefreshCw, Menu, Bell, House, Megaphone, CircleHelp, Settings, Calendar, Infinity as Inf,
} from 'lucide-react';
import { jitter, money, num, parseRows, timeline, toNum } from '../../lib/data';
import type { Cfg } from '../types';
import './meta.css';

const STATUS: Record<string, { label: string; dot: string; sub?: string; on: boolean }> = {
  active: { label: 'Active', dot: '#31a24c', on: true },
  learning: { label: 'Learning', dot: '#31a24c', sub: 'Active', on: true },
  limited: { label: 'Learning limited', dot: '#f7b928', sub: 'Active', on: true },
  review: { label: 'In review', dot: '#8d949e', on: true },
  off: { label: 'Off', dot: '', on: false },
  completed: { label: 'Completed', dot: '#8d949e', on: false },
};

function Toggle({ on }: { on: boolean }) {
  return <span className={'ma-toggle' + (on ? ' on' : '')}><i /></span>;
}

export function MetaAds({ c }: { c: Cfg }) {
  const seed = toNum(c.seed, 1);
  const cur = c.currency;
  const tl = timeline(c.range, c.endDate);
  const aov = toNum(c.aov, 50), cpm = toNum(c.cpm, 12), freq = toNum(c.frequency, 1.5);
  const rows = parseRows(c.campaigns).map((r, i) => {
    const name = r[0] || `Campaign ${i + 1}`;
    const status = (r[1] || 'active').toLowerCase();
    const budget = toNum(r[2]);
    const spend = toNum(r[3]);
    const roas = toNum(r[4]);
    const value = spend * roas;
    const results = Math.max(0, Math.round(value / (aov * jitter(seed, name + 'a', 0.85, 1.15))));
    const impressions = Math.round((spend / (cpm * jitter(seed, name + 'c', 0.75, 1.3))) * 1000);
    const reach = Math.round(impressions / (freq * jitter(seed, name + 'f', 0.85, 1.2)));
    return { name, status: STATUS[status] ? status : 'active', budget, spend, roas, value, results, impressions, reach };
  });
  const tot = rows.reduce(
    (a, r) => ({ spend: a.spend + r.spend, value: a.value + r.value, results: a.results + r.results, impressions: a.impressions + r.impressions, reach: a.reach + r.reach }),
    { spend: 0, value: 0, results: 0, impressions: 0, reach: 0 },
  );
  const level = c.level as string;
  const levelName = level === 'Ad sets' ? 'ad sets' : level === 'Ads' ? 'ads' : 'campaigns';
  const dateText = `${tl.rangeLabel}: ${tl.periodText.replace('–', ' – ')}`;
  const selected = new Set(String(c.selected || '').split(',').map((s) => toNum(s.trim(), -1)));

  return (
    <div className="ma">
      <div className="ma-rail">
        <div className="ma-logo"><Inf size={26} strokeWidth={2.6} /></div>
        <Menu size={20} />
        <House size={20} />
        <div className="ma-rail-on"><Megaphone size={20} /></div>
        <ChartColumn size={20} />
        <Bell size={20} />
        <div style={{ flex: 1 }} />
        <CircleHelp size={20} />
        <Settings size={20} />
        <div className="ma-railavatar" style={{ background: c.avatarColor }}>{String(c.accountName).slice(0, 1)}</div>
      </div>
      <div className="ma-main">
        <div className="ma-head">
          <div className="ma-title">{level}</div>
          <div className="ma-account">
            <span>{c.accountName} ({c.accountId})</span>
            <ChevronDown size={16} />
          </div>
          <div style={{ flex: 1 }} />
          <span className="ma-updated"><RefreshCw size={13} /> Updated just now</span>
          <span className="ma-btn">Discard drafts</span>
          <span className="ma-btn green">Review and publish</span>
        </div>
        <div className="ma-searchrow">
          <div className="ma-search"><Search size={16} /><span>Search and filter</span></div>
          <div className="ma-date"><Calendar size={15} />{dateText}<ChevronDown size={15} /></div>
        </div>
        <div className="ma-panel">
          <div className="ma-tabs">
            {([['Campaigns', Folder], ['Ad sets', LayoutGrid], ['Ads', RectangleHorizontal]] as const).map(([t, Icon]) => (
              <div key={t} className={'ma-tab' + (t === level ? ' on' : '')}>
                <Icon size={17} />
                <span>{t}</span>
                {t !== 'Campaigns' && level === 'Campaigns' && <small>for {rows.length} campaigns</small>}
              </div>
            ))}
          </div>
          <div className="ma-toolbar">
            <span className="ma-btn green"><Plus size={16} />Create</span>
            <span className="ma-btn"><Copy size={15} /><ChevronDown size={14} /></span>
            <span className="ma-btn"><Pencil size={15} />Edit<ChevronDown size={14} /></span>
            <span className="ma-btn"><FlaskConical size={15} />A/B test</span>
            <span className="ma-btn">More<ChevronDown size={14} /></span>
            <div style={{ flex: 1 }} />
            <span className="ma-btn"><Columns3 size={15} />Columns: Performance<ChevronDown size={14} /></span>
            <span className="ma-btn">Breakdown<ChevronDown size={14} /></span>
            <span className="ma-btn"><ChartColumn size={15} />Reports<ChevronDown size={14} /></span>
            <span className="ma-btn"><FileDown size={15} /></span>
          </div>
          <table className="ma-table">
            <thead>
              <tr>
                <th className="ma-cb"><span className="ma-check" /></th>
                <th style={{ width: 62 }}>Off / On</th>
                <th className="ma-name">{level === 'Campaigns' ? 'Campaign' : level === 'Ad sets' ? 'Ad set' : 'Ad'}</th>
                <th style={{ width: 128 }}>Delivery <span className="ma-sort">↑</span></th>
                <th style={{ width: 112 }} className="r">Budget</th>
                <th style={{ width: 140 }}>Attribution setting</th>
                <th style={{ width: 140 }} className="r">Results</th>
                <th style={{ width: 112 }} className="r">Reach</th>
                <th style={{ width: 108 }} className="r">Impressions</th>
                <th style={{ width: 110 }} className="r">Cost per result</th>
                <th style={{ width: 112 }} className="r">Amount spent</th>
                <th style={{ width: 120 }} className="r">Purchase ROAS (return on ad spend)</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r, i) => {
                const st = STATUS[r.status];
                return (
                  <tr key={i} className={selected.has(i + 1) ? 'sel' : ''}>
                    <td className="ma-cb"><span className={'ma-check' + (selected.has(i + 1) ? ' on' : '')} /></td>
                    <td><Toggle on={st.on} /></td>
                    <td className="ma-name"><span className="ma-link">{r.name}</span></td>
                    <td>
                      <div className="ma-delivery">{st.dot && <i style={{ background: st.dot }} />}{st.label}</div>
                      {st.sub && <div className="ma-sub">{st.sub}</div>}
                    </td>
                    <td className="r">
                      {r.budget > 0 ? (<><div>{money(r.budget, cur)}</div><div className="ma-sub">Daily</div></>) : <span className="ma-sub">Using ad set budget</span>}
                    </td>
                    <td className="wrap">{c.attribution}</td>
                    <td className="r"><div>{num(r.results)}</div><div className="ma-sub">Website purchases</div></td>
                    <td className="r">{num(r.reach)}</td>
                    <td className="r">{num(r.impressions)}</td>
                    <td className="r"><div>{r.results ? money(r.spend / r.results, cur) : '—'}</div><div className="ma-sub">Per purchase</div></td>
                    <td className="r">{money(r.spend, cur)}</td>
                    <td className="r">{r.roas ? r.roas.toFixed(2) : '—'}</td>
                  </tr>
                );
              })}
              <tr className="ma-total">
                <td />
                <td />
                <td className="ma-name">
                  <div className="ma-totaltitle">Results from {rows.length} {levelName}</div>
                  <div className="ma-sub">Excludes deleted items</div>
                </td>
                <td />
                <td />
                <td className="wrap"><div>{c.attribution}</div></td>
                <td className="r"><div>{num(tot.results)}</div><div className="ma-sub">Website purchases</div></td>
                <td className="r"><div>{num(tot.reach)}</div><div className="ma-sub">Accounts Center accounts</div></td>
                <td className="r"><div>{num(tot.impressions)}</div><div className="ma-sub">Total</div></td>
                <td className="r"><div>{tot.results ? money(tot.spend / tot.results, cur) : '—'}</div><div className="ma-sub">Per purchase</div></td>
                <td className="r"><div>{money(tot.spend, cur)}</div><div className="ma-sub">Total spent</div></td>
                <td className="r"><div>{tot.spend ? (tot.value / tot.spend).toFixed(2) : '—'}</div><div className="ma-sub">Average</div></td>
              </tr>
            </tbody>
          </table>
          <div className="ma-fill" style={{ height: Math.max(40, 560 - rows.length * 58) }} />
        </div>
      </div>
    </div>
  );
}

export const metaDefaults = {
  accountName: 'Northwind Goods',
  accountId: '1029384756',
  avatarColor: '#d9b38c',
  level: 'Campaigns',
  currency: 'USD',
  range: '30',
  endDate: '',
  aov: 58,
  cpm: 14.5,
  frequency: 1.6,
  attribution: '7-day click or 1-day view',
  seed: 3,
  selected: '',
  campaigns: `[SALES] Broad - Advantage+ Shopping, active, 1500, 18420.55, 4.12
[SALES] Lookalike 1% Purchasers, active, 600, 7315.20, 3.48
[RT] Viewed product 14d - DPA, learning, 250, 3102.87, 6.21
[TEST] UGC Hooks Batch 7, limited, 300, 1288.40, 2.37
[TOF] Interest Stack - Streetwear, off, 0, 2210.66, 1.42`,
};
