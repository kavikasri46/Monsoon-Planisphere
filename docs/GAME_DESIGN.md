# G1190 — Monsoon Planisphere: Game Design Document

## 1. Concept Overview
**Monsoon Planisphere (G1190)** is a single-screen 2D logic puzzle game set in ancient Indian hillside paddy terraces during the monsoon season. Players operate stone-and-bronze terrace-sluice planisphere mechanisms containing rotating star-wheel masks.

- **Primary Objective:** Rotate star-wheel masks to match hidden target constellations, locking each mechanism to awaken celestial sky portals.
- **Time-Based Challenge:** Monsoon runoff rises every **10 seconds**, progressively submerging lower terrace control levers and threatening sluice overflow.
- **Core Mechanic:** Terrace-Sluice Planisphere — Spin-Driven Logic.

## 2. Twelve-Step Core Gameplay Loop
1. Enter the hillside paddy terrace environment.
2. Observe the target constellation plaque and faint sky-lens sockets.
3. Identify the required angular step for each star-wheel or concentric ring.
4. Spin planisphere masks via mouse (`↺`/`↻`, rim click/drag) or keyboard (`←`/`→`).
5. Align the golden star nodes over their target sockets.
6. Confirm and lock the constellation (`Space` or `LOCK`).
7. Awaken the corresponding celestial sky portal.
8. Monitor the 10-second monsoon water rise countdown.
9. Prioritize lower-elevation control levers before they become submerged.
10. Complete all constellation targets before reaching the overflow threshold.
11. Progress from **Level 1 (The Calm Terraces)** to **Level 2 (The Flooded Split Lanes)**.
12. Open all twin portals in Level 2 to achieve Final Victory.

## 3. Two Playable Levels
| Level | Title | Mechanisms | Water Interval | Overflow Threshold |
| :--- | :--- | :--- | :--- | :--- |
| 1 | The Calm Terraces | 1 Planisphere (`Rohini's Monsoon Arc`) | 10s | Tier 6 (60s) |
| 2 | The Flooded Split Lanes | 1 Spillway Drain Valve + 2 Planispheres (`Kumbha's Sluice`, dual-ring `Saptarishi's Crown`) | 10s | Tier 5 (50s, or 55s with Drain Valve) |

## 4. Colour & Atmosphere System
- **Terraces & Foliage:** Emerald green, deep forest green, moss green, wet basalt grey.
- **Sky & Celestial:** Midnight blue, deep indigo, twilight teal, soft violet, glowing gold.
- **Water & Portals:** Deep teal, aqua blue, bright cyan filaments, white-gold stars.
- **Danger & Status:** Warning yellow, surge orange, critical red.
