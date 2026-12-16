import { STORY_BOSSES, type StoryBoss } from "@adv/content";
import {
  PERFORMANCE_BUDGETS,
  createRng,
  type EventBus,
  type Store,
} from "@adv/core";
import {
  absorbDamage,
  calculateHealAmount,
  calculateShieldAmount,
  calculateSpearDamage,
  rollBossAutoAttack,
  rollHeroAutoAttack,
} from "@adv/sim";

import { computeBonuses } from "./bonuses";
import type {
  BattleState,
  CombatLogEntry,
  FloatingText,
  GameState,
  SpellState,
} from "../state/game-state";
import type { CombatAnalyticsService } from "./combat-analytics-service";
import type { ResourceService } from "./resource-service";
import {
  createHeroService,
  resolveRewardItems,
  type HeroService,
} from "./hero-service";

export type StoryServiceDeps = {
  readonly eventBus?: EventBus;
  readonly combatAnalytics?: CombatAnalyticsService;
  readonly resources?: ResourceService;
};

export type StoryService = {
  getBosses(): readonly StoryBoss[];
  getCurrentBoss(): StoryBoss | null;
  getBossesForChapter(chapter: number): readonly StoryBoss[];
  selectChapter(chapter: number): void;
  markIntroSeen(): void;
  /** Without an id: the next story boss. With the id of a defeated boss: a training fight. */
  startBossFight(bossId?: number): boolean;
  getRepeatReward(boss: StoryBoss): { readonly exp: number; readonly particles: number };
  fleeBattle(): void;
  castSpell(spellId: SpellState["id"]): boolean;
  processBattleTick(deltaMs: number): void;
};

const DEFAULT_SPELLS: readonly SpellState[] = [
  {
    id: "spear",
    name: "Speer des Bundes",
    cooldown: 0,
    maxCooldown: 6000,
  },
  {
    id: "shield",
    name: "Schild der Vergessenen",
    cooldown: 0,
    maxCooldown: 10000,
  },
  {
    id: "heal",
    name: "Temporale Heilung",
    cooldown: 0,
    maxCooldown: 8000,
  },
];

let floatingSeq = 0;

/** Every n-th boss attack is a telegraphed heavy blow (warned one attack ahead). */
const HEAVY_BLOW_EVERY = 6;
const HEAVY_BLOW_MULT = 2.5;
/** Training fights pay this share of the first-victory reward. */
const REPEAT_REWARD_SHARE = 0.5;

/** Agility gives a chance for a second strike per attack (v2 balancing). */
function agilityExtraAttack(agility: number): number {
  return Math.min(0.35, Math.max(0, agility) * 0.003);
}

/** Lore bonus vs. mid- and end-of-chapter bosses (fights 5 and 10). */
function chapterBossMult(boss: { readonly id: number }, state: GameState): number {
  return boss.id % 5 === 0 ? computeBonuses(state).bossDamageMult : 1;
}

function pushLog(
  log: readonly CombatLogEntry[],
  entry: CombatLogEntry,
): CombatLogEntry[] {
  const next = [...log, entry];
  const max = PERFORMANCE_BUDGETS.maxCombatLog;
  return next.length > max ? next.slice(next.length - max) : next;
}

function pushFloat(
  texts: readonly FloatingText[],
  text: string,
  kind: FloatingText["kind"],
): FloatingText[] {
  floatingSeq += 1;
  const next = [
    ...texts,
    { id: `ft_${String(floatingSeq)}`, text, kind },
  ];
  const max = PERFORMANCE_BUDGETS.maxFloatingTexts;
  return next.length > max ? next.slice(next.length - max) : next;
}

