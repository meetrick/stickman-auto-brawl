# Directional combat rollout

The goal is readable, unpredictable mobile spectator combat: the visible strike
and its contact test must agree, including the last two fighters. This rollout
changes approach decisions and unarmed contact geometry. Existing seeds can
produce different winners; each new-version replay must remain deterministic.
Damage, crit odds, team protection, allied body collisions and ranking rules stay.

1. [x] Share one committed floor corridor between attack contacts, threat
   reads and contact posing. Cap unarmed heading depth, reject off-line contacts
   before RNG, and freeze successful contact positions for follow-through.
2. [x] Use short, continuous positioning steps in duels and crowds. Preserve
   withdrawal/temperament priorities, real counter/combo windows and protected
   combat states. Use reachable side sectors rather than a full ring of slots.
3. [x] Provide a real diagonal live-bout preset and shallow upper-body depth
   projection, then compare equal seeded initial layouts with the previous
   version. Check first-contact delay, combat activity, timeout and overlap.
4. [x] Validate five styles, both directions, vertical approaches, edges,
   moving targets, guards/dodges, grabs, rushes, teams, KOs and 6/12/24 crowds.
   Commit each chunk and release through a PR.

Acceptance requires no off-corridor contact or magnetic side tracking, bounded
limb lengths, no added jump behavior, no artificial turn queues, and no mutation
of simulation state by rendering. Actual browser and physical-phone checks must
be reported separately from validating-context or native-pose rendering tests.

## Seeded comparison

Four seeds (1, 12, 72, 987) per size, 16 runs per version, compared with
`3891268`. Duels used identical diagonal starts with ready attackers; crowds
used their ordinary starts and personalities. These are small diagnostic
samples, not human preference or physical-phone performance measurements.

| Fighters | Mean first hit, old/new (s) | Mean duration, old/new (s) | Mean hits, old/new | Close-pair samples, old/new (%) |
| --- | --- | --- | --- | --- |
| 2 | 0.18 / 0.21 | 7.1 / 7.4 | 21.5 / 20.5 | 36.43 / 12.33 |
| 6 | 0.71 / 0.77 | 14.9 / 19.9 | 59.3 / 64.5 | 0.89 / 1.07 |
| 12 | 0.43 / 0.50 | 17.8 / 23.6 | 117.5 / 121.8 | 0.71 / 0.68 |
| 24 | 0.31 / 0.32 | 19.9 / 24.0 | 239.8 / 229.5 | 0.55 / 0.54 |

A close pair means grounded, unheld living body centers within 24 floor units,
sampled every 0.2 seconds; it is only an overlap proxy. Six-player close-pair
frequency rose slightly, so the result is not a universal overlap reduction.
Contacts with floor-depth difference above 36 units fell from 537 to zero in
this sample. This depth proxy is separate from corridor correctness, which is
asserted against captured hit geometry. Neither version timed out in these
runs. The new positioning and narrower contacts lengthen crowd rounds; this
is the measured readability-versus-tempo tradeoff, not hidden by the sample.

To reproduce, export the baseline into an empty temporary directory with
`git archive 3891268 | tar -x -C /tmp/stickman-diagonal-before`, then run
`node scripts/compare-directional.mjs /tmp/stickman-diagonal-before`. The script
prints the raw measurements and summaries as JSON and never modifies a match
from its rendering layer.
