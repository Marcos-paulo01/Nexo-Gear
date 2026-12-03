# Attack Shark X6 Hub v5.0 (Palco de Hardware Full-Bleed) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the Attack Shark X6 Hub renderer into a full-bleed studio hardware utility (3-zone shell: 56px icon rail, persistent hardware stage, 368px hairline-divided inspector with dirty-state commit/discard footer) while preserving 100% of existing Mouse X6 and 8BitDo Ultimate HID features.

**Architecture:** Replace the v4 card-based SaaS dashboard in `src/renderer/index.html` and `src/renderer/styles.css` with a 3-zone studio layout where the active peripheral photo remains permanently staged across configuration tabs and reacts to lighting, DPI, button zoom, and rumble. Wire context isolation, range-track fill (`--pct`), and per-device dirty-state snapshots into `src/renderer/app.js` and `src/renderer/pad.js`, with a small default-accent migration in `src/main/settingsStore.js`.

**Tech Stack:** Electron 35, vanilla HTML/CSS/JS (CommonJS in main, browser globals in renderer), Canvas 2D (diagnostics & circularity), electron-builder (`win portable`).

**Spec:** `attack-shark-x6-hub/docs/superpowers/specs/2026-11-29-fullbleed-studio-ui-design.md`

## Global Constraints

- Hardware protocol files (`src/main/hidManager.js`, `protocol.js`, `eightBitDoManager.js`, `eightBitDoProtocol.js`) MUST NOT be modified.
- Default accent color MUST be `#f4f4f5` (Pure White) with `#09090b` foreground; `#06b6d4` remains only as an optional swatch.
- Zero `.surface-block` bordered cards, zero `PERIPHERALS HUB` eyebrow, zero `Configurar →` Home buttons, zero filler explanatory paragraphs in tab headers, zero unstyled Chromium range sliders.
- Complete context isolation: Mouse X6 profiles (`1–5`) and battery never appear when 8BitDo is active; 8BitDo profiles (`P1–P3`) and mode banner never appear when Mouse X6 is active.
- All 6 themes (`obsidian`, `midnight`, `cyber`, `crimson`, `emerald`, `light`), custom accent, opacity (`55–100%`), density (`comfortable`/`compact`), animations toggle, and 3 layouts (`sidebar-left`, `sidebar-right`, `topbar`) MUST continue working.
- Canvas loops (`diagnostics.js`, `pad.js` circularity/live tester) MUST run only when their respective tab is active.

## Review Focus

1. **Legacy `#06b6d4` migration vs. intentional cyan selection:** Upgrading from v4 must migrate `accent: "#06b6d4"` once (`uiVersion: 5`) to `#f4f4f5`, while still allowing a v5 user who explicitly picks `#06b6d4` to keep it across restarts (covered in Task 1).
2. **8BitDo `P1/P2/P3` slot switching with unsaved edits:** Switching slots on 8BitDo must preserve unsaved edits across all 3 slots and keep the dirty-state footer active until `Gravar no Controle` or `Descartar` (covered in Task 4).
3. **Programmatic range-slider `--pct` sync:** When hardware values load via IPC or `Descartar` restores a snapshot, custom slider tracks must update `--pct` immediately so the visual fill never desyncs from the thumb (covered in Task 4).
4. **Missing DOM IDs after HTML restructure:** Every `document.getElementById(...)` in `app.js`, `pad.js`, and `diagnostics.js` must resolve to an existing element in `index.html` to avoid silent runtime crashes (covered in Task 2 & Task 5).
5. **Layout variants (`sidebar-right` and `topbar`) + `mode-home` / `mode-wide-stage`:** Switching layouts or opening Diagnostics/Settings must never hide the inspector footer when needed or leave stale stage elements overlapping wide panels (covered in Task 3 & Task 4).

---

### Task 1: Default Accent `#f4f4f5` + One-Time v5 Migration

