# ADR 0005: Grimoire account through the launcher (identity only)

## Status

Accepted and shipped in 0.5.0-alpha (requested by the studio owner, 2026-12-22). Amends ADR 0003.

## Context

ADR 0003 removed the game server, accounts and cloud sync. The studio now releases the game
**free of charge**, financed later by cosmetic ingame purchases, and wants saves and purchases
attached to the Grimoire account of the player. The game starts only through the Grimoire Launcher.

## Decision

- The game still has **no game server and no password handling**. Gameplay, saves and offline
  progression stay local and singleplayer (ADR 0003 otherwise unchanged).
- The launcher signs the player in and hands the game a short-lived token through the **process
  environment** (`GRIMOIRE_GAME_TOKEN`, `GRIMOIRE_PRODUCT_ID`, `GRIMOIRE_PLAYER_ID`, `GRIMOIRE_OFFLINE_UNTIL`;
  never an argument or a file). The Tauri shell reads and clears them at process start and gives
  them once to the webview (`grimoire_launch_context`).
- A small check library (vendored `@grimoire/game-auth`) asks the account Worker
  `GET /api/account/game-session` and keeps the game locked unless the account is confirmed or the
  short offline grace (30 min after a successful check; launcher-granted offline start up to 72 h) runs.
- No guest mode. The browser build is not playable; the lock screen is all it shows.
- The only identity the game sees is a pseudonymous `playerId` per product. The game never sees
  the password or the launcher's refresh token.
- Shop, cloud sync and anything that talks to the account server beyond the check are **out of scope** here.

## Consequences

- `connect-src` already allows https; no CSP change needed.
- The e2e suite runs against its own build with `VITE_ACCOUNT_GATE=off`; inside the desktop app the gate is always on.
- Saves are kept per account: the storage key carries the pseudonymous `playerId`, so a second account never sees the first one's save. The pre-account save is copied (original stays untouched as backup) to the first account that signs in. The save envelope and `schemaVersion` are unchanged.
- The account Worker endpoint `GET /api/account/game-session` is live (Website PR #48); without a reachable launcher session the game stays locked.
