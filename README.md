# Larpboard

Screenshot studio for simulated commerce and ads dashboards. Type in a few numbers, get a pixel-clean PNG.

![Shopify Live View](docs/shopify-live.png)

| | |
| --- | --- |
| ![Analytics](docs/shopify-analytics.png) | ![Home](docs/shopify-home.png) |
| ![Meta Ads](docs/meta-ads.png) | ![TikTok Ads](docs/tiktok-ads.png) |
| ![Revenue dashboard](docs/revenue-dashboard.png) | |

<img src="docs/shopify-notifications.png" width="260" alt="Order notifications">

## Templates

| Template | Views |
| --- | --- |
| Shopify Admin | Current admin design (black sidebar, floating panel): Analytics overview with every card, and the new Home (metric strip, dotted globe, Sidekick prompt, task pills, cards) |
| Shopify Mobile | App home (iPhone), lock screen order notifications, optional device frame |
| Shopify Live View | Desktop (current admin layout) and mobile. The globe is rebuilt from the real Live View: H3 hexagon land, Shopify's colors, lighting, rim glow and camera, visitor hexes, order arcs and disks, store pin |
| Meta Ads Manager | Campaigns / Ad sets / Ads table with delivery status, budgets, results, ROAS and totals |
| TikTok Ads Manager | Overview metric cards, dual-axis chart, campaign table |
| Revenue Dashboard | SaaS payments overview, light or dark, any accent color |

## How the data works

- You set the headline numbers (total sales, sessions, orders, spend, ROAS...). Everything else is derived so it stays consistent: conversion rate, AOV, cost per result, reach, CTR, tax and shipping breakdown.
- Charts come from a seeded generator. Pick a trend shape (steady growth, hockey stick, viral spike, flat, cooling off, weekly waves), a noise level and a seed. Same seed, same chart. The dice button reshuffles.
- Lists (products, campaigns, channels, payments, visitor cities) are plain text: one row per line, cells split by commas or `|`. `12k` and `1.5m` work as numbers.
- Live View runs a real simulation: visitors arrive at weighted cities, add to cart, check out and buy at the rates you set. Visitors light up the hexagon they are in, orders arc out from the store pin and land as purple disks, and everything rolls into the totals. Pause it to freeze a frame.
- The land hexagons are baked by `npm run gen:hexes` (H3 resolution 3 cells over Natural Earth 1:50m land, shrunk 20%) into `src/lib/landHexes.ts`.

## Export

- **Download PNG** at 1x, 2x or 3x. **Copy** puts the image on the clipboard.
- Presets save per template in your browser. Export/import JSON to move a setup between machines.
- Headless capture: `/?solo=<template-id>&field=value` renders one template alone at 1:1, e.g. `/?solo=shopify-live&device=mobile&zoom=1.2`.

## Run

```bash
npm install
npm run dev     # http://localhost:5288
npm run build
```

Stack: Vite, React 18, TypeScript, three.js, html-to-image (h3-js and d3-geo for the hexagon bake).
