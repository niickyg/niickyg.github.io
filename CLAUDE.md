# CLAUDE.md

## Overview
Personal site for Nicholas Guerriero — Park City, Utah. Showcases his businesses (Mountain West Surface, Ski Butlers), side projects (automated trading, call automation, homelab), writing, and contact info. Hosted on GitHub Pages with custom domain (`nickguerriero.com`).

## Design
"Alpine editorial" — dark alpine palette (#0b0e13 bg, #e0a458 alpenglow accent), Fraunces (display serif) + Inter (body) + JetBrains Mono (labels/data), topographic contour and ridgeline SVG motifs, coordinates/elevation as recurring details. Voice: confident but modest; no buzzwords, no fake stats.

## Stack
- Static HTML/CSS/JS — no build step, no framework, no trackers
- Google Fonts (Fraunces, Inter, JetBrains Mono)
- `styles.css` — shared design system for all pages
- `site.js` — shared behavior (nav scroll state, mobile menu, IntersectionObserver reveals, hero parallax, footer year)

## Preview / Deploy
- **Preview:** `python3 -m http.server` in project root (trading.html needs a server for its JSON fetch)
- **Deploy:** Push to `main` — GitHub Pages auto-deploys to `nickguerriero.com`
- `.nojekyll` present to bypass Jekyll processing

## Pages (all share nav + footer)
- `index.html` — Home: hero, Two Seasons (work), Built After Hours (projects), Notes, contact CTA
- `about.html` — First-person story, principles pull-quote, "at a glance" list
- `projects.html` — Numbered project rows with GitHub/site links
- `homelab.html` — Spec-sheet layout of the lab
- `blog.html` — "Notes": three full articles inline (anchors: #automation, #entrepreneurship, #trading)
- `trading.html` — Live trading stats; renders `trading-data.json` client-side (keep the JSON schema stable)
- `contact.html` — Contact channels; no form (nothing to submit to)

## Key files
- `trading-data.json` — Updated by external automation ("Update trading stats" commits); do not rename fields
- `favicon.svg` — Alpine mark (peaks + amber sun)
- `CNAME` — Custom domain

## Legacy / unused files
`style_updated.css`, `script.js`, `logo.svg`, `hero-3d.js`, `3d-scene.js`, `neural-network.js`, `liquid-*`, `morphing-*`, `*-demo.html`, `*.backup`, `*.constellation_backup`, `IMG_1264.JPG`, `webwallpaper.png`, and the various `*_README.md`/implementation docs are artifacts of earlier designs — not referenced by any current page. Safe to delete.
