// iOS 26 lock screen with Liquid Glass order notifications (iPhone 17 Pro, 402x874 pt).
// The glass is built from a pre-blurred copy of the wallpaper sampled at each card's position,
// so it survives PNG export (backdrop-filter does not). Mouse wheel / trackpad scrolls the list.
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { money, parseDate, rng, toNum } from '../../lib/data';
import { proxied, useWallpaper } from '../../lib/wallpapers';
import { useSFPro } from '../../lib/sfFont';
import type { Cfg } from '../types';
import { IOSStatusBar, iosLockDate } from './ios';
import './lock.css';

export const LOCK_W = 402;
export const LOCK_H = 874;
// Measured from a real iPhone 17 Pro screenshot (pt): clock digits 119-210, cards 14 pt from
// the edges, flashlight/camera centres 74 pt in and 80 pt up, weather widget top at 690.
const VIEW_TOP = 236; // notifications live between the clock and the widgets / quick actions
const CARD_X = 14;
export const MAX_NOTES = 500;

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

function LockGlyph() {
  return (
    <svg width="13" height="17" viewBox="0 0 13 17">
      <path d="M3 7V5a3.5 3.5 0 0 1 7 0v2" fill="none" stroke="#fff" strokeWidth="1.9" />
      <rect x="0.5" y="6.8" width="12" height="9.6" rx="2.4" fill="#fff" />
    </svg>
  );
}

function Cloud() {
  return (
    <svg width="19" height="13" viewBox="0 0 19 13">
      <path d="M5 12.5h9.6a4 4 0 0 0 .5-8A5.6 5.6 0 0 0 4.4 5.3 3.6 3.6 0 0 0 5 12.5z" fill="#fff" />
    </svg>
  );
}

function Flashlight() {
  return (
    <svg width="16" height="31" viewBox="0 0 16 31">
      <path d="M1.5 1.6c0-.6.5-1.1 1.1-1.1h10.8c.6 0 1.1.5 1.1 1.1v3.6c0 1.1-.4 2.1-1.1 2.9l-1.3 1.5v18.6a2.3 2.3 0 0 1-2.3 2.3H6.2a2.3 2.3 0 0 1-2.3-2.3V9.6L2.6 8.1a4.4 4.4 0 0 1-1.1-2.9z" fill="#fff" />
      <rect x="6.5" y="13" width="3" height="5.6" rx="1.5" fill="#000" fillOpacity="0.5" />
    </svg>
  );
}

function CameraGlyph() {
  return (
    <svg width="30" height="23" viewBox="0 0 27 21">
      <path d="M9.4 1.2h8.2c.7 0 1.3.4 1.6 1l1 1.9h3.4A2.9 2.9 0 0 1 26.5 7v10.6a2.9 2.9 0 0 1-2.9 2.9H3.4A2.9 2.9 0 0 1 .5 17.6V7a2.9 2.9 0 0 1 2.9-2.9h3.4l1-1.9c.3-.6.9-1 1.6-1z" fill="#fff" />
      <circle cx="13.5" cy="11.9" r="4.9" fill="#000" fillOpacity="0.5" />
      <circle cx="13.5" cy="11.9" r="3.3" fill="#fff" />
    </svg>
  );
}

const SHOPIFY_ICON = 'https://img.icons8.com/color/1200/shopify.jpg';

