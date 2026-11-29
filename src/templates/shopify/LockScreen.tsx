// iOS 26 lock screen with Liquid Glass order notifications (iPhone 17 Pro, 402x874 pt).
// The glass is built from a pre-blurred copy of the wallpaper sampled at each card's position,
// so it survives PNG export (backdrop-filter does not). Mouse wheel / trackpad scrolls the list.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { lockDate, money, parseDate, rng, toNum } from '../../lib/data';
import { proxied, useWallpaper } from '../../lib/wallpapers';
import type { Cfg } from '../types';
import { ShopifyBag } from './common';
import './lock.css';

export const LOCK_W = 402;
export const LOCK_H = 874;
const VIEW_TOP = 262; // notifications live between the clock and the quick action buttons
const VIEW_BOTTOM = 122;

function fill(tpl: string, vars: Record<string, string>) {
  return String(tpl ?? '').replace(/\{(\w+)\}/g, (_, k) => vars[k] ?? `{${k}}`);
}

function agoLabel(mins: number, now: string) {
  if (mins < 1) return 'now';
  if (mins < 60) return `${mins}m ago`;
  const [h, m] = String(now).split(':').map(Number);
  if (Number.isFinite(h) && Number.isFinite(m)) {
    // older than an hour: iOS shows the clock time
    let t = h * 60 + m - mins;
    t = ((t % 1440) + 1440) % 1440;
    const hh = Math.floor(t / 60), mm = t % 60;
    const h12 = hh % 12 === 0 ? 12 : hh % 12;
    return `${h12}:${String(mm).padStart(2, '0')} ${hh < 12 ? 'AM' : 'PM'}`;
  }
  return `${Math.floor(mins / 60)}h ago`;
}

function StatusIcons({ battery }: { battery: number }) {
  const pct = Math.max(5, Math.min(100, battery));
  return (
    <span className="lk-icons">
      <svg width="19" height="12" viewBox="0 0 19 12">
        {[0, 1, 2, 3].map((i) => (
          <rect key={i} x={i * 5} y={8.4 - i * 2.8} width="3.2" height={3.6 + i * 2.8} rx="1" fill="#fff" />
        ))}
      </svg>
      <svg width="17" height="12" viewBox="0 0 17 12">
        <path d="M8.5 11.6 6 9.1a3.6 3.6 0 0 1 5 0z" fill="#fff" />
        <path d="M3.7 6.8a6.8 6.8 0 0 1 9.6 0l-1.5 1.5a4.7 4.7 0 0 0-6.6 0z" fill="#fff" />
        <path d="M1.3 4.4a10.2 10.2 0 0 1 14.4 0l-1.5 1.5a8.1 8.1 0 0 0-11.4 0z" fill="#fff" />
      </svg>
      <svg width="28" height="13" viewBox="0 0 28 13">
        <rect x="0.5" y="0.5" width="24" height="12" rx="3.8" fill="none" stroke="#fff" strokeOpacity="0.45" />
        <rect x="2" y="2" width={21 * (pct / 100)} height="9" rx="2.4" fill="#fff" />
        <path d="M26 4.4v4.2c.8-.3 1.3-1.1 1.3-2.1s-.5-1.8-1.3-2.1z" fill="#fff" fillOpacity="0.5" />
      </svg>
    </span>
  );
}

function LockGlyph() {
  return (
    <svg width="13" height="17" viewBox="0 0 13 17">
      <path d="M3 7V5a3.5 3.5 0 0 1 7 0v2" fill="none" stroke="#fff" strokeWidth="1.9" />
      <rect x="0.5" y="6.8" width="12" height="9.6" rx="2.4" fill="#fff" />
    </svg>
  );
}

function Flashlight() {
  return (
    <svg width="16" height="26" viewBox="0 0 16 26">
      <path d="M2 1.5h12v3.2c0 1.2-.5 2.4-1.4 3.3l-.9.9v15a1.6 1.6 0 0 1-1.6 1.6H5.9a1.6 1.6 0 0 1-1.6-1.6v-15l-.9-.9A4.6 4.6 0 0 1 2 4.7z" fill="#fff" />
      <rect x="6.6" y="12" width="2.8" height="4.6" rx="1.4" fill="#000" fillOpacity="0.45" />
    </svg>
  );
}

