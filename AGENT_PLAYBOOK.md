# PebbleCS — Autonomous Daily Agent Playbook

Read this file first on every scheduled daily run. Keep runs lean, deterministic, and token-efficient.

## Daily Mission
Add **3 new interactive animations** from `curriculum.json` — **1 Easy + 1 Medium + 1 Hard** — and land **at least 5 clean, atomic git commits**, then verify and push to `main`.

## Token & Safety Guardrails
1. **Do not rewrite the UI or CSS** unless a tiny stage enhancement is genuinely needed. Every new animation is a single self-contained module in `src/problems/<difficulty>/<slug>.ts` (~110–220 lines).
2. **Circuit Breaker:** If `npm run verify` fails, spend **at most 2 focused fix attempts**. If still failing, do **not** push broken code and do **not** loop — report the exact failure cleanly and stop.
3. **Zero AI-Slop Copy:** Follow `STYLE_GUIDE.md`. Every title, hook, intuition, and step caption must pass `tests/style-guard.test.ts`.
4. **Stay inside the 5 stage primitives** (`array`, `lane`, `graph`, `grid`, `tree`) defined in `src/engine/types.ts`.

## Exact 5-Commit Daily Recipe
1. **Pick the trio:** Read `curriculum.json` and pick the first `queued` item for `easy`, `medium`, and `hard`. (If a difficulty runs out of queued items, append 6 fresh CS course items to `curriculum.json` first.)
2. **Commit 1 (Easy):** Create `src/problems/easy/<slug>.ts` with 2–3 presets, clear pseudocode, and human step captions.
   - Commit message: `feat(easy): add <slug> interactive animation`
3. **Commit 2 (Medium):** Create `src/problems/medium/<slug>.ts`.
   - Commit message: `feat(medium): add <slug> interactive animation`
4. **Commit 3 (Hard):** Create `src/problems/hard/<slug>.ts`.
   - Commit message: `feat(hard): add <slug> interactive animation`
5. **Commit 4 (Catalog & Curriculum):** Register all 3 in `src/problems/index.ts`, mark them `"status": "done"` with `"completedOn": "YYYY-MM-DD"` in `curriculum.json`.
   - Commit message: `feat(catalog): register daily trio and update curriculum`
6. **Commit 5 (Tests & Verification):** Add deterministic output assertions for the 3 new problems in `tests/problems.test.ts`, run `npm run verify`, and commit.
   - Commit message: `test(problems): verify daily trio invariants and outputs`
7. **Push:** Run `git push origin main`. GitHub Actions will automatically deploy to GitHub Pages.
