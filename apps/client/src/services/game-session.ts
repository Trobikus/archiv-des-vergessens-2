import {
  createEventBus,
  createFrameBudgetMonitor,
  createLogger,
  createStore,
  createTicker,
  type EventBus,
  type FrameBudgetMonitor,
  type Store,
  type Ticker,
  type TickPayload,
} from "@adv/core";
import { CONFIG } from "@adv/sim";

import {
  createInitialGameState,
  type GameState,
  type OfflineReport,
} from "../state/game-state";
import {
  createAccountVaultService,
  type AccountVaultService,
} from "./account-vault-service";
import {
  createAchievementService,
  type AchievementService,
} from "./achievement-service";
import {
  createBootProgressReporter,
  type BootProgressListener,
} from "./boot-progress";
import {
  createChallengeService,
  type ChallengeService,
} from "./challenge-service";
import { createArchiveService, type ArchiveService } from "./archive-service";
import { createClanService, type ClanService } from "./clan-service";
import {
  createCodexService,
  type CodexService,
} from "./codex-service";
import {
  createCombatAnalyticsService,
  type CombatAnalyticsService,
} from "./combat-analytics-service";
import {
  createCraftingService,
  type CraftingService,
} from "./crafting-service";
import {
  createDailyRewardService,
  type DailyRewardService,
} from "./daily-reward-service";
import { createDialogService, type DialogService } from "./dialog-service";
import { createForgeService, type ForgeService } from "./forge-service";
import { createGatherService, type GatherService } from "./gather-service";
import { createHeroService, type HeroService } from "./hero-service";
import { createIdleService, type IdleService } from "./idle-service";
import { createI18nService, type I18nService } from "./i18n-service";
import { createLibraryService, type LibraryService } from "./library-service";
import {
  createOfflineProgressService,
  type OfflineProgressService,
} from "./offline-progress-service";
import {
  createRelicHuntService,
  type RelicHuntService,
} from "./relic-hunt-service";
import { createQuestService, type QuestService } from "./quest-service";
import { createResourceService, type ResourceService } from "./resource-service";
import {
  createIndexedDbSaveStorage,
  createMemorySaveStorage,
  type SaveStorage,
} from "./save-storage";
import { createSaveStore, type SaveStore } from "./save-store";
import { claimLegacySave, getSaveOwner, saveKeyFor } from "./save-owner";
import {
  createStoryBranchService,
  type StoryBranchService,
} from "./story-branch-service";
import { createStoryService, type StoryService } from "./story-service";
import { createTalentService, type TalentService } from "./talent-service";
import {
  createTutorialService,
  type TutorialService,
} from "./tutorial-service";

const log = createLogger("game-session");

export type GameSession = {
  readonly store: Store<GameState>;
  readonly eventBus: EventBus;
  readonly resources: ResourceService;
  readonly idle: IdleService;
  readonly gather: GatherService;
  readonly offline: OfflineProgressService;
  readonly hero: HeroService;
  readonly story: StoryService;
  readonly storyBranch: StoryBranchService;
  readonly dialog: DialogService;
  readonly codex: CodexService;
  readonly relicHunt: RelicHuntService;
  readonly accountVault: AccountVaultService;
  readonly combatAnalytics: CombatAnalyticsService;
  readonly tutorial: TutorialService;
  readonly quests: QuestService;
  readonly achievements: AchievementService;
  readonly dailyRewards: DailyRewardService;
  readonly forge: ForgeService;
  readonly crafting: CraftingService;
  readonly library: LibraryService;
  readonly talents: TalentService;
  readonly challenges: ChallengeService;
  readonly clan: ClanService;
  readonly archive: ArchiveService;
  readonly i18n: I18nService;
  readonly saves: SaveStore;
  boot(onProgress?: BootProgressListener): Promise<OfflineReport | null>;
  saveNow(): Promise<boolean>;
  /** Load the IndexedDB slot for the local player identity. */
  reloadActiveSave(): Promise<boolean>;
  resetProgress(): Promise<void>;
  quitGame(): Promise<void>;
  dismissOfflineReport(): void;
  destroy(): void;
};

