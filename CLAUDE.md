# CLAUDE.md

## Overview
Personal site for Nicholas Guerriero — Park City, Utah. A 'subtle resume': his company Mountain West Surface (one-man concrete sealing, Summit & Wasatch counties), winter work at Ski Butlers, summer forecaddying, and the systems he's built (custom CRM, trading bots, call automation, homelab), plus writing and contact info. Hosted on GitHub Pages with custom domain (`nickguerriero.com`).

## Design
"Alpine editorial" — dark alpine palette (#0b0e13 bg, #e0a458 alpenglow accent), Fraunces (display serif) + Inter (body) + JetBrains Mono (labels/data), topographic contour and ridgeline motifs, coordinates/elevation as recurring details. Voice: modest on the surface, deep underneath; no buzzwords, no fake stats — the real numbers render even when they're bad. Honesty rules: Nick is an employee (not team lead) at Ski Butlers; the golf club is never named; no age published; the tech framing is always 'built with AI tools, not a software engineer' — never overstate.

V2 interactive layer (all hand-rolled in `site.js`, no libraries):
- **Seasons** — `data-season` on `<html>`: summer (amber) / winter (glacial blue, `#8ec4e6`). Toggle injected into the nav on every page; defaults by month (Nov–Apr winter); persisted in localStorage (`ng-season`). `[data-season-text]` elements swap copy per season.
- **Living topography** — hero contours are marching-squares isolines over animated value noise on a `<canvas>` (`.topo-live`); they drift and bend around the cursor. Static SVG remains as the reduced-motion/no-JS fallback.
- **Elevation HUD** — fixed bottom-left readout climbs 7,000→9,000 ft with scroll ("top of the page" at the summit). Desktop only, reduced-motion off.
- **Field data** — homepage strip fetches `trading-data.json` and renders account/P&L/trades/win-rate as-is (hidden if fetch fails).
- **Timeline** — about page "The long way here" (2020 hello-world → present), draw-in animation.
- **Print résumé** — printing about.html emits a clean one-page light résumé (`.resume-print` + `@media print`).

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
