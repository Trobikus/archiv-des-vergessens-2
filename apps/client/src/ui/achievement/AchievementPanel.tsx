import type { GameSession } from "../../services/game-session";
import { Tip } from "../Tip";
import { useStore } from "../useStore";

type Props = {
  readonly session: GameSession;
};

/** Daily login reward with streak; shown on the missions page. */
export function DailyLoginCard({ session }: Props) {
  useStore(session.store);
  const streak = session.dailyRewards.getStreak();
  const canClaimDaily = session.dailyRewards.canClaimToday();
  return (
      <article class="hub-card hub-card--daily">
        <p class="hub-card__title">{session.i18n.translate("achievements.dailyLogin")}</p>
        <p class="game__meta">
          <Tip
            title={session.i18n.translate("achievements.streak")}
            text={session.i18n.translate("achievements.streakTip")}
          >
            {session.i18n.translate("achievements.streak")}: {String(streak)}
          </Tip>
        </p>
        <button
          type="button"
          class="game__btn game__btn--primary"
          data-testid="claim-daily-reward"
          disabled={!canClaimDaily}
          onClick={() => {
            session.dailyRewards.claimDailyReward();
          }}
        >
          {canClaimDaily
            ? session.i18n.translate("achievements.claimDaily")
            : session.i18n.translate("achievements.dailyClaimed")}
        </button>
      </article>
  );
}

export function AchievementPanel({ session }: Props) {
  useStore(session.store);
  const achievements = session.achievements.getAchievements();

  return (
    <section class="hub-panel" data-testid="achievement-panel">
      <h2 class="game__heading">
        {session.i18n.translate("hub.achievements")}
      </h2>


      <ul class="hub-list">
        {achievements.map((ach) => (
          <li key={ach.id} class="hub-card hub-card--compact">
            <p class="hub-card__title">{ach.label}</p>
            <p class="game__meta">
              {ach.progress}/{ach.target}
              {ach.achieved
                ? ` · ${session.i18n.translate("achievements.unlocked")}`
                : ""}
            </p>
            <button
              type="button"
              class="game__btn"
              data-testid={`claim-achievement-${ach.id}`}
              disabled={!ach.achieved || ach.claimed}
              onClick={() => {
                session.achievements.claimReward(ach.id);
              }}
            >
              {ach.claimed
                ? session.i18n.translate("achievements.claimed")
                : ach.achieved
                  ? session.i18n.translate("common.claim")
                  : session.i18n.translate("common.locked")}
            </button>
          </li>
        ))}
      </ul>
    </section>
  );
}
