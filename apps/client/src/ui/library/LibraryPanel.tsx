import { formatAmount } from "@adv/core";

import type { GameSession } from "../../services/game-session";
import { canAfford, CostChips, PanelHead } from "../kit";
import { useStore } from "../useStore";

type Props = {
  readonly session: GameSession;
};

export function LibraryPanel({ session }: Props) {
  const state = useStore(session.store);
  const upgrades = session.library.getUpgrades();
  const t = session.i18n.translate.bind(session.i18n);

  return (
    <section class="hub-panel" data-testid="library-panel">
      <PanelHead
        title={t("hub.library")}
        aside={
          <span>
            {t("resource.particles")}:{" "}
            <strong>{formatAmount(state.resources.particles)}</strong>
          </span>
        }
      />

      <ul class="hub-list">
        {upgrades.map((upgrade) => {
          const cost = session.library.getUpgradeCost(upgrade.id);
          const bonus = session.library.getBonus(upgrade.id);
          return (
            <li key={upgrade.id} class="hub-card hub-card--compact">
              <p class="hub-card__title">{upgrade.name}</p>
              <p class="game__meta">{upgrade.desc}</p>
              <p class="game__meta">
                {t("library.level").replace("{level}", String(upgrade.level))}
                {upgrade.id === "gather_boost"
                  ? ` · ${t("library.gatherBonus").replace("{pct}", String(Math.round(bonus * 100)))}`
                  : ""}
              </p>
              {upgrade.isMaxed ? (
                <p class="game__meta">{t("library.maxed")}</p>
              ) : (
                <CostChips cost={cost} resources={state.resources} t={t} />
              )}
              <button
                type="button"
                class="game__btn game__btn--primary"
                data-testid={`library-buy-${upgrade.id}`}
                disabled={upgrade.isMaxed || !canAfford(cost, state.resources)}
                onClick={() => {
                  session.library.buyUpgrade(upgrade.id);
                }}
              >
                {t("library.research")}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