function AppIcon() {
  return (
    <div className="lk-appicon">
      <img src={proxied(SHOPIFY_ICON, 152)} crossOrigin="anonymous" alt="" />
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
  useSFPro();
  const wp = useWallpaper(c.wallpaper, c.wallpaperImage, LOCK_W, LOCK_H);
  const dark = c.appearance !== 'light';
  const grouped = !!c.stackMore;

  const r = rng(toNum(c.seed, 1) * 31 + 7);
  const n = Math.max(1, Math.min(MAX_NOTES, Math.round(toNum(c.notifCount, 8))));
  const aov = toNum(c.notifAov, 60), spread = toNum(c.notifSpread, 0.4);
  const start = toNum(c.startOrder, 1001), step = Math.max(0, toNum(c.minutesApart, 3));
  const timeSpread = Math.max(0, Math.min(1, toNum(c.minutesSpread, 0.5)));
  const channels = String(c.notifChannels || 'Online Store').split(',').map((s) => s.trim()).filter(Boolean);
  let mins = 0;
  const notes = Array.from({ length: n }, (_, i) => {
    const amount = Math.max(5, aov * (1 + spread * (r() * 2 - 1)));
    const items = 1 + Math.floor(r() * r() * 4);
    // gap to the previous (older) order: the set minutes, varied by up to +/- timeSpread
    if (i > 0) mins += Math.max(0, step * (1 + timeSpread * (r() * 2 - 1)));
    const vars = {
      store: c.storeName,
      order: String(start - i),
      amount: money(amount, c.currency),
      items: `${items} item${items > 1 ? 's' : ''}`,
      channel: channels[Math.floor(r() * channels.length)] ?? 'Online Store',
    };
    return { title: fill(c.notifTitle, vars), body: fill(c.notifBody, vars), when: agoLabel(Math.floor(mins + Math.max(0, toNum(c.newestAgo, 0))), c.time) };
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

  const VIEW_BOTTOM = c.weather ? 874 - 665 : 874 - 732;
  const viewH = LOCK_H - VIEW_TOP - VIEW_BOTTOM;
  const restTop = Math.max(64, viewH - listH - 4);
  const maxScroll = Math.max(0, listH - (viewH - restTop) + 40);
  const [scroll, setScroll] = useState(() => toNum(c.scrollY, 0));
  // the 'start scrolled by' field sets the position. A changed list height (fonts loading, more
  // notifications) never resets it: the value shown is clamped at render time instead.
  useEffect(() => setScroll(Math.max(0, toNum(c.scrollY, 0))), [c.scrollY]);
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

  const date = c.lockDate || iosLockDate(parseDate(c.endDate));
  const listY = VIEW_TOP + restTop - s; // screen y of the list's top edge

  return (
    <div ref={rootRef} className={'lk' + (dark ? '' : ' lk-lightui')} style={{ width: LOCK_W, height: LOCK_H }}>
      <div className="lk-wall" style={wp ? { backgroundImage: `url(${wp.sharp})` } : undefined} />
      <IOSStatusBar left={c.carrier} battery={toNum(c.battery, 80)} silent={!!c.silent} island={!!c.island} />
      {c.showLock && <div className="lk-lock"><LockGlyph /></div>}
      <div className="lk-date">{date}</div>
      {(['', ' hl'] as const).map((layer) => (
        <div key={layer} className={'lk-clock' + layer + (c.clockStyle === 'solid' ? ' solid' : '')} aria-hidden={layer ? true : undefined}>
          {String(c.time).split(':').map((part, i) => (
            <span key={i}>{i > 0 && <span className="lk-colon">:</span>}{part}</span>
          ))}
        </div>
      ))}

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
                    {n > 2 && <Glass blur={wp?.blur} x={CARD_X + 10} y={y + 20} dark={dark} className="lk-behind b2" />}
                    <Glass blur={wp?.blur} x={CARD_X + 4} y={y + 11} dark={dark} className="lk-behind b1" />
                  </>
                )}
                <Glass blur={wp?.blur} x={CARD_X} y={y} dark={dark} className="lk-note">
                  <AppIcon />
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

      {c.weather && (
        <div className="lk-weather">
          <div className="lk-wtemp"><Cloud />{c.weatherTemp}</div>
          <div>{c.weatherCond}</div>
          <div>{c.weatherHL}</div>
        </div>
      )}
      <Glass blur={wp?.blur} x={45} y={765} dark className="lk-btn left"><Flashlight /></Glass>
      <Glass blur={wp?.blur} x={LOCK_W - 103} y={765} dark className="lk-btn right"><CameraGlyph /></Glass>
      <div className="lk-home" />
    </div>
  );
}
