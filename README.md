# PebbleCS

A tactile, pastel-workshop animation library for Computer Science classes — algorithms, data structures, greedy proofs, graphs, dynamic programming, operating systems, computer networks, databases, and theory of computation.

## Design Philosophy
- **Playable intuition:** Every concept runs on a step-by-step stage with presets, synchronized pseudocode, keyboard controls, and plain-English narration.
- **Handmade pastel craft:** Warm buttercream paper, cocoa ink outlines, soft physical block shadows, and zero generic AI templates.
- **Built to grow daily:** New animations drop in as compact declarative TypeScript modules using shared stage primitives (`array`, `lane`, `graph`, `grid`, `tree`), verified by automated correctness and style-guard tests.

## Local Development

```bash
npm install
npm run dev
```

Run the full verification suite (TypeScript typecheck + Vitest invariants & style-guard + Vite production build):

```bash
npm run verify
```

## Contributing & Daily Cadence
See [`AGENT_PLAYBOOK.md`](./AGENT_PLAYBOOK.md), [`STYLE_GUIDE.md`](./STYLE_GUIDE.md), and [`curriculum.json`](./curriculum.json).
