import {
  ARCHIVE_WEAVINGS,
  PRESTIGE,
  weavingCost,
  type WeavingDefinition,
  type WeavingId,
} from "@adv/content";
import type { EventBus, Store } from "@adv/core";
import { createDefaultLibrarySave } from "@adv/protocol";
import { calculatePrestigeCurrency } from "@adv/sim";

import type { GameState } from "../state/game-state";
import { weavingLevel } from "./bonuses";

export type WeavingView = WeavingDefinition & {
  readonly level: number;
  readonly cost: number;
};

export type ArchiveService = {
  getWeavings(): readonly WeavingView[];
  weave(id: WeavingId): boolean;
  /** Bosses defeated vs. bosses needed for the first Verewigung. */
  isPrestigeUnlocked(): boolean;
  /** Ewige Mneme a Verewigung right now would grant. */
  getPrestigeGain(): number;
  /** Mneme (this run) needed for the next Ewige Mneme. */
  getNextPrestigeThreshold(): number;
  prestige(): boolean;
};

export function createArchiveService(
  store: Store<GameState>,
  eventBus: EventBus,
): ArchiveService {
  const runMneme = (): bigint => store.getState().resources.totalMnemeFragmente;

  const service: ArchiveService = {
    getWeavings() {
      const state = store.getState();
      return ARCHIVE_WEAVINGS.map((def) => {
        const level = weavingLevel(state, def.id);
        return { ...def, level, cost: weavingCost(def, level) };
      });
    },

    weave(id) {
      const def = ARCHIVE_WEAVINGS.find((entry) => entry.id === id);
      if (!def) {
        return false;
      }
      const state = store.getState();
      const level = weavingLevel(state, id);
      const cost = BigInt(weavingCost(def, level));
      if (state.resources.mnemeFragmente < cost) {
        return false;
      }
      store.setState((prev) => ({
        ...prev,
        resources: {
          ...prev.resources,
          mnemeFragmente: prev.resources.mnemeFragmente - cost,
        },
        progression: {
          ...prev.progression,
          weaving: { ...prev.progression.weaving, [id]: level + 1 },
        },
      }));
      eventBus.publish("archive:woven", { id, level: level + 1 });
      return true;
    },

    isPrestigeUnlocked() {
      return (
        store.getState().hero.prestige.bossProgress >= PRESTIGE.UNLOCK_BOSS
      );
    },

    getPrestigeGain() {
      return calculatePrestigeCurrency(runMneme(), PRESTIGE.MNEME_THRESHOLD);
    },

    getNextPrestigeThreshold() {
      const next = service.getPrestigeGain() + 1;
      return next * next * PRESTIGE.MNEME_THRESHOLD;
    },

    prestige() {
      if (!service.isPrestigeUnlocked()) {
        return false;
      }
      const gain = service.getPrestigeGain();
      if (gain <= 0) {
        return false;
      }
      store.setState((prev) => ({
        ...prev,
        resources: {
          ...prev.resources,
          particles: 0n,
          mnemeFragmente: 0n,
          totalMnemeFragmente: 0n,
          ewigeMneme: prev.resources.ewigeMneme + BigInt(gain),
        },
        idleGenerators: {
          gedankenArchiv: {
            ...prev.idleGenerators.gedankenArchiv,
            level: 0,
          },
        },
        gather: { ...prev.gather, clickPowerLevel: 0 },
        library: createDefaultLibrarySave(),
        progression: {
          ...prev.progression,
          weaving: {},
          prestigeCount: prev.progression.prestigeCount + 1,
        },
      }));
      eventBus.publish("archive:prestige", { gain });
      return true;
    },
  };

  return service;
}
