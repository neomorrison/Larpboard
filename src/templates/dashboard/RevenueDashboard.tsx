import { House, Wallet, ArrowLeftRight, Users, Package, ChartColumn, Settings, Search, Bell, Plus, ArrowUpRight, ArrowDownRight, CircleCheck, Clock, CircleX, RotateCcw } from 'lucide-react';
import { LineChart } from '../../lib/charts';
import { compactMoney, money, num, parseRows, series, timeline, toNum, levelSeries, jitter } from '../../lib/data';
import type { Cfg } from '../types';
import './dashboard.css';

function Delta({ v, invert = false }: { v: number; invert?: boolean }) {
  const good = invert ? v <= 0 : v >= 0;
  const Icon = v >= 0 ? ArrowUpRight : ArrowDownRight;
  return (
    <span className={'rd-delta ' + (good ? 'good' : 'bad')}>
      <Icon size={13} strokeWidth={2.4} />
      {Math.abs(v).toFixed(Math.abs(v) < 10 ? 1 : 0)}%
    </span>
  );
}

const STATUS: Record<string, [typeof CircleCheck, string]> = {
  succeeded: [CircleCheck, 'Succeeded'],
  pending: [Clock, 'Pending'],
  failed: [CircleX, 'Failed'],
  refunded: [RotateCcw, 'Refunded'],
};

