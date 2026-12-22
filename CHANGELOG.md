# Changelog

All notable changes to Archiv des Vergessens v2 are documented in this file.

Format based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
project follows [Semantic Versioning](https://semver.org/).

## [Unreleased]

## [0.5.0-alpha] — 2026-12-22

### Added

- **Grimoire-Konto über den Launcher:** Das Spiel startet nur noch über den Grimoire Launcher und verlangt ein angemeldetes Konto (kein Gastmodus). Der Launcher übergibt ein kurzlebiges Spiel-Token (ADR 0005)
- **Spielstände pro Konto:** Jedes Konto hat seinen eigenen Spielstand; der bisherige Spielstand wird vom ersten angemeldeten Konto übernommen

## [0.4.4-alpha] — 2026-12-16

### Security

- **Abhängigkeiten aktualisiert, alle bekannten Schwachstellen behoben** (`npm audit`: 0, `cargo audit`: 0 Schwachstellen in Spiel und Launcher). Betroffen waren u. a. rustls/TLS, quinn, serde_json, url und die Zertifikatslisten in Spiel und Launcher
- **Launcher:** ZIP-Bibliothek 2 → 9 und Signaturbibliothek ed25519-dalek 2 → 3; Signaturprüfung vor dem Entpacken bleibt unverändert
- Entwicklungswerkzeuge: Vitest 3 → 5, Vite und ESLint-Kette aktualisiert (ohne Einfluss auf das ausgelieferte Spiel)

### Added

- **Patchnotes nach dem Intro:** Nach einem Update zeigt das Spiel einmalig die Neuerungen mit „Verstanden", bevor die Charakterauswahl erscheint. Gemerkt wird nur die bestätigte Version (nicht im Spielstand, alte Spielstände bleiben unverändert)

## [0.4.3-alpha] — 2026-12-16

### Changed

- **Balancing v2** (bewusst weg von den v1-Zahlen, siehe `docs/adr/0004-balancing-v2.md`): Klickkraft wächst langsamer als ihre Kosten, Clan-Mitglieder bringen dreimal so viele Partikel, Bosse wachsen pro Kapitel nur noch ×1,35 Leben und ×1,25 Angriff
- **Klassen wirken:** eigene Startwerte und ein Dauerbonus je Klasse (Krieger Leben und Rüstung, Erzmagier Zauberschaden und Abklingzeit, Schattenläufer Krit und Zweitschlag, Hüter Partikel, Mneme und Clan). Die Charaktererstellung zeigt Beschreibung, Bonus und Startwerte
- **Talentbaum** als echter Baum mit Verbindungen, Zweigfarben und Detailkarte mit Werten, Kosten und Voraussetzung
- **Kämpfe:** jeder erste Sieg bringt Partikel, Zwischen- und Kapitelbosse auch Artefakte für die Schmiede. Beweglichkeit gibt Chance auf einen Zweitschlag. Jeder sechste Bossangriff ist ein angekündigter schwerer Schlag
- Gegner tragen pro Kapitel feste Namen; die Chronik zeigt den Kapitelfortschritt
- Die Tagesbelohnung steht jetzt bei den Missionen
- Zerlegen geht für alle Seltenheiten, mit Staubangabe und Rückfrage bei seltenen Stücken
- Der zweite Ringplatz ist jetzt wirklich die Belohnung der Anomalie Pazifist; leere Ausrüstungsplätze sagen, woher die Ausrüstung kommt
- „Spielen" steht unter der Figur; das Account-Lager ist ausgeblendet, bis es mehrere Charaktere gibt; im Archiv gibt es nur noch einen Sammeln-Knopf

### Added

- **Trainingskämpfe:** besiegte Gegner erneut bekämpfen, für halbe Erfahrung und Partikel
- Fortschritt wird kurz nach Käufen, Siegen und Belohnungen gespeichert und beim Schließen des Fensters
- **Erinnerungen weben:** Mneme hat jetzt einen Zweck. Im Archiv kauft man damit dauerhafte Stufen für Angriff, Lebenspunkte, Partikel pro Klick und Clan-Ertrag
- **Verewigung (Prestige):** Ab Boss 20 setzt die Verewigung Partikel, Mneme, Klickkraft, Archivstufe, Weben und Bibliothek zurück und gibt Ewige Mneme (+10 % Ertrag, +5 % Kampfkraft je Stück). Held, Ausrüstung, Chronik, Kodex und Erfolge bleiben
- **Ausrüstung aufwerten:** Die Schmiede kann angelegte Gegenstände mit Gedächtnisstaub verstärken
- Spielstand speichert den neuen Fortschritt (Weben, Verewigungen, Kodex-Deutungen, Expeditionen); Spielstände aus 0.4.0 bis 0.4.2 laden unverändert weiter (Held, Ausrüstung, Talente, Clan und Bossfortschritt bleiben; ein Regressionstest prüft einen echten 0.4.2-Spielstand)

### Fixed

- **Hauptmissionen:** Neun Missionen waren unerfüllbar, die Kette hing ab Mission 2. Rekrutieren, Expeditionen und Verewigungen zählen jetzt; Mission 1 zählt gesammelte Partikel insgesamt
- **Tagesmission Expeditionen** und die Expeditions- und Verewigungs-Erfolge zählen
- **Talente wirken** (Schaden, Leben, Rüstung, Krit, Tempo, Abklingzeit, Regeneration, Mneme, Erfahrung) und Talentpunkte kommen bei jedem Stufenaufstieg dazu
- **Kodex-Deutungen wirken** und kosten Mneme statt Partikel
- **Hintergrund:** Ist das Fenster verdeckt oder minimiert, wird die Zeit beim Zurückkehren wie Offline-Zeit nachgeholt
- **Tutorial überspringen** beendet alle Anleitungen; der überflüssige Schritt „Öffne das Archiv" ist weg
- Clan-Mitgliedernamen sind lesbar; Prestige-Rezept ist sichtbar gesperrt; Käufe werden sofort gespeichert
- Englische Reste in Talenten, Anomalien, Erfolgen, Bibliothek und Archiv übersetzt; Uhrzeit im deutschen Format

## [0.4.2-alpha] — 2026-12-16

### Added

- **Animierte 3D-Helden:** Charakterauswahl und Heldenerstellung zeigen die gewählte Klasse als animierte 3D-Figur auf einem Sockel (goldenes Randlicht, Nebel, Staubpartikel, per Ziehen drehbar). Idle-Schleife plus Klassen-Geste bei Klassenwahl, Slot-Auswahl und Erstellung. Die CSS-Silhouette bleibt als Rückfall beim Laden und ohne WebGL. Platzhaltermodelle (KayKit Adventurers, CC0)
- **Hauptmission im Archiv:** Die aktuelle Hauptmission samt Einlösen-Knopf steht als nächstes Ziel im Archiv
- **Aufmerksamkeits-Rauten:** Hauptreiter zeigen eine Raute, wenn etwas zu tun ist (unverteilte Attributpunkte, einlösbare Missionen)

### Changed

- **Archiv-Layout:** Links das Gedankenarchiv inkl. Leerlaufstatus, rechts die Klickkraft; die doppelte Partikel-/Mneme-Karte wurde durch ein Sammel-Dock unten mittig ersetzt
- **Klick-Feedback:** Sammeln zeigt sofort ein „+N"-Aufpoppen, bezahlbare Verbesserungen pulsieren
- **Kodex als Sammlung:** Kategorien mit Fortschritt, gesperrte Silhouetten und Lore-Chroniken mit Voraussetzung, Kosten und Auswirkungen der Entscheidungen vorab sichtbar

### Fixed

- Tutorial-Karte sitzt oben und verdeckt weder Dock noch Fußleiste

## [0.4.1-alpha] — 2026-12-16

### Changed

- **Echtes Spiel-UI statt Mockup-Bildern:** Die Hub-Panels nutzen jetzt die volle Bühnenbreite über einer abgedunkelten Szene. Neues kleines UI-Kit (Kosten-Chips, Leisten, Werte-Kacheln, Panel-Kopf)
- **Held:** Kopfzeile mit EP-Leiste, Attributkarten, Kampfwerte als Kacheln, Ausrüstungs-Puppe und Gegenstandskarten
- **Chronik:** Kapitelleiste, Begegnungskarte, Duell-Ansicht und Boss-Übersicht
- **Werkstatt, Sammlung, Clan:** übersetzte Beschriftungen, Kosten-Chips, Kartenraster; Knöpfe sind gesperrt, wenn die Mittel fehlen (keine neuen Mechaniken)
- **Missionskarte im Code gezeichnet:** Die Karte ist jetzt eine SVG-Ödnis mit fünf Regionen auf einer Route, je zwei Story-Kapitel pro Region. Regionen werden durch Boss-Fortschritt freigeschaltet, zeigen Kapitelfortschritt und den nächsten Gegner; „Reise beginnen" öffnet die Chronik beim passenden Kapitel
- Hauptreiter, Unterreiter und Panels sitzen auf einer gemeinsamen, zentrierten Spalte; die Reiterzeile ist symmetrisch ([Q] … [E])
- Fußleisten-Tasten heißen jetzt nach ihrer Funktion: [R] Sammeln, [F] Archiv

### Fixed

- Hintergründe mit eingebrannter Fake-Oberfläche („Siegelarchiv", „Stufe 18", „Tage in der Öde 47") entfernt — alle Hub-Reiter zeigen die saubere Archiv-Szene
- Tutorial-Karte ist zentriert und verdeckt die Tasten-Fußleiste nicht mehr
- Rechte Archiv-Leiste schmiegt sich wie die linke an ihren Inhalt

### Removed

- Ungenutzte Mockup-Szenen aus `apps/client/public/scenes` (Originale bleiben in `design/scenes`)

## [0.4.0-alpha] — 2026-12-14

### Fixed

- Tutorial-Markierung sitzt wieder auf dem Ziel-Button, wenn das Fenster nicht genau 1920×1080 groß ist (Overlay rechnet jetzt in den skalierten Spielrahmen um)
- Playtest-Checkliste: kaputte Umlaute repariert, Server-/Login-/Cloud-Punkte entfernt (Offline-Stand)

### Changed

- **Studio-Website aus dem Repo entfernt** — sie hat inzwischen ein eigenes Repository (`site/`, `functions/`, `workers/contact/`, `wrangler.jsonc`, `tools/site-assets`, Wrangler-Dependency und die `*:site`-Scripts sind gone)
- **Server-less singleplayer pivot ([ADR 0003](docs/adr/0003-serverless-singleplayer.md)):** the public game server is gone; the game is now fully offline — one hero, no accounts, no cloud sync
- Client boots straight into local play (intro → character select); autosave applies to every player
- Hub section „Social“ is now the local **Clan** (NPC idle/raid/expedition)

### Removed

- `apps/server` (auth, cloud-save, chat, friends, guild, leaderboard) and its deploy configs
- Client WS/auth/cloud/social services and UI (login screen, account badge, live panels)
- Auth/cloud/WS payload modules from `@adv/protocol` (save envelope untouched)
- `tools/migrate-v1-users` and v1 account-migration docs

- Save payload: dead live-social slices (`friends`, `leaderboard`) and chat/guild runtime state removed; save slot simplified to the single local `slot_local_1`
- 55 obsolete i18n keys (auth/social/cloud) removed from DE + EN
- **v1 save import removed entirely** (`importV1Save`, CLI `tools/migrate-v1-saves`, Options-UI-Import, `docs/cutover-v1.md`) — es gibt keine v1-Spielstände, die übernommen werden müssen

## [0.3.5-alpha] — 2026-08-03

### Added

- Interactive wasteland map with glowing region select
- Cinematic story/dialog overlays (boss-gated dialog + fullscreen StoryFights intro)
- Offline guest play with a separate local save slot
- Onboarding tutorials gated by story milestones, with bilingual steps and live locale switch
- Explanatory hover tooltips across the Hub

### Fixed

- Opening tutorial alignment with Q1 / first-enter auto-start
- Hub tooltip clipping, locale titles, and remaining TipBubble EN strings
- Lint cleanups in intro and tutorial tests

## [0.3.0-alpha] — 2026-08-02

### Added

- Multiplayer social: friends, guilds, and guild chat over the live server (client-side simulation removed)
- Hero talent hover tooltips with definition text
- Cinematic hub chrome pixel-matched to design mocks (top bar, rails/panels, footer)

### Fixed

- Release clients connect only to the live WSS endpoint
- In-game top tabs no longer require horizontal scroll to reach all entries
- Relic-hunt release API no longer exposes `resetCooldown` cheat

### Changed

- Hub scene art wired from mock assets into the cinematic hub

## [0.2.4-alpha] — 2026-08-02

### Added

- Launcher writes `Deinstallieren.cmd` into the portable install folder on every install/update (removes v2 game dir, v2 AppData config, desktop shortcut; leaves v1 untouched)

## [0.2.3-alpha] — 2026-08-02

### Changed

- Full v2 isolation from v1: AppData `%APPDATA%\ArchivDesVergessens2\`, Tauri IDs `com.grimoire.archivdesvergessens2*`, binaries `ArchivDesVergessens2*.exe`, ZIP `archiv-des-vergessens-2.zip`, shortcut `Archiv des Vergessens 2.lnk`
- Launcher rejects install paths under the legacy v1 `ArchivDesVergessens` tree
- Client WS override key renamed to `adv2_server_url` (no read of v1 `archiv_server_url`)

## [0.2.2-alpha] — 2026-08-02

### Fixed

- Launcher no longer treats legacy v1 installs (`1.x`) as newer than v2 (`0.2.x`); forces Siegel renew to GitHub latest
- Default portable install folder moved under the v2 AppData tree (superseded by 0.2.3 isolation)

## [0.2.1-alpha] — 2026-08-02

### Fixed

- Launcher UI: controls and title stay visible (no `opacity: 0` / clipped-text vanish in WebView2)
- Launcher window drag on frameless chrome (`start-dragging` permission + drag regions)
- Launcher GitHub release check: clearer 404 guidance; publish releases non-draft
- Server: allow Windows Tauri origins `http://tauri.localhost` / `https://tauri.localhost`

### Changed

- Repo visibility public so the unauthenticated launcher can resolve `/releases/latest`
- Product version bump to `0.2.1-alpha`

## [2.0.0] — 2026-08-01

### Added

- Greenfield TypeScript monorepo (`@adv/client`, `@adv/server`, `@adv/desktop`, packages)
- Feature parity waves A–F (quests → tutorial/settings) and Social/Live (chat, friends, clan, leaderboard)
- Tauri 2 desktop shell with signed updater artifacts (`createUpdaterArtifacts`) and v2 `latest.json` feed
- Performance budgets + `FrameBudgetMonitor` visual degradation; `ObjectPool` / `DomPool` for floating combat text
- Accessibility basis checklist + static a11y gate + Playwright landmark smoke
- User migration tool `tools/migrate-v1-users` and cutover runbook `docs/cutover-v1.md`
- Player-facing patch notes `docs/patch-notes-2.0.0.md`
- Phase 9 v1 save importer: `@adv/protocol` `importV1Save`, Options UI import, `tools/migrate-v1-saves`
- Siegel-Portal launcher (`@adv/launcher`): portable ZIP download, Ed25519 verify, AppData install, thematic UI
- Release assets: `archiv-des-vergessens.zip` + `.sig` + `ArchivDesVergessens-Launcher.exe` alongside NSIS / `latest.json`

### Changed

- Cloud / root app version strings unified to `2.0.0`
- Release page default URL → `archiv-des-vergessens-2`
- `release.yml` builds portable package + launcher after the signed desktop updater feed

### Removed

- v1 Tauri Save-DB, Rust game loop, htm templates (by design of the rewrite)

[2.0.0]: https://github.com/Trobikus/archiv-des-vergessens-2/releases/tag/v2.0.0
[0.4.0-alpha]: https://github.com/Trobikus/archiv-des-vergessens-2/releases/tag/v0.4.0-alpha