export function createStoryService(
  store: Store<GameState>,
  heroService: HeroService = createHeroService(store),
  deps: StoryServiceDeps = {},
  random?: () => number,
): StoryService {
  const rng = createRng();
  const nextRandom = random ?? (() => rng.next());
  const { eventBus, combatAnalytics, resources } = deps;

  const recordHeroHit = (damage: number, isCrit: boolean): void => {
    combatAnalytics?.recordHit(damage, isCrit, "physical");
  };
  const getCurrentBoss = (): StoryBoss | null => {
    const progress = store.getState().hero.prestige.bossProgress;
    if (progress >= STORY_BOSSES.length) {
      return null;
    }
    return STORY_BOSSES[progress] ?? null;
  };

  const getRepeatReward = (boss: StoryBoss) => ({
    exp: Math.max(1, Math.floor(boss.reward.exp * REPEAT_REWARD_SHARE)),
    particles: Math.max(1, Math.floor(boss.reward.particles * REPEAT_REWARD_SHARE)),
  });

  const finishBattle = (
    victory: boolean,
    boss: StoryBoss,
    isRepeat = false,
  ): void => {
    store.setState((prev) => ({
      ...prev,
      story: {
        ...prev.story,
        battleInProgress: false,
        battle: null,
      },
    }));

    if (!victory) {
      eventBus?.publish("story:defeat", { boss });
      return;
    }

    if (isRepeat) {
      const reward = getRepeatReward(boss);
      resources?.addParticles(reward.particles);
      heroService.addExperience(reward.exp);
      eventBus?.publish("story:trainingWon", { boss, ...reward });
      combatAnalytics?.reset();
      return;
    }

    resources?.addParticles(boss.reward.particles);
    if (boss.reward.artifacts > 0) {
      resources?.addArtifacts(boss.reward.artifacts);
    }
    const rewards = resolveRewardItems(boss.reward.items);
    store.setState((prev) => ({
      ...prev,
      hero: {
        ...prev.hero,
        prestige: {
          bossProgress: prev.hero.prestige.bossProgress + 1,
          defeatedBosses: [...prev.hero.prestige.defeatedBosses, boss.id],
        },
        inventory: {
          equipment: [...prev.hero.inventory.equipment, ...rewards],
        },
      },
    }));
    heroService.addExperience(boss.reward.exp);
    eventBus?.publish("story:bossDefeated", { boss });
    combatAnalytics?.reset();
  };

  return {
    getBosses() {
      return STORY_BOSSES;
    },

    getCurrentBoss,

    getRepeatReward,

    getBossesForChapter(chapter) {
      return STORY_BOSSES.filter((boss) => boss.chapter === chapter);
    },

    selectChapter(chapter) {
      const safe = Math.min(10, Math.max(1, Math.floor(chapter)));
      store.setState((prev) => ({
        ...prev,
        story: { ...prev.story, selectedChapter: safe },
      }));
    },

    markIntroSeen() {
      store.setState((prev) => ({
        ...prev,
        story: { ...prev.story, storyFightsIntroSeen: true },
      }));
    },

    startBossFight(bossId) {
      const state = store.getState();
      if (state.story.battleInProgress) {
        return false;
      }
      let boss = getCurrentBoss();
      let isRepeat = false;
      if (bossId !== undefined) {
        const target = STORY_BOSSES.find((entry) => entry.id === bossId);
        if (!target) {
          return false;
        }
        if (state.hero.prestige.defeatedBosses.includes(target.id)) {
          boss = target;
          isRepeat = true;
        } else if (target.id !== boss?.id) {
          return false;
        }
      }
      if (!boss) {
        return false;
      }
      const combat = heroService.getCombatStats();
      const battle: BattleState = {
        heroHp: combat.maxHp,
        heroMaxHp: combat.maxHp,
        bossHp: boss.hp,
        bossMaxHp: boss.hp,
        boss,
        combatLog: [
          {
            text: isRepeat
              ? `Trainingskampf gegen ${boss.name}.`
              : `Der Kampf gegen ${boss.name} beginnt!`,
            type: "info",
          },
        ],
        spells: DEFAULT_SPELLS.map((spell) => ({ ...spell })),
        activeEffects: { shieldAmount: 0, isEnraged: false, bossTurn: 0, windup: false },
        floatingTexts: [],
        isRepeat,
      };
      store.setState((prev) => ({
        ...prev,
        story: {
          ...prev.story,
          battleInProgress: true,
          battle,
          selectedChapter: boss.chapter,
        },
      }));
      combatAnalytics?.reset();
      return true;
    },

    fleeBattle() {
      if (!store.getState().story.battleInProgress) {
        return;
      }
      store.setState((prev) => ({
        ...prev,
        story: {
          ...prev.story,
          battleInProgress: false,
          battle: null,
        },
      }));
    },

    castSpell(spellId) {
      const state = store.getState();
      const battle = state.story.battle;
      if (!state.story.battleInProgress || battle === null) {
        return false;
      }
      const spell = battle.spells.find((entry) => entry.id === spellId);
      if (!spell || spell.cooldown > 0) {
        return false;
      }

      const combat = heroService.getCombatStats();
      const damageMultiplier = state.hero.unlockedSkills.includes("warrior_2")
        ? 1.2
        : 1;

      let bossHp = battle.bossHp;
      let heroHp = battle.heroHp;
      let shieldAmount = battle.activeEffects.shieldAmount;
      let combatLog = [...battle.combatLog];
      let floatingTexts = [...battle.floatingTexts];
      let logMessage = "";

      if (spellId === "spear") {
        const damage = calculateSpearDamage(
          combat,
          battle.boss,
          damageMultiplier *
            chapterBossMult(battle.boss, state) *
            computeBonuses(state).spellDamageMult,
        );
        bossHp = Math.max(0, bossHp - damage);
        logMessage = `Speer des Bundes: ${String(damage)} Schaden.`;
        floatingTexts = pushFloat(floatingTexts, String(damage), "damage");
        recordHeroHit(damage, false);
      } else if (spellId === "shield") {
        shieldAmount = calculateShieldAmount(battle.heroMaxHp);
        logMessage = `Schild absorbiert bis zu ${String(shieldAmount)} Schaden.`;
        floatingTexts = pushFloat(floatingTexts, "Schild", "info");
      } else {
        const heal = calculateHealAmount(battle.heroMaxHp);
        heroHp = Math.min(battle.heroMaxHp, heroHp + heal);
        logMessage = `Heilung +${String(heal)} HP.`;
        floatingTexts = pushFloat(floatingTexts, `+${String(heal)}`, "heal");
      }

      combatLog = pushLog(combatLog, {
        text: logMessage,
        type: `spell-${spellId}`,
      });

      const nextBattle: BattleState = {
        ...battle,
        bossHp,
        heroHp,
        combatLog,
        floatingTexts,
        spells: battle.spells.map((entry) =>
          entry.id === spellId
            ? {
                ...entry,
                cooldown: Math.floor(
                  entry.maxCooldown * computeBonuses(state).cooldownMult,
                ),
              }
            : entry,
        ),
        activeEffects: {
          ...battle.activeEffects,
          shieldAmount,
        },
      };

      store.setState((prev) => ({
        ...prev,
        story: { ...prev.story, battle: nextBattle },
      }));

      if (bossHp <= 0) {
        finishBattle(true, battle.boss, battle.isRepeat === true);
      }
      return true;
    },

    processBattleTick(deltaMs) {
      const state = store.getState();
      const battle = state.story.battle;
      if (!state.story.battleInProgress || battle === null) {
        return;
      }

      const combat = heroService.getCombatStats();
      const damageMultiplier = state.hero.unlockedSkills.includes("warrior_2")
        ? 1.2
        : 1;

      const updatedSpells = battle.spells.map((spell) => ({
        ...spell,
        cooldown: Math.max(0, spell.cooldown - deltaMs),
      }));

      let combatLog = [...battle.combatLog];
      let floatingTexts = [...battle.floatingTexts];
      let heroHp = battle.heroHp;
      let bossHp = battle.bossHp;
      let shieldAmount = battle.activeEffects.shieldAmount;
      let isEnraged = battle.activeEffects.isEnraged;

      const bonuses = computeBonuses(state);
      const hitMult = damageMultiplier * chapterBossMult(battle.boss, state);
      const heroHit = rollHeroAutoAttack(
        combat,
        battle.boss,
        nextRandom,
        hitMult,
      );
      let heroDamage = heroHit.damage;
      if (
        nextRandom() <
        bonuses.extraAttackChance + agilityExtraAttack(combat.agility)
      ) {
        heroDamage += rollHeroAutoAttack(
          combat,
          battle.boss,
          nextRandom,
          hitMult,
        ).damage;
      }
      if (bonuses.hpRegenPerSec > 0) {
        heroHp = Math.min(
          battle.heroMaxHp,
          heroHp + Math.floor((battle.heroMaxHp * bonuses.hpRegenPerSec * deltaMs) / 1000),
        );
      }
      bossHp = Math.max(0, bossHp - heroDamage);
      combatLog = pushLog(combatLog, {
        text: `Du triffst ${battle.boss.name} für ${String(heroDamage)} Schaden.${heroHit.isCrit ? " (KRITISCH!)" : ""}`,
        type: heroHit.isCrit ? "crit" : "damage-deal",
      });
      floatingTexts = pushFloat(
        floatingTexts,
        String(heroDamage),
        heroHit.isCrit ? "crit" : "damage",
      );
      recordHeroHit(heroDamage, heroHit.isCrit);

      if (bossHp <= 0) {
        store.setState((prev) => ({
          ...prev,
          story: {
            ...prev.story,
            battle: {
              ...battle,
              heroHp,
              bossHp,
              combatLog,
              floatingTexts,
              spells: updatedSpells,
              activeEffects: { ...battle.activeEffects, shieldAmount, isEnraged },
            },
          },
        }));
        finishBattle(true, battle.boss, battle.isRepeat === true);
        return;
      }

      if (bossHp <= battle.boss.hp / 2 && !isEnraged) {
        isEnraged = true;
        combatLog = pushLog(combatLog, {
          text: `${battle.boss.name} gerät in Wut! (+50% Angriff)`,
          type: "enrage",
        });
      }

      const bossTurn = (battle.activeEffects.bossTurn ?? 0) + 1;
      const heavy = battle.activeEffects.windup === true;
      const windup = !heavy && bossTurn % HEAVY_BLOW_EVERY === HEAVY_BLOW_EVERY - 1;
      const rolled = rollBossAutoAttack(
        combat,
        battle.boss,
        nextRandom,
        isEnraged,
      );
      const bossHit = heavy && !rolled.dodged
        ? { ...rolled, damage: Math.floor(rolled.damage * HEAVY_BLOW_MULT) }
        : rolled;
      if (heavy) {
        combatLog = pushLog(combatLog, {
          text: `${battle.boss.name} entfesselt einen schweren Schlag!`,
          type: "enrage",
        });
      }
      if (bossHit.dodged) {
        combatLog = pushLog(combatLog, {
          text: `Du weichst dem Angriff von ${battle.boss.name} aus!`,
          type: "dodge",
        });
        floatingTexts = pushFloat(floatingTexts, "Miss", "miss");
      } else {
        const absorbed = absorbDamage(bossHit.damage, shieldAmount);
        shieldAmount = absorbed.remainingShield;
        if (bossHit.damage > absorbed.remainingDamage) {
          combatLog = pushLog(combatLog, {
            text: `Schild absorbiert ${String(bossHit.damage - absorbed.remainingDamage)} Schaden.`,
            type: "shield-absorb",
          });
        }
        if (absorbed.remainingDamage > 0) {
          heroHp = Math.max(0, heroHp - absorbed.remainingDamage);
          combatLog = pushLog(combatLog, {
            text: `${battle.boss.name} trifft dich für ${String(absorbed.remainingDamage)} Schaden.`,
            type: "damage-taken",
          });
          floatingTexts = pushFloat(
            floatingTexts,
            String(absorbed.remainingDamage),
            "damage",
          );
        }
      }

      if (windup) {
        combatLog = pushLog(combatLog, {
          text: `${battle.boss.name} holt zu einem schweren Schlag aus. Schild bereit!`,
          type: "windup",
        });
        floatingTexts = pushFloat(floatingTexts, "!", "info");
      }
      const nextEffects = { shieldAmount, isEnraged, bossTurn, windup };

      if (heroHp <= 0) {
        store.setState((prev) => ({
          ...prev,
          story: {
            ...prev.story,
            battle: {
              ...battle,
              heroHp,
              bossHp,
              combatLog,
              floatingTexts,
              spells: updatedSpells,
              activeEffects: nextEffects,
            },
          },
        }));
        finishBattle(false, battle.boss, battle.isRepeat === true);
        return;
      }

      store.setState((prev) => ({
        ...prev,
        story: {
          ...prev.story,
          battle: {
            ...battle,
            heroHp,
            bossHp,
            combatLog,
            floatingTexts,
            spells: updatedSpells,
            activeEffects: nextEffects,
          },
        },
      }));
    },
  };
}
