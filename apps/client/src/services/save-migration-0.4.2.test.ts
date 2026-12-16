import { readFileSync } from "node:fs";

import { afterEach, describe, expect, it } from "vitest";

import { createGameSession } from "./game-session";
import { createMemorySaveStorage } from "./save-storage";
import { createSaveStore, DEFAULT_SAVE_KEY } from "./save-store";

/**
 * Real save envelope written by the 0.4.2-alpha client (light warrior, level 17,
 * talents, clan, two rings, inventory, seven bosses). The save payload has
 * not changed between 0.4.0 and 0.4.2, so this covers every released 0.4.x save.
 */
const legacyEnvelope: unknown = JSON.parse(
  readFileSync(new URL("./__fixtures__/save-0.4.2-alpha.json", import.meta.url), "utf8"),
);

describe("saves from 0.4.2-alpha load in the current client", () => {
  const sessions: Array<ReturnType<typeof createGameSession>> = [];
  afterEach(() => {
    for (const session of sessions) session.destroy();
    sessions.length = 0;
  });

  async function bootLegacy() {
    const storage = createMemorySaveStorage({
      [DEFAULT_SAVE_KEY]: structuredClone(legacyEnvelope),
    });
    const savedAt = (legacyEnvelope as { savedAt: number }).savedAt;
    const session = createGameSession({
      storage,
      useIndexedDb: false,
      autosaveMs: 600_000,
      now: () => savedAt + 60_000,
    });
    sessions.push(session);
    await session.boot();
    return { session, storage };
  }

  it("parses through the save store without error", async () => {
    const store = createSaveStore(
      createMemorySaveStorage({ [DEFAULT_SAVE_KEY]: structuredClone(legacyEnvelope) }),
    );
    const loaded = await store.load();
    expect(loaded.ok).toBe(true);
    if (loaded.ok) {
      expect(loaded.value).not.toBeNull();
      expect(loaded.value?.progression).toEqual({
        weaving: {},
        prestigeCount: 0,
        loreChoices: {},
        expeditionsCompleted: 0,
      });
    }
  });

  it("keeps hero, gear, talents, clan and boss progress", async () => {
    const { session } = await bootLegacy();
    const state = session.store.getState();
    expect(state.hero.created).toBe(true);
    expect(state.hero.name).toBe("Veteran");
    expect(state.hero.level).toBe(17);
    expect(state.hero.equipment.weapon?.id).toBe("w1");
    expect(state.hero.equipment.ring?.id).toBe("r1");
    // Ring 2 is now gated by the Pacifist anomaly, but an equipped ring stays.
    expect(state.hero.equipment.ring2?.id).toBe("r2");
    expect(state.hero.inventory.equipment.map((i) => i.id)).toEqual(["i1", "i2"]);
    expect(state.hero.prestige.bossProgress).toBe(7);
    expect(state.talents.allocatedNodeIds.length).toBeGreaterThan(0);
    // 0.4.2 stored 0 points; they are now re-derived from the hero level.
    expect(state.talents.points).toBeGreaterThan(0);
    expect(state.clan.members.length).toBe(2);
    expect(Number(state.resources.totalParticles)).toBeGreaterThanOrEqual(50_000);
    expect(session.hero.getCombatStats().attack).toBeGreaterThan(0);
  });

  it("plays on and round-trips with the new progression data", async () => {
    const { session, storage } = await bootLegacy();
    session.resources.addMnemeFragmente(1_000);
    expect(session.archive.weave("blade")).toBe(true);
    expect(await session.saveNow()).toBe(true);

    const reloaded = await createSaveStore(storage).load();
    expect(reloaded.ok).toBe(true);
    if (reloaded.ok) {
      expect(reloaded.value?.progression.weaving["blade"]).toBe(1);
      expect(reloaded.value?.hero.name).toBe("Veteran");
      expect(reloaded.value?.hero.equipment.ring2?.id).toBe("r2");
    }
  });
});
