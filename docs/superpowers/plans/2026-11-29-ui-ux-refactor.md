# Attack Shark X6 Hub v2.0 — UI/UX Refactor Implementation Plan

> **For agentic workers:** Executing inline per user approval ("faz ai").

**Goal:** Refactor the renderer UI/UX to an Industrial Minimalist hardware-tool aesthetic (Wooting/Pulsar/Linear) while keeping 100% of existing Electron/HID features intact.

**Architecture:** Clean top chrome with live telemetry & profile switcher, slim 206px navigation rail with vector SVG icons, horizontal DPI stage strip + single focused editor, clean matte-black interactive photo mapper with 60 FPS GPU zoom, and flat surface blocks with hairline borders (zero neon glow bloat).

**Tech Stack:** Electron 35, HTML5, CSS3 Custom Properties, Vanilla JS, node-hid.

**Spec:** `docs/superpowers/specs/2026-11-29-ui-ux-refactor-design.md`

## Tasks
- [x] `src/renderer/index.html` — Refactored structure with top telemetry chrome, SVG icons, horizontal DPI strip + focused editor, and clean photo mapper.
- [ ] **Task 1:** Rewrite `src/renderer/styles.css` with industrial charcoal/graphite tokens, hairline dividers, zero AI neon bloat, full support for 6 themes, custom accent with automatic contrast, transparency (55–100%), 3 layouts, density, and 60 FPS GPU animations.
- [ ] **Task 2:** Update `src/renderer/app.js` to wire the horizontal DPI stage strip + single focused editor + quick DPI buttons, automatic button text contrast for light/dark accents, and verify every DOM element ID in `app.js` exists in `index.html`.
- [ ] **Task 3:** Bump `package.json` to `2.0.0`, run automated DOM ID + syntax + protocol verification checks, and build portable Windows `.exe`.
