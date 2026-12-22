# AGENTS.md — Archiv des Vergessens / Grimoire Interactive

Portable agent contract for **Cursor**, **Antigravity**, and any other coding agent.

You are in **SAFE MODE** near official test alpha (`0.3.0-alpha`). Be strict. Prefer stopping over inventing scope.

**Golden goal:** the studio-site game page (grimoire-interactive.de/games/archiv-des-vergessens) defines the product vision — Incremental RPG · Singleplayer · 2D · Offline Progression. The game is fully offline; live/multiplayer systems are removed (see `docs/adr/0003-serverless-singleplayer.md`). Do not reinvent them.

## Where the full playbooks live

| Tool | Canonical set |
|---|---|
| **Antigravity / Gemini** | `.agents/` (`rules/`, `skills/`, `workflows/`, `agents.md`) — see `.agents/README.md` |
| **Cursor** | `.cursor/rules/`, `.cursor/skills/`, `.cursor/hooks.json` |
| **Both** | This file + shared `.agents/skills/` + `npm run gate` / `npm run gate:lite` |

Do not invent a third rule system. Extend the matching folder for the tool you are in. Cursor also auto-loads `.agents/skills/`.

## Branching

- Work only on `main` unless the human explicitly orders another branch.
- No drive-by feature branches, no `cursor/*` branches unless asked.
- No force-push to `main`.

## Always-on policies

**Cursor** (auto-loaded):

- `.cursor/rules/scope-lock.mdc`
- `.cursor/rules/package-boundaries.mdc`
- `.cursor/rules/main-only.mdc`
- `.cursor/rules/studio-logo.mdc`
- Glob rules: `client-preact`, `sim-balancing`, `i18n-content`

**Antigravity** (auto-loaded from `.agents/rules/`):

- `00-alpha-safety.md` … `03-git-release.md`

## Skills (use deliberately)

Cursor shortcuts:

| Skill | When |
|---|---|
| `.cursor/skills/safe-ui-patch/SKILL.md` | Tooltips, copy, CSS, locale strings |
| `.cursor/skills/hard-stop-architecture/SKILL.md` | Protocol, saves, sim, migrations, cross-package refactors |
| `.cursor/skills/pre-done-gate/SKILL.md` | Before claiming done / commit / push |

Shared domain skills (`.agents/skills/` — Cursor + Antigravity):  
`safe-change`, `content-police`, `ui-hub`, `i18n-content`, `client-feature`, `save-envelope`, `sim-balancing`, `gate-verify`, `alpha-bugfix`.

**Content Police:** before feature/content/hub expansion, load `.agents/skills/content-police/SKILL.md`. Non-core systems (clan depth, workshop/collection meta) stay blocked until the Idle → Held/Kampf → Story-Mission → Save loop is solid — unless the human overrides explicitly.

## High-risk paths (do not touch without explicit ask)

- `packages/sim/**` and `balancing.golden.json` (never edit golden to silence gates)
- `packages/protocol/**`
- Save / codec paths
- Core client session/save wiring (`game-session`, `game-state`, save services)
- Tauri Rust beyond shell (`quit_app`, window, lockdown)
- `schemaVersion` without a migration task

## Quality gates

| Change class | Required |
|---|---|
| Tiny UI/copy | `npm run gate:lite` (balancing + i18n + typecheck) |
| Anything else / unsure | full `npm run gate` |
| Architecture / sim / saves | full `npm run gate` — no exceptions |

Also: `npm run lint`, tests inside `gate`, Playwright/clippy when available.

## Architecture facts (do not violate)

- TypeScript strict, Preact client, npm workspaces
- Package leaves: protocol/core/sim/content do not import other `@adv/*`
- `@adv/protocol` mini-validators — **no zod**
- One persistence strategy: client IndexedDB saves, fully offline; **no** Tauri rusqlite game DB
- **No game server, no own accounts/passwords, no cloud sync, no live social** (removed — ADR 0003). The only identity is the pseudonymous Grimoire account handed over by the launcher (ADR 0005); Clan = client-local NPC gameplay
- Balancing numbers are frozen by the golden snapshot (v1 numbers plus the approved changes in `docs/adr/0004-balancing-v2.md`); change them only with explicit approval

## Hooks (Cursor)

Project hooks live in `.cursor/hooks.json`:

- Session context: SAFE MODE constitution
- Shell guard (`failClosed`): block branch creation, force-push, hard reset, gate-skip, core `rm -rf`, npm publish
- High-risk edit recording + injected reminders
- On stop after high-risk edits: force a gate + scope audit follow-up

Git hooks (`.githooks/`): pre-commit bans zod/htm/react imports + non-main commits; pre-push runs lite/full gates and blocks non-main branch pushes.

If you are not Cursor: simulate the same discipline manually.

## Antigravity / Gemini note

Even with a strong model: keep SAFE MODE. Skills + this file + rules still apply. Strong models fail by over-scoping; weak models fail by guessing — both are caught by scope lock + gates.
