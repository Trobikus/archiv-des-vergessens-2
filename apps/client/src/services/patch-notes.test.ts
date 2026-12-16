import { describe, expect, it } from "vitest";

import {
  markPatchNotesSeen,
  pendingPatchNotes,
  PATCH_NOTES,
  PATCH_NOTES_SEEN_KEY,
} from "./patch-notes";
import { getAppVersion } from "./../app-version";

function memoryStore() {
  const data = new Map<string, string>();
  return {
    getItem: (k: string) => data.get(k) ?? null,
    setItem: (k: string, v: string) => {
      data.set(k, v);
    },
  };
}

const LATEST = PATCH_NOTES[0]?.version ?? "";

describe("patch notes", () => {
  it("shows once per version and not again after confirm", () => {
    const store = memoryStore();
    const version = LATEST;
    expect(pendingPatchNotes(version, store)?.version).toBe(version);
    markPatchNotesSeen(version, store);
    expect(store.getItem(PATCH_NOTES_SEEN_KEY)).toBe(version);
    expect(pendingPatchNotes(version, store)).toBeNull();
  });

  it("shows nothing for versions without an entry", () => {
    expect(pendingPatchNotes("9.9.9", memoryStore())).toBeNull();
  });

  it("does not throw when storage is unavailable", () => {
    const broken = {
      getItem: () => {
        throw new Error("blocked");
      },
      setItem: () => {
        throw new Error("blocked");
      },
    };
    expect(pendingPatchNotes(LATEST, broken)).toBeNull();
    expect(() => {
      markPatchNotesSeen("0.4.4-alpha", broken);
    }).not.toThrow();
  });

  it("has an entry for the current app version", () => {
    expect(getAppVersion()).toBe(LATEST);
  });
});
