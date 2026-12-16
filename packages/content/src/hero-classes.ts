import type { HeroClassOption } from "./types";

/**
 * The four classes differ in start attributes and in one permanent bonus
 * each, so the choice shapes how a run plays (v2 balancing, ADR 0004).
 */
export const HERO_CLASSES = [
  {
    id: "light_warrior",
    titleDe: "Krieger des Lichts",
    titleEn: "Warrior of Light",
    avatar: "light_warrior",
    baseStats: { attack: 6, defense: 5, agility: 2, stamina: 7 },
    bonus: { maxHpMult: 1.15, defenseMult: 1.1 },
    descDe: "Steht in der ersten Reihe und hält aus, wo andere fallen.",
    descEn: "Holds the front line and endures where others fall.",
    perksDe: ["+15 % Lebenspunkte", "+10 % Rüstung"],
    perksEn: ["+15% hit points", "+10% defence"],
  },
  {
    id: "archmage",
    titleDe: "Erzmagier",
    titleEn: "Archmage",
    avatar: "archmage",
    baseStats: { attack: 7, defense: 2, agility: 4, stamina: 5 },
    bonus: { spellDamageMult: 1.5, cooldownMult: 0.85 },
    descDe: "Lenkt die Zauber des Bundes mit fremder Wucht.",
    descEn: "Wields the spells of the covenant with uncanny force.",
    perksDe: ["+50 % Zauberschaden", "−15 % Abklingzeit"],
    perksEn: ["+50% spell damage", "−15% cooldowns"],
  },
  {
    id: "shadow_runner",
    titleDe: "Schattenläufer",
    titleEn: "Shadow Runner",
    avatar: "shadow_runner",
    baseStats: { attack: 6, defense: 2, agility: 7, stamina: 4 },
    bonus: { critChanceAdd: 8, extraAttackAdd: 0.1 },
    descDe: "Schnell, ungesehen, tödlich in der Lücke der Deckung.",
    descEn: "Fast, unseen, deadly in the gap of a guard.",
    perksDe: ["+8 % kritische Treffer", "+10 % Zweitschlag"],
    perksEn: ["+8% critical chance", "+10% second strike"],
  },
  {
    id: "archive_keeper",
    titleDe: "Hüter des Archivs",
    titleEn: "Archive Keeper",
    avatar: "archive_keeper",
    baseStats: { attack: 5, defense: 3, agility: 4, stamina: 6 },
    bonus: { clickMult: 1.25, mnemeMult: 1.2, clanMult: 1.1 },
    descDe: "Kennt jedes Regal. Das Archiv wächst unter seiner Hand schneller.",
    descEn: "Knows every shelf. The archive grows faster in their care.",
    perksDe: ["+25 % Partikel pro Klick", "+20 % Mneme", "+10 % Clan-Ertrag"],
    perksEn: ["+25% particles per click", "+20% Mneme", "+10% clan yield"],
  },
] as const satisfies readonly HeroClassOption[];

export function getHeroClass(id: string): HeroClassOption | undefined {
  return HERO_CLASSES.find((entry) => entry.id === id || entry.avatar === id);
}
