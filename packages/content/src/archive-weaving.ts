/**
 * Archive progression: Mneme is spent on "woven memories" (permanent run
 * bonuses), and a Verewigung (prestige) converts the run's Mneme into
 * Ewige Mneme. Decided with the project owner on 2026-12-16.
 */
export type WeavingId = "blade" | "will" | "hand" | "bond";

export type WeavingDefinition = {
  readonly id: WeavingId;
  readonly nameDe: string;
  readonly nameEn: string;
  readonly descDe: string;
  readonly descEn: string;
  /** Bonus per level as a fraction (0.1 = +10 %). */
  readonly perLevel: number;
  readonly baseCost: number;
  readonly costMultiplier: number;
};

export const ARCHIVE_WEAVINGS: readonly WeavingDefinition[] = [
  {
    id: "blade",
    nameDe: "Klinge der Erinnerung",
    nameEn: "Blade of Memory",
    descDe: "+10 % Angriff pro Stufe",
    descEn: "+10% attack per level",
    perLevel: 0.1,
    baseCost: 50,
    costMultiplier: 1.6,
  },
  {
    id: "will",
    nameDe: "Wille des Archivs",
    nameEn: "Will of the Archive",
    descDe: "+10 % Lebenspunkte pro Stufe",
    descEn: "+10% hit points per level",
    perLevel: 0.1,
    baseCost: 50,
    costMultiplier: 1.6,
  },
  {
    id: "hand",
    nameDe: "Hand des Sammlers",
    nameEn: "Collector's Hand",
    descDe: "+25 % Partikel pro Klick pro Stufe",
    descEn: "+25% particles per click per level",
    perLevel: 0.25,
    baseCost: 30,
    costMultiplier: 1.5,
  },
  {
    id: "bond",
    nameDe: "Band des Bundes",
    nameEn: "Bond of the Alliance",
    descDe: "+20 % Clan-Ertrag pro Stufe",
    descEn: "+20% clan yield per level",
    perLevel: 0.2,
    baseCost: 40,
    costMultiplier: 1.5,
  },
] as const;

export const PRESTIGE = {
  /** Bosses that must be defeated before the first Verewigung. */
  UNLOCK_BOSS: 20,
  /** Ewige Mneme = floor(sqrt(run Mneme / THRESHOLD)). */
  MNEME_THRESHOLD: 10000,
  /** Combat power (attack + hit points) per Ewige Mneme. */
  COMBAT_BONUS: 0.05,
} as const;

export function weavingCost(def: WeavingDefinition, level: number): number {
  return Math.floor(def.baseCost * Math.pow(def.costMultiplier, Math.max(0, level)));
}
