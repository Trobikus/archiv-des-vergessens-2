import type { GameSession } from "../../services/game-session";
import { Tip } from "../Tip";
import { useStore } from "../useStore";

type Props = {
  readonly session: GameSession;
};

export function ChallengePanel({ session }: Props) {
  const state = useStore(session.store);
  const challenges = session.challenges.getChallenges();
  const bonuses = session.challenges.getPermanentBonuses();

  return (
    <section class="hub-panel" data-testid="challenge-panel">
      <h2 class="game__heading">{session.i18n.translate("hub.challenges")}</h2>
      <p class="game__meta">
        {session.i18n
          .translate("challenges.summary")
          .replace(
            "{active}",
            challenges.find((c) => c.id === state.challenges.active)?.name ??
              session.i18n.translate("challenges.none"),
          )
          .replace("{done}", String(state.challenges.completed.length))}
      </p>
      {bonuses.droughtBonus ? (
        <p class="game__meta">{session.i18n.translate("challenges.droughtDone")}</p>
      ) : null}
      {bonuses.pacifistRing ? (
        <p class="game__meta">{session.i18n.translate("challenges.pacifistDone")}</p>
      ) : null}

      <ul class="hub-list">
        {challenges.map((challenge) => {
          const done = state.challenges.completed.includes(challenge.id);
          const active = state.challenges.active === challenge.id;
          return (
            <li key={challenge.id} class="hub-card hub-card--compact">
              <p class="hub-card__title">{challenge.name}</p>
              <p class="game__meta">{challenge.desc}</p>
              <p class="game__meta">{challenge.rewardDesc}</p>
              {done ? (
                <p class="game__meta">{session.i18n.translate("common.done")}</p>
              ) : active ? (
                <button
                  type="button"
                  class="game__btn"
                  onClick={() => {
                    session.challenges.abortChallenge();
                  }}
                >
                  {session.i18n.translate("challenges.abort")}
                </button>
              ) : (
                <Tip text={session.i18n.translate("challenges.startTip")}>
                  <button
                    type="button"
                    class="game__btn game__btn--primary"
                    data-testid={`start-challenge-${challenge.id}`}
                    disabled={state.challenges.active !== null}
                    onClick={() => {
                      session.challenges.startChallenge(challenge.id);
                    }}
                  >
                    {session.i18n.translate("common.start")}
                  </button>
                </Tip>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
