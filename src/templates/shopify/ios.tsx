// iOS 26 status bar for iPhone 17 Pro screens (402 pt wide), measured from real screenshots.
import './ios.css';

export function BellSlash({ color }: { color: string }) {
  return (
    <svg width="13" height="14" viewBox="0 0 13 14">
      <path d="M6.5 1.2c-2 0-3.6 1.6-3.6 3.7v2.6L1.6 9.6c-.3.5 0 1 .6 1h8.6c.6 0 .9-.5.6-1L10.1 7.5V4.9c0-2.1-1.6-3.7-3.6-3.7z" fill={color} />
      <path d="M5 11.6a1.6 1.6 0 0 0 3 0z" fill={color} />
      <path d="M1.4 1.4 11.6 12.6" stroke={color} strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

/** Status bar: carrier or time on the left, signal / Wi-Fi / battery with the number inside on the right. */
export function IOSStatusBar({ left, dark = false, battery = 80, silent = false, island = false }: { left: string; dark?: boolean; battery?: number; silent?: boolean; island?: boolean }) {
  const fg = dark ? '#000' : '#fff';
  const pct = Math.max(1, Math.min(100, Math.round(battery)));
  return (
    <div className={'ios-status' + (dark ? ' dark' : '')}>
      <span className="ios-left">
        {left}
        {silent && <BellSlash color={fg} />}
      </span>
      {island && <span className="ios-island" />}
      <span className="ios-right">
        <svg width="18" height="12" viewBox="0 0 18 12">
          {[0, 1, 2, 3].map((i) => (
            <rect key={i} x={i * 4.8} y={8.6 - i * 2.9} width="3.1" height={3.4 + i * 2.9} rx="0.9" fill={fg} fillOpacity={i === 3 ? 0.35 : 1} />
          ))}
        </svg>
        <svg width="17" height="12" viewBox="0 0 17 12">
          <path d="M8.5 11.6 6 9.1a3.6 3.6 0 0 1 5 0z" fill={fg} />
          <path d="M3.7 6.8a6.8 6.8 0 0 1 9.6 0l-1.5 1.5a4.7 4.7 0 0 0-6.6 0z" fill={fg} />
          <path d="M1.3 4.4a10.2 10.2 0 0 1 14.4 0l-1.5 1.5a8.1 8.1 0 0 0-11.4 0z" fill={fg} />
        </svg>
        <span className="ios-batt">
          <span className="ios-battbody">
            <i style={{ width: `${pct}%` }} />
            <b>{pct}</b>
          </span>
          <span className="ios-battcap" />
        </span>
      </span>
    </div>
  );
}

const DAY3 = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const MON3 = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
/** Lock screen date as iOS 26 prints it: "Sun Nov 29". */
export const iosLockDate = (d: Date) => `${DAY3[d.getDay()]} ${MON3[d.getMonth()]} ${d.getDate()}`;