**Files:**
- Modify: `attack-shark-x6-hub/src/main/settingsStore.js:5-40`
- Modify: `attack-shark-x6-hub/package.json:3`

**Interfaces:**
- Produces: `DEFAULT_SETTINGS.appearance.accent === '#f4f4f5'`, `DEFAULT_SETTINGS.uiVersion === 5`, `loadSettings()` migrating legacy `uiVersion < 5 && accent === '#06b6d4'` to `#f4f4f5` and persisting `uiVersion: 5`.

- [ ] **Step 1: Update `DEFAULT_SETTINGS` and `loadSettings()` in `src/main/settingsStore.js`**

Set `uiVersion: 5` and `appearance.accent: '#f4f4f5'` in `DEFAULT_SETTINGS`. In `loadSettings()`, when a persisted `settings.json` has `(!parsed.uiVersion || parsed.uiVersion < 5)`, if `parsed.appearance?.accent?.toLowerCase() === '#06b6d4'`, migrate it to `'#f4f4f5'`, stamp `uiVersion: 5`, and write back the migrated file so future loads preserve any later cyan choice.

- [ ] **Step 2: Bump `version` in `package.json` from `"4.0.3"` to `"5.0.0"`**

- [ ] **Step 3: Verify migration behavior with a Node one-liner**

Run a Node script mocking `electron.app.getPath` to a temp directory that asserts:
1. Fresh install returns `appearance.accent === '#f4f4f5'` and `uiVersion === 5`.
2. Legacy v4 file `{ appearance: { accent: '#06b6d4' } }` migrates to `'#f4f4f5'` and stamps `uiVersion: 5`.
3. Already-v5 file `{ uiVersion: 5, appearance: { accent: '#06b6d4' } }` keeps `'#06b6d4'`.

Expected: `OK: settingsStore v5 migration passed` and exit code `0`.

---

### Task 2: Full-Bleed Studio HTML Architecture (`src/renderer/index.html`)

**Files:**
- Modify: `attack-shark-x6-hub/src/renderer/index.html`

**Interfaces:**
- Produces: 3-zone DOM structure (`header.titlebar`, `aside.rail`, `section#hardware-stage`, `aside#inspector-pane`, `section#tab-home`, `section#tab-diagnostics`, `section#tab-settings`) preserving all hardware/feature DOM IDs plus new studio IDs:
  - Breadcrumb: `#crumb-home`, `#crumb-sep`, `#crumb-device`
  - Rail: `#nav-rail`, `#btn-rail-home`, `#nav-mouse-group`, `#nav-pad-group`, `#btn-rail-settings`
  - Persistent stages: `#stage-mouse`, `#stage-led-glow`, `#stage-dpi-pill`, `#stage-mouse-toolbar`, `#stage-pad`, `#stage-pad-toolbar`, `#pad-axes-stage`
  - Inspector & dirty footer: `#inspector-pane`, `#inspector-footer`, `#dirty-indicator`, `#dirty-text`, `#btn-discard-changes`, `#btn-commit-changes`

- [ ] **Step 1: Rewrite `src/renderer/index.html` with the 3-zone Full-Bleed Studio shell**

