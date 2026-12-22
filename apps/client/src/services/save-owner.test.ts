import { beforeEach, describe, expect, it } from "vitest";

import { createMemorySaveStorage } from "./save-storage";
import {
  CLAIM_KEY,
  claimLegacySave,
  getSaveOwner,
  resetSaveOwner,
  saveKeyFor,
  setSaveOwner,
} from "./save-owner";

const A = "a".repeat(32);
const B = "b".repeat(32);

describe("save-owner", () => {
  beforeEach(() => {
    resetSaveOwner();
  });

  it("keeps the plain key without an account", () => {
    expect(saveKeyFor()).toBe("slot_local_1");
  });

  it("scopes the key by player id and fixes the owner once", () => {
    setSaveOwner(A);
    setSaveOwner(B);
    expect(getSaveOwner()).toBe(A);
    expect(saveKeyFor()).toBe(`slot_local_1:${A}`);
  });

  it("gives the old save to the first account and keeps the original", async () => {
    const legacy = { v: 1, hero: "old" };
    const storage = createMemorySaveStorage({ slot_local_1: legacy });
    expect(await claimLegacySave(storage, A)).toBe(true);
    expect(await storage.get(`slot_local_1:${A}`)).toEqual(legacy);
    expect(await storage.get("slot_local_1")).toEqual(legacy);
    expect(await storage.get(CLAIM_KEY)).toBe(A);
  });

  it("does not hand the old save to a second account", async () => {
    const storage = createMemorySaveStorage({ slot_local_1: { v: 1 } });
    await claimLegacySave(storage, A);
    expect(await claimLegacySave(storage, B)).toBe(false);
    expect(await storage.get(`slot_local_1:${B}`)).toBeNull();
  });

  it("never overwrites progress the account already has", async () => {
    const mine = { v: 1, hero: "new" };
    const storage = createMemorySaveStorage({
      slot_local_1: { v: 1, hero: "old" },
      [`slot_local_1:${A}`]: mine,
    });
    await claimLegacySave(storage, A);
    expect(await storage.get(`slot_local_1:${A}`)).toEqual(mine);
  });

  it("does nothing without an account or without an old save", async () => {
    const storage = createMemorySaveStorage({ slot_local_1: { v: 1 } });
    expect(await claimLegacySave(storage, null)).toBe(false);
    expect(await claimLegacySave(createMemorySaveStorage(), A)).toBe(false);
  });
});
