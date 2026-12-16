import { validatePhase2SavePayload } from "@adv/protocol";
import { afterEach, describe, expect, it } from "vitest";

import { gameStateFromPayload, gameStateToPayload } from "../state/game-state";
import { createGameSession } from "./game-session";
import { createMemorySaveStorage } from "./save-storage";

describe("archive progression: quests, weaving, talents, prestige", () => {
  const sessions: Array<ReturnType<typeof createGameSession>> = [];

  afterEach(() => {
    for (const session of sessions) {
      session.destroy();
    }
    sessions.length = 0;
  });

  async function boot() {
    const session = createGameSession({
      storage: createMemorySaveStorage(),
      useIndexedDb: false,
      autosaveMs: 60_000,
    });
    sessions.push(session);
    await session.boot();
    session.hero.createHero({ name: "Tester", classId: "archmage" });
    return session;
  }

  it("main quest 1 counts total particles and quest 2 completes on recruit", async () => {
    const session = await boot();
    session.resources.addParticles(60);
    session.gather.upgradeClickPower();
    expect(session.quests.getCurrentQuest()?.id).toBe("q1");
    expect(session.quests.isCurrentQuestComplete()).toBe(true);
    expect(session.quests.claimReward()).toBe(true);

    expect(session.quests.getCurrentQuest()?.id).toBe("q2");
    expect(session.quests.isCurrentQuestComplete()).toBe(false);
    expect(session.clan.recruitMember("collector")).toBe(true);
    expect(session.quests.isCurrentQuestComplete()).toBe(true);
  });

  it("weaving spends Mneme and raises hero attack", async () => {
    const session = await boot();
    const before = session.hero.getCombatStats().attack;
    session.resources.addMnemeFragmente(1000);
    expect(session.archive.weave("blade")).toBe(true);
    expect(session.archive.weave("blade")).toBe(true);
    const after = session.hero.getCombatStats().attack;
    expect(after).toBeGreaterThan(before);
    expect(session.store.getState().progression.weaving["blade"]).toBe(2);
    expect(session.store.getState().resources.mnemeFragmente).toBe(1000n - 50n - 80n);
  });

  it("talents grant points on level-up and change combat stats", async () => {
    const session = await boot();
    const startPoints = session.talents.getAvailablePoints();
    session.hero.addExperience(500);
    session.eventBus.publish("story:bossDefeated", {});
    expect(session.talents.getAvailablePoints()).toBeGreaterThan(startPoints);
    const before = session.hero.getCombatStats().attack;
    session.hero.spendStatPoint("attack");
    session.hero.spendStatPoint("attack");
    session.hero.spendStatPoint("attack");
    session.hero.spendStatPoint("attack");
    session.hero.spendStatPoint("attack");
    const baseline = session.hero.getCombatStats().attack;
    expect(baseline).toBeGreaterThan(before);
    expect(session.talents.allocateNode("str_1")).toBe(true);
    expect(session.hero.getCombatStats().attack).toBeGreaterThanOrEqual(baseline);
    expect(session.hero.getCombatStats().maxHp).toBeGreaterThan(0);
  });

  it("prestige needs boss 20, then resets the run and grants Ewige Mneme", async () => {
    const session = await boot();
    session.resources.addMnemeFragmente(40_000);
    session.resources.addParticles(5000);
    expect(session.archive.isPrestigeUnlocked()).toBe(false);
    expect(session.archive.prestige()).toBe(false);

    session.store.setState((prev) => ({
      ...prev,
      hero: {
        ...prev.hero,
        prestige: { ...prev.hero.prestige, bossProgress: 20 },
      },
      gather: { ...prev.gather, clickPowerLevel: 5 },
    }));
    expect(session.archive.getPrestigeGain()).toBe(2);
    const hpBefore = session.hero.getCombatStats().maxHp;
    expect(session.archive.prestige()).toBe(true);

    const state = session.store.getState();
    expect(state.resources.ewigeMneme).toBe(2n);
    expect(state.resources.particles).toBe(0n);
    expect(state.resources.mnemeFragmente).toBe(0n);
    expect(state.gather.clickPowerLevel).toBe(0);
    expect(state.hero.prestige.bossProgress).toBe(20);
    expect(state.progression.prestigeCount).toBe(1);
    expect(session.hero.getCombatStats().maxHp).toBeGreaterThan(hpBefore);
  });

  it("progression survives a save round-trip and old saves get defaults", async () => {
    const session = await boot();
    session.resources.addMnemeFragmente(500);
    session.archive.weave("hand");
    const payload = gameStateToPayload(session.store.getState());
    const parsed = validatePhase2SavePayload(JSON.parse(JSON.stringify(payload)));
    expect(parsed.ok).toBe(true);
    if (parsed.ok) {
      expect(gameStateFromPayload(parsed.value).progression.weaving["hand"]).toBe(1);
    }

    const legacy = JSON.parse(JSON.stringify(payload)) as Record<string, unknown>;
    delete legacy["progression"];
    const legacyParsed = validatePhase2SavePayload(legacy);
    expect(legacyParsed.ok).toBe(true);
    if (legacyParsed.ok) {
      expect(legacyParsed.value.progression.prestigeCount).toBe(0);
    }
  });
});
