# PebbleCS

[![Verify & Deploy](https://github.com/muzaffercanan/pebble-cs/actions/workflows/deploy.yml/badge.svg)](https://github.com/muzaffercanan/pebble-cs/actions/workflows/deploy.yml)
[![Live Demo](https://img.shields.io/badge/Live_Demo-GitHub_Pages-B8EBD0?labelColor=231F20&style=flat)](https://muzaffercanan.github.io/pebble-cs/)
[![Stack](https://img.shields.io/badge/React_19_+_TypeScript_+_Vite-BEE3F8?labelColor=231F20&style=flat)](#quick-start)
[![Daily Rhythm](https://img.shields.io/badge/Daily_Cadence-1_Easy_·_1_Med_·_1_Hard-FFD6BA?labelColor=231F20&style=flat)](#daily-cadence--contributing)

> **Push blocks around until the algorithm clicks.**

PebbleCS is a tactile, pastel-workshop animation library for Computer Science classes — algorithms, data structures, greedy proofs, graphs, dynamic programming, operating systems, computer networks, databases, and theory of computation.

**Try it live:** [muzaffercanan.github.io/pebble-cs](https://muzaffercanan.github.io/pebble-cs/)

---

## Why PebbleCS

Most CS visualizations either dump walls of textbook prose or look like dark-mode telemetry dashboards. PebbleCS is designed to feel like a handmade studio notebook and wooden toybox:

- **Playable intuition:** Step forward, rewind, scrub the timeline, or switch input presets while watching pseudocode lines highlight in sync.
- **Plain-English narration:** Every frame explains *why* a move is forced or safe — not just *what* changed on screen.
- **Tactile craft:** Warm buttercream paper (`#FBF7EE`), cocoa ink outlines (`#231F20`), soft physical block shadows, and optional woodblock click audio.
- **Deterministic & tested:** Every animation is a pure function `generate(input) -> { steps, output }` verified by Vitest invariant tests and an automated anti-AI-slop copy guard.

## Keyboard Shortcuts

| Key | Action |
| --- | --- |
| `Space` | Play / Pause (or Replay from the end) |
| `←` / `→` | Step backward / forward one frame |
| `R` | Reset to Step 1 |

Playback speed can be switched between `0.5x`, `1x`, `1.5x`, and `2x`, and gentle woodblock sound effects can be toggled from the player deck.

---

## On the Shelf (9 Live · 36 Planned)

PebbleCS grows daily on a **1 Easy + 1 Medium + 1 Hard** cadence across 8 CS courses (`curriculum.json`).

| Problem | Difficulty | Course | Stage |
| --- | --- | --- | --- |
| Two Sum on a Sorted Shelf | Easy | Algorithms & DSA | `array` |
| Binary Search Half-Cut | Easy | Algorithms & DSA | `array` |
| Insertion Sort (Playing Cards) | Easy | Algorithms & DSA | `array` |
| Workshop Room Booking (Greedy) | Medium | Greedy | `lane` |
| Minimum Coins Change Table | Medium | Dynamic Programming | `array` |
| OS Round-Robin CPU Scheduler | Medium | Operating Systems | `lane` |
| Dijkstra's Shortest Path | Hard | Graphs & Trees | `graph` |
| Levenshtein Edit Distance | Hard | Dynamic Programming | `grid` |
| Kruskal's Minimum Spanning Tree | Hard | Graphs & Trees | `graph` |

**Queued next in `curriculum.json`:** Fixed Sliding Window Sum, Jump Game (Greedy), Kahn's Topological Sort, BFS Wave, OS LRU Page Replacement, 0/1 Knapsack Grid, TCP Three-Way Handshake, Huffman Coding Tree, B+ Tree Node Split, Banker's Deadlock Safety Check, A\* Grid Pathfinder, Tarjan's SCC, CYK Grammar Parser, and more.

---

## The Five Stage Primitives

Every animation renders through one of five shared visual stages defined in [`src/engine/types.ts`](./src/engine/types.ts), keeping new lessons compact (~110–220 lines) and visually consistent:

| Stage | Best For | Examples |
| --- | --- | --- |
| `array` | Linear scans, two pointers, sliding windows, sorting, 1D DP tables | Two Sum, Binary Search, Insertion Sort, Coin Change |
| `lane` | Timelines, interval scheduling, CPU gantts, packet handshakes | Workshop Room Booking, OS Round-Robin Scheduler |
| `graph` | Weighted networks, shortest paths, spanning trees, state machines | Dijkstra's Shortest Path, Kruskal's MST |
| `grid` | 2D DP tables, string alignment, matrix pathfinding, safety tables | Levenshtein Edit Distance, 0/1 Knapsack |
| `tree` | Heaps, BSTs, prefix trees, B+ tree splits | Huffman Tree, Min-Heap Insert, BST Lookup |

---

## Quick Start

Requires Node.js 20+ (CI uses Node 22).

```bash
npm install
npm run dev
```

Vite starts the local workshop at `http://localhost:5190`.

### Scripts

| Command | What it runs |
| --- | --- |
| `npm run dev` | Start Vite dev server (port `5190`) |
| `npm run typecheck` | Strict TypeScript check (`tsc --noEmit`) |
| `npm run test` | Run Vitest suites (problem invariants + copy style guard) |
| `npm run build` | Build production bundle into `dist/` |
| `npm run preview` | Preview the built production bundle locally |
| `npm run verify` | Full CI check: `typecheck` + `test` + `build` |

---

## Project Structure

```text
pebble-cs/
├── .github/workflows/deploy.yml   # Verify & deploy to GitHub Pages on push to main
├── curriculum.json                # Master list of done & queued CS topics
├── STYLE_GUIDE.md                 # Voice, palette, and anti-AI-slop rules
├── AGENT_PLAYBOOK.md              # Daily 3-problem / 5-commit workflow
├── src/
│   ├── App.tsx                    # Course/difficulty filters, shelf, and layout
│   ├── components/
│   │   └── PlayerDeck.tsx         # Playback, scrubber, presets, shortcuts, pseudocode
│   ├── engine/
│   │   ├── types.ts               # Scene & ProblemDefinition contracts
│   │   ├── sound.ts               # Web Audio woodblock click synthesizer
│   │   ├── StageRenderer.tsx      # Dispatches scenes to stage components
│   │   └── stages/                # ArrayStage, LaneStage, GraphStage, GridStage, TreeStage, AuxShelf
│   ├── problems/
│   │   ├── easy/                  # Self-contained easy animation modules
│   │   ├── medium/                # Self-contained medium animation modules
│   │   ├── hard/                  # Self-contained hard animation modules
│   │   └── index.ts               # Problem catalog registry
│   └── styles/
│       ├── tokens.css             # Buttercream paper, cocoa ink & pastel tokens
│       └── workshop.css           # Tactile studio layout & component styles
└── tests/
    ├── problems.test.ts           # Deterministic output & step-invariant assertions
    └── style-guard.test.ts        # Blocks cliché buzzwords across all copy
```

---

## Visual Palette

All UI surfaces and stage states pull from [`src/styles/tokens.css`](./src/styles/tokens.css):

| Token | Hex | Role |
| --- | --- | --- |
| Paper | `#FBF7EE` | Warm buttercream background |
| Ink | `#231F20` | Outlines, text, hard physical shadows |
| Mint | `#B8EBD0` | Settled, found, picked, easy badges |
| Peach | `#FFD6BA` | Active focus, medium badges |
| Sky | `#BEE3F8` | Comparisons, frontier, pointers |
| Lemon | `#FCE79B` | Highlights, active pseudocode line |
| Coral | `#FFAD9B` | Conflicts, rejected tiles, hard badges |

---

## Daily Cadence & Contributing

Adding a new interactive animation takes four small steps:

1. Create a module in `src/problems/<difficulty>/<slug>.ts` implementing `ProblemDefinition<TInput, TOutput>` with 2–3 curated presets, clear pseudocode, and plain-English step captions.
2. Register the module in [`src/problems/index.ts`](./src/problems/index.ts) and mark it `"status": "done"` in [`curriculum.json`](./curriculum.json).
3. Add deterministic output assertions in [`tests/problems.test.ts`](./tests/problems.test.ts).
4. Run `npm run verify` to confirm TypeScript, all invariants, the style guard, and the production build pass.

Before writing copy or opening a PR, read [`STYLE_GUIDE.md`](./STYLE_GUIDE.md) and [`AGENT_PLAYBOOK.md`](./AGENT_PLAYBOOK.md).
