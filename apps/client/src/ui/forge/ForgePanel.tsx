import { formatAmount } from "@adv/core";
import { useState } from "preact/hooks";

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
  // Rare and better items need a second click before they turn to dust.
  const [confirmSalvage, setConfirmSalvage] = useState<string | null>(null);
  const equipped = (
    Object.entries(state.hero.equipment) as [
      keyof typeof state.hero.equipment,
      (typeof state.hero.equipment)[keyof typeof state.hero.equipment],
    ][]
  ).flatMap(([slot, item]) => (item ? [[slot, item] as const] : []));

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
                disabled={
                  session.forge.isRecipeLocked(recipe) ||
                  !canAfford(cost, state.resources)
                }
                title={
                  session.forge.isRecipeLocked(recipe)
                    ? t("archive.prestigeTitle")
                    : undefined
                }
                onClick={() => {
                  session.forge.craft(recipe.id);
                }}
              >
                {session.forge.isRecipeLocked(recipe)
                  ? t("forge.locked")
                  : t("forge.craft")}
              </button>
            </li>
          );
        })}
      </ul>

      <h3 class="panel__sub">{t("forge.upgradeTitle")}</h3>
      <p class="game__meta">{t("forge.upgradeHint")}</p>
      {equipped.length === 0 ? (
        <p class="game__meta">{t("forge.upgradeEmpty")}</p>
      ) : (
        <ul class="hub-list" data-testid="forge-upgrade-list">
          {equipped.map(([slot, item]) => {
            const upCost = session.forge.getUpgradeCost(slot);
            return (
              <li
                key={slot}
                class={`hub-card hub-card--compact rarity-edge--${item.rarity} ui-card--rarity`}
              >
                <p class={`hub-card__title rarity--${item.rarity}`}>{item.name}</p>
                <p class="game__meta">
                  {t(rarityKey(item.rarity))} · {t("hero.itemLevel")}{" "}
                  {String(item.level)}
                </p>
                {upCost !== null ? (
                  <CostChips
                    cost={{ memoryDust: upCost }}
                    resources={state.resources}
                    t={t}
                  />
                ) : null}
                <button
                  type="button"
                  class="game__btn game__btn--primary"
                  data-testid={`forge-upgrade-${slot}`}
                  disabled={
                    upCost === null || state.resources.memoryDust < BigInt(upCost)
                  }
                  onClick={() => {
                    session.forge.upgradeEquipped(slot);
                  }}
                >
                  {t("forge.upgrade")}
                </button>
              </li>
            );
          })}
        </ul>
      )}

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
                <button
                  type="button"
                  class={
                    confirmSalvage === item.id
                      ? "game__btn game__btn--danger"
                      : "game__btn"
                  }
                  data-testid={`salvage-${String(index)}`}
                  onClick={() => {
                    const precious =
                      item.rarity !== "common" && item.rarity !== "uncommon";
                    if (precious && confirmSalvage !== item.id) {
                      setConfirmSalvage(item.id);
                      return;
                    }
                    setConfirmSalvage(null);
                    session.forge.salvageItem(index);
                    void session.saveNow();
                  }}
                >
                  {confirmSalvage === item.id
                    ? t("forge.salvageConfirm")
                    : t("forge.salvageFor").replace(
                        "{dust}",
                        formatAmount(session.forge.getSalvageDust(item)),
                      )}
                </button>
              </li>
            ))}
          </ul>
        </>
      ) : null}
    </section>
  );
}
