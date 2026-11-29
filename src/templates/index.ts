import { RANGES } from '../lib/data';
import { currencyField, timeFields, type Field, type TemplateDef } from './types';
import { ShopifyDesktop } from './shopify/ShopifyDesktop';
import { ShopifyMobile } from './shopify/ShopifyMobile';
import { WALLPAPER_OPTIONS } from '../lib/wallpapers';
import { ShopifyLive, liveDefaults } from './shopify/ShopifyLive';
import { shopifyDataDefaults } from './shopify/common';
import { MetaAds, metaDefaults } from './ads/MetaAds';
import { TikTokAds, tiktokDefaults } from './ads/TikTokAds';
import { RevenueDashboard, dashboardDefaults } from './dashboard/RevenueDashboard';

const storeFields: Field[] = [
  { type: 'section', label: 'Store' },
  { type: 'text', key: 'storeName', label: 'Store name' },
  { type: 'text', key: 'storeInitials', label: 'Avatar initials' },
  { type: 'color', key: 'avatarColor', label: 'Avatar color' },
  currencyField,
];

const salesFields: Field[] = [
  { type: 'section', label: 'Headline numbers' },
  { type: 'number', key: 'totalSales', label: 'Total sales', step: 0.01 },
  { type: 'number', key: 'salesChange', label: 'Sales vs previous', suffix: '%' },
  { type: 'number', key: 'sessions', label: 'Sessions' },
  { type: 'number', key: 'sessionsChange', label: 'Sessions vs previous', suffix: '%' },
  { type: 'number', key: 'orders', label: 'Orders' },
  { type: 'number', key: 'ordersChange', label: 'Orders vs previous', suffix: '%' },
];

const productRows: Field = { type: 'rows', key: 'products', label: 'Products', hint: 'name, units sold, price. One per line.' };

const mobilePhone: Field[] = [
  { type: 'section', label: 'Phone' },
  { type: 'toggle', key: 'frame', label: 'Show iPhone frame' },
  { type: 'text', key: 'time', label: 'Clock' },
  { type: 'number', key: 'battery', label: 'Battery', suffix: '%' },
];

const simFields: Field[] = [
  { type: 'section', label: 'Traffic simulation' },
  { type: 'number', key: 'visitors', label: 'Visitors right now (target)' },
  { type: 'number', key: 'ordersPerHour', label: 'Orders per hour' },
  { type: 'number', key: 'cartPct', label: 'Visitors with active cart', suffix: '%' },
  { type: 'number', key: 'checkoutPct', label: 'Visitors checking out', suffix: '%' },
  { type: 'number', key: 'aov', label: 'Average order value', step: 0.01 },
  { type: 'number', key: 'returningPct', label: 'Returning visitors', suffix: '%' },
  { type: 'range', key: 'speed', label: 'Simulation speed', min: 0.25, max: 10, step: 0.25 },
  { type: 'toggle', key: 'paused', label: 'Pause (freeze the frame for a screenshot)' },
  { type: 'seed', key: 'seed', label: 'Random seed' },
  { type: 'rows', key: 'cities', label: 'Visitor locations', rows: 8, hint: 'city, country, lat, lon, weight. Higher weight = more traffic.' },
];