function CameraGlyph() {
  return (
    <svg width="27" height="21" viewBox="0 0 27 21">
      <path d="M9.4 1.2h8.2c.7 0 1.3.4 1.6 1l1 1.9h3.4A2.9 2.9 0 0 1 26.5 7v10.6a2.9 2.9 0 0 1-2.9 2.9H3.4A2.9 2.9 0 0 1 .5 17.6V7a2.9 2.9 0 0 1 2.9-2.9h3.4l1-1.9c.3-.6.9-1 1.6-1z" fill="#fff" />
      <circle cx="13.5" cy="11.9" r="4.9" fill="#000" fillOpacity="0.5" />
      <circle cx="13.5" cy="11.9" r="3.3" fill="#fff" />
    </svg>
  );
}

const SHOPIFY_ICON = 'https://img.icons8.com/color/1200/shopify.jpg';

function AppIcon({ style }: { style: string }) {
  if (style === 'logo' || !style)
    return (
      <div className="lk-appicon">
        <img src={proxied(SHOPIFY_ICON, 152)} crossOrigin="anonymous" alt="" />
      </div>
    );
  const green = style === 'green';
  return (
    <div className={'lk-appicon' + (green ? ' green' : '')}>
      <ShopifyBag size={green ? 25 : 27} color={green ? '#fff' : '#95BF47'} s={green ? '#5E8E3E' : '#fff'} />
    </div>
  );
}

/** Glass layer: the blurred wallpaper sampled where this element sits on the screen. */
function Glass({ blur, x, y, dark, children, className = '', style }: { blur?: string; x: number; y: number; dark: boolean; children?: React.ReactNode; className?: string; style?: React.CSSProperties }) {
  return (
    <div className={'lk-glass ' + (dark ? 'dark ' : 'light ') + className} style={style}>
      {blur && <div className="lk-sample" style={{ backgroundImage: `url(${blur})`, backgroundSize: `${LOCK_W}px ${LOCK_H}px`, backgroundPosition: `${-x}px ${-y}px` }} />}
      <div className="lk-tint" />
      <div className="lk-rim" />
      <div className="lk-content">{children}</div>
    </div>
  );
}

