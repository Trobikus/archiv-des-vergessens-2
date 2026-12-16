import {
  ARCHIVE_WEAVINGS,
  getHeroClass,
  LORE_NODES,
  PRESTIGE,
  TALENT_NODES,
  type WeavingId,
} from "@adv/content";

import type { GameState } from "../state/game-state";

/**
 * Every permanent player bonus in one place: talents, woven memories,
 * Ewige Mneme (prestige) and the Kodex lore choices. Multipliers are
 * factors (1 = no change), `*Add` values are percentage points.
 */
export type PlayerBonuses = {
  readonly damageMult: number;
  readonly maxHpMult: number;
  readonly defenseMult: number;
  readonly critChanceAdd: number;
  readonly critDamageAdd: number;
  /** Chance (0..1) for an extra hero attack per combat tick. */
  readonly extraAttackChance: number;
  /** Max-HP fraction regenerated per second in combat. */
  readonly hpRegenPerSec: number;
  readonly cooldownMult: number;
  /** Spell damage factor (class bonus). */
  readonly spellDamageMult: number;
  readonly bossDamageMult: number;
  readonly xpMult: number;
  readonly mnemeMult: number;
  readonly clickMult: number;
  readonly clanMult: number;
  readonly relicMult: number;
  readonly expeditionSpeedMult: number;
  readonly forgeQualityMult: number;
};

type TalentTotals = Record<string, number>;

function talentTotals(state: GameState): TalentTotals {
  const totals: TalentTotals = {};
  for (const id of state.talents.allocatedNodeIds) {
    const node = (TALENT_NODES as Record<string, { stats: Record<string, number> } | undefined>)[id];
    if (!node) {
      continue;
    }
    for (const [key, value] of Object.entries(node.stats)) {
      totals[key] = (totals[key] ?? 0) + value;
    }
  }
  return totals;
}

function loreEffects(state: GameState): Record<string, number> {
  const out: Record<string, number> = {};
  for (const [nodeId, choiceId] of Object.entries(state.progression.loreChoices)) {
    const node = (LORE_NODES as Record<string, { choices: readonly { id: string; effects: Record<string, number> }[] } | undefined>)[nodeId];
    const choice = node?.choices.find((entry) => entry.id === choiceId);
    if (!choice) {
      continue;
    }
    for (const [key, value] of Object.entries(choice.effects)) {
      out[key] = (out[key] ?? 1) * value;
    }
  }
  return out;
}

export function weavingLevel(state: GameState, id: WeavingId): number {
  return state.progression.weaving[id] ?? 0;
}

function weavingBonus(state: GameState, id: WeavingId): number {
  const def = ARCHIVE_WEAVINGS.find((entry) => entry.id === id);
  return def ? def.perLevel * weavingLevel(state, id) : 0;
}

export function computeBonuses(state: GameState): PlayerBonuses {
  const t = talentTotals(state);
  const lore = loreEffects(state);
  const pct = (key: string): number => (t[key] ?? 0) / 100;
  const ewige = Number(state.resources.ewigeMneme);
  const prestigeCombat = 1 + ewige * PRESTIGE.COMBAT_BONUS;
  const cls = getHeroClass(state.hero.avatar)?.bonus ?? {};

  return {
    damageMult:
      (1 + pct("damagePercent")) *
      (1 + weavingBonus(state, "blade")) *
      (cls.damageMult ?? 1) *
      prestigeCombat,
    maxHpMult:
      (1 + pct("maxHpPercent")) *
      (1 + weavingBonus(state, "will")) *
      (cls.maxHpMult ?? 1) *
      prestigeCombat,
    defenseMult: (1 + pct("defensePercent")) * (cls.defenseMult ?? 1),
    critChanceAdd: (t["critChancePercent"] ?? 0) + (cls.critChanceAdd ?? 0),
    critDamageAdd: t["critMultiplierPercent"] ?? 0,
    extraAttackChance: Math.min(
      1,
      pct("attackSpeedPercent") + (cls.extraAttackAdd ?? 0),
    ),
    hpRegenPerSec: pct("hpRegenPercent"),
    cooldownMult: Math.max(
      0.5,
      (1 - pct("cooldownReductionPercent")) * (cls.cooldownMult ?? 1),
    ),
    spellDamageMult: cls.spellDamageMult ?? 1,
    bossDamageMult: lore["bossDamageMultiplier"] ?? 1,
    xpMult: (1 + pct("xpGainPercent")) * (lore["expMultiplier"] ?? 1),
    mnemeMult: (1 + pct("mnemeGainPercent")) * (cls.mnemeMult ?? 1),
    clickMult:
      (1 + weavingBonus(state, "hand")) *
      (lore["particlesMultiplier"] ?? 1) *
      (cls.clickMult ?? 1),
    clanMult: (1 + weavingBonus(state, "bond")) * (cls.clanMult ?? 1),
    relicMult: lore["relicsMultiplier"] ?? 1,
    expeditionSpeedMult: lore["expeditionSpeedMultiplier"] ?? 1,
    forgeQualityMult: lore["forgeQualityMultiplier"] ?? 1,
  };
}
