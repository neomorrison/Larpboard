// Shared chrome for the current Shopify admin: black sidebar + floating white panel.
import type { ReactNode } from 'react';
import {
  ChevronRight, Search, PanelLeft, House, Inbox, Tag, User, Gauge, BadgePercent, Image, Globe as GlobeIcon,
  Landmark, ChartColumn, Store, Settings, Bell, Smartphone, Plus, Mic, AudioLines, PanelRight,
} from 'lucide-react';
import { num, toNum } from '../../lib/data';
import type { Cfg } from '../types';
import { ShopifyBag } from './common';
import './admin.css';

export const SIDE_W = 220;

export type AdminPage = 'Home' | 'Analytics' | 'Reports' | 'Live View';

function NavItem({ icon: Icon, label, badge, active, sub, bold }: { icon?: any; label: string; badge?: string; active?: boolean; sub?: boolean; bold?: boolean }) {
  return (
    <div className={'na-nav' + (active ? ' on' : '') + (sub ? ' sub' : '') + (bold ? ' bold' : '')}>
      {Icon ? <Icon size={15} strokeWidth={1.9} /> : <span style={{ width: 15 }} />}
      <span className="na-navlabel">{label}</span>
      {badge && <b>{badge}</b>}
    </div>
  );
}

export function AdminSidebar({ c, page }: { c: Cfg; page: AdminPage }) {
  const apps = String(c.apps ?? '').split('\n').map((s) => s.trim()).filter(Boolean);
  const badge = toNum(c.ordersBadge);
  const inAnalytics = page === 'Analytics' || page === 'Reports' || page === 'Live View';
  return (
    <div className="na-side">
      <div className="na-sidetop">
        <ShopifyBag size={22} />
        <PanelLeft size={15} color="#b5b5b5" />
      </div>
      <div className="na-search">
        <Search size={14} />
        <span>Search</span>
        <em>Ctrl K</em>
      </div>
      <div className="na-navs">
        <NavItem icon={House} label="Home" active={page === 'Home'} />
        <NavItem icon={Inbox} label="Orders" badge={badge > 0 ? num(badge) : undefined} />
        <NavItem icon={Tag} label="Products" />
        <NavItem icon={User} label="Customers" />
        <NavItem icon={Gauge} label="Growth" />
        <NavItem icon={BadgePercent} label="Discounts" />
        <NavItem icon={Image} label="Content" />
        <NavItem icon={GlobeIcon} label="Markets" />
        <NavItem icon={Landmark} label="Finance" />
        <NavItem icon={ChartColumn} label="Analytics" bold={inAnalytics} active={page === 'Analytics'} />
        {inAnalytics && (
          <>
            <NavItem label="Reports" sub active={page === 'Reports'} />
            <NavItem label="Live View" sub active={page === 'Live View'} />
          </>
        )}
        <div className="na-group">Sales channels <ChevronRight size={12} /></div>
        <NavItem icon={Store} label="Online Store" />
        <NavItem icon={Smartphone} label="Point of Sale" />
        <div className="na-group">Apps <ChevronRight size={12} /></div>
        {apps.map((a) => (
          <div key={a} className="na-nav">
            <span className="na-appicon">{a.slice(0, 1)}</span>
            <span className="na-navlabel">{a}</span>
          </div>
        ))}
      </div>
      <div className="na-sidebottom">
        <NavItem icon={Settings} label="Settings" />
        <div className="na-store">
          <span className="na-storeav" style={{ background: c.avatarColor }}>{String(c.storeInitials ?? '').slice(0, 3)}</span>
          <span className="na-navlabel">{c.storeName}</span>
          <Bell size={14} color="#b5b5b5" />
        </div>
      </div>
    </div>
  );
}

export function SidekickGlyph() {
  return (
    <span className="na-skglyph">
      <i />
    </span>
  );
}

export function SidekickBar() {
  return (
    <div className="na-sidekick">
      <SidekickGlyph />
      <span className="na-skph">Work with Sidekick</span>
      <Plus size={15} />
      <Mic size={14} />
      <AudioLines size={14} />
      <i className="na-sksep" />
      <PanelRight size={14} />
    </div>
  );
}

/** Window size for a page: viewW x viewH, panel = everything right of the sidebar, inset 4px. */
export function adminSize(c: Cfg, defW = 1440, defH = 960) {
  const W = Math.max(1100, toNum(c.viewW, defW));
  const H = Math.max(600, toNum(c.viewH, defH));
  return { W, H, PW: W - SIDE_W - 4, PH: H - 8 };
}

export function AdminFrame({ c, page, W, H, children }: { c: Cfg; page: AdminPage; W: number; H: number; children: ReactNode }) {
  return (
    <div className="na" style={{ width: W, height: H }}>
      <AdminSidebar c={c} page={page} />
      <div className="na-panel" style={{ width: W - SIDE_W - 4, height: H - 8 }}>
        {children}
      </div>
    </div>
  );
}

export function NaCard({ title, children, className = '', style }: { title?: string; children?: ReactNode; className?: string; style?: React.CSSProperties }) {
  return (
    <div className={'na-card ' + className} style={style}>
      {title && <div className="na-ct">{title}</div>}
      {children}
    </div>
  );
}
