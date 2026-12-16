# Helden-Modelle (Charakterauswahl)

Je Klasse eine `.glb` mit Skelett und zwei Clips. Welche Datei und welche Clips
genutzt werden, steht in `apps/client/src/ui/hero-stage/hero-models.ts`.

| Datei | Klasse | Idle | Geste |
|---|---|---|---|
| `light_warrior.glb` | Krieger des Lichts | `Idle` | `1H_Melee_Attack_Slice_Diagonal` |
| `archmage.glb` | Erzmagier | `Idle` | `Spellcast_Raise` |
| `shadow_runner.glb` | Schattenläufer | `Idle` | `Dualwield_Melee_Attack_Slice` |
| `archive_keeper.glb` | Hüter des Archivs | `Idle` | `Block` |

## Herkunft (Platzhalter)

KayKit Adventurers Character Pack 1.0 von Kay Lousberg, CC0
(siehe `KAYKIT_LICENSE.txt`, https://github.com/KayKit-Game-Assets/KayKit-Character-Pack-Adventures-1.0).
Gekürzt mit glTF-Transform: nur die zwei Clips oben, unbenutzte Waffen entfernt
(~300–360 KB pro Datei statt 3,6 MB).

## Eigene Figur einsetzen

1. Modell als `.glb` exportieren (Y oben, Füße auf 0, Blick Richtung +Z).
   Größe ist egal, die Bühne skaliert auf einheitliche Höhe.
2. Mindestens einen Loop-Clip (Idle) und einen kurzen Einmal-Clip (Geste) einbacken.
3. Datei hier ablegen und Clip-Namen in `hero-models.ts` eintragen.
4. Keine Draco/Meshopt-Kompression: die Tauri-CSP erlaubt kein WebAssembly.
5. Texturen in der `.glb` einbetten. three.js lädt sie über `fetch(blob:…)`, darum
   braucht die Tauri-CSP `blob:` in `connect-src`. Fehlt die Textur trotzdem,
   färbt die Bühne die Figur in `fallbackColor` der Klasse (`hero-models.ts`).
