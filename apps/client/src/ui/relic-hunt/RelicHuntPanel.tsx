import { formatAmount, formatDuration } from "@adv/core";
import { CONFIG } from "@adv/sim";
import { useEffect, useState } from "preact/hooks";

import type { GameSession } from "../../services/game-session";
import { PanelHead, StatTile } from "../kit";
import { useStore } from "../useStore";

type Props = {
  readonly session: GameSession;
};

export function RelicHuntPanel({ session }: Props) {
  const state = useStore(session.store);
  const [cooldown, setCooldown] = useState(session.relicHunt.getCooldownStatus());
  const [message, setMessage] = useState<string | null>(null);
  const chance = Math.round(session.relicHunt.getSuccessChance() * 100);
  const t = session.i18n.translate.bind(session.i18n);

  useEffect(() => {
    const tick = (): void => {
      setCooldown(session.relicHunt.getCooldownStatus());
    };
    tick();
    const id = setInterval(tick, 500);
    return () => {
      clearInterval(id);
    };
  }, [session]);

  useEffect(() => {
    const sub = session.eventBus.subscribe("relicHunt:result", (data) => {
      const payload = data as { message?: string };
      setMessage(payload.message ?? null);
    });
    return () => {
      session.eventBus.unsubscribe(sub);
    };
  }, [session]);

  return (
    <section class="phase6-panel" data-testid="relic-hunt-panel">
      <PanelHead
        title={t("hub.relicHunt")}
        aside={
          <span>
            {t("resource.relics")}:{" "}
            <strong>{formatAmount(state.resources.relics)}</strong>
          </span>
        }
      />
      <div class="relic-hunt">
        <div class="ui-tiles">
          <StatTile
            label={t("relicHunt.cost")}
            value={`${formatAmount(CONFIG.RELIC_HUNT.COST)} ${t("resource.particles")}`}
          />
          <div class="tip tip--below">
            <StatTile label={t("relicHunt.chance")} value={`${String(chance)}%`} />
            <span class="tip__bubble" role="tooltip">
              {t("relicHunt.chanceTip")}
            </span>
          </div>
        </div>
        {cooldown.ready ? (
          <p class="relic-hunt__status is-ready" data-testid="relic-hunt-ready">
            {t("relicHunt.ready")}
          </p>
        ) : (
          <p class="relic-hunt__status" data-testid="relic-hunt-cooldown">
            {t("relicHunt.cooldown").replace(
              "{time}",
              formatDuration(cooldown.remaining),
            )}
          </p>
        )}
        {message ? <p class="phase6-panel__message">{message}</p> : null}
        <div class="game__actions">
          <button
            type="button"
            class="game__btn game__btn--primary game__btn--framed"
            data-testid="relic-hunt-start"
            disabled={!cooldown.ready}
            onClick={() => {
              const result = session.relicHunt.performHunt();
              setMessage(result.message);
              setCooldown(session.relicHunt.getCooldownStatus());
            }}
          >
            {t("relicHunt.start")}
          </button>
        </div>
      </div>
    </section>
  );
}