Exact structure:
1. `header.titlebar` (38px): logo + `#crumb-home` (`Hub`) + `#crumb-sep` (`/`) + `#crumb-device` on the left; `#btn-minimize`, `#btn-tray`, `#btn-close` on the right.
2. `section#tab-home.home-studio`: 50/50 split stage (`#hero-card-mouse` and `#hero-card-pad`, no cards, no `PERIPHERALS HUB`, no `Configurar →` buttons), with `#home-mouse-dot`, `#home-mouse-status`, `#home-batt-pct`, `assets/mouse-iso.png`, `#home-mouse-specs`, `#home-pad-dot`, `#home-pad-status`, `assets/pad-front.png`, `#home-pad-specs`, and a subtle `#btn-home-settings` icon button.
3. `div.workspace-shell`:
   - `aside.rail#nav-rail`: Home icon (`#btn-rail-home`), `#nav-mouse-group` (5 icon buttons with `data-tab` + `title`), `#nav-pad-group` (4 icon buttons with `data-tab` + `title`), and Settings icon (`data-tab="settings"`).
   - `main.stage-area`:
     - `#stage-mouse`: top overlay (`#status-pill`, `#status-text`, `#conn-type`, `#profile-pills`, `#btn-sync`), center viewport (`#stage-led-glow`, `#stage-mouse-toolbar` with `#stage-views` and `#btn-zoom-reset`, `#mouse-viewport` / `#mouse-camera` / `#mouse-photo` / `#hotspots-layer`, `#stage-dpi-pill`, `#stage-hint`), bottom telemetry strip (`#battery-val`, `#battery-fill`, `#battery-sub`, `#stage-mouse-specs`).
     - `#stage-pad`: top overlay (`#pad-mode-banner`, `#pad-profile-pills`, `#btn-pad-reset-slot`), center viewport (`#stage-pad-toolbar` with `#pad-stage-views` and `#btn-pad-zoom-reset`, `#pad-viewport` / `#pad-camera` / `#pad-photo` / `#pad-hotspots`, `#pad-stage-hint`), bottom telemetry strip (`#pad-profile-name` inline input + specs).
     - `#pad-axes-stage` (shown in center when `pad-axes` tab is active): live button tester (`#pad-live-buttons`, `#pad-live-name`), LS & RS circularity + response curves (`#circ-canvas-left/right`, `#curve-canvas-left/right`, `#stick-dot-left/right`, `#stick-dz-left/right`, `#circ-err-left/right`, `#stick-live-left/right`, `#btn-reset-circ`), and live LT/RT bars (`#live-lt-fill`, `#live-rt-fill`).
     - `#tab-diagnostics`: wide split stage (Polling Rate canvas + stats on top; Double-Click switch tester on bottom, separated by hairline divider).
     - `#tab-settings`: clean full-stage software settings with inline sub-tabs (`#settings-subtabs`: Presets, Automação, Aparência) and hairline-divided rows.
   - `aside.inspector-pane#inspector-pane`:
     - Scrollable inspector body holding the active tab's flat hairline-divided controls: `#tab-dpi`, `#tab-buttons`, `#tab-performance`, `#tab-lighting`, `#tab-pad-buttons`, `#tab-pad-axes`, `#tab-pad-macros`, `#tab-pad-rumble`.
     - Fixed `#inspector-footer` at bottom with `#dirty-indicator`, `#dirty-text`, `#btn-discard-changes`, `#btn-commit-changes`.
4. `#key-modal` and `#toast` preserved cleanly.

- [ ] **Step 2: Run HTML sanity check**

Verify `index.html` parses cleanly with no duplicate IDs using a short Node script.
Expected: `OK: 0 duplicate IDs`.

---

### Task 3: Full-Bleed Studio Design System & Tactile Controls (`src/renderer/styles.css`)

**Files:**
- Modify: `attack-shark-x6-hub/src/renderer/styles.css`

**Interfaces:**
- Consumes: DOM structure and body mode classes (`body.mode-home`, `body.mode-device`, `body.mode-wide-stage`, `body.mode-settings`, `body[data-theme]`, `body[data-layout]`, `body[data-density]`, `body[data-animations]`).
- Produces: Complete v5.0 Studio Obsidiana stylesheet with zero `.surface-block` card wrappers, custom `-webkit-appearance: none` sliders driven by `--pct`, DPI tick ruler, studio spotlight, LED glow layer, rumble shake keyframes, and hairline-divided inspector.

- [ ] **Step 1: Rewrite `src/renderer/styles.css` for v5.0**

