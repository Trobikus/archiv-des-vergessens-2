import { DEFAULT_SAVE_KEY } from "./save-store";
import type { SaveStorage } from "./save-storage";

/**
 * Saves are kept per Grimoire account, locally: the key carries the
 * pseudonymous player id from the game token ("slot_local_1:<id>").
 * No cloud saves. Without an owner (vite dev, browser e2e build, unit tests)
 * the key stays the plain legacy one.
 */
export const CLAIM_KEY = "account_claimed_by";

const state: { owner: string | null } = { owner: null };

/** Fixes the account that owns every save access of this process. Set once, before the game mounts. */
export function setSaveOwner(playerId: string | null): void {
  state.owner ??= playerId;
}

export function getSaveOwner(): string | null {
  return state.owner;
}

/** For tests only. */
export function resetSaveOwner(): void {
  state.owner = null;
}

export function saveKeyFor(owner: string | null = state.owner): string {
  return owner === null ? DEFAULT_SAVE_KEY : `${DEFAULT_SAVE_KEY}:${owner}`;
}

/**
 * First sign-in with a save from before the account requirement: the first
 * account adopts it. The original slot is copied, never deleted or changed,
 * so it stays as a backup. A marker stops any further account from adopting
 * it too. Returns true when a save was copied.
 */
export async function claimLegacySave(
  storage: SaveStorage,
  owner: string | null = state.owner,
): Promise<boolean> {
  if (owner === null) {
    return false;
  }
  if ((await storage.get(CLAIM_KEY)) !== null) {
    return false;
  }
  const legacy = await storage.get(DEFAULT_SAVE_KEY);
  if (legacy === null || legacy === undefined) {
    return false;
  }
  const target = saveKeyFor(owner);
  if ((await storage.get(target)) === null) {
    await storage.set(target, legacy);
  }
  await storage.set(CLAIM_KEY, owner);
  return true;
}
