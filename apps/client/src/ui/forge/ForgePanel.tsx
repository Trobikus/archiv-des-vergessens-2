import { formatAmount } from "@adv/core";

import type { GameSession } from "../../services/game-session";
import { canAfford, CostChips, PanelHead } from "../kit";
import { Tip, TipBubble } from "../Tip";
import { useStore } from "../useStore";

const RARITY_KEY = {
  common: "hero.rarity.common",
  uncommon: "hero.rarity.uncommon",
  rare: "hero.rarity.rare",
  epic: "hero.rarity.epic",
  legendary: "hero.rarity.legendary",
} as const;

function rarityKey(rarity: string): (typeof RARITY_KEY)[keyof typeof RARITY_KEY] {
  return rarity in RARITY_KEY
    ? RARITY_KEY[rarity as keyof typeof RARITY_KEY]
    : RARITY_KEY.common;
}

type Props = {
  readonly session: GameSession;
};

export function ForgePanel({ session }: Props) {
  const state = useStore(session.store);
  const recipes = session.forge.getRecipes();
  const t = session.i18n.translate.bind(session.i18n);

  return (
    <section class="hub-panel" data-testid="forge-panel">
      <PanelHead
        title={t("hub.forge")}
        aside={
          <>
            <span>
              {t("forge.crafted")}: <strong>{String(state.forge.craftedCount)}</strong>
            </span>
            <Tip
              title={t("resource.memoryDust")}
              text={t("resource.tip.memoryDust")}
            >
              {t("resource.memoryDust")}:{" "}
              <strong>{formatAmount(state.resources.memoryDust)}</strong>
            </Tip>
          </>
        }
      />

      <ul class="hub-list">
        {recipes.map((recipe) => {
          const cost = session.forge.getRecipeCost(recipe);
          return (
            <li key={recipe.id} class="hub-card hub-card--compact">
              <p class="hub-card__title">{recipe.name}</p>
              <p class="game__meta">{recipe.desc}</p>
              <CostChips cost={cost} resources={state.resources} t={t} />
              <button
                type="button"
                class="game__btn game__btn--primary"
                data-testid={`forge-craft-${recipe.id}`}
                disabled={!canAfford(cost, state.resources)}
                onClick={() => {
                  session.forge.craft(recipe.id);
                }}
              >
                {t("forge.craft")}
              </button>
            </li>
          );
        })}
      </ul>

      {state.hero.inventory.equipment.length > 0 ? (
        <>
          <h3 class="panel__sub tip tip--below">
            {t("forge.salvage")}
            <TipBubble title={t("forge.salvage")}>{t("forge.salvageTip")}</TipBubble>
          </h3>
          <ul class="hub-list">
            {state.hero.inventory.equipment.map((item, index) => (
              <li
                key={item.id}
                class={`hub-card hub-card--compact rarity-edge--${item.rarity} ui-card--rarity`}
              >
                <p class={`hub-card__title rarity--${item.rarity}`}>{item.name}</p>
                <p class="game__meta">
                  {t(rarityKey(item.rarity))} · {t("hero.itemLevel")}{" "}
                  {String(item.level)}
                </p>
                <Tip text={t("forge.salvageTip")}>
                  <button
                    type="button"
                    class="game__btn"
                    disabled={item.rarity !== "common"}
                    onClick={() => {
                      session.forge.salvageItem(index);
                    }}
                  >
                    {t("forge.salvage")}
                  </button>
                </Tip>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </section>
  );
}