export function RevenueDashboard({ c }: { c: Cfg }) {
  const tl = timeline(c.range, c.endDate);
  const seed = toNum(c.seed, 1);
  const cur = c.currency;
  const noise = toNum(c.noise, 0.2);
  const gross = toNum(c.grossVolume);
  const gCh = toNum(c.grossChange);
  const p = { points: tl.points, noise, hourly: tl.hourly };
  const grossS = series({ ...p, total: gross, trend: c.trend, seed });
  const prevS = series({ ...p, total: gross / (1 + gCh / 100), trend: 'steady', seed: seed + 9 });
  const mrr = toNum(c.mrr);
  const mrrS = series({ ...p, total: mrr * tl.points, trend: 'growth', noise: 0.04, seed: seed + 2 }).map((v, i, a) => v * (0.92 + (0.08 * i) / Math.max(1, a.length - 1)));
  const custS = series({ ...p, total: toNum(c.newCustomers), trend: c.trend, seed: seed + 3, integer: true });
  const churnS = levelSeries(toNum(c.churn), tl.points, seed + 4, 0.25);
  const net = gross * (1 - toNum(c.feePct) / 100);
  const yM = (v: number) => (v >= 1000 ? compactMoney(v, cur) : money(v, cur, 0));
  const payments = parseRows(c.payments);
  const plans = parseRows(c.plans).map((r) => ({ name: r[0], share: toNum(r[1]) }));
  const planSum = plans.reduce((a, x) => a + x.share, 0) || 1;
  const accent = c.accent;

  const kpis = [
    { label: 'Gross volume', value: money(gross, cur), delta: gCh, data: grossS },
    { label: 'MRR', value: money(mrr, cur), delta: toNum(c.mrrChange), data: mrrS },
    { label: 'New customers', value: num(toNum(c.newCustomers)), delta: toNum(c.customersChange), data: custS },
    { label: 'Churn rate', value: `${toNum(c.churn).toFixed(2)}%`, delta: toNum(c.churnChange), data: churnS, invert: true },
  ];
  const nav: [typeof House, string][] = [
    [House, 'Home'], [Wallet, 'Balances'], [ArrowLeftRight, 'Transactions'], [Users, 'Customers'], [Package, 'Product catalog'], [ChartColumn, 'Reports'],
  ];

  return (
    <div className={'rd' + (c.dark ? ' dark' : '')} style={{ ['--accent' as any]: accent }}>
      <aside className="rd-side">
        <div className="rd-brand">
          <div className="rd-mark">{String(c.company).slice(0, 1)}</div>
          <div className="rd-company">{c.company}</div>
        </div>
        {nav.map(([Icon, l]) => (
          <div key={l} className={'rd-nav' + (l === 'Home' ? ' on' : '')}><Icon size={16} />{l}</div>
        ))}
        <div style={{ flex: 1 }} />
        <div className="rd-nav"><Settings size={16} />Settings</div>
      </aside>
      <div className="rd-main">
        <div className="rd-top">
          <div className="rd-search"><Search size={15} />Search</div>
          <div style={{ flex: 1 }} />
          <Bell size={18} />
          <span className="rd-btn primary"><Plus size={15} />Create</span>
          <div className="rd-me">{String(c.userInitials)}</div>
        </div>
        <div className="rd-content">
          <div className="rd-h1row">
            <h1>{c.title}</h1>
            <div className="rd-range">
              {['Today', 'Last 7 days', 'Last 30 days', 'Last 90 days'].map((r) => (
                <span key={r} className={r === tl.rangeLabel ? 'on' : ''}>{r}</span>
              ))}
            </div>
          </div>

          <div className="rd-hero">
            <div className="rd-hero-top">
              <div>
                <div className="rd-label">Net volume</div>
                <div className="rd-heroval">{money(net, cur)} <Delta v={gCh} /></div>
                <div className="rd-muted">{tl.periodText} · compared to {tl.prevText}</div>
              </div>
              <div className="rd-legend">
                <span><i style={{ background: accent }} />This period</span>
                <span><i className="dash" />Previous period</span>
              </div>
            </div>
            <LineChart
              width={1104}
              height={250}
              series={[{ data: prevS, color: c.dark ? '#5b6170' : '#c4c9d4', dashed: true }, { data: grossS, color: accent, fill: true, width: 2.2 }]}
              labels={tl.labels}
              formatY={yM}
              xTickCount={7}
              textColor={c.dark ? '#8b91a0' : '#6b7280'}
              gridColor={c.dark ? '#262a33' : '#eef0f3'}
            />
          </div>

          <div className="rd-kpis">
            {kpis.map((k) => (
              <div key={k.label} className="rd-card">
                <div className="rd-kpihead"><span className="rd-label">{k.label}</span><Delta v={k.delta} invert={k.invert} /></div>
                <div className="rd-kpival">{k.value}</div>
                <LineChart width={232} height={48} series={[{ data: k.data, color: accent, fill: true, width: 1.8 }]} xAxis={false} yAxis={false} grid={false} />
              </div>
            ))}
          </div>

          <div className="rd-grid">
            <div className="rd-card">
              <div className="rd-cardhead"><b>Recent payments</b><span className="rd-link">View all</span></div>
              <table className="rd-table">
                <thead><tr><th>Customer</th><th>Status</th><th className="r">Amount</th><th className="r">Date</th></tr></thead>
                <tbody>
                  {payments.slice(0, 7).map((r, i) => {
                    const st = (r[2] || 'succeeded').toLowerCase();
                    const [Icon, label] = STATUS[st] ?? STATUS.succeeded;
                    return (
                      <tr key={i}>
                        <td>
                          <div className="rd-cust">
                            <div className="rd-av" style={{ background: `hsl(${Math.round(jitter(seed, r[0], 0, 360))} 60% ${c.dark ? 35 : 88}%)` }}>{r[0]?.split(' ').map((s) => s[0]).join('').slice(0, 2)}</div>
                            <div>
                              <div className="rd-cname">{r[0]}</div>
                              <div className="rd-muted">{r[3] || `${(r[0] || 'user').split(' ')[0].toLowerCase()}@example.com`}</div>
                            </div>
                          </div>
                        </td>
                        <td><span className={'rd-status ' + st}><Icon size={13} />{label}</span></td>
                        <td className="r b">{money(toNum(r[1]), cur)}</td>
                        <td className="r rd-muted">{i === 0 ? 'Just now' : `${Math.round(i * jitter(seed, 'm' + i, 4, 22))} min ago`}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            <div className="rd-card">
              <div className="rd-cardhead"><b>Revenue by plan</b><span className="rd-muted">{tl.rangeLabel}</span></div>
              <div className="rd-stack">
                {plans.map((x, i) => (
                  <div key={x.name} style={{ flex: x.share, background: accent, opacity: 1 - i * 0.22 }} />
                ))}
              </div>
              <div className="rd-plans">
                {plans.map((x, i) => (
                  <div key={x.name} className="rd-plan">
                    <i style={{ background: accent, opacity: 1 - i * 0.22 }} />
                    <span>{x.name}</span>
                    <b>{money((gross * x.share) / planSum, cur, 0)}</b>
                    <span className="rd-muted">{Math.round((x.share / planSum) * 100)}%</span>
                  </div>
                ))}
              </div>
              <div className="rd-divider" />
              <div className="rd-cardhead"><b>Upcoming payout</b></div>
              <div className="rd-payout">
                <div className="rd-kpival">{money(toNum(c.payout), cur)}</div>
                <div className="rd-muted">Expected {c.payoutDate}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

export const dashboardDefaults = {
  company: 'Acme Labs',
  userInitials: 'AL',
  title: 'Home',
  accent: '#635bff',
  dark: false,
  currency: 'USD',
  range: '30',
  endDate: '',
  trend: 'growth',
  noise: 0.2,
  seed: 9,
  grossVolume: 184230.5,
  grossChange: 28.4,
  feePct: 3.1,
  mrr: 42150,
  mrrChange: 12.2,
  newCustomers: 386,
  customersChange: 19,
  churn: 2.1,
  churnChange: -0.4,
  payout: 12840.22,
  payoutDate: 'Dec 2',
  plans: `Pro, 52
Team, 31
Starter, 17`,
  payments: `Olivia Martin, 1999.00, succeeded
Jackson Lee, 39.00, succeeded
Isabella Nguyen, 299.00, pending
William Kim, 99.00, succeeded
Sofia Davis, 39.00, refunded
Ethan Brooks, 499.00, succeeded
Mia Chen, 99.00, failed`,
};
