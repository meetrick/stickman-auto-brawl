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
3. [ ] Provide a real diagonal live-bout preset and shallow upper-body depth
   projection, then compare equal seeded initial layouts with the previous
   version. Check first-contact delay, combat activity, timeout and overlap.
4. [ ] Validate five styles, both directions, vertical approaches, edges,
   moving targets, guards/dodges, grabs, rushes, teams, KOs and 6/12/24 crowds.
   Commit each chunk and release through a PR.

Acceptance requires no off-corridor contact or magnetic side tracking, bounded
limb lengths, no added jump behavior, no artificial turn queues, and no mutation
of simulation state by rendering. Actual browser and physical-phone checks must
be reported separately from validating-context or native-pose rendering tests.