export const TEMPLATES: TemplateDef[] = [
  {
    id: 'shopify-desktop',
    name: 'Shopify Admin',
    group: 'Shopify',
    description: 'Desktop home & analytics',
    Component: ShopifyDesktop,
    defaults: {
      page: 'analytics', storeName: 'Northwind Goods', storeInitials: 'NG', avatarColor: '#2f6bff',
      ...shopifyDataDefaults,
      returningRate: 18.4, addToCartRate: 7.9, checkoutRate: 3.6, discountRate: 6, returnRate: 2.5, shippingRate: 4, taxRate: 7.25,
      liveVisitors: 38, showLive: true, ordersBadge: 14, refreshed: 'today at 3:42 PM',
      apps: `Flow
Judge.me Reviews
Klaviyo`, sidekick: true, viewW: 1440, viewH: 1000,
      locations: `United States · California, 14820
United States · Texas, 8410
United States · New York, 7920
Canada · Ontario, 4310
United Kingdom · England, 3880`,
      socialRefs: `Instagram, 9240
TikTok, 6120
Facebook, 3310
Pinterest, 1180
YouTube, 640`,
      greeting1: 'Good afternoon, Alex.', greeting2: 'Let’s continue growing your business.',
      tasks: `Fulfill orders, 14
Capture payments, 3
Review chargebacks, 1`,
      homeCards: `Launch your next drop | Line up products, a landing page and an email in one place. | Plan drop
Get paid faster | Turn on accelerated payouts and get funds the next business day. | Turn on
Get a custom domain | Give your store a branded URL that is easy to find, trust, and remember. | Set up domain`,
      visitorSpots: `40.7, -74
34.05, -118.2
41.9, -87.6
29.8, -95.4
43.65, -79.4
51.5, -0.1
25.8, -80.2
47.6, -122.3`,
      globeLat: 22, globeLon: -78,
    },
    fields: [
      { type: 'select', key: 'page', label: 'Page', options: [{ value: 'analytics', label: 'Analytics' }, { value: 'home', label: 'Home' }] },
      { type: 'section', label: 'Home', when: (c) => c.page === 'home' },
      { type: 'text', key: 'greeting1', label: 'Greeting line 1', when: (c) => c.page === 'home' },
      { type: 'text', key: 'greeting2', label: 'Greeting line 2', when: (c) => c.page === 'home' },
      { type: 'rows', key: 'tasks', label: 'Task pills', rows: 3, hint: 'label, count', when: (c) => c.page === 'home' },
      { type: 'rows', key: 'homeCards', label: 'Cards', rows: 3, hint: 'title | description | button (up to 3, blank = none)', when: (c) => c.page === 'home' },
      { type: 'number', key: 'globeLat', label: 'Globe center latitude', when: (c) => c.page === 'home' },
      { type: 'number', key: 'globeLon', label: 'Globe center longitude', when: (c) => c.page === 'home' },
      { type: 'rows', key: 'visitorSpots', label: 'Live visitor dots on the globe', rows: 3, hint: 'lat, lon', when: (c) => c.page === 'home' && !!c.showLive },
      ...storeFields,
      ...salesFields,
      { type: 'section', label: 'Funnel & breakdown' },
      { type: 'number', key: 'returningRate', label: 'Returning customer rate', suffix: '%', when: (c) => c.page !== 'home' },
      { type: 'number', key: 'addToCartRate', label: 'Added to cart', suffix: '% of sessions', when: (c) => c.page !== 'home' },
      { type: 'number', key: 'checkoutRate', label: 'Reached checkout', suffix: '% of sessions', when: (c) => c.page !== 'home' },
      { type: 'number', key: 'discountRate', label: 'Discounts', suffix: '% of gross', when: (c) => c.page !== 'home' },
      { type: 'number', key: 'returnRate', label: 'Returns', suffix: '% of gross', when: (c) => c.page !== 'home' },
      { type: 'number', key: 'shippingRate', label: 'Shipping', suffix: '% of gross', when: (c) => c.page !== 'home' },
      { type: 'number', key: 'taxRate', label: 'Taxes', suffix: '% of gross', when: (c) => c.page !== 'home' },
      { type: 'text', key: 'refreshed', label: 'Refreshed ... text', when: (c) => c.page !== 'home' },
      { type: 'toggle', key: 'showLive', label: 'Show live visitors', when: (c) => c.page === 'home' },
      { type: 'number', key: 'liveVisitors', label: 'Live visitors', when: (c) => c.page === 'home' && !!c.showLive },
      { type: 'number', key: 'ordersBadge', label: 'Orders badge (sidebar)' },
      { type: 'section', label: 'Lists' },
      productRows,
      { type: 'rows', key: 'channels', label: 'Sales channels', rows: 4, hint: 'channel, share. Shares are normalised.', when: (c) => c.page !== 'home' },
      { type: 'rows', key: 'devices', label: 'Device split', rows: 3, hint: 'device, share', when: (c) => c.page !== 'home' },
      { type: 'rows', key: 'locations', label: 'Sessions by location', rows: 4, hint: 'place, sessions', when: (c) => c.page !== 'home' },
      { type: 'rows', key: 'socialRefs', label: 'Sales by social referrer', rows: 4, hint: 'network, sales', when: (c) => c.page !== 'home' },
      { type: 'section', label: 'Window' },
      { type: 'rows', key: 'apps', label: 'Sidebar apps', rows: 3, hint: 'one app name per line' },
      { type: 'toggle', key: 'sidekick', label: 'Show Sidekick bar', when: (c) => c.page !== 'home' },
      { type: 'number', key: 'viewW', label: 'Width', suffix: 'px' },
      { type: 'number', key: 'viewH', label: 'Height', suffix: 'px' },
      ...timeFields(),
    ],
  },
  {
    id: 'shopify-mobile',
    name: 'Shopify Mobile',
    group: 'Shopify',
    description: 'App home & order notifications',
    Component: ShopifyMobile,
    defaults: {
      view: 'home', storeName: 'Northwind Goods', storeInitials: 'NG', avatarColor: '#9be3bf',
      ...shopifyDataDefaults,
      range: 'today', totalSales: 12482.2, salesChange: 34, sessions: 3120, sessionsChange: 18, orders: 187, ordersChange: 26,
      showLive: true, liveVisitors: 41, ordersBadge: 9,
      frame: false, time: '9:41', battery: 82,
      wallpaper: 'sky-dark', wallpaperImage: '', appearance: 'dark', iconStyle: 'logo', clockStyle: 'glass', carrier: 'VZW Wi-Fi', silent: true, island: true, showLock: false, scrollY: 0, newestAgo: 0,
      weather: true, weatherTemp: '56°', weatherCond: 'Cloudy', weatherHL: 'H:72° L:53°',
      notifCount: 9, notifAov: 64.5, notifSpread: 0.45, startOrder: 4821, minutesApart: 3, stackMore: 0,
      notifTitle: 'Order #{order}', notifBody: '{amount}, {items} from {channel} • {store}', notifChannels: 'Online Store, Online Store, TikTok, Facebook & Instagram', lockDate: '',
    },
    fields: [
      { type: 'select', key: 'view', label: 'Screen', options: [{ value: 'home', label: 'App home' }, { value: 'notifications', label: 'Lock screen order notifications' }] },
      ...mobilePhone,
      ...storeFields,
      ...salesFields.map((f) => ({ ...f, when: (c: any) => c.view === 'home' })),
      { type: 'toggle', key: 'showLive', label: 'Show live visitors card', when: (c) => c.view === 'home' },
      { type: 'number', key: 'liveVisitors', label: 'Live visitors', when: (c) => c.view === 'home' && c.showLive },
      { type: 'number', key: 'ordersBadge', label: 'Orders badge', when: (c) => c.view === 'home' },
      { ...productRows, when: (c) => c.view === 'home' },
      { type: 'section', label: 'Lock screen', when: (c) => c.view === 'notifications' },
      { type: 'select', key: 'wallpaper', label: 'Wallpaper', when: (c) => c.view === 'notifications', options: WALLPAPER_OPTIONS },
      { type: 'image', key: 'wallpaperImage', label: 'Custom wallpaper', hint: 'Use a screenshot of your real lock screen wallpaper. Stored in this browser only.', when: (c) => c.view === 'notifications' && c.wallpaper === 'custom' },
      { type: 'select', key: 'appearance', label: 'Notification glass', when: (c) => c.view === 'notifications', options: [{ value: 'dark', label: 'Dark (white text)' }, { value: 'light', label: 'Light (black text)' }] },
      { type: 'select', key: 'clockStyle', label: 'Clock', when: (c) => c.view === 'notifications', options: [{ value: 'glass', label: 'Liquid Glass' }, { value: 'solid', label: 'Solid white' }] },
      { type: 'select', key: 'iconStyle', label: 'App icon', when: (c) => c.view === 'notifications', options: [{ value: 'logo', label: 'Shopify logo' }, { value: 'white', label: 'Drawn bag on white' }, { value: 'green', label: 'Drawn bag on green' }] },
      { type: 'text', key: 'carrier', label: 'Carrier (top left)', when: (c) => c.view === 'notifications' },
      { type: 'toggle', key: 'silent', label: 'Silent mode bell', when: (c) => c.view === 'notifications' },
      { type: 'toggle', key: 'island', label: 'Dynamic Island (screen recordings show it)', when: (c) => c.view === 'notifications' },
      { type: 'toggle', key: 'showLock', label: 'Padlock above the date', when: (c) => c.view === 'notifications' },
      { type: 'toggle', key: 'weather', label: 'Weather widget', when: (c) => c.view === 'notifications' },
      { type: 'text', key: 'weatherTemp', label: 'Temperature', when: (c) => c.view === 'notifications' && !!c.weather },
      { type: 'text', key: 'weatherCond', label: 'Conditions', when: (c) => c.view === 'notifications' && !!c.weather },
      { type: 'text', key: 'weatherHL', label: 'High / low', when: (c) => c.view === 'notifications' && !!c.weather },
      { type: 'text', key: 'lockDate', label: 'Date (blank = from end date)', when: (c) => c.view === 'notifications' },
      { type: 'section', label: 'Notifications', when: (c) => c.view === 'notifications' },
      { type: 'toggle', key: 'stackMore', label: 'Grouped stack (iOS default) instead of a list', when: (c) => c.view === 'notifications' },
      { type: 'number', key: 'notifCount', label: 'Notifications (1-40). Scroll the phone to see them all', when: (c) => c.view === 'notifications' },
      { type: 'number', key: 'scrollY', label: 'Start scrolled by', suffix: 'pt', when: (c) => c.view === 'notifications' && !c.stackMore },
      { type: 'number', key: 'notifAov', label: 'Average order amount', step: 0.01, when: (c) => c.view === 'notifications' },
      { type: 'range', key: 'notifSpread', label: 'Amount variation', min: 0, max: 0.9, step: 0.05, when: (c) => c.view === 'notifications' },
      { type: 'number', key: 'startOrder', label: 'Newest order number', when: (c) => c.view === 'notifications' },
      { type: 'number', key: 'newestAgo', label: 'Newest arrived', suffix: 'min ago', when: (c) => c.view === 'notifications' },
      { type: 'number', key: 'minutesApart', label: 'Minutes between orders', when: (c) => c.view === 'notifications' },
      { type: 'text', key: 'notifTitle', label: 'Title template', when: (c) => c.view === 'notifications' },
      { type: 'text', key: 'notifBody', label: 'Body template', when: (c) => c.view === 'notifications' },
      { type: 'text', key: 'notifChannels', label: 'Channels (comma list, picked at random)', when: (c) => c.view === 'notifications' },
      ...timeFields(RANGES).map((f) => (f.type === 'section' ? f : { ...f, when: (c: any) => c.view === 'home' || f.type === 'seed' || ('key' in f && f.key === 'endDate') })),
    ],
  },
  {
    id: 'shopify-live',
    name: 'Shopify Live View',
    group: 'Shopify',
    description: '3D globe with live traffic',
    Component: ShopifyLive,
    live: true,
    defaults: liveDefaults,
    fields: [
      { type: 'select', key: 'device', label: 'Device', options: [{ value: 'desktop', label: 'Desktop' }, { value: 'mobile', label: 'Mobile' }] },
      { type: 'section', label: 'Globe' },
      { type: 'number', key: 'focusLat', label: 'Center latitude', step: 1 },
      { type: 'number', key: 'focusLon', label: 'Center longitude', step: 1 },
      { type: 'range', key: 'zoom', label: 'Zoom', min: 0.8, max: 1.8, step: 0.05 },
      { type: 'toggle', key: 'autoRotate', label: 'Slowly rotate' },
      { type: 'toggle', key: 'showPin', label: 'Store pin (orders arc out from it)' },
      { type: 'number', key: 'shopLat', label: 'Store latitude', step: 0.01, when: (c) => !!c.showPin },
      { type: 'number', key: 'shopLon', label: 'Store longitude', step: 0.01, when: (c) => !!c.showPin },
      ...simFields,
      { type: 'section', label: "Today's totals so far" },
      { type: 'number', key: 'totalSales', label: 'Total sales', step: 0.01 },
      { type: 'number', key: 'sessions', label: 'Sessions' },
      { type: 'number', key: 'orders', label: 'Orders' },
      { type: 'text', key: 'hour', label: 'Current hour 0-23 (blank = now)' },
      ...storeFields.map((f) => ({ ...f, when: (c: any) => c.device !== 'mobile' || ('key' in f && f.key === 'currency') })),
      { type: 'number', key: 'ordersBadge', label: 'Orders badge', when: (c) => c.device !== 'mobile' },
      { type: 'rows', key: 'products', label: 'Total sales by product', rows: 4, hint: 'name, sales today', when: (c) => c.device !== 'mobile' },
      { type: 'rows', key: 'apps', label: 'Sidebar apps', rows: 3, hint: 'one app name per line', when: (c) => c.device !== 'mobile' },
      { type: 'toggle', key: 'sidekick', label: 'Show Sidekick bar', when: (c) => c.device !== 'mobile' },
      { type: 'section', label: 'Window', when: (c) => c.device !== 'mobile' },
      { type: 'number', key: 'viewW', label: 'Width', suffix: 'px', when: (c) => c.device !== 'mobile' },
      { type: 'number', key: 'viewH', label: 'Height', suffix: 'px', when: (c) => c.device !== 'mobile' },
      ...mobilePhone.map((f) => ({ ...f, when: (c: any) => c.device === 'mobile' })),
      { type: 'toggle', key: 'silent', label: 'Silent mode bell', when: (c) => c.device === 'mobile' },
    ],
  },
  {
    id: 'meta-ads',
    name: 'Meta Ads Manager',
    group: 'Ads',
    description: 'Campaign table with ROAS',
    Component: MetaAds,
    defaults: metaDefaults,
    fields: [
      { type: 'section', label: 'Account' },
      { type: 'text', key: 'accountName', label: 'Ad account name' },
      { type: 'text', key: 'accountId', label: 'Ad account ID' },
      { type: 'color', key: 'avatarColor', label: 'Avatar color' },
      { type: 'select', key: 'level', label: 'Level', options: ['Campaigns', 'Ad sets', 'Ads'].map((v) => ({ value: v, label: v })) },
      currencyField,
      { type: 'section', label: 'Rows' },
      { type: 'rows', key: 'campaigns', label: 'Campaigns', rows: 7, hint: 'name, status, daily budget, amount spent, ROAS. Status: active, learning, limited, review, off, completed. Budget 0 = "Using ad set budget".' },
      { type: 'text', key: 'selected', label: 'Highlighted rows (e.g. 1,3)' },
      { type: 'section', label: 'Derived metrics' },
      { type: 'number', key: 'aov', label: 'Average order value (sets results)', step: 0.01 },
      { type: 'number', key: 'cpm', label: 'CPM (sets impressions)', step: 0.1 },
      { type: 'number', key: 'frequency', label: 'Frequency (sets reach)', step: 0.1 },
      { type: 'text', key: 'attribution', label: 'Attribution setting' },
      { type: 'section', label: 'Dates' },
      { type: 'select', key: 'range', label: 'Date range', options: RANGES },
      { type: 'date', key: 'endDate', label: 'End date (blank = today)' },
      { type: 'seed', key: 'seed', label: 'Random seed' },
    ],
  },
  {
    id: 'tiktok-ads',
    name: 'TikTok Ads Manager',
    group: 'Ads',
    description: 'Overview chart + campaigns',
    Component: TikTokAds,
    defaults: tiktokDefaults,
    fields: [
      { type: 'section', label: 'Account' },
      { type: 'text', key: 'accountName', label: 'Account name' },
      { type: 'text', key: 'accountId', label: 'Account ID' },
      { type: 'color', key: 'avatarColor', label: 'Avatar color' },
      { type: 'select', key: 'level', label: 'Level', options: ['Campaign', 'Ad group', 'Ad'].map((v) => ({ value: v, label: v })) },
      { type: 'text', key: 'timezone', label: 'Timezone label' },
      currencyField,
      { type: 'section', label: 'Rows' },
      { type: 'rows', key: 'campaigns', label: 'Campaigns', rows: 6, hint: 'name, status, daily budget, cost. Status: active, learning, limited, review, inactive.' },
      { type: 'section', label: 'Derived metrics' },
      { type: 'number', key: 'cpm', label: 'CPM', step: 0.1 },
      { type: 'number', key: 'ctr', label: 'CTR', suffix: '%', step: 0.05 },
      { type: 'number', key: 'cvr', label: 'Conversion rate', suffix: '%', step: 0.1 },
      { type: 'number', key: 'aov', label: 'Average order value (sets ROAS)', step: 0.01 },
      { type: 'section', label: 'Chart' },
      ...(['metricA', 'metricB'] as const).map((k, i) => ({
        type: 'select' as const, key: k, label: i ? 'Second line (pink)' : 'First line (teal)',
        options: [
          { value: 'cost', label: 'Cost' }, { value: 'impressions', label: 'Impressions' }, { value: 'clicks', label: 'Clicks' }, { value: 'ctr', label: 'CTR' },
          { value: 'conversions', label: 'Conversions' }, { value: 'cpa', label: 'Cost per conversion' }, { value: 'roas', label: 'ROAS' },
        ],
      })),
      ...timeFields(),
    ],
  },
  {
    id: 'revenue-dashboard',
    name: 'Revenue Dashboard',
    group: 'Dashboards',
    description: 'SaaS payments overview',
    Component: RevenueDashboard,
    defaults: dashboardDefaults,
    fields: [
      { type: 'section', label: 'Brand' },
      { type: 'text', key: 'company', label: 'Company' },
      { type: 'text', key: 'userInitials', label: 'Your initials' },
      { type: 'text', key: 'title', label: 'Page title' },
      { type: 'color', key: 'accent', label: 'Accent color' },
      { type: 'toggle', key: 'dark', label: 'Dark mode' },
      currencyField,
      { type: 'section', label: 'Numbers' },
      { type: 'number', key: 'grossVolume', label: 'Gross volume', step: 0.01 },
      { type: 'number', key: 'grossChange', label: 'Volume vs previous', suffix: '%' },
      { type: 'number', key: 'feePct', label: 'Fees (net = gross minus fees)', suffix: '%', step: 0.1 },
      { type: 'number', key: 'mrr', label: 'MRR', step: 0.01 },
      { type: 'number', key: 'mrrChange', label: 'MRR change', suffix: '%' },
      { type: 'number', key: 'newCustomers', label: 'New customers' },
      { type: 'number', key: 'customersChange', label: 'Customers change', suffix: '%' },
      { type: 'number', key: 'churn', label: 'Churn rate', suffix: '%', step: 0.01 },
      { type: 'number', key: 'churnChange', label: 'Churn change', suffix: '%', step: 0.1 },
      { type: 'number', key: 'payout', label: 'Upcoming payout', step: 0.01 },
      { type: 'text', key: 'payoutDate', label: 'Payout date' },
      { type: 'section', label: 'Lists' },
      { type: 'rows', key: 'payments', label: 'Recent payments', rows: 7, hint: 'customer, amount, status (succeeded/pending/failed/refunded), email (optional)' },
      { type: 'rows', key: 'plans', label: 'Revenue by plan', rows: 3, hint: 'plan, share' },
      ...timeFields(),
    ],
  },
];
