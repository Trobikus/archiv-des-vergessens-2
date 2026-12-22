import { useEffect, useState } from "preact/hooks";
import type { ComponentChildren } from "preact";

import { setSaveOwner } from "../services/save-owner";
import {
  createAccountGate,
  gateDisabled,
  openGate,
  readNativeLaunchContext,
  type AccountGate,
} from "../services/account/account-gate";
import {
  GATE_LABELS,
  gateLocale,
  gateMessage,
} from "../services/account/gate-messages";

type Tauri = {
  readonly core?: { readonly invoke?: (cmd: string) => Promise<unknown> };
};

function quit(): void {
  const invoke = (window as Window & { __TAURI__?: Tauri }).__TAURI__?.core
    ?.invoke;
  void invoke?.("quit_app");
}

/**
 * Keeps the game closed until the Grimoire account is confirmed through the
 * launcher. The game is mounted only after the first successful check; if the
 * account is lost later, a lock screen covers the running game (nothing is
 * torn down, so no unsaved progress is lost).
 */
export function AccountGateView({
  children,
}: {
  readonly children: ComponentChildren;
}) {
  const [gate, setGate] = useState<AccountGate | null>(null);
  const [, setTick] = useState(0);
  const [everAllowed, setEverAllowed] = useState(false);

  useEffect(() => {
    const life = { cancelled: false };
    const isCancelled = (): boolean => life.cancelled;
    let unsubscribe = (): void => {};
    void (async () => {
      const next = gateDisabled()
        ? openGate()
        : createAccountGate(await readNativeLaunchContext());
      if (life.cancelled) {
        return;
      }
      unsubscribe = next.subscribe(() => {
        setTick((n) => n + 1);
        if (next.canPlay()) {
          setSaveOwner(next.playerId());
          setEverAllowed(true);
        }
      });
      setGate(next);
      await next.start();
      if (!isCancelled()) {
        setTick((n) => n + 1);
        if (next.canPlay()) {
          setSaveOwner(next.playerId());
          setEverAllowed(true);
        }
      }
    })();
    return () => {
      life.cancelled = true;
      unsubscribe();
    };
  }, []);

  const locale = gateLocale(navigator.language);
  const labels = GATE_LABELS[locale];
  const allowed = gate?.canPlay() === true;
  const state = gate?.state();
  const reason =
    state?.status === "denied" ? state.reason : ("pending" as const);
  const message = gateMessage(reason, locale);

  return (
    <>
      {everAllowed ? children : null}
      {!allowed ? (
        <div
          class="account-gate"
          role="alertdialog"
          aria-modal="true"
          aria-labelledby="account-gate-title"
          data-testid="account-gate"
        >
          <div class="account-gate__panel glass-panel">
            <h2 id="account-gate-title" class="glow-text text-gold">
              {message.title}
            </h2>
            <p class="text-muted">{message.hint}</p>
            <div class="account-gate__actions">
              {message.canRetry ? (
                <button
                  type="button"
                  class="glass-btn primary"
                  onClick={() => {
                    gate?.recheck();
                  }}
                >
                  {labels.retry}
                </button>
              ) : null}
              <button type="button" class="glass-btn" onClick={quit}>
                {labels.quit}
              </button>
            </div>
          </div>
        </div>
      ) : state?.status === "offline" ? (
        <p class="account-gate__chip" data-testid="account-offline-chip">
          {labels.offline}
        </p>
      ) : null}
    </>
  );
}