Key design rules to enforce:
- `:root` default palette: `--bg-rgb: 9, 9, 11`, `--inspector-rgb: 16, 16, 19`, `--rail-rgb: 13, 13, 16`, `--control-rgb: 24, 24, 28`, `--border: rgba(255,255,255,0.06)`, `--border-strong: rgba(255,255,255,0.13)`, `--accent: #f4f4f5`, `--accent-rgb: 244, 244, 245`, `--accent-fg: #09090b`.
- All 6 themes (`obsidian`, `midnight`, `cyber`, `crimson`, `emerald`, `light`), opacity (`--win-opacity`), compact density, `animations="off"`, and `sidebar-left` / `sidebar-right` / `topbar` layouts.
- Custom `input[type="range"]`: `-webkit-appearance: none`, 3px track with `linear-gradient(to right, var(--accent) 0%, var(--accent) var(--pct, 50%), rgba(255,255,255,0.12) var(--pct, 50%), rgba(255,255,255,0.12) 100%)`, 12px solid thumb with crisp ring and hover/active scale.
- Custom `<select>` with inline SVG chevron, dry `32×18px` toggle switches, hairline `.insp-section` blocks, `.dpi-ruler` tick bar, `.stage-led-glow` transitions, and `@keyframes rumbleShake` for motor testing.
- Mode visibility rules:
  - `body.mode-home`: shows `#tab-home`, hides `.workspace-shell`.
  - `body.mode-device`: shows `.workspace-shell` with 3 zones (rail + persistent hardware stage + inspector).
  - `body.mode-wide-stage`: hides `#inspector-pane` (for Diagnostics) or swaps hardware photo for `#pad-axes-stage` while keeping `#inspector-pane` (for `pad-axes`).
  - `body.mode-settings`: hides hardware stages and `#inspector-pane`, shows `#tab-settings` cleanly beside the rail.

- [ ] **Step 2: Verify CSS brace balance and zero leftover `.surface-block` card rules**

Run a Node check confirming balanced braces `{}` and zero `.surface-block` definitions.
Expected: `OK: CSS balanced and card-free`.

---

### Task 4: Context Isolation, Live Stage Sync, Slider Fill & Dirty-State Engine

**Files:**
- Modify: `attack-shark-x6-hub/src/renderer/app.js`
- Modify: `attack-shark-x6-hub/src/renderer/pad.js`
- Modify: `attack-shark-x6-hub/src/renderer/diagnostics.js:49`

**Interfaces:**
- Produces (on `window`):
  - `window.syncRangeFill(el)` & `window.syncAllRangeFills()` — updates `--pct` CSS variable on `<input type="range">` elements.
  - `window.updateDirtyFooter(device, isDirty, busy)` — renders `#inspector-footer` state (`Sincronizado` vs. `Alterações não salvas` + `Descartar` / `Gravar`).
  - `window.setActiveDevice(device)` — switches between `'home'`, `'mouse'`, `'gamepad'`, updating breadcrumb, body mode classes, rail groups, and active stage.
  - `window.mouseDirtyApi`: `{ markDirty(section), clearDirty(), discard(), commit() }`
  - `window.padDirtyApi`: `{ markDirty(), clearDirty(), discard(), commit() }`

- [ ] **Step 1: Update `src/renderer/app.js` for 3-zone navigation, live stage feedback, slider `--pct`, and Mouse X6 dirty-state engine**

Implement:
- `syncRangeFill(el)` / `syncAllRangeFills()` bound globally to `input` events on `input[type="range"]` and called after every `renderDpi()`, `renderPolling()`, `renderLighting()`, and `applyAppearance()`.
- `setActiveDevice(device)` and `activateTab(tabName)`:
  - Updates `#crumb-device`, `body.mode-*`, `#stage-mouse` / `#stage-pad` / `#pad-axes-stage`, `#stage-mouse-toolbar` (visible only on `buttons`), `#stage-dpi-pill` (visible on `dpi`), `#hotspots-layer` (visible only on `buttons`), and resets zoom automatically when leaving `buttons`.
