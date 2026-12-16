import { CHAPTER_FIGHT_NAMES, STORY_BOSSES, type HeroClassId } from "@adv/content";
import { calculateGatherPower, calculateGatherUpgradeCost } from "@adv/sim";
import { afterEach, describe, expect, it } from "vitest";

function bossAt(index: number) {
  const boss = STORY_BOSSES[index];
  if (!boss) {
    throw new Error(`no boss at ${String(index)}`);
  }
  return boss;
}

import { computeBonuses } from "./bonuses";
import { createGameSession } from "./game-session";
import { createMemorySaveStorage } from "./save-storage";

describe("v2 balancing: economy, combat, classes", () => {
  const sessions: Array<ReturnType<typeof createGameSession>> = [];

  afterEach(() => {
    for (const session of sessions) {
      session.destroy();
    }
    sessions.length = 0;
  });

  async function boot(classId: HeroClassId = "light_warrior") {
    const session = createGameSession({
      storage: createMemorySaveStorage(),
      useIndexedDb: false,
      autosaveMs: 60_000,
    });
    sessions.push(session);
    await session.boot();
    session.hero.createHero({ name: "Tester", classId });
    return session;
  }

  it("click income grows slower than its upgrade cost", () => {
    const clicksFor = (level: number) =>
      calculateGatherUpgradeCost(level) / calculateGatherPower(level);
    expect(clicksFor(20)).toBeGreaterThan(clicksFor(10));
    expect(clicksFor(10)).toBeGreaterThan(clicksFor(1));
    // v1 doubled per level: a single click at level 14 paid the next upgrade.
    expect(clicksFor(14)).toBeGreaterThan(100);
  });

  it("boss curve stays within reach and regular foes have fixed names", () => {
    const hpGrowth = bossAt(90).hp / bossAt(0).hp;
    expect(hpGrowth).toBeLessThan(40 * Math.pow(1.6, 9) / 40);
    for (let chapter = 1; chapter <= 10; chapter += 1) {
      const names = STORY_BOSSES.filter((boss) => boss.chapter === chapter).map(
        (boss) => boss.name,
      );
      expect(new Set(names).size).toBe(10);
      expect(names.some((name) => /\s(I|II|III|IV)$/.test(name))).toBe(false);
    }
    expect(CHAPTER_FIGHT_NAMES).toHaveLength(10);
    for (const boss of STORY_BOSSES) {
      expect(boss.reward.particles).toBeGreaterThan(0);
    }
  });

  it("classes set start attributes and grant their bonus", async () => {
    const warrior = await boot("light_warrior");
    expect(warrior.store.getState().hero.baseStats).toEqual({
      attack: 6,
      defense: 5,
      agility: 2,
      stamina: 7,
    });
    expect(computeBonuses(warrior.store.getState()).maxHpMult).toBeGreaterThan(1.1);

    const mage = await boot("archmage");
    expect(computeBonuses(mage.store.getState()).spellDamageMult).toBe(1.5);

    const keeper = await boot("archive_keeper");
    expect(computeBonuses(keeper.store.getState()).clickMult).toBeCloseTo(1.25);
  });

  it("a victory pays particles and a training fight pays half without progress", async () => {
    const session = await boot();
    const boss = bossAt(0);
    session.hero.addExperience(5000);
    expect(session.story.startBossFight()).toBe(true);
    for (let i = 0; i < 200 && session.store.getState().story.battleInProgress; i += 1) {
      session.story.processBattleTick(500);
    }
    const afterWin = session.store.getState();
    expect(afterWin.hero.prestige.bossProgress).toBe(1);
    expect(Number(afterWin.resources.particles)).toBe(boss.reward.particles);

    // Training: only defeated bosses, half reward, no progress.
    expect(session.story.startBossFight(bossAt(5).id)).toBe(false);
    expect(session.story.startBossFight(boss.id)).toBe(true);
    expect(session.store.getState().story.battle?.isRepeat).toBe(true);
    for (let i = 0; i < 200 && session.store.getState().story.battleInProgress; i += 1) {
      session.story.processBattleTick(500);
    }
    const afterTraining = session.store.getState();
    expect(afterTraining.hero.prestige.bossProgress).toBe(1);
    expect(Number(afterTraining.resources.particles)).toBe(
      boss.reward.particles + session.story.getRepeatReward(boss).particles,
    );
  });

  it("the boss warns one attack before a heavy blow", async () => {
    const session = await boot();
    session.store.setState((prev) => ({
      ...prev,
      hero: {
        ...prev.hero,
        baseStats: { attack: 1, defense: 0, agility: 0, stamina: 500 },
      },
    }));
    expect(session.story.startBossFight()).toBe(true);
    const seen: boolean[] = [];
    for (let i = 0; i < 6; i += 1) {
      session.story.processBattleTick(500);
      seen.push(session.store.getState().story.battle?.activeEffects.windup === true);
    }
    expect(seen).toEqual([false, false, false, false, true, false]);
  });

  it("the second ring slot opens only after the Pazifist anomaly", async () => {
    const session = await boot();
    const ring = {
      id: "r1",
      name: "Ring A",
      slot: "ring",
      rarity: "common",
      level: 1,
      stats: { attack: 1, defense: 0, agility: 0, stamina: 0 },
    };
    session.store.setState((prev) => ({
      ...prev,
      hero: {
        ...prev.hero,
        inventory: {
          equipment: [ring, { ...ring, id: "r2", name: "Ring B" }],
        },
      },
    }));
    session.hero.equipFromInventory("r1");
    session.hero.equipFromInventory("r2");
    expect(session.store.getState().hero.equipment.ring2).toBeNull();

    session.store.setState((prev) => ({
      ...prev,
      challenges: { ...prev.challenges, pacifistUnlocked: true },
    }));
    session.hero.equipFromInventory("r1");
    expect(session.store.getState().hero.equipment.ring2?.id).toBe("r1");
  });
});
