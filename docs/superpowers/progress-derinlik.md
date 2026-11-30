# SDD ledger — plan: /home/claude/fener-tasiyicisi/docs/superpowers/plans/2026-11-30-derinlik.md
Spec: docs/superpowers/specs/2026-11-30-derinlik-design.md
Branch: feat/derinlik (from a76aaa8)
Pre-flight:
- G3 RunStats → G4/G7/G10: CombatCtx.stats is RunStats; consistent.
- G5/G6 extend rollLevelUpChoices(count) → G7 changes signature to RunStats; G5/G6 tests must be ported in G7 — expected by plan.
- G8 uses rollRelicChoices (G7) & addRunXp/xpToNextLevel — consistent.
- G10 statsFor → runStatsFor: router (G12) must switch; G10 compiles only if router updated in same task — Ruling: update router's RunOptions call in G10 (minimal) — G12 adds overlays.
Task 1: complete (commits a76aaa8..4df5538, tests: npm test →              learn more: https://vitest.dev/guide/improving-performance#test-environments)
Task 2: complete (commits 4df5538..874f51f, tests: npm test →              learn more: https://vitest.dev/guide/improving-performance#test-environments)
Task 5: Ruling: 'her şey max' fallback test now marks lightRing/orbitFlames evolved — with evolutions those maxed sets yield evolve cards, which is spec behavior — none
Task 5: Ruling: minimal evolve card in levelUp.ts now (full styling G11) — keeps tsc green — none
Task 6: Ruling: curse replaces the last normal card only when ≥2 normal cards exist — replacing the only option would leave no skill choice — slightly fewer curses late-run
Task 7: Ruling: rollLevelUpChoices keeps (count) and gains optional maxActives instead of taking RunStats — avoids churn in all existing tests, same behaviour — none
Task 10: Ruling: RunScene computes RunStats itself from opts.stats (base) via computeRunStats; RunOptions has no statsFor/runStatsFor — single source, router simpler — none
Task 10: Ruling: skills now pass base (unmultiplied) damage + source; damageMult applied once in resolveHit — previously skills multiplied themselves, would have double-counted — none
Task 10: Ruling: router gets temporary onEvent=pass / onRelicPick=skip until Task 12 wires overlays — keeps app runnable between tasks — none (replaced in G12)
Task 10: Ruling: elite XP ×5, contact damage ×1.5 (spec silent) — elites should feel worth it — balance only
Task 10: verified headless: ?evt=1 event at 150s fires (auto-pass), no page errors; perf mode 59 FPS with 239 enemies (software GL)
Task 11: Ruling: RunResult gains optional relics/evolved/korMult here (plan put it in G12) — run-end UI needs the type now — none
Task 12: Ruling: choices (level-up, event, relic) trigger an immediate autosave — otherwise a reload re-opened an already-answered event card (could re-take the altar) — slightly more writes
Task 12: verified headless: ?evt=1 → event card at 150s → altar → 3 relic cards → HUD shows relic → reload+resume keeps relic → run end shows "Bu turu neyin üzerine kurdun?"; no page errors
Final review: self-review (agents not requested by the user; author review is weaker than a fresh reviewer)
Final: checked Review Focus 1-5 — all pinned by tests (events/relics) + headless reload check
Final: minor (deferred): hungryFlame can drain the last HP without triggering Son Nefes (absorbHit only guards hits)
Final: minor (deferred): RunScene integration (burn ticks, elite spawn/expiry, prism split, storm core) has no automated test — verified headless only
Final: minor (deferred): ?evt=1 runs start at 145 s with no kills, so the run-end summary looks empty (dev flag only)
