# Phasen-Playtest-Checkliste

DoD-Nachweis pro Phase (manuell + automatisiert). Abhaken erst bei grünem `npm run gate` und Git-Tag `v2-phaseN`.

Das Spiel ist vollständig offline (Singleplayer, ein Held, kein eigenes Login, kein Cloud-Sync, kein Live-Social; nur die Konto-Prüfung über den Launcher, siehe [ADR 0003](adr/0003-serverless-singleplayer.md) und [ADR 0005](adr/0005-account-via-launcher.md). Server-, Login- und Cloud-Punkte früherer Phasen sind daher entfernt.

## Phase 0 – Fundament ✅ (`v2-phase0`)

- [x] `npm run gate` grün (tsc, eslint 0 warnings, tests+coverage, client build)
- [x] Client zeigt Boot-Shell („Boot OK“ / Ladezustand)
- [x] Workspaces `packages/*`, `apps/*`, `tools/*` auflösbar
- [x] ADRs + Parity-/Protocol-/Save-Docs vorhanden
- [x] CI-Workflow `.github/workflows/ci.yml` vorhanden

## Phase 1 – Kernel + Balancing ✅ (`v2-phase1`)

- [x] `@adv/core` Kernel nutzbar (DI, EventBus, Store, Ticker, Logger, Result, BigNum, RNG)
- [x] `@adv/sim` CONFIG + Math-Formeln vorhanden
- [x] Balancing-Snapshot-Gate in `npm run gate` (Golden `balancing.golden.json`)
- [x] Snapshot unverändert ohne explizite Freigabe

## Phase 2 – Vertical Slice ✅ (`v2-phase2`)

- [x] Sammeln erhöht Partikel; Klickkraft-Upgrade kostet Partikel und erhöht Gewinn
- [x] GedankenArchiv kaufen erzeugt Mneme über Tick
- [x] Speichern / Laden rundtrippt Fortschritt (Memory + IndexedDB-Adapter)
- [x] Offline-Fortschritt vergibt Mneme beim Boot und zeigt Report-Banner
- [x] Autosave läuft im Session-Loop
- [x] Vertical-Slice-Tests + Coverage-Gates (inkl. Client-Services/State ≥60 %) grün
- [x] Tag `v2-phase2` auf `main` (Direct-Merge; kein separater PR)

## Phase 3 – Content + Kampf/Story (`v2-phase3`)

- [x] Charakter erstellen (Name 2–20, Klasse kosmetisch) und Spiel starten
- [x] DE/EN umschalten; Labels aus i18n-Keys; i18n-Key-Gate in `npm run gate` grün
- [x] Story-Intro (3 Frames) beim ersten Öffnen der Chronik, danach gespeichert als gesehen
- [x] Boss-Kampf starten: Auto-Ticks, Speer/Schild/Heilung, Fliehen
- [x] Sieg vergibt EXP (+ Item bei Mid/End-Boss); Held kann Stats verteilen und looten/equippen
- [x] Speichern/Laden behält Held, Boss-Fortschritt, Locale und Intro-Flag
- [x] Phase-3-Slice-Tests + `npm run gate` grün
- [ ] Tag `v2-phase3` (nach Freigabe setzen)

## Phase 4 – Lokaler Spielstand (offline)

- [x] Spiel startet ohne Login direkt lokal (Intro → Charakterwahl)
- [x] Ein lokaler Spielstand (`slot_local_1`) in IndexedDB; Autosave für jeden Spieler
- [ ] Manueller Playtest: Fortschritt überlebt Neustart; Offline-Gutschrift nach Pause

## Phase 5 – Tauri-Shell + E2E

- [x] `@adv/desktop` startet Client im Webview (devUrl 5173 / frontendDist)
- [x] Identifier `com.grimoire.archivdesvergessens2` + Updater-Pubkey/Endpoint aus v1
- [x] Keine lokale Save-DB / kein Rust-Game-Loop
- [x] `quit_app` + Safe-Quit über `app:quit-requested` (Client speichert vor Exit)
- [x] Playwright-Smoke (`npm run e2e`): Intro → Charakterwahl, keine pageerrors
- [x] `cargo clippy -D warnings` in Gate/CI-Job `desktop`
- [ ] Manueller Playtest: `npm run tauri:dev` → Quit-Button + Fenster-X speichern und beenden
- [ ] Nach Quit: CMD-Meldungen `Chrome_WidgetWin_0` / Vite-Lifecycle sind harmlos (siehe `apps/desktop/README.md`)
- [ ] Tag `v2-phase5` nach Merge

## Phase 6 – Feature-Parität A–F

- [x] Hub-Tabs Wellen A–F spielbar (Quests → Tutorial/Settings)
- [x] Phase-6-Service-Tests + `npm run gate` grün
- [ ] Tag `v2-phase6` nach Freigabe

## Phase 7 – Clan (lokal)

- [x] Clan: Rekrutieren (`#clan-recruit-panel`), Produktion, Expedition, Raid (NPC idle)
- [x] Clan-Offline-Produktion im Boot-Report

## Phase 8 – Härtung → Test-Alpha

- [x] Perf-Budgets + Frame-Degradation im Session-Ticker
- [x] DomPool / ObjectPool + Leak-Tests; FloatingDamage pooled
- [x] a11y-Basis (`docs/a11y-checklist.md`) + Gate + Playwright
- [x] Updater-Rollout: Artifacts, v2-Endpoint, `release.yml`, Client-Check
- [x] `npm run gate` Schritte `a11y-basis` / `perf-budgets` / `version-parity`
- [ ] Manueller Playtest: lange Session ohne Leak; Update-Check in Desktop
- [ ] Release-Tag `v0.5.0-alpha` nach Freigabe
