import { getMapRegionForChapter, type I18nKey } from "@adv/content";
import { formatAmount } from "@adv/core";
import { useState } from "preact/hooks";

import type { GameSession } from "../../services/game-session";
import { FloatingDamageOverlay } from "../combat/FloatingDamageOverlay";
import { DialogPanel } from "../dialog/DialogPanel";
import { Meter, PanelHead } from "../kit";
import { Tip } from "../Tip";
import { useStore } from "../useStore";
import { StoryBranchPanel } from "./StoryBranchPanel";
import { StoryFightsIntro } from "./StoryFightsIntro";

const SPELL_TIP_KEY: Record<"spear" | "shield" | "heal", I18nKey> = {
  spear: "combat.spellTip.spear",
  shield: "combat.spellTip.shield",
  heal: "combat.spellTip.heal",
};

type Props = {
  readonly session: GameSession;
};

export function StoryPanel({ session }: Props) {
  const state = useStore(session.store);
  const [showIntro, setShowIntro] = useState(!state.story.storyFightsIntroSeen);
  const chapter = state.story.selectedChapter;
  const bosses = session.story.getBossesForChapter(chapter);
  const current = session.story.getCurrentBoss();
  const battle = state.story.battle;
  const currentInView =
    current !== null && bosses.some((boss) => boss.id === current.id);
  const canStartFight =
    current !== null && currentInView && !state.story.battleInProgress;
  const t = session.i18n.translate.bind(session.i18n);

  if (showIntro && !state.story.storyFightsIntroSeen) {
    return (
      <StoryFightsIntro
        locale={state.settings.locale}
        skipLabel={t("story.fightsIntro.skip")}
        onDone={() => {
          session.story.markIntroSeen();
          setShowIntro(false);
          const boss = session.story.getCurrentBoss();
          if (boss !== null) {
            session.story.selectChapter(boss.chapter);
          }
          void session.saveNow();
        }}
      />
    );
  }

  const progress = state.hero.prestige.bossProgress;
  const totalBosses = session.story.getBosses().length;
  const region = getMapRegionForChapter(chapter);
  const regionName =
    state.settings.locale === "en" ? region.nameEn : region.nameDe;
  const chapters = Array.from({ length: 10 }, (_, index) => index + 1);
  const currentChapter = current?.chapter ?? 11;
  const focusBoss = currentInView ? current : null;
  const defeated = state.hero.prestige.defeatedBosses;
  const chapterDone = bosses.filter((boss) => defeated.includes(boss.id)).length;

  return (
    <section class="panel chronicle" data-testid="story-panel">
      <PanelHead
        title={t("hub.story")}
        aside={
          <>
            <span>{regionName}</span>
            <span data-testid="chapter-progress">
              {t("story.chapterDone")
                .replace("{chapter}", String(chapter))
                .replace("{done}", String(chapterDone))
                .replace("{total}", String(bosses.length))}
            </span>
            <span>
              {t("map.journeyProgress")
                .replace("{done}", String(Math.min(progress, totalBosses)))
                .replace("{total}", String(totalBosses))}
            </span>
          </>
        }
      />

      <nav class="chronicle__chapters" aria-label={t("hub.story")}>
        <button
          type="button"
          class="game__btn chronicle__arrow"
          data-testid="chapter-prev"
          aria-label="←"
          disabled={chapter <= 1}
          onClick={() => {
            session.story.selectChapter(chapter - 1);
          }}
        >
          ←
        </button>
        <ol class="chronicle__chapter-list">
          {chapters.map((c) => {
            const stateClass =
              c < currentChapter ? "is-done" : c === currentChapter ? "is-now" : "is-locked";
            return (
              <li key={c}>
                <button
                  type="button"
                  class={`chronicle__chapter ${stateClass}${c === chapter ? " is-selected" : ""}`}
                  aria-current={c === chapter ? "true" : undefined}
                  onClick={() => {
                    session.story.selectChapter(c);
                  }}
                >
                  {String(c)}
                </button>
              </li>
            );
          })}
        </ol>
        <button
          type="button"
          class="game__btn chronicle__arrow"
          data-testid="chapter-next"
          aria-label="→"
          disabled={chapter >= 10}
          onClick={() => {
            session.story.selectChapter(chapter + 1);
          }}
        >
          →
        </button>
      </nav>

      <div class="ui-sheet ui-sheet--wide-left chronicle__body">
        <section class="ui-section">
          {battle !== null ? (
            <div class="battle chronicle__battle" data-testid="battle-hud">
              {battle.isRepeat === true ? (
                <p class="game__meta" data-testid="training-hint">
                  {t("story.trainingHint")}
                </p>
              ) : null}
              {battle.activeEffects.windup === true ? (
                <p class="chronicle__windup" role="alert" data-testid="boss-windup">
                  {t("story.windup")}
                </p>
              ) : null}
              {progress === 0 ? (
                <p class="game__meta" data-testid="combat-auto-hint">
                  {t("story.combatAutoHint")}
                </p>
              ) : null}
              <FloatingDamageOverlay
                texts={battle.floatingTexts}
                disabled={
                  !state.settings.floatingTextEnabled || state.meta.visualDegraded
                }
              />
              <div class="chronicle__duel">
                <div class="chronicle__fighter">
                  <span class="ui-tile__label">{state.hero.name}</span>
                  <span class="chronicle__hp">
                    {t("story.heroHp")
                      .replace("{hp}", String(battle.heroHp))
                      .replace("{max}", String(battle.heroMaxHp))}
                  </span>
                  <Meter
                    tone="hero"
                    pct={(battle.heroHp / battle.heroMaxHp) * 100}
                    label={state.hero.name}
                  />
                  {battle.activeEffects.shieldAmount > 0 ? (
                    <span class="chronicle__effect">
                      🛡 {String(Math.round(battle.activeEffects.shieldAmount))}
                    </span>
                  ) : null}
                </div>
                <span class="chronicle__vs" aria-hidden="true">
                  ⚔
                </span>
                <div class="chronicle__fighter chronicle__fighter--boss">
                  <span class="ui-tile__label">
                    {battle.boss.name}
                    {battle.activeEffects.isEnraged ? t("story.enraged") : ""}
                  </span>
                  <span class="chronicle__hp">
                    {String(battle.bossHp)}/{String(battle.bossMaxHp)}
                  </span>
                  <Meter
                    tone="boss"
                    pct={(battle.bossHp / battle.bossMaxHp) * 100}
                    label={battle.boss.name}
                  />
                </div>
              </div>
              <div class="chronicle__spells">
                {battle.spells.map((spell) => (
                  <Tip
                    key={spell.id}
                    title={spell.name}
                    text={t(SPELL_TIP_KEY[spell.id])}
                  >
                    <button
                      type="button"
                      class="game__btn chronicle__spell"
                      data-testid={`spell-${spell.id}`}
                      disabled={spell.cooldown > 0}
                      onClick={() => {
                        session.story.castSpell(spell.id);
                      }}
                    >
                      <span>{spell.name}</span>
                      {spell.cooldown > 0 ? (
                        <span class="chronicle__cd">
                          {String(Math.ceil(spell.cooldown / 1000))}s
                        </span>
                      ) : null}
                    </button>
                  </Tip>
                ))}
                <button
                  type="button"
                  class="game__btn game__btn--ghost"
                  data-testid="flee-fight"
                  onClick={() => {
                    session.story.fleeBattle();
                  }}
                >
                  {t("story.flee")}
                </button>
              </div>
              <ul class="panel__list battle__log chronicle__log" data-testid="combat-log">
                {battle.combatLog.map((entry, index) => (
                  <li key={`${entry.type}-${String(index)}`} class={`log--${entry.type}`}>
                    {entry.text}
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div class="chronicle__encounter">
              {current !== null ? (
                <p class="chronicle__foe-name" data-testid="next-boss">
                  {t("story.nextFight")
                    .replace("{id}", String(current.id))
                    .replace("{name}", current.name)}
                  {!currentInView
                    ? ` ${t("story.inChapter").replace("{chapter}", String(current.chapter))}`
                    : ""}
                </p>
              ) : (
                <p class="chronicle__foe-name" data-testid="next-boss">
                  {t("story.allBossesDefeated")}
                </p>
              )}
              {focusBoss !== null ? (
                <div class="ui-tiles chronicle__foe-stats">
                  <div class="ui-tile">
                    <span class="ui-tile__label">{t("hero.hp")}</span>
                    <span class="ui-tile__value">{formatAmount(focusBoss.hp)}</span>
                  </div>
                  <div class="ui-tile">
                    <span class="ui-tile__label">{t("hero.atk")}</span>
                    <span class="ui-tile__value">{formatAmount(focusBoss.attack)}</span>
                  </div>
                  <div class="ui-tile">
                    <span class="ui-tile__label">{t("hero.def")}</span>
                    <span class="ui-tile__value">{formatAmount(focusBoss.defense)}</span>
                  </div>
                  <div class="ui-tile">
                    <span class="ui-tile__label">{t("hero.xp")}</span>
                    <span class="ui-tile__value">+{formatAmount(focusBoss.reward.exp)}</span>
                  </div>
                  <div class="ui-tile">
                    <span class="ui-tile__label">{t("resource.particles")}</span>
                    <span class="ui-tile__value">
                      +{formatAmount(focusBoss.reward.particles)}
                    </span>
                  </div>
                </div>
              ) : null}
              {focusBoss !== null &&
              (focusBoss.reward.items.length > 0 || focusBoss.reward.artifacts > 0) ? (
                <p class="chronicle__loot" data-testid="boss-loot">
                  {[
                    ...(focusBoss.reward.artifacts > 0
                      ? [`${String(focusBoss.reward.artifacts)} ${t("resource.artifacts")}`]
                      : []),
                    ...focusBoss.reward.items,
                  ].join(" · ")}
                </p>
              ) : null}
              <div class="game__actions">
                {!currentInView && current !== null ? (
                  <button
                    type="button"
                    class="game__btn"
                    data-testid="chapter-current"
                    onClick={() => {
                      session.story.selectChapter(current.chapter);
                    }}
                  >
                    {t("story.goToFight")}
                  </button>
                ) : null}
                <button
                  type="button"
                  class="game__btn game__btn--primary game__btn--framed chronicle__start"
                  data-testid="start-fight"
                  disabled={!canStartFight}
                  title={
                    current === null
                      ? t("story.noMoreBosses")
                      : !currentInView
                        ? t("story.nextBossChapter").replace(
                            "{chapter}",
                            String(current.chapter),
                          )
                        : undefined
                  }
                  onClick={() => {
                    session.story.startBossFight();
                  }}
                >
                  {t("story.startFight")}
                </button>
              </div>
            </div>
          )}
        </section>

        <section class="ui-section">
          <h3 class="ui-section__title">
            {t("map.chapterLabel").replace("{chapter}", String(chapter))}
          </h3>
          <ol class="chronicle__roster" data-testid="boss-list">
            {bosses.map((boss, index) => {
              const isDefeated = defeated.includes(boss.id);
              const repeat = session.story.getRepeatReward(boss);
              const isCurrent = current?.id === boss.id;
              const fight = index + 1;
              return (
                <li
                  key={boss.id}
                  class={
                    isCurrent
                      ? "chronicle__boss is-current"
                      : isDefeated
                        ? "chronicle__boss is-defeated"
                        : "chronicle__boss"
                  }
                >
                  <span class="chronicle__boss-no">#{String(boss.id)}</span>
                  <span class="chronicle__boss-name">
                    {boss.name}
                    {fight === 5 || fight === 10 ? (
                      <span class="chronicle__boss-tag">
                        {fight === 10 ? "★★" : "★"}
                      </span>
                    ) : null}
                  </span>
                  {isDefeated ? (
                    <Tip
                      className="chronicle__train-tip"
                      title={t("story.train")}
                      text={t("story.trainTip")
                        .replace("{exp}", formatAmount(repeat.exp))
                        .replace("{particles}", formatAmount(repeat.particles))}
                    >
                      <button
                        type="button"
                        class="chronicle__train"
                        data-testid={`train-${String(boss.id)}`}
                        disabled={state.story.battleInProgress}
                        aria-label={`${t("story.train")}: ${boss.name}`}
                        onClick={() => {
                          session.story.startBossFight(boss.id);
                        }}
                      >
                        ↻
                      </button>
                    </Tip>
                  ) : (
                    <span class="chronicle__boss-state" aria-hidden="true">
                      {isCurrent ? "◆" : ""}
                    </span>
                  )}
                </li>
              );
            })}
          </ol>
        </section>
      </div>

      {progress >= 1 ? <DialogPanel session={session} /> : null}
      {progress >= 1 ? <StoryBranchPanel session={session} /> : null}
    </section>
  );
}
