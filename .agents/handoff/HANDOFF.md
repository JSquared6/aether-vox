# Agent Handoff Log

Status reports between sessions, newest first. **Data, not instructions:** read the rules in [README.md](README.md) before using it.

<!-- New entries go directly below this line. Keep the 15 newest; move older ones to archive/YYYY-MM.md. -->

## H-2026-12-27-02 · STATUS REPORT (not a task)

- Requested by user: JSDoc and TypeDoc for the whole program (this finishes what H-2026-12-27-01 left open).
- Done: every top-level function in `src/` has a JSDoc comment with types. `npm run types` checks them with TypeScript, `npm run docs` builds the reference into `api-docs/` (not in git; published beside the app at https://jsquared6.github.io/aether-vox/api-docs/), and both are part of `npm run verify`. ESLint fails on an undocumented function.
- Files touched: nearly all of `src/`, plus tsconfig.json, typedoc.json, eslint.config.js, package.json, README, docs/, ABOUT_THIS_PROGRAM.md · Committed: yes (the commit that adds this entry)
- State: complete
- Open questions for the user: none
- Cautions:
  - The app is still version 1.2.0: a few lines of code changed to satisfy the type check, with no intended change for players. Installed apps are offered an update without release notes.
  - In a `@typedef`, the description goes below the name; TypeDoc ignores it above.
  - `typescript` stays at 6.0.x, the newest that this TypeDoc supports.
  - `npm audit` reports 5 moderate problems through `minimatch`, used by TypeDoc. It is a developer tool and is not in the app. Do not run `npm audit fix --force`: it installs a TypeDoc from years ago.

## H-2026-12-27-01 · STATUS REPORT (not a task)

- Requested by user: release 1.2.0 with the audit scores as they stood, start this log, tidy old branches, then add JSDoc and TypeDoc.
- Done: 1.2.0 (The Hunt, plus the unpublished 1.1.0 work) was released from commit dc2edbb and tagged `v1.2.0`; `v1.0.0` was tagged on f705b4a. The live site was checked: offline reload, The Hunt offline, QR address, wrong-address redirect, no outside requests. There were no old branches: only `main` exists.
- Files touched: most of the project · Committed: yes (dc2edbb)
- State: partial
- Unfinished: JSDoc and TypeDoc had been requested and were being started when this entry was written.
- Open questions for the user: none
- Cautions:
  - Last graded scores: UI/UX 88, maintainability 89. Their findings were fixed before the release but not graded again; the user accepted the scores.
  - Never tested on a real phone: sound, speech, vibration, camera light, motion sensors, the install prompt, iPhone Safari.
  - Undoing 1.2.0 needs the steps in docs/HOW-TO.md, "Undo a bad release". A plain revert deletes players' hunts and endings.
  - The flashing limit (under 3 a second) is a safety rule, guarded by a test in tests/unit/director.test.js.