- `updateStageLedGlow()` & `updateStageTelemetry()`:
  - Syncs `#stage-led-glow` color/opacity/animation with `state.lighting` and active DPI stage color.
  - Syncs `#stage-dpi-pill` and `#stage-mouse-specs` whenever DPI, polling, or LOD changes.
- Mouse X6 dirty state:
  - `cleanMouseSnapshot = structuredClone({ dpi, buttons, polling, lighting })` updated after `syncFromMouse()` and after `commitMouseChanges()`.
  - Every UI edit in DPI, Buttons, Performance, or Lighting calls `markMouseDirty(section)`.
  - `#btn-discard-changes` restores `state` from `cleanMouseSnapshot`, re-renders all Mouse tabs, and clears dirty state.
  - `#btn-commit-changes` writes only the modified sections (`dpi`, `buttons`, `polling`, `lighting`) in sequence, updates `cleanMouseSnapshot`, and shows toast feedback.
  - Switching profiles `1–5` or clicking `#btn-sync` reloads from hardware and clears dirty state.
- Update default accent fallback in `app.js` from `#06b6d4` to `#f4f4f5`.

- [ ] **Step 2: Update `src/renderer/pad.js` for 3-zone 8BitDo stage, rumble shake, and 1652-byte dirty-state engine**

Implement:
- Clean snapshot `cleanPadSnapshot = structuredClone(padState.config)` taken after `loadPadConfig()` and after `commitPadChanges()`.
- Every edit to buttons, profile name, sticks/triggers deadzones, special flags, macros, or rumble calls `markPadDirty()`.
- Switching `P1`/`P2`/`P3` updates `padState.config.curSlot`, re-renders UI, and **preserves** `padDirty` (marking dirty if `curSlot` changed from `cleanPadSnapshot.curSlot`) so edits across all 3 slots stay intact until `Gravar no Controle` or `Descartar`.
- `discardPadChanges()` restores `padState.config = structuredClone(cleanPadSnapshot)`, re-renders all 8BitDo tabs, syncs range fills, and clears dirty state.
- `commitPadChanges()` writes `padState.config` via `window.mouseAPI.padWriteConfig(...)`, updates `cleanPadSnapshot`, and clears dirty state.
- Show `#stage-pad-toolbar` and `#pad-hotspots` only on `pad-buttons` tab (auto-reset zoom when leaving); toggle `#pad-axes-stage` when on `pad-axes` tab; trigger `.rumble-shake` animation on `#pad-camera` when testing rumble motors.

- [ ] **Step 3: Update `src/renderer/diagnostics.js` default accent fallback to `#f4f4f5`**

- [ ] **Step 4: Syntax check all JS files**

Run: `node --check src/main/settingsStore.js src/renderer/app.js src/renderer/pad.js src/renderer/diagnostics.js`
Expected: Exit code `0`, no output.

---

### Task 5: End-to-End Integrity Verification & Portable `.exe` Build

**Files:**
- Verify: `attack-shark-x6-hub/src/renderer/index.html`, `styles.css`, `app.js`, `pad.js`, `diagnostics.js`, `src/main/settingsStore.js`
- Build output: `attack-shark-x6-hub/dist/Attack Shark X6 Hub 5.0.0.exe`

- [ ] **Step 1: Run automated DOM ID integrity check**

Run a Node script that extracts every `document.getElementById('...')` from `app.js`, `pad.js`, and `diagnostics.js` and verifies 100% of them exist as `id="..."` in `index.html`.
Expected: `OK: all DOM IDs present (0 missing)`.

- [ ] **Step 2: Run full JS syntax check across `src/main` and `src/renderer`**

Run `node --check` on every `.js` file in `src/main/` and `src/renderer/`.
Expected: Exit code `0`.

- [ ] **Step 3: Build portable `.exe` (`npm run build`)**

Run `npm run build` in `attack-shark-x6-hub`.
Expected: Exit code `0` and `dist/Attack Shark X6 Hub 5.0.0.exe` created.
