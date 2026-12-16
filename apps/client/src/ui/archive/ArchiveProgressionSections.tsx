import { PRESTIGE } from "@adv/content";
import { formatAmount } from "@adv/core";
import { useState } from "preact/hooks";

import type { GameSession } from "../../services/game-session";
import type { GameState } from "../../state/game-state";

type Props = {
  readonly session: GameSession;
  readonly state: GameState;
};

/**
 * Right-rail sections of the Archiv: spend Mneme on woven memories, and the
 * Verewigung (prestige) that turns this run's Mneme into Ewige Mneme.
 */
export function ArchiveProgressionSections({ session, state }: Props) {
  const t = session.i18n.translate.bind(session.i18n);
  const en = state.settings.locale === "en";
  const weavings = session.archive.getWeavings();
  const unlocked = session.archive.isPrestigeUnlocked();
  const gain = session.archive.getPrestigeGain();
  const ewige = state.resources.ewigeMneme;
  const nextAt = session.archive.getNextPrestigeThreshold();
  const [confirming, setConfirming] = useState(false);
  const canPrestige = unlocked && gain > 0;

  return (
    <>
      <div class="game__rail-section archive-weave" data-testid="archive-weave">
        <h3 class="game__status-card__title shell-heading">
          {t("archive.weaveTitle")}
        </h3>
        <p class="game__meta">{t("archive.weaveHint")}</p>
        <ul class="archive-weave__list">
          {weavings.map((w) => {
            const canPay = state.resources.mnemeFragmente >= BigInt(w.cost);
            return (
              <li key={w.id} class="archive-weave__row">
                <div class="archive-weave__info">
                  <span class="archive-weave__name">
                    {en ? w.nameEn : w.nameDe}
                    <span class="archive-weave__level">
                      {" "}
                      {t("archiv.levelValue").replace("{level}", String(w.level))}
                    </span>
                  </span>
                  <span class="archive-weave__desc">{en ? w.descEn : w.descDe}</span>
                </div>
                <button
                  type="button"
                  class={
                    canPay
                      ? "game__btn game__btn--framed archive-weave__buy is-ready"
                      : "game__btn game__btn--framed archive-weave__buy"
                  }
                  data-testid={`archive-weave-${w.id}`}
                  disabled={!canPay}
                  title={t("archive.weaveCost").replace("{amount}", formatAmount(w.cost))}
                  onClick={() => {
                    session.archive.weave(w.id);
                  }}
                >
                  {formatAmount(w.cost)}
                  <span class="archive-weave__unit"> {t("resource.mneme")}</span>
                </button>
              </li>
            );
          })}
        </ul>
      </div>

      <div class="game__rail-section archive-prestige" data-testid="archive-prestige">
        <h3 class="game__status-card__title shell-heading">
          {t("archive.prestigeTitle")}
        </h3>
        <p class="game__meta">
          {t("archive.prestigeOwned")
            .replace("{amount}", formatAmount(ewige))
            .replace("{bonus}", String(Number(ewige) * 10))
            .replace("{combat}", String(Math.round(Number(ewige) * PRESTIGE.COMBAT_BONUS * 100)))}
        </p>
        <p class="game__meta">
          {!unlocked
            ? t("archive.prestigeLocked").replace("{boss}", String(PRESTIGE.UNLOCK_BOSS))
            : gain > 0
              ? t("archive.prestigeReady").replace("{gain}", formatAmount(gain))
              : t("archive.prestigeNeedMneme").replace("{amount}", formatAmount(nextAt))}
        </p>
        {confirming && canPrestige ? (
          <>
            <p class="game__meta archive-prestige__warn">
              {t("archive.prestigeConfirm").replace("{gain}", formatAmount(gain))}
            </p>
            <div class="game__actions archive-prestige__confirm">
              <button
                type="button"
                class="game__btn game__btn--primary game__btn--framed is-ready"
                data-testid="archive-prestige-confirm"
                onClick={() => {
                  session.archive.prestige();
                  setConfirming(false);
                }}
              >
                {t("archive.prestigeButton")}
              </button>
              <button
                type="button"
                class="game__btn game__btn--framed"
                onClick={() => {
                  setConfirming(false);
                }}
              >
                {t("common.cancel")}
              </button>
            </div>
          </>
        ) : (
          <div class="game__actions">
            <button
              type="button"
              class={
                canPrestige
                  ? "game__btn game__btn--primary game__btn--framed is-ready"
                  : "game__btn game__btn--framed"
              }
              data-testid="archive-prestige-btn"
              disabled={!canPrestige}
              title={t("archive.prestigeResets")}
              onClick={() => {
                setConfirming(true);
              }}
            >
              {t("archive.prestigeButton")}
            </button>
          </div>
        )}
      </div>
    </>
  );
}