export function LockScreen({ c }: { c: Cfg }) {
  const wp = useWallpaper(c.wallpaper, c.wallpaperImage, LOCK_W, LOCK_H);
  const dark = c.appearance !== 'light';
  const grouped = !!c.stackMore;

  const r = rng(toNum(c.seed, 1) * 31 + 7);
  const n = Math.max(1, Math.min(40, toNum(c.notifCount, 8)));
  const aov = toNum(c.notifAov, 60), spread = toNum(c.notifSpread, 0.4);
  const start = toNum(c.startOrder, 1001), step = Math.max(0, toNum(c.minutesApart, 3));
  const channels = String(c.notifChannels || 'Online Store').split(',').map((s) => s.trim()).filter(Boolean);
  let mins = 0;
  const notes = Array.from({ length: n }, (_, i) => {
    const amount = Math.max(5, aov * (1 + spread * (r() * 2 - 1)));
    const items = 1 + Math.floor(r() * r() * 4);
    if (i > 0) mins += Math.max(1, Math.round(step * (0.5 + r())));
    const vars = {
      store: c.storeName,
      order: String(start - i),
      amount: money(amount, c.currency),
      items: `${items} item${items > 1 ? 's' : ''}`,
      channel: channels[Math.floor(r() * channels.length)] ?? 'Online Store',
    };
    return { title: fill(c.notifTitle, vars), body: fill(c.notifBody, vars), when: agoLabel(i === 0 ? toNum(c.newestAgo, 0) : mins + toNum(c.newestAgo, 0), c.time) };
  });
  const shown = grouped ? notes.slice(0, 1) : notes;

  // measure card offsets inside the list (offsetTop ignores the stage's fit-to-screen scaling)
  const listRef = useRef<HTMLDivElement>(null);
  const [offs, setOffs] = useState<number[]>([]);
  const [listH, setListH] = useState(0);
  useLayoutEffect(() => {
    const el = listRef.current;
    if (!el) return;
    const kids = [...el.children] as HTMLElement[];
    const o = kids.map((k) => k.offsetTop);
    if (o.join() !== offs.join() || el.offsetHeight !== listH) {
      setOffs(o);
      setListH(el.offsetHeight);
    }
  });

  const viewH = LOCK_H - VIEW_TOP - VIEW_BOTTOM;
  const restTop = Math.max(64, viewH - listH - 4);
  const maxScroll = Math.max(0, listH - (viewH - restTop) + 40);
  const [scroll, setScroll] = useState(() => toNum(c.scrollY, 0));
  useEffect(() => setScroll(Math.max(0, Math.min(maxScroll, toNum(c.scrollY, 0)))), [c.scrollY, maxScroll]);
  const rootRef = useRef<HTMLDivElement>(null);
  const live = useRef({ maxScroll });
  live.current.maxScroll = maxScroll;
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    const onWheel = (e: WheelEvent) => {
      e.preventDefault();
      const dy = e.deltaMode === 1 ? e.deltaY * 32 : e.deltaY;
      setScroll((s) => Math.max(0, Math.min(live.current.maxScroll, s + dy)));
    };
    el.addEventListener('wheel', onWheel, { passive: false });
    return () => el.removeEventListener('wheel', onWheel);
  }, []);
  const s = Math.min(scroll, maxScroll);

  const date = c.lockDate || lockDate(parseDate(c.endDate));
  const listY = VIEW_TOP + restTop - s; // screen y of the list's top edge

  return (
    <div ref={rootRef} className={'lk' + (dark ? '' : ' lk-lightui')} style={{ width: LOCK_W, height: LOCK_H }}>
      <div className="lk-wall" style={wp ? { backgroundImage: `url(${wp.sharp})` } : undefined} />
      <div className="lk-status">
        <span className="lk-carrier">{c.carrier}</span>
        <StatusIcons battery={toNum(c.battery, 80)} />
      </div>
      <div className="lk-lock"><LockGlyph /></div>
      <div className="lk-date">{date}</div>
      <div className={'lk-clock' + (c.clockStyle === 'solid' ? ' solid' : '')} data-t={c.time}>{c.time}</div>

      <div className="lk-view" style={{ top: VIEW_TOP, bottom: VIEW_BOTTOM }}>
        <div ref={listRef} className="lk-list" style={{ transform: `translateY(${restTop - s}px)` }}>
          {shown.map((x, i) => {
            const y = listY + (offs[i] ?? 0);
            const h = (offs[i + 1] ?? listH + 8) - (offs[i] ?? 0) - 8;
            // fade + slight shrink as a card slides up under the clock or down past the buttons
            const top = Math.max(0, Math.min(1, (y - VIEW_TOP) / 60));
            const bottom = Math.max(0, Math.min(1, ((LOCK_H - VIEW_BOTTOM - y) / Math.max(1, h) - 0.72) / 0.28));
            const k = Math.min(top, bottom);
            return (
              <div key={i} className={'lk-item' + (grouped && n > 1 ? ' grouped' : '')} style={k < 1 ? { opacity: k, transform: `scale(${0.94 + 0.06 * k})` } : undefined}>
                {grouped && n > 1 && (
                  <>
                    {n > 2 && <Glass blur={wp?.blur} x={20} y={y + 22} dark={dark} className="lk-behind b2" />}
                    <Glass blur={wp?.blur} x={14} y={y + 14} dark={dark} className="lk-behind b1" />
                  </>
                )}
                <Glass blur={wp?.blur} x={10} y={y} dark={dark} className="lk-note">
                  <AppIcon style={c.iconStyle} />
                  <div className="lk-text">
                    <div className="lk-row">
                      <span className="lk-title">{x.title}</span>
                      <span className="lk-when">{x.when}</span>
                    </div>
                    <div className="lk-body">{x.body}</div>
                    {grouped && n > 1 && <div className="lk-more">{n - 1} more notification{n > 2 ? 's' : ''}</div>}
                  </div>
                </Glass>
              </div>
            );
          })}
        </div>
      </div>

      <Glass blur={wp?.blur} x={45} y={LOCK_H - 107} dark className="lk-btn left"><Flashlight /></Glass>
      <Glass blur={wp?.blur} x={LOCK_W - 95} y={LOCK_H - 107} dark className="lk-btn right"><CameraGlyph /></Glass>
      <div className="lk-home" />
    </div>
  );
}