export type GameSessionOptions = {
  readonly storage?: SaveStorage;
  readonly now?: () => number;
  readonly autosaveMs?: number;
  readonly useIndexedDb?: boolean;
  /** Pseudonymous player id owning the saves; defaults to the account confirmed at start. */
  readonly saveOwner?: string | null;
};

function defaultStorage(useIndexedDb: boolean): SaveStorage {
  if (useIndexedDb && typeof indexedDB !== "undefined") {
    return createIndexedDbSaveStorage();
  }
  return createMemorySaveStorage();
}

function yieldToUi(): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, 0);
  });
}

export function createGameSession(
  options: GameSessionOptions = {},
): GameSession {
  const nowFn = options.now ?? Date.now;
  const saveOwner = options.saveOwner ?? getSaveOwner();
  const storage =
    options.storage ?? defaultStorage(options.useIndexedDb !== false);
  const store = createStore<GameState>({
    initialState: createInitialGameState(nowFn()),
  });
  const eventBus = createEventBus();
  const resources = createResourceService(store);
  const library = createLibraryService(store, eventBus, resources);
  const idle = createIdleService(store, resources);
  const gather = createGatherService(store, resources, library, {
    onGather: () => {
      eventBus.publish("quest:manualGather", {});
    },
  });
  const offline = createOfflineProgressService(store, resources);
  const hero = createHeroService(store);
  const forge = createForgeService(store, eventBus, resources, hero, library);
  const crafting = createCraftingService(
    store,
    eventBus,
    resources,
    hero,
    forge,
    library,
  );
  const quests = createQuestService(store, eventBus, resources, hero);
  const achievements = createAchievementService(
    store,
    eventBus,
    resources,
    hero,
  );
  const dailyRewards = createDailyRewardService(
    store,
    eventBus,
    resources,
    hero,
  );
  const talents = createTalentService(store, eventBus);
  const challenges = createChallengeService(store, eventBus, hero);
  const combatAnalytics = createCombatAnalyticsService(eventBus);
  const story = createStoryService(store, hero, {
    eventBus,
    combatAnalytics,
    resources,
  });
  const storyBranch = createStoryBranchService(store, eventBus, hero);
  const dialog = createDialogService(eventBus);
  const codex = createCodexService(store, eventBus);
  const relicHunt = createRelicHuntService(store, eventBus, resources, hero);
  const accountVault = createAccountVaultService(store, eventBus);
  const tutorial = createTutorialService(store, eventBus);
  const clan = createClanService(store, eventBus, resources, library);
  const archive = createArchiveService(store, eventBus);
  const i18n = createI18nService(store);
  // Talent points follow the hero level live, not only on boot.
  const syncTalents = (): void => {
    talents.syncPointsFromHeroLevel();
  };
  eventBus.subscribe("story:bossDefeated", syncTalents);
  eventBus.subscribe("relicHunt:result", syncTalents);
  // Progress and purchases are saved shortly after they happen instead of
  // waiting up to 15 s for the autosave (a quick close lost upgrades).
  let saveSoonTimer: ReturnType<typeof setTimeout> | null = null;
  const saveSoon = (): void => {
    if (saveSoonTimer !== null) {
      return;
    }
    saveSoonTimer = setTimeout(() => {
      saveSoonTimer = null;
      void saveNow();
    }, 800);
  };
  for (const evt of [
    "archive:prestige",
    "archive:woven",
    "forge:crafted",
    "forge:upgraded",
    "forge:salvaged",
    "library:upgraded",
    "clan:memberRecruited",
    "clan:memberDismissed",
    "story:bossDefeated",
    "quest:completed",
    "achievement:claimed",
    "daily:claimed",
    "challenge:started",
    "challenge:completed",
    "expedition:started",
    "expedition:complete",
  ]) {
    eventBus.subscribe(evt, saveSoon);
  }
  const saves = createSaveStore(storage);

  let ticker: Ticker | null = null;
  let frameBudget: FrameBudgetMonitor | null = null;
  let autosaveTimer: ReturnType<typeof setInterval> | null = null;
  let destroyed = false;
  let onVisibility: (() => void) | null = null;
  let onPageHide: (() => void) | null = null;

  const setVisualDegraded = (degraded: boolean): void => {
    store.setState((prev) => {
      if (prev.meta.visualDegraded === degraded) {
        return prev;
      }
      return {
        ...prev,
        meta: { ...prev.meta, visualDegraded: degraded },
      };
    });
  };

  const touchActive = (timestamp: number): void => {
    store.setState((prev) => ({
      ...prev,
      meta: { ...prev.meta, lastActiveAt: timestamp },
    }));
  };

  const resolveSaveKey = (): string => {
    return saveKeyFor(saveOwner);
  };

  const saveNow = async (): Promise<boolean> => {
    if (destroyed) {
      return false;
    }
    const stamp = nowFn();
    const result = await saves.save(store.getState(), resolveSaveKey(), stamp);
    if (!result.ok) {
      log.warn(`autosave failed: ${result.error}`);
      return false;
    }
    store.setState((prev) => ({
      ...prev,
      meta: { ...prev.meta, lastActiveAt: stamp, lastSavedAt: stamp },
    }));
    return true;
  };

  const reloadActiveSave = async (): Promise<boolean> => {
    if (destroyed) {
      return false;
    }
    const key = resolveSaveKey();
    const loaded = await saves.load(key);
    if (!loaded.ok) {
      log.warn(`reloadActiveSave failed: ${loaded.error}`);
      return false;
    }
    if (loaded.value) {
      store.replace(loaded.value);
    } else {
      const locale = store.getState().settings.locale;
      const next = createInitialGameState(nowFn());
      store.replace({
        ...next,
        settings: { ...next.settings, locale },
        meta: { ...next.meta, bootstrapped: true },
      });
    }
    return true;
  };

  return {
    store,
    eventBus,
    resources,
    idle,
    gather,
    offline,
    hero,
    story,
    storyBranch,
    dialog,
    codex,
    relicHunt,
    accountVault,
    combatAnalytics,
    tutorial,
    quests,
    achievements,
    dailyRewards,
    forge,
    crafting,
    library,
    talents,
    challenges,
    clan,
    archive,
    i18n,
    saves,

    async boot(onProgress) {
      const progress = createBootProgressReporter(onProgress);
      const step = async (id: Parameters<typeof progress.report>[0]): Promise<void> => {
        progress.report(id);
        await yieldToUi();
      };

      await step("core");

      await step("fonts");
      if (typeof document !== "undefined" && "fonts" in document) {
        try {
          await document.fonts.ready;
        } catch {
          // Font loading is best-effort; continue boot.
        }
      }

      await step("save");
      try {
        await claimLegacySave(storage, saveOwner);
      } catch (cause) {
        // Nothing is lost: the original slot stays; the next start tries again.
        log.warn(`adopting the old save failed: ${String(cause)}`);
      }
      const loaded = await saves.load(resolveSaveKey());
      if (!loaded.ok) {
        log.warn(`load failed, starting fresh: ${loaded.error}`);
      } else if (loaded.value) {
        store.replace(loaded.value);
      }

      await step("offline");
      const report = offline.applyOnBoot(nowFn());

      await step("systems");
      quests.checkDailyReset();
      achievements.checkProgress();
      talents.syncPointsFromHeroLevel();

      frameBudget = createFrameBudgetMonitor({
        onDegrade: () => {
          setVisualDegraded(true);
          log.warn("frame budget exceeded — visual degradation on");
        },
        onRecover: () => {
          setVisualDegraded(false);
          log.info("frame budget recovered — visual degradation off");
        },
      });

      const tickerOptions = {
        logicIntervalMs: CONFIG.SYSTEM.LOGIC_TICK_MS,
        slowIntervalMs: CONFIG.SYSTEM.SLOW_TICK_MS,
        now: nowFn,
        onFrame: (payload: TickPayload) => {
          frameBudget?.sample(payload.deltaMs);
        },
        onSlowTick: (payload: TickPayload) => {
          idle.processTick(payload.deltaMs);
          story.processBattleTick(payload.deltaMs);
          clan.processTick(payload.deltaMs);
          touchActive(payload.timestamp);
        },
        ...(typeof requestAnimationFrame === "function"
          ? {
              scheduleFrame: (cb: (timestamp: number) => void) =>
                requestAnimationFrame(() => {
                  cb(nowFn());
                }),
            }
          : {}),
        ...(typeof cancelAnimationFrame === "function"
          ? {
              cancelFrame: (id: number) => {
                cancelAnimationFrame(id);
              },
            }
          : {}),
      };
      ticker = createTicker(tickerOptions);
      ticker.start();

      // An idle game must keep producing while the window is hidden or
      // minimised: frames stop there, so the gap is settled like offline time.
      if (typeof document !== "undefined") {
        onVisibility = () => {
          if (destroyed || ticker === null) {
            return;
          }
          if (document.hidden) {
            ticker.stop();
            void saveNow();
            return;
          }
          const resumed = offline.applyOnBoot(nowFn());
          if (resumed !== null && resumed.elapsedSeconds < 60) {
            store.setState((prev) => ({
              ...prev,
              meta: { ...prev.meta, offlineReport: null },
            }));
          }
          ticker.start();
        };
        document.addEventListener("visibilitychange", onVisibility);
        onPageHide = () => {
          void saveNow();
        };
        window.addEventListener("pagehide", onPageHide);
      }

      const settingsAutosave = store.getState().settings.autosaveMs;
      const autosaveMs = options.autosaveMs ?? settingsAutosave;
      autosaveTimer = setInterval(() => {
        void saveNow();
      }, autosaveMs);

      if (!store.getState().tutorial.finished) {
        tutorial.maybeAutoStart();
      }

      store.setState((prev) => ({
        ...prev,
        meta: { ...prev.meta, bootstrapped: true },
      }));

      await step("ready");
      return report;
    },

    saveNow,

    reloadActiveSave,

    async resetProgress() {
      const locale = store.getState().settings.locale;
      const next = createInitialGameState(nowFn());
      store.replace({
        ...next,
        settings: { ...next.settings, locale },
      });
      await saveNow();
    },

    async quitGame() {
      await saveNow();
      const win = window as Window & {
        __TAURI__?: { core?: { invoke?: (cmd: string) => Promise<unknown> } };
        electronAPI?: { sendQuitReady?: () => void };
      };
      if (win.electronAPI?.sendQuitReady) {
        win.electronAPI.sendQuitReady();
        return;
      }
      if (win.__TAURI__?.core?.invoke) {
        try {
          await win.__TAURI__.core.invoke("quit_app");
          return;
        } catch {
          // fall through to window.close
        }
      }
      window.close();
    },

    dismissOfflineReport() {
      store.setState((prev) => ({
        ...prev,
        meta: { ...prev.meta, offlineReport: null },
      }));
    },

    destroy() {
      destroyed = true;
      if (onVisibility !== null && typeof document !== "undefined") {
        document.removeEventListener("visibilitychange", onVisibility);
        onVisibility = null;
      }
      if (onPageHide !== null && typeof window !== "undefined") {
        window.removeEventListener("pagehide", onPageHide);
        onPageHide = null;
      }
      if (saveSoonTimer !== null) {
        clearTimeout(saveSoonTimer);
        saveSoonTimer = null;
      }
      ticker?.destroy();
      ticker = null;
      frameBudget?.reset();
      frameBudget = null;
      if (autosaveTimer !== null) {
        clearInterval(autosaveTimer);
        autosaveTimer = null;
      }
      tutorial.destroy();
      codex.destroy();
      storyBranch.destroy();
      dialog.destroy();
      accountVault.destroy();
      combatAnalytics.destroy();
      clan.destroy();
      eventBus.destroy();
      store.destroy();
    },
  };
}
