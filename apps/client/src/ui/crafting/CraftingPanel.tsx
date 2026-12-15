import type { GameSession } from "../../services/game-session";
import { canAfford, CostChips, Meter, PanelHead } from "../kit";
import { useStore } from "../useStore";

type Props = {
  readonly session: GameSession;
};

export function CraftingPanel({ session }: Props) {
  const state = useStore(session.store);
  const recipes = session.crafting.getAvailableRecipes();
  const progress = session.crafting.getLevelProgress();
  const t = session.i18n.translate.bind(session.i18n);

  return (
    <section class="hub-panel" data-testid="crafting-panel">
      <PanelHead
        title={t("hub.crafting")}
        aside={
          <span class="ui-head__meter">
            <span>
              {t("crafting.level")} <strong>{String(state.crafting.level)}</strong> ·{" "}
              {t("crafting.toNext").replace("{pct}", String(Math.floor(progress)))}
            </span>
            <Meter pct={progress} label={t("crafting.level")} />
          </span>
        }
      />

      <ul class="hub-list">
        {recipes.map((recipe) => {
          const cost = session.crafting.getRecipeCost(recipe);
          return (
            <li key={recipe.id} class="hub-card hub-card--compact">
              <p class="hub-card__title">{recipe.name}</p>
              <p class="game__meta">{recipe.desc}</p>
              <CostChips cost={cost} resources={state.resources} t={t} />
              <button
                type="button"
                class="game__btn game__btn--primary"
                data-testid={`craft-${recipe.id}`}
                disabled={!canAfford(cost, state.resources)}
                onClick={() => {
                  session.crafting.craftMasterRecipe(recipe.id);
                }}
              >
                {t("crafting.craft")}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
