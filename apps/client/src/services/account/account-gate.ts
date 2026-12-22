import {
  AccountGuard,
  readLaunchContext,
  type GuardState,
  type LaunchContext,
} from "./game-auth";

/** Product id of this game at the Grimoire account server. Compiled in, never read from the environment. */
export const PRODUCT_ID = "grimoire.archiv-des-vergessens";

type TauriGlobal = {
  readonly core?: {
    readonly invoke?: (cmd: string) => Promise<unknown>;
  };
};

type RawLaunch = {
  readonly token?: string | null;
  readonly productId?: string | null;
  readonly playerId?: string | null;
  readonly offlineUntil?: string | null;
};

function tauri(): TauriGlobal | undefined {
  return (window as Window & { __TAURI__?: TauriGlobal }).__TAURI__;
}

/**
 * The gate is only switched off for the browser e2e build (VITE_ACCOUNT_GATE=off)
 * and for `vite dev` in a plain browser. Inside the desktop app it is always on.
 */
export function gateDisabled(): boolean {
  if (tauri() !== undefined) {
    return false;
  }
  return (
    import.meta.env.DEV || import.meta.env["VITE_ACCOUNT_GATE"] === "off"
  );
}

export async function readNativeLaunchContext(): Promise<LaunchContext> {
  const invoke = tauri()?.core?.invoke;
  if (invoke === undefined) {
    return readLaunchContext({});
  }
  try {
    const raw = (await invoke("grimoire_launch_context")) as RawLaunch;
    return readLaunchContext({
      GRIMOIRE_GAME_TOKEN: raw.token ?? undefined,
      GRIMOIRE_PRODUCT_ID: raw.productId ?? undefined,
      GRIMOIRE_PLAYER_ID: raw.playerId ?? undefined,
      GRIMOIRE_OFFLINE_UNTIL: raw.offlineUntil ?? undefined,
    });
  } catch {
    return readLaunchContext({});
  }
}

export type AccountGate = {
  readonly guard: AccountGuard | null;
  readonly state: () => GuardState;
  readonly canPlay: () => boolean;
  /** Account that owns the saves; null for the open gate (dev, e2e). */
  readonly playerId: () => string | null;
  readonly subscribe: (listener: () => void) => () => void;
  readonly recheck: () => void;
  readonly start: () => Promise<void>;
};

/** Gate that lets everything through (browser e2e build, vite dev). */
export function openGate(): AccountGate {
  const state: GuardState = {
    status: "signedIn",
    productId: PRODUCT_ID,
    playerId: "0".repeat(32),
    verifiedAt: 0,
    nextCheckAt: null,
  };
  return {
    guard: null,
    state: () => state,
    canPlay: () => true,
    playerId: () => null,
    subscribe: () => () => {},
    recheck: () => {},
    start: () => Promise.resolve(),
  };
}

export function createAccountGate(launch: LaunchContext): AccountGate {
  const listeners = new Set<() => void>();
  const guard = new AccountGuard({
    productId: PRODUCT_ID,
    launch,
    onChange: () => {
      listeners.forEach((l) => {
        l();
      });
    },
  });
  return {
    guard,
    state: () => guard.state,
    // Without a known player id the saves could not be told apart: stay locked.
    canPlay: () => guard.canPlay && guard.playerId !== null,
    playerId: () => guard.playerId,
    subscribe: (listener) => {
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
      };
    },
    recheck: () => {
      void guard.check();
    },
    start: async () => {
      await guard.start();
    },
  };
}
