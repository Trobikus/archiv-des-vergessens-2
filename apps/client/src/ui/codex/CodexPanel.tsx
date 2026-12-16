import { type I18nKey, LORE_NODES } from "@adv/content";
import { formatAmount } from "@adv/core";

import type { GameSession } from "../../services/game-session";
import { CostChips, Meter, PanelHead } from "../kit";
import { Tip } from "../Tip";
import { useStore } from "../useStore";

type Props = {
  readonly session: GameSession;
};

const CATEGORY_ORDER = ["bosses", "locations", "items", "lore", "endings"] as const;

const CATEGORY_KEY: Record<string, I18nKey> = {
  bosses: "codex.cat.bosses",
  locations: "codex.cat.locations",
  items: "codex.cat.items",
  lore: "codex.cat.lore",
  endings: "codex.cat.endings",
};

export function CodexPanel({ session }: Props) {
  const state = useStore(session.store);
  const t = session.i18n.translate.bind(session.i18n);
  const entries = session.codex.getEntries();
  const progress = session.codex.getProgress();
  const found = entries.filter((entry) => entry.unlocked).length;

  const categories = [
    ...CATEGORY_ORDER,
    ...[...new Set(entries.map((entry) => entry.category))].filter(
      (cat) => !(CATEGORY_ORDER as readonly string[]).includes(cat),
    ),
  ].filter((cat) => entries.some((entry) => entry.category === cat));

  return (
    <section class="phase6-panel codex" data-testid="codex-panel">
      <PanelHead
        title={t("hub.codex")}
        aside={
          <span class="ui-head__meter">
            <span>
              {t("codex.collected")
                .replace("{found}", String(found))
                .replace("{total}", String(entries.length))}{" "}
              · <strong>{String(progress)}%</strong>
            </span>
            <Meter pct={progress} label={t("hub.codex")} />
          </span>
        }
      />

      <div class="codex__groups">
        {categories.map((cat) => {
          const inCat = entries.filter((entry) => entry.category === cat);
          const catFound = inCat.filter((entry) => entry.unlocked).length;
          return (
            <section key={cat} class="ui-section codex__group">
              <h3 class="ui-section__title codex__group-title">
                <span>{t(CATEGORY_KEY[cat] ?? "codex.cat.other")}</span>
                <span>
                  {String(catFound)}/{String(inCat.length)}
                </span>
              </h3>
              <ul class="codex__grid">
                {inCat.map((entry) =>
                  entry.unlocked ? (
                    <li
                      key={entry.id}
                      class="codex-card is-unlocked tip tip--below"
                      tabIndex={0}
                      data-testid={`codex-entry-${entry.id}`}
                    >
                      <span class="codex-card__icon" aria-hidden="true">
                        {entry.icon}
                      </span>
                      <span class="codex-card__title">{entry.title}</span>
                      <span class="codex-card__desc">{entry.description}</span>
                      {entry.lore ? (
                        <span class="tip__bubble" role="tooltip">
                          <strong class="tip__title">{entry.title}</strong>
                          <span>{entry.lore}</span>
                        </span>
                      ) : null}
                    </li>
                  ) : (
                    <li key={entry.id} class="codex-card is-locked">
                      <span class="codex-card__icon" aria-hidden="true">
                        ?
                      </span>
                      <span class="codex-card__title">???</span>
                      <span class="codex-card__desc">{t("codex.locked")}</span>
                    </li>
                  ),
                )}
              </ul>
            </section>
          );
        })}
      </div>

      <h3 class="ui-section__title codex__chronicles-title">
        {t("codex.chronicles")}
      </h3>
      <ul class="codex__chronicles">
        {Object.values(LORE_NODES).map((node) => {
          const decrypted = state.codex.decryptedLoreIds.includes(node.id);
          const bossReady = state.hero.prestige.bossProgress >= node.requiredBoss;
          const canDecrypt =
            !decrypted &&
            bossReady &&
            state.resources.mnemeFragmente >= BigInt(node.cost);
          return (
            <li
              key={node.id}
              class={
                decrypted
                  ? "codex-lore is-decrypted"
                  : bossReady
                    ? "codex-lore"
                    : "codex-lore is-sealed"
              }
              data-testid={`lore-node-${node.id}`}
            >
              <header class="codex-lore__head">
                <span class="codex-lore__title">{node.title}</span>
                {decrypted ? (
                  <span class="map-pill map-pill--cleared">{t("codex.decrypted")}</span>
                ) : (
                  <span class={bossReady ? "map-pill" : "map-pill map-pill--fog"}>
                    {t("codex.requiresBoss").replace("{boss}", String(node.requiredBoss))}
                  </span>
                )}
              </header>
              {bossReady || decrypted ? (
                <p class="codex-lore__desc">{node.description}</p>
              ) : null}
              {!decrypted ? (
                <>
                  <CostChips
                    cost={{ mneme: node.cost }}
                    resources={state.resources}
                    t={t}
                  />
                  <p class="codex-lore__ask">{t("codex.chooseReading")}</p>
                  <div class="codex-lore__choices">
                    {node.choices.map((choice) => (
                      <Tip
                        key={choice.id}
                        title={choice.title}
                        text={`${choice.passiveDescription} — ${t("codex.decryptCostDetail")
                          .replace("{cost}", formatAmount(node.cost))
                          .replace("{boss}", String(node.requiredBoss))}`}
                      >
                        <button
                          type="button"
                          class={
                            canDecrypt
                              ? "game__btn codex-lore__choice is-ready"
                              : "game__btn codex-lore__choice"
                          }
                          data-testid={`lore-decrypt-${node.id}-${choice.id}`}
                          disabled={!canDecrypt}
                          onClick={() => {
                            session.codex.decryptNode(node.id, choice.id);
                          }}
                        >
                          <span class="codex-lore__choice-title">{choice.title}</span>
                          <span class="codex-lore__choice-effect">
                            {choice.passiveDescription}
                          </span>
                        </button>
                      </Tip>
                    ))}
                  </div>
                </>
              ) : null}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
