import { describe, expect, it } from "vitest";

import { createAccountGate, openGate, PRODUCT_ID } from "./account-gate";
import { gateLocale, gateMessage } from "./gate-messages";
import type { DenyReason } from "./game-auth";

const REASONS: readonly (DenyReason | "pending")[] = [
  "pending",
  "not_launched",
  "product_mismatch",
  "invalid_token",
  "token_expired",
  "offline",
  "grace_expired",
  "bad_response",
];

describe("account gate messages", () => {
  it("has German and English text for every lock reason", () => {
    for (const reason of REASONS) {
      for (const locale of ["de", "en"] as const) {
        const m = gateMessage(reason, locale);
        expect(m.title.length).toBeGreaterThan(0);
        expect(m.hint.length).toBeGreaterThan(0);
      }
    }
  });

  it("offers a retry only for network problems", () => {
    const retry = REASONS.filter((r) => gateMessage(r, "en").canRetry);
    expect(retry).toEqual(["offline", "grace_expired"]);
  });

  it("picks German for de-* languages, English otherwise", () => {
    expect(gateLocale("de-DE")).toBe("de");
    expect(gateLocale("fr-FR")).toBe("en");
    expect(gateLocale(undefined)).toBe("en");
  });
});

describe("account gate", () => {
  it("stays locked without a launcher token", async () => {
    const gate = createAccountGate({
      token: null,
      productId: null,
      playerId: null,
      offlineUntil: null,
    });
    await gate.start();
    expect(gate.canPlay()).toBe(false);
    const state = gate.state();
    expect(state.status).toBe("denied");
    gate.guard?.stop();
  });

  it("the open gate (e2e/dev only) lets everything through", () => {
    expect(openGate().canPlay()).toBe(true);
    expect(PRODUCT_ID).toBe("grimoire.archiv-des-vergessens");
  });
});
