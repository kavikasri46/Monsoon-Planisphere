# Monsoon Planisphere (G1190)

**Genre:** Logic Puzzle  
**Core Mechanic:** Terrace-Sluice Planisphere — Spin-Driven Logic  
**Tech Stack:** Single-Screen 2D HTML5 Canvas + CSS3 + Modular ES6+ JavaScript + Web Audio API

---

## Overview

**Monsoon Planisphere (G1190)** is a stylized 2D atmospheric puzzle game set in ancient Indian hillside paddy terraces during the monsoon season. Players rotate stone-and-bronze star-wheel masks to align hidden celestial constellations and awaken sky portals before rising monsoon runoff submerges lower control levers and overflows the terrace sluices.

## Key Features

- **Spin-Driven Planisphere Logic:** Smoothly rotating 8-sector star-wheels and dual concentric astrolabe rings with ghost target sockets, engraved astronomical degree ticks, and target constellation plaques.
- **10-Second Monsoon Water Cycle:** Water levels rise every **10 seconds**, dynamically submerging lower-elevation control levers and locking out unaligned mechanisms.
- **Stylized 2D Monsoon Art & Particles:** Layered twilight sky, cached mountain & observatory silhouettes, flooded emerald paddy terraces with wind-swaying rice stalks, stone aqueduct waterfalls, animated wave crests, monsoon rain streaks, splashes, submerged bubbles, and celestial portal vortex bursts.
- **Procedural Web Audio Soundscape:** Synthesized rainfall ambience, distant thunder, mechanical bronze gear clicks, celestial alignment chimes, water rise surges, and portal activation arpeggios—requiring zero external audio assets.
- **Complete UI/UX & Progression:** Main Menu, How to Play, Level Selection, Settings (Master Mute, Ambience/SFX sliders, Particle FX toggle, Reset Save), Pause (plus tab-visibility auto-pause), Level Complete breakdown (`S`/`A`/`B` rating + 1–3 stars + best time), Game Over, Final Victory, and `localStorage` persistence.

---

## Playable Levels

### Level 1 — The Calm Terraces
- **Objective:** Align **Rohini's Monsoon Arc** on the central upper planisphere to open the **Rohini Gate** sky portal.
- **Environment:** Gentle monsoon rainfall, guided clockwise rotation cue, 6 water tiers (60s total on 10s intervals).

### Level 2 — The Flooded Split Lanes
- **Objective:** Solve both split irrigation lanes—**Kumbha's Sluice** (West Lower Lane) and the dual-ring **Saptarishi's Crown** (East Upper Lane)—to open the twin sky portals.
- **Strategic Challenge:** Prioritize lower levers before they submerge every 10 seconds:
  - **Tier 1 (10s):** *Spillway Relief Valve* (`Drain Valve`) — pull early to vent water and gain **+5s** before the next rise.
  - **Tier 2 (20s):** *West Lower Planisphere* lever — must be aligned and locked before flooding.
  - **Tier 3 (30s):** *East Outer Mask Ring* lever — must be locked before mid-terrace submersion.
  - **Tier 5 (50s):** Overflow threshold — triggers Game Over if unaligned.

### Level 3 — The Cloudburst Basin
- **Objective:** Lock the dual-ring **Megha's Monsoon Bow** on the West Basin before stormwaters rise to **Mriga's Rain Arrow** on the East Ridge.
- **Tactical Progression:** Basin Relief Valve submerges at 10s (`+5s`), West Outer at 20s, West Inner at 30s, East Wheel at 40s, Overflow at 50s.

### Level 4 — The Triple Sluice Observatory
- **Objective:** Sweep across three independent irrigation lanes (**Ashwini**, **Swati**, and **Chitra**) to awaken all 3 sky portals.
- **Tactical Progression:** Twin floor drain valves (`+4s` each) submerge at 10s, followed by West (20s), Center (30s), and East (40s).

### Level 5 — The Grand Monsoon Zenith
- **Objective:** Harmonize four concentric star-wheel rings across twin observatories (**Navaratna's Crown** & **Nakshatra Zenith**) during peak monsoon storm surges.
- **Tactical Progression:** Twin floor valves (`+4s` each) submerge at 10s, West Outer at 20s, West Inner & East Outer simultaneously at 30s, East Inner at 40s, Overflow at 50s.

---

## Controls

| Action | Mouse | Keyboard |
| :--- | :--- | :--- |
| Rotate Counterclockwise / Clockwise | Click `↺` / `↻` buttons or drag wheel rim | `←` / `→` |
| Confirm & Lock Alignment | Click `LOCK` button | `Space` |
| Switch Active Mechanism | Click target wheel or lever console | `Tab` or `↑` / `↓` |
| Pull Spillway Drain Valve (Level 2) | Click `PULL (+5s)` on valve console | — |
| Instant Restart | HUD `↻` button | `R` |
| Pause / Resume | HUD `⏸` button | `Esc` or `P` |
| Mute / Unmute Audio | HUD `🔊` button | `M` |

---

## Project Structure

```text
monsoon-planisphere/
├── index.html              # Stage shell, HUD, and all menu/modal screens
├── css/
│   └── styles.css          # Twilight monsoon styling, HUD, responsive 16:9 layout
├── docs/
│   └── GAME_DESIGN.md      # G1190 game design & specification reference
├── js/
│   ├── constants.js        # Centralized state enum, config, and color palette
│   ├── storage.js          # localStorage save/load for scores, stars, times, settings
│   ├── audio.js            # Procedural Web Audio API synthesizer & rain ambience
│   ├── levels.js           # Level 1 & Level 2 constellations, wheels, and water tiers
│   ├── particles.js        # Rain streaks, splashes, bubbles, fireflies, portal motes
│   ├── renderer.js         # 2D Canvas layered scenery, planispheres, portals, water
│   ├── input.js            # Mouse drag/click hit-testing & keyboard bindings
│   ├── ui.js               # HUD updates, screen transitions, score breakdowns
│   └── game.js             # Centralized state machine, 60 FPS loop, puzzle & water logic
├── scripts/
│   └── verify.ps1          # Automated asset, DOM ID, and level invariant check
└── README.md
```

---

## Running Locally

1. Open [index.html](index.html) directly in any modern browser (Chrome, Edge, Firefox, Safari) — no build step or local server required.
2. *(Optional)* Run the structural verification check in PowerShell:
   ```powershell
   powershell -ExecutionPolicy Bypass -File scripts/verify.ps1
   ```
