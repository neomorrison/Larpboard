import { House, Inbox, Tag, ChartColumn, Store } from 'lucide-react';
import type { ReactNode } from 'react';
import type { Cfg } from '../types';

export function StatusBar({ time, battery, light = false }: { time: string; battery: number; light?: boolean }) {
  const col = light ? '#fff' : '#000';
  const pct = Math.max(5, Math.min(100, battery));
  return (
    <div className="sm-status" style={{ color: col }}>
      <span className="sm-time">{time}</span>
      <span className="sm-icons">
        <svg width="18" height="12" viewBox="0 0 18 12">
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={i * 4.6} y={9 - i * 3} width="3" height={3 + i * 3} rx="0.9" fill={col} />
          ))}
        </svg>
        <svg width="16" height="12" viewBox="0 0 16 12">
          <path d="M8 11.2 5.6 8.8a3.4 3.4 0 0 1 4.8 0z" fill={col} />
          <path d="M3.5 6.7a6.4 6.4 0 0 1 9 0l-1.4 1.4a4.4 4.4 0 0 0-6.2 0z" fill={col} />
          <path d="M1.3 4.5a9.5 9.5 0 0 1 13.4 0L13.3 6a7.5 7.5 0 0 0-10.6 0z" fill={col} />
        </svg>
        <svg width="27" height="13" viewBox="0 0 27 13">
          <rect x="0.5" y="0.5" width="23" height="12" rx="3.6" fill="none" stroke={col} strokeOpacity="0.4" />
          <rect x="2" y="2" width={20 * (pct / 100)} height="9" rx="2.2" fill={col} />
          <path d="M25 4.3v4.4c.9-.3 1.4-1.2 1.4-2.2S25.9 4.6 25 4.3z" fill={col} fillOpacity="0.45" />
        </svg>
      </span>
    </div>
  );
}

export function TabBar({ active, badge }: { active: string; badge?: number }) {
  const tabs: [string, typeof House][] = [
    ['Home', House],
    ['Orders', Inbox],
    ['Products', Tag],
    ['Analytics', ChartColumn],
    ['Store', Store],
  ];
  return (
    <div className="sm-tabbar">
      {tabs.map(([t, Icon]) => (
        <div key={t} className={'sm-tab' + (t === active ? ' on' : '')}>
          <span className="sm-tabicon">
            <Icon size={23} strokeWidth={t === active ? 2.3 : 1.8} />
            {t === 'Orders' && badge ? <b>{badge}</b> : null}
          </span>
          {t}
        </div>
      ))}
      <div className="sm-homebar" />
    </div>
  );
}

/** iPhone screen (390x844 by default), optionally inside a device frame. */
export function Phone({ c, children, dark = false, w, h }: { c: Cfg; children: ReactNode; dark?: boolean; w?: number; h?: number }) {
  const screen = <div className={'sm-screen' + (dark ? ' dark' : '')} style={w ? { width: w, height: h } : undefined}>{children}</div>;
  if (!c.frame) return screen;
  return (
    <div className="sm-frame">
      {screen}
      <div className="sm-island" />
    </div>
  );
}
