# ADR 0004: Balancing v2 — leaving the v1 numbers

## Status

Accepted (December 2026, approved by the project owner after the game review of 16.12.)

## Context

The rewrite kept every balancing number word-identical to v1 and froze them in
`packages/sim/src/snapshots/balancing.golden.json`. The game review found that
these numbers do not carry an idle RPG:

- Click income doubled per level (`2^level`) while its cost only grew ×1.5.
  From level 14 a single click paid the next upgrade; every particle price in
  the game became meaningless and passive income never mattered.
- Bosses grew ×1.6 HP and ×1.4 attack per chapter while the hero grows
  linearly (3 attribute points per level). Depending on gear the hero hit a
  wall at boss 30, 50 or 60 that no amount of play could move, because
  experience was only paid once per boss.
- Fights had no reward beyond experience, agility did not affect tempo, and
  spells had no moment where they mattered.

## Decision

The golden snapshot stays as a regression gate, but it now freezes the v2
numbers below. Further changes need the same explicit approval.

- **Click:** `BASE_AMOUNT * (1 + level) * 1.12^level` (was `2^level`), click
  cooldown 100 ms (was 40 ms). Upgrade cost unchanged (`50 * 1.5^level`), so
  the click gets relatively weaker and passive income takes over.
- **Clan:** each member cycle pays 3× the v1 particles (`CLAN_PARTICLE_FACTOR`),
  online and offline. The clan is the main passive particle source.
- **Bosses:** per chapter ×1.35 HP, ×1.25 attack and defence (was ×1.6 / ×1.4).
  Chapter 1 is unchanged. Regular fights have fixed names per chapter.
- **Fight rewards:** every first victory pays particles
  (`25 * chapter * 1.4^(chapter-1) * fightFactor`, ×2 mid boss, ×3 end boss).
  Mid bosses also pay `chapter` artefacts and end bosses `chapter + 1`, so
  fights feed the forge.
  Defeated bosses can be fought again as training for half the experience and
  particles, without loot or progress.
- **Combat:** agility adds a chance for a second strike (0.3 % per point, max
  35 %). Every sixth boss attack is a heavy blow (×2.5), announced one attack
  ahead, so the shield spell has a purpose.
- **Classes** get start attributes and one permanent bonus each
  (`packages/content/src/hero-classes.ts`).

## Consequences

- `balancing.golden.json` changed once, together with this ADR. The gate keeps
  catching accidental drift.
- Existing saves load unchanged. Heroes created before this change keep the old
  start attributes but receive their class bonus.
- The second ring slot is now really the reward of the Pazifist anomaly; rings
  already worn in that slot stay equipped.
