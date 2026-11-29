<div align="center">

# Larpboard

**Pixel-clean dashboard mockups from a handful of numbers.**

Store admins, a live 3D traffic globe, ads manager tables and SaaS revenue dashboards.<br>
Type the numbers you want, and everything else is derived to match. Export a PNG. Runs entirely in your browser.

[**Open the app →**](https://neomorrison.github.io/Larpboard/) &nbsp;·&nbsp; [Templates](#templates) &nbsp;·&nbsp; [How it works](#how-it-works) &nbsp;·&nbsp; [Run locally](#run-locally)

[![Live demo](https://img.shields.io/badge/demo-live-2ea44f?style=flat-square)](https://neomorrison.github.io/Larpboard/)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue?style=flat-square)](LICENSE)
![React](https://img.shields.io/badge/React-18-61dafb?style=flat-square&logo=react&logoColor=white)
![three.js](https://img.shields.io/badge/three.js-r170-000?style=flat-square&logo=threedotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6?style=flat-square&logo=typescript&logoColor=white)
[![Stars](https://img.shields.io/github/stars/neomorrison/Larpboard?style=flat-square)](https://github.com/neomorrison/Larpboard/stargazers)

<br>

<a href="https://neomorrison.github.io/Larpboard/?t=shopify-live"><img src="docs/shopify-live.png" alt="Live view template: 3D hexagon globe with simulated visitors and orders" width="100%"></a>

</div>

## Why

Mocking up a dashboard usually means one of two things: screenshotting a real account and blurring half of it, or spending an afternoon in Figma faking charts that never quite add up. Larpboard gives you the real-looking thing in seconds, with numbers that are internally consistent. Set revenue and orders, and the average order value, conversion rate, cost per result and breakdown rows all agree with each other.

Good for landing pages, pitch decks, course and tutorial material, UI demos, design reviews and content templates.

## Features

- **Six templates, eight views.** Store admin (analytics, home, live view), a mobile app with lock-screen order notifications, two ads managers and a revenue dashboard.
- **A real 3D globe.** Live view renders 12,000 H3 hexagons over Natural Earth land with three.js, with simulated visitors, carts, checkouts and orders arriving in real time.
- **Consistent, seeded data.** Pick a trend shape (hockey stick, viral spike, steady growth...), a noise level and a seed. Same seed, same chart, every time.
- **Plain-text lists.** Products, campaigns, channels and cities are one row per line: `Heavyweight Hoodie, 214, 64`. `12k` and `1.5m` work.
- **Export that just works.** PNG at 1x, 2x or 3x, or copy straight to the clipboard. The WebGL globe is included in the capture.
- **Presets.** Save setups per template, export and import them as JSON.
- **No backend, no account.** Everything runs and stays in your browser.

## Templates

| Template | What you get | Try it |
| --- | --- | --- |
| Store admin | Analytics overview (metric cards, sales over time, breakdown, channels, products, funnel, devices, locations) and the new Home (metric strip, dotted globe, prompt, task pills, cards) | [Open](https://neomorrison.github.io/Larpboard/?t=shopify-desktop) |
| Store mobile | Phone app home, and an iOS 26 lock screen with Liquid Glass order notifications you can scroll with the mouse wheel, the official iOS 26 wallpapers or your own, optional device frame | [Open](https://neomorrison.github.io/Larpboard/?t=shopify-mobile) |
| Live view | Desktop and mobile. 3D hexagon globe, visitors, order arcs, store pin, live counters | [Open](https://neomorrison.github.io/Larpboard/?t=shopify-live) |
| Meta-style ads manager | Campaigns, ad sets or ads with delivery status, budgets, results, reach, ROAS and totals | [Open](https://neomorrison.github.io/Larpboard/?t=meta-ads) |
| TikTok-style ads manager | Overview cards, dual-axis chart and campaign table | [Open](https://neomorrison.github.io/Larpboard/?t=tiktok-ads) |
| Revenue dashboard | SaaS payments overview, light or dark, any accent color | [Open](https://neomorrison.github.io/Larpboard/?t=revenue-dashboard) |

<table>
  <tr>
    <td><img src="docs/shopify-analytics.png" alt="Analytics overview"></td>
    <td><img src="docs/shopify-home.png" alt="Admin home"></td>
  </tr>
  <tr>
    <td><img src="docs/meta-ads.png" alt="Ads manager table"></td>
    <td><img src="docs/tiktok-ads.png" alt="Ads overview with chart"></td>
  </tr>
  <tr>
    <td><img src="docs/revenue-dashboard.png" alt="SaaS revenue dashboard"></td>
    <td align="center"><img src="docs/shopify-notifications.png" alt="Lock screen order notifications" width="260"></td>
  </tr>
</table>

## How it works

**One dataset per screen.** You enter headline numbers (total sales, sessions, orders, spend, ROAS). A seeded generator (`src/lib/data.ts`) turns them into daily or hourly series shaped by the trend you pick, using largest-remainder rounding so integer series sum exactly to your totals. Derived metrics are computed from those, never typed twice, so nothing on the page contradicts anything else.

**The live globe.** `scripts/gen-land-hexes.mjs` walks every [H3](https://h3geo.org/) resolution-3 cell (41,162 of them), keeps the ones whose center is on land using a spherical point-in-polygon test against Natural Earth 1:50m, shrinks each cell 20% so neighbours show a gap, and bakes the result into a compact Int16 table. At runtime `src/lib/Globe.tsx` builds one merged mesh from it, shades the hexagons with a hemisphere-light formula in a tiny shader, and adds the rim glow, visitor cells, order arcs and disks. No H3 library ships to the browser.

**The traffic simulation.** `src/lib/livesim.ts` spawns visitors at weighted cities, moves them through cart and checkout at the rates you set, converts them into orders at your orders-per-hour, and feeds the counters once a second. Pause it to freeze a frame for export.

**Export.** Templates render as normal DOM at 1:1 and are captured with [html-to-image](https://github.com/bubkoo/html-to-image). The globe renders with `preserveDrawingBuffer`, so the canvas lands in the PNG too.

## Run locally

```bash
git clone https://github.com/neomorrison/Larpboard.git
cd Larpboard
npm install
npm run dev        # http://localhost:5288
```

```bash
npm run build      # static site in dist/
npm run gen:hexes  # rebuild the land hexagon table
```

**Headless capture.** `/?solo=<template-id>&field=value` renders a single template alone at 1:1, which is handy for scripted screenshots:

```bash
msedge --headless=new --screenshot=live.png --window-size=1680,1050 \
  "http://localhost:5288/?solo=shopify-live&visitors=320&ordersPerHour=90"
```

## Project structure

```
src/
  App.tsx                 template picker, editor, stage, export, presets
  editor/Editor.tsx       renders each template's field schema
  lib/
    data.ts               seeded series, timelines, number formats, row parsing
    charts.tsx            SVG line chart and donut
    Globe.tsx             three.js hexagon globe
    DotGlobe.tsx          dotted globe for the admin home
    livesim.ts            visitor / order simulation
    landHexes.ts          generated land hexagon table
  templates/
    index.ts              registry: every template, its defaults and fields
    shopify/ ads/ dashboard/
scripts/gen-land-hexes.mjs
```

Adding a template is one component plus one entry in `src/templates/index.ts` with its defaults and field list.

## Contributing

Ideas and pull requests are welcome. Good first additions: new templates (Stripe-style payouts, Amazon Seller Central, Google Ads, Gumroad), more trend shapes, dark variants and localized currencies. Open an issue to talk it through first if it's a big one.

If Larpboard saved you an afternoon, a ⭐ helps other people find it.

## Disclaimer

Larpboard is an independent project. It is not affiliated with, endorsed by or sponsored by Shopify, Meta, TikTok or any other company whose products it resembles. All trademarks belong to their owners. The data it shows is simulated. Use it for mockups, demos and education, and don't present generated screens as real business results.

## Credits

- iOS 26 wallpapers are Apple's. They are not stored in this repo: the app loads them at runtime from [iClarified](https://www.iclarified.com/97554/download-the-official-ios-26-wallpaper-for-iphone) through the [wsrv.nl](https://wsrv.nl) image proxy.
- Shopify icon by [Icons8](https://icons8.com), loaded the same way.
- The iOS screens use Apple's San Francisco font, loaded at runtime from a public [jsDelivr mirror](https://github.com/sahibjotsaggu/San-Francisco-Pro-Fonts) and only on those screens. Apple's font license covers mock-ups of Apple-platform interfaces; it is not bundled here.
- Land data from [Natural Earth](https://www.naturalearthdata.com/) via [world-atlas](https://github.com/topojson/world-atlas), hexagons from [H3](https://h3geo.org/).

## License

[MIT](LICENSE)
