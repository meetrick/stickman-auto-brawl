# Stickman Auto Brawl

A mobile-first HTML5 Canvas spectator auto-battler for 2–24 procedural fighters. Random stats, personalities, grounded unarmed combos, and flying-body collisions make each seeded match different. Normal matches have no weapons, poles, walls, or damaging floor traps.

[Play online](https://meetrick.github.io/stickman-auto-brawl/)

## Run and test

Requires Node.js 20.11 or later. No installation or build step is needed. The HTML entry calls UI boot once, with a shared release query on module imports so existing browsers fetch a consistent action-module release. Keep that query aligned in the HTML, runtime imports, and Node tests when updating the release.

```sh
npm start
npm test
```

Open http://127.0.0.1:5173. Use `?seed=72` for a reproducible match or `?seed=72&demo=1` for a staged domino opening. GitHub Pages publishes `main` from the repository root; `.nojekyll` serves the static browser modules directly. Relative paths support the `/stickman-auto-brawl/` project URL.

## Match setup and language

New installations default to eight participants; existing saved counts and names are preserved. Up to 24 participants can join.

**New match** opens a setup dialog for participant count (2–24), names (up to 16 characters), martial arts and personalities. Personality is independently selectable as Random, Aggressive, Cowardly, Pressure fighter, Trickster, Opportunist, or Counterfighter. Older saved setups default the new choices to Random. Hidden draft choices survive count changes; Cancel discards edits. The roster shows temperament and current intent instead of requiring extra floating combat notices. Names appear above fighters, in the roster, combat notes, and victory announcement. Blank inputs receive defaults. Changing the count preserves hidden draft names; Cancel leaves the current match unchanged. Setup pauses the simulation until dismissed.

English is the first-visit default. The header language button and setup selector switch English/Korean UI and combat callouts without resetting a match. Count, names, per-fighter style and personality choices, and language are remembered in this browser's localStorage, with an in-memory fallback. Names are rendered as text and escaped in HTML. Replay preserves the current round's seed, names, count, resolved styles and resolved personalities; the staged demo uses eight fighters.

## Combat and arena

- HP 80–130, base speed 90–155, power 0.8–1.25×, random favored attacks and tempo.
- Random Ninja, Boxing, Judo, Kickboxing, or Taekwondo disciplines affect attack weights, punch follow-ups, and recovery footwork independently of personality.
- Aggressive, Cowardly, Brawler, Trickster, Opportunist, and Counterfighter personalities; Walker, Runner, and stamina-limited Sprinter movement.
- Grounded jab/cross Punch chains into Kick, a braking Dash, a grounded Uppercut, and a low physical lift-and-throw Grab. Normal AI never selects JumpKick; the legacy move remains available to direct physics tests. There are no weapon attacks in normal matches.
- All fighters start and remain unarmed. Cowards retreat with alternating lateral steps and short grounded bursts instead of repeatedly jumping, then commit to fighting when only two participants remain. Ordinary hits and uppercuts recoil on the floor; throws retain a short, low flight for collateral collisions.
- Each attack has a 10% critical roll: 3× damage and 2× knockback. Cleave victims share the attack's critical roll.
- Thrown and knocked bodies can bowl over standing fighters, including airborne KO bodies. Swept collision checks prevent tunneling and repeated damage to the same victim during one flight.
- Open floor: no rotating poles or walls interrupt the fight.
- **No landmines or floor spike traps**, including in the demo. Floors are clear except for optional health potions, which restore up to 30 HP and never revive a KO. At most three potions exist, expiring after 20 seconds.
- Defeated fighters fall once, then remain permanently still: no flailing, breathing, sliding, get-up, or environmental relaunch. Round end settles KO bodies so they are never frozen in midair. Nonlethal hits can still recover.

Legacy wall, pole, and weapon code is retained for isolated regression tests. The browser creates open-floor, unarmed matches; it offers no weapon or obstacle mode.

## Mobile spectator UI

The arena and live crit/domino/hit/heal counters take priority. A compact first-out strip identifies last place; View standings opens the rank and elimination lists. The bottom dock uses 48px phone touch targets and safe-area padding. Roster and combat notes collapse on phones. **More** contains setup, seed replay, and the demo. Automatic close-up framing works on desktop, portrait phones and short landscape canvases; the camera button is available on every layout. It follows the active fighter and actual attack/hold target, falling back to a nearby opponent. An opponent across the arena does not pull the shot into empty space. Short landscape shots now enlarge the fight instead of effectively fitting the entire arena. Signature windups retain their 1.1-second focus hold. **Overview** shows the complete arena without stretching; edge markers identify fighters outside a close shot. Reduced-motion preference defaults to Overview. Explicitly selecting Auto under that preference uses static shots that reframe when combat leaves a safe inset, rather than freezing on an offscreen fight.

All 238 tests pass. The new camera regression checks fail on the previous public version and pass after the fix. They move a fight across portrait, short-landscape and desktop canvases through both the camera and real Canvas renderer. They cover explicit reduced-motion Auto, static safe shots at arena edges, actual attack targets, lethal-hit sources, distant opponents, pause, resize, Overview, signature holds and RNG isolation. Interactive browser playback and physical phones were not tested in this environment.

Pause, 0.5× / 1× / 2× speed, and camera selection affect presentation only. Physics runs at a fixed 120 Hz. A round ends with one survivor, simultaneous KO, or a 90-second draw. Hidden tabs avoid catch-up bursts; paused/finished rounds stop continuous drawing. Canvas resizing uses ResizeObserver and roster health values update in place.

## Architecture and reference

- `styles.js`: discipline profiles and style validation. `defense.js`: timed guards/dodges, reaction reads, and directional contact resolution.
- `app.js`: deterministic match simulation. `fighter.js`: combat, AI, movement, and defeat.
- `pose.js`: keyframed hand/foot targets and two-bone IK. `renderer.js`: articulated drawing, trails, effects, and depth sorting.
- `arena.js`: legacy obstacle physics for isolated tests. `hazards.js`: potion spawning and floor pickup contact.
- `results.js`: localized, escaped standings and elimination timeline markup.
- `ui.js`: spectator controls and setup. `settings.js`: preference validation/storage. `i18n.js`: English/Korean messages.
- `x/y` are floor coordinates, `z` is height, `vz` is vertical velocity; projection is `(x, y - z)`.

The paper palette, ink outlines, fluttering headbands, and keyframed end-effector/IK architecture are inspired by [meetrick/stick_brawl](https://github.com/meetrick/stick_brawl/blob/main/script.js). Poses and unarmed/weapon moves are authored for this game; no source or assets are copied.

## Validation

Node's built-in tests cover attacks/crit boundaries, IK limb lengths, attack silhouettes, grabs and interruption, weapon differences/cleave limits, sprint/evade behavior, swept body/pole collisions, trap absence, potion limits, permanent defeat, preference persistence and safe names, translations, seeded replay, and complete 2-/6-/12-/16-/24-player rounds. Integration checks run 32 full random matches and verify natural use of unarmed attacks without weapons, poles, walls, or damaging floor traps. Ranking tests cover KO-time recording, shared places, timeout survivors, event-log truncation, duplicate/unsafe names, replay reset, and deterministic complete rounds. Style tests check AI move preferences, valid combinations and interruption, legacy preference migration, resolved-style replay, distinct stances, every attack/variant's IK lengths, inert KO poses, and full rounds for all five disciplines.

Browser checks include phone portrait/landscape and desktop layouts, a scrollable 24-player setup at 320×568, language/name restoration, and published GitHub Pages execution. These are browser viewport checks, not physical-device certification.

## Fighting styles

Each participant can use **Random style**, **Ninja**, **Boxing**, **Judo**, **Kickboxing**, or **Taekwondo** in the match setup dialog. Random is the default, including for older saved preferences. Choices are saved per participant; decreasing and increasing the fighter count preserves hidden draft choices. Cancel discards style edits. Changing UI language translates choices without changing the battle. The roster and standings display the resolved discipline.

| Style | Movement and pose | Attack preference and punch follow-up |
| --- | --- | --- |
| Ninja | Low stance, forward-leaning run, wider lateral recovery steps, face wrap | Low sweeping kicks and dashes; Punch → Kick → Dash |
| Boxing | High guard, short grounded shuffles, gloves | Punches and uppercuts; Punch → Punch → Uppercut. AI never chooses kicks or grabs. |
| Judo | Wide base, open hands, close pressure, waist belt | Grips and a lower hip-loading throw; Punch → Grab |
| Kickboxing | Guarded steps, hand wraps, alternating side/high roundhouse kicks | Kicks mixed with punches; Punch → Punch → Kick |
| Taekwondo | Side-on stance, chambered side kicks, higher roundhouse kicks, collar and belt | Kick → Kick → Kick; spinning hook signature. No AI grabs or uppercuts. |

These are stylized procedural game disciplines rather than sporting-rule simulations. Styles affect choices, combinations, footwork, and presentation; they do not directly multiply HP, attack damage, or movement speed. Random base stats and personality remain independent. A follow-up requires contact, range, and recovery, and a hit cancels pending combinations. Short-hop cooldowns and grounded-combat limits still apply. Pure pose sampling consumes no simulation RNG. Fixed style selections still consume the normal spawn style roll, so they cannot shift another participant's base stat rolls.

## Defense and counters

`brain.js` separates temperament from martial art. Aggressive fighters pursue the nearest opponent; Brawlers pressure and briefly retaliate against the last attacker; Cowardly fighters use bounded zigzag retreats and look for safe nearby healing when injured; Tricksters retain wide flanking routes. Opportunists prefer vulnerable opponents already occupied by another fighter, while Counterfighters circle at range and wait for visible recovery before committing. Counterfighters also attempt defense more often. No temperament predicts critical rolls or gets extra HP, damage, invulnerability, or free healing.

Tactical movement plans refresh at most every 0.2 seconds, opportunists hold a valid target for 0.6 seconds, and patient waits last at most 0.45–0.65 seconds before a forced commitment. Emergency withdrawals last 0.7 seconds before 1.1 seconds of re-engagement. Flee routes score nearby opponents and walls to avoid blindly backing into another fighter. Injured survival personalities may pursue an armed potion within 230 units if opponents do not occupy it; pursuits are bounded. Real counters, connected combinations and the final duel override tactical waiting. Attack, hold, stun and KO physics continue to own their respective states. Brain calculations consume no combat RNG; the same seed and setup reproduce the round.

Fighters can react once to a targeted incoming windup. Style and personality influence whether they try a frontal guard or grounded dodge. Defense costs stamina, has startup/recovery exposure, and shares a 1.15–1.65 second reuse gate. It cannot start while attacking, stunned, airborne, held, or low on stamina.

A successful frontal guard covers one contact, takes 25% chip damage and 22% horizontal push, and prevents launch. Grabs and rear attacks bypass it; critical, signature, and dash contacts break it while retaining some damage reduction. A dodge's brief active window avoids only the specific attack it read, once; another attacker, a new attack, grabs, or a flying body remain dangerous. Dodged and successfully blocked attacks cannot open the attacker's connected combo. Successful defense opens a short counter opportunity rather than a guaranteed hit. The defender must recover and remain in range.

Cowardly fighters face their nearest opponent while retreating along alternating diagonal routes. Short escape accelerations stay on the floor and use the existing stamina-limited sprint. A retreat lasts 0.8–1.25 seconds before a 1.2-second commitment to re-engage; exhaustion, corners, successful defensive counter opportunities, and the final duel also prevent endless fleeing. These behaviors follow the assigned temperament, whether selected or rolled; choosing a temperament does not change the martial art.

Guard poses raise both forearms, boxing dodges duck through the torso, and ninja dodges use a low side-step. Grounded backward run cycles look toward the threat. Dodge afterimages and short motion streaks obey reduced-motion preference. A small guard crescent and one localized BLOCK / DODGED / GUARD BREAK notice explain defensive contacts without adding another floating label. Chip hits on a successful guard do not trigger heavy hit-stop.

Defense tests cover directional chip damage, guard breaks/bypasses, one-attack dodge windows, recovery exposure, resource/cooldown gates, counters, natural defense and escape use, deterministic full-round rankings, and IK geometry for every style's defense and recovery.

## Impact feedback

Heavy uppercuts/throws receive a 25 ms presentation hit-stop; critical or signature contacts receive 45 ms. A shared 200 ms gate prevents overlapping contacts from stacking freezes. A short expanding contact ring and damped Canvas shake (at most 2.2 CSS pixels horizontally) emphasize the hit. Light jabs do not stop play. Reduced-motion preference disables hit-stop, shake, and the expanding ring.

`impact.js` observes event objects without mutating the match or consuming RNG. The UI delays fixed simulation steps briefly and drops excess frame backlog on impact, preventing a fast-forward burst after the hold. Seeded physics, combat time, and elimination ordering remain deterministic; presentation time can run slightly longer. New matches reset feedback, and manual pause/setup do not advance it.

## Combat choreography

`martial-motion.js` supplies original discipline-specific ordinary attack poses, not only special moves. Ninja keeps a deep crouch and sweeps near the floor; Boxing uses a narrow high guard, driven jabs/crosses and deep uppercut loading; Judo reaches with both hands and lowers the hips before the throw; Kickboxing drives forward into body kicks; Taekwondo leans away into large, high extended kicks. Hip drive, chambering, follow-through and recoil make the silhouettes visibly different before a signature unlocks. New strike poses align full extension to the attack's actual contact time without changing damage, reach or collision timing.

Turning projection keeps the hip and supporting foot in place and preserves at least 72% of the torso's authored horizontal silhouette when edge-on. Limbs wrap around the body instead of collapsing and sliding the whole fighter. Authored limbs still retain their original IK lengths. Regression tests compare ordinary style silhouettes and attack heights, including low Ninja sweeps, Kickboxing body kicks and Taekwondo high kicks.

Guard and dodge poses also differ by discipline: low Ninja slips, compact Boxing shell/weave, wide open-hand Judo frames, squared Kickboxing guard, and side-on Taekwondo leans. Judo hands use a small open grip silhouette. Grounded hit reactions bend the torso farther in the actual push direction while retaining the discipline's stance height; they do not introduce launches or extra stun. Settled KO bodies remain inert.

Each style periodically upgrades its familiar attack into a signature animation: Ninja **Shadow Kick**, Boxing **Dynamite Hook**, Judo **Hip Throw**, Kickboxing **Spinning Heel**, and Taekwondo **Spinning Hook Kick**. After 1.5 seconds of fighter age, every third use of the matching move can become a signature when its seven-second reuse gate is clear. Signatures use longer, explicit windup/contact/recovery timing, two restrained pose afterimages, and a longer fist/foot trail. The Judo victim visibly rotates across the hip before release. The attacker stays grounded; no full-body flips or extra jumps are introduced.

Signature contacts use the same damage and knockback values as their base attack and retain the normal 10% critical roll. Windups can be interrupted, missed signatures deal no damage, and interrupted holds release the victim. Technique names remain available in the collapsed combat notes. The arena keeps impact flashes and trails, but no floating attack names. Its single brief banner prioritizes eliminations and otherwise shows only a connected combo finisher, without naming the technique. Tests exercise all five signature contacts, interruptibility, cooldowns, IK lengths, bounded body rotation, and natural signature use across 32 full matches.

Normal matches use original procedural jab/cross, side-kick, dash, grounded uppercut, and low lift-and-throw poses. Jabs and rear-hand crosses alternate torso loading and extension, then finish with a planted side kick. End-effector trails follow the fist/foot path. Grounded victims recoil through their chest and head while keeping their feet planted; landing bends the knees before recovery. The legacy JumpKick remains upright with a low ballistic hop and a 3.5-second reuse delay plus landing recovery, but no normal AI discipline selects it.

The grounded exchange direction was requested with the [Stickman Fighter Epic Battle reference](https://poki.com/kr/g/stickman-fighter-epic-battle). No assets or source were copied. Legacy weapon choreography remains in isolated regression tests, but weapons never spawn in browser matches.

Grounded turning choreography also takes movement inspiration from the [Supreme Duelist Stickman animation reference](https://www.youtube.com/watch?v=d5YYlPaWbIk), using independently authored procedural motion. Ninja signature kicks and Kickboxing/Taekwondo turning kicks rotate around the upright axis on a planted support foot, completing the turn at contact. This is a shallow 3D projection, not a screen-space flip: head height and the support foot stay fixed during projection, while torso/limb depth and the visible face change through the turn. Punches alternate loading and releasing the shoulders, with a sharper jab recovery. Normal unarmed attack recovery is 0.18–0.42 seconds before the fighter's tempo multiplier, keeping exchanges brisk without shortening interruptible signature windups. No extra particles, flashes or shake were added for this change.

Authored IK geometry stays separate from its visual projection. The same projection is used for the fighter, existing afterimages and existing strike trails. Rotation and projection consume no RNG and never move collision boxes, extend attack reach or add contacts. Tests verify planted-foot turns, forward-facing contact, torso loading, finite projected geometry, interruption, immutable KO bodies, and identical battle results with or without rendering poses.

## Connected combos and finishers

Connected follow-ups form readable sequences: Ninja Punch → Kick → Silent Rush, Boxing Punch → Punch → Rising Uppercut, Judo Punch → Grand Hip Throw, Kickboxing Punch → Punch → Spinning Heel, and Taekwondo Kick → Kick → Spinning Hook Kick. An eligible final follow-up can use its named finisher after 1.5 seconds of fighter age while the shared seven-second signature gate is clear. Otherwise it remains a normal final attack. Ninja's low dash and Boxing's rising uppercut have dedicated finisher tracks; Judo, Kickboxing, and Taekwondo extend their existing signature choreography with the appropriate finish timing.

The single moment banner shows eliminations and real combo finishes; routine hits, counters, guards, dodges, and critical notices stay quiet. Dodged or guarded contacts cannot advance a combo. Combo finish notices identify the attacking fighter; the combat feed shows attacker → victim for hits. The display does not fabricate multi-hits or add damage multipliers. All five styles retain grounded movement, defense/counterplay, and immutable settled KO poses. Tests verify finisher contact/interruption, all-style IK geometry, localized combo/counter labels, correct actor attribution, and natural finishers across 40 seeded rounds.

## Elimination order and standings

Each knockout is recorded when HP reaches zero at the end of a fixed 120 Hz physics step, even if the body is still airborne. The elimination ledger is independent of the bounded combat-event feed. First out is last place; the survivor is first. Same-step knockouts share a place and an elimination position, using competition ranking (for example, 1, 2, 2, 4). Participant IDs only order display rows inside a tie; they do not decide a winner.

During a round, surviving fighters have no assigned place. At the 90-second limit, any remaining survivors share first place, without an HP tiebreak or a fabricated elimination. If everyone is knocked out, there is no surviving winner, and the last simultaneous KO group shares first place. The UI explains ties and timeout results in English and Korean.

The first-out strip stays visible below the arena. Final standings open automatically at round end; View standings scrolls to all participants and the chronological elimination log, with participant numbers and times shown to 0.01 seconds. Long summary names are limited to two lines; full names remain in the lists. Results belong to the current round and reset on a new match, replay, or page reload; match history is not persisted. Names, style choices, and participant/language preferences remain saved separately.

## Copyright and license

Copyright 2026 Hwangjae Lee (meetrick).

This project is licensed under the **Apache License, Version 2.0**
([Apache-2.0](LICENSE)). See [NOTICE](NOTICE) for copyright and source
acknowledgments, including the reference project
[Stick Brawl](https://github.com/meetrick/stick_brawl).


## Crowd movement

For 13–24 participants, two spaced starting rows prevent overlapping spawn clusters. Every 0.2 seconds, a deterministic planner chooses approach positions around opponents and favors nearby free space. Aggressive fighters continue to chase the nearest opponent; cowardly fighters keep reacting to the nearest threat. Other personalities can spread pressure between opponents, while active attacks, follow-ups and counter opportunities retain their commitment.

Approach distance respects each discipline: Judo closes for throws, Boxing steps into punching range, and kick specialists keep more room. Local steering and gentle separation reduce overlapping feet during free movement. They do not reposition attacks, guards, dodges, held fighters, airborne bodies, recoil, or defeated fighters. Temporary contact during a grab or rush remains intentional. The final duel uses direct pursuit. The planner consumes no combat RNG and remains reproducible with the same seed and settings.

Close-up edge markers show at most four badges per side, grouping additional offscreen fighters into a `+N` badge. Full standings still include every participant. Navigation tests cover spawn spacing, reachable approach positions, protected combat/death states, deterministic 24-player rankings, and reduced sustained crowd overlap without suppressing attack activity.


## Motion studio

Open **More → Motion studio**, or `motion.html`, for a close two-character movement study and a separate real simulated bout. The staged study is explicitly labeled as choreography with no scoring; live-bout hits and results use the existing combat rules. Effects start off. Pause, slow playback, timeline seeking and English/Korean labels support motion review. See [MOTION_PLAN.md](MOTION_PLAN.md) for the staged animation rollout and its visual acceptance criteria.

The cinematic rig authors waist/chest/head angles and relative elbow/knee bends. Boxing and Taekwondo establish separate run, ready, jab/cross/hook/uppercut and chambered kick tracks. The same rig also covers low Ninja sweeps, open-hand Judo grips/hip throws and forward Kickboxing body/heel kicks. The renderer-owned motion director blends clip transitions, locks contacting feet in world space while reachable, bends the stance to accommodate planted feet, and releases a support when an actual step is needed. Scrubbing or restarting resets presentation state. Knockouts and legacy attacks retain their existing physics-driven poses; Judo holds add paired presentation without changing their physics.

All normal-match fighters use this renderer-owned layer. The simulation and the original stateless pose API stay separate. Support locking follows actual rendered world coordinates, and ordinary animation transitions do not modify a fighter. Historical snapshots retain fighter getters so an alive afterimage cannot accidentally use a defeated pose. Other held/airborne bodies, direct legacy attacks and settled KOs retain their existing pose handling; Judo adds its paired hold and short release blend. Main-match replays reset the motion director.

The studio defaults to effects off and 1× speed, has key-frame bookmarks and selectable 6–14-second studies, and starts paused for reduced-motion preference. Its scripted slip/block/reaction beats are illustrative only. The live-bout tab uses real seeded combat from a close starting pair; its hits and outcome are not choreographed.

## Automatic teams

Matching participant names create a team automatically in either language. Names are normalized to Unicode NFC, trimmed, and compared without English letter case (`Alex` and `alex` are teammates). Blank names use the existing distinct defaults. The 16-character display limit still applies before grouping; no translation or transliteration between different names is inferred. Each participant retains their number, stats, style, and personality, while teammates share a color.

Teammates never deliberately target, strike, grab, or defend against one another. Nearby fighters can help an ally being attacked or held, while actual counters and connected combos retain priority. Injured cowardly fighters keep their survival bias. Existing approach slots distribute movement around the opponent. **Flying-body collisions still damage anyone, including allies and the thrower**: throws and domino chains can cause accidental team kills.

A team is eliminated only when its last member is knocked out. The round ends when at most one team remains, including when multiple teammates survive. Team standings use the time the last member falls; the individual elimination ledger remains separate. Same-step team eliminations share a place, and teams still alive at the 90-second limit share first without an HP tiebreak. When everyone has the same name, the round immediately reports that another team is needed. Unique names retain the existing free-for-all rules.

The bilingual home and setup copy focuses on choosing an order among friends: **Who wins? Who’s last? / 누가 1등? 누가 꼴찌?** Setup previews the teams as names are edited. Team matches show the first eliminated **team** as last place, rather than confusing an early individual knockout with a team defeat. The final result names the winning and last-place teams, with team standings above the separate individual survival and elimination records. All-unique names keep the individual first-out/last-place display.

## Grounded exchange refinement

Original full-body strike clips now separate a coiled anticipation/hold from a late acceleration at the existing contact time, followed by follow-through and rechambering. Boxing uses a higher two-hand guard, driven alternating jabs/crosses, a bent-elbow hook and a compressed-to-rising grounded uppercut. Taekwondo visibly chambers the knee, extends the kick and folds the leg back before returning to stance. The shared cadence also applies to Ninja, Judo and Kickboxing clips. This is animation authoring only: damage, reach, RNG, contact timing, team rules and rankings are unchanged.

The renderer now reads recent real hit/block/dodge events through `exchange-motion.js`. Grounded head contacts whip the upper body back, Kickboxing body kicks and dash contacts fold it toward the hit, and grounded uppercuts give a separate chin recoil. A blocked contact compresses the guard instead of showing a victim hit pose. Each discipline has its own guard/slip silhouette; successful defenses regather for the existing counter window. Connected follow-ups and counters use shorter visual transitions. These responses never manufacture a contact, move a physics body, extend stun or enable an extra launch. Held, airborne and defeated bodies retain their physics poses. The event observer consumes no RNG and stores no state on fighters.

At contact, the striking hand/foot is corrected toward the opponent's head, body, low line or raised forearm. The correction solves within the original two-segment limb lengths, fades after contact and leaves the support foot and collision boxes alone. Body-level threats lower one guarding forearm while keeping the other hand high. Hit events retain the attack variant solely so the renderer can distinguish body and high kicks after the attacker recovers. Stances that become too narrow after braking use a small visible foot replant while the other foot stays anchored; attacks, defenses and hit reactions interrupt that presentation step.

The 14-second study adds a slip-and-counter and a jab/cross/grounded-uppercut sequence with paired, explicitly staged responses, plus bookmarks in English and Korean. These snapshots do not score or damage a match. Normal matches and the live bout use only recorded real contacts. Tests cover grounded complete cycles, near-contact alignment, bounded reach, defensive recovery, stable kick-height metadata, a step instead of planted-foot sliding, identical team results with/without the director, and the actual Canvas renderer through a validating context at portrait/landscape sizes with 24 fighters and reduced motion. A native pose preview was rendered for visual inspection; physical phones and interactive browser playback were not tested in this environment.

Ninja refinement adds separate low lead/rear palms, a crouched rising palm, a wider low sweep and a driving rush that no longer borrows an upright generic run. Actual low-kick contacts compress the victim's knees while both feet remain grounded; they do not add a knockdown, launch or stun. Combat statistics and contact timing remain unchanged.

Judo now has its own two-hand entry, collar-side push, rising grip strike and short foot reap. Its throw explicitly pulls, drops the hips, turns beneath the held body and drives through release. `grappling-motion.js` pairs hands to the actually held opponent within the original arm lengths, tucks/rotates that victim and eases the existing hold lift and release rotation. Missed grabs retract without a fake throw; interruptions detach immediately. KO and body-flight physics, throw damage and timing are unchanged. Grappling presentation is renderer-owned and never changes the held fighter's coordinates or velocity.

Kickboxing now uses its own squared, guarded jab/cross and grounded rising strike, with a forward hip-driven body kick and a separate turning heel follow-through. Its hands recover toward a kick-ready guard, and its knee rechambers after extension. This contrasts with Taekwondo's longer side-on, leaning-away silhouette and Boxing's narrower high guard. These are authored movement differences, not extra hits or stat bonuses.

Select **Style matchup** in the motion studio to compare Boxing/Taekwondo (14 seconds), Ninja/Kickboxing (6 seconds), Judo/Kickboxing (8 seconds) or Kickboxing/Boxing (7 seconds). The same selection controls the real seeded live bout, while each staged study has its own English/Korean bookmarks. Direct links such as `motion.html?pair=judo` or `?pair=ninja` open the selected pairing; unknown values use the classic pairing. Pair changes reset the timeline, camera-owned pose state and live match. Staged throws use a labeled, unscored catch/lift/release sequence; they never update a real match or alter preferences. The low-kick guard uses a shin check instead of pulling a sweep up toward a raised hand.

## Directional contact

`combat-line.js` defines a committed floor corridor for unarmed attacks. The direction is captured at attack start with a shallow depth angle; narrow move-specific widths replace the broad front half-plane. Simulation contact checks, threat reads and hand/foot correction use that corridor. Off-line contacts fail before consuming critical-hit RNG. Successful contacts save their original floor position, so follow-through no longer follows a knocked-back opponent. A moving dash includes the interval between contact checks. Programmatic damage helpers and isolated legacy weapon tests retain their existing low-level semantics. See [DIRECTIONAL_COMBAT_PLAN.md](DIRECTIONAL_COMBAT_PLAN.md) for the phased rollout. New-version outcomes may differ from old replays because contact geometry changes; same-version seeds and settings remain reproducible.

Approaches now choose reachable left/right sectors instead of a complete ring, including final duels. Crowds reserve separated depth lanes, keep a short side/lane preference and reconsider congested approaches. A fighter outside the ready corridor takes a continuous positioning step; there is no turn queue, teleport or artificial wait. Temperament-driven retreat/healing and existing defense priorities still run first, while a counter or connected follow-up is retained during a short alignment step. Near obstacles, an invalid approach point falls back to the existing route around the obstacle. Captured floor-line metadata on bounded hit events supports geometry checks without adding spectator labels.

The motion studio's **Live starting positions** selector offers level or diagonal starts for any style matchup. `motion.html?pair=classic&layout=diagonal&mode=live` opens a real seeded diagonal bout; the selector is disabled in unscored scripted studies. A shallow committed heading also gives the upper body a small depth turn. It does not introduce full 3D rotation or change bone lengths in the authored rig. The seeded before/after table in [DIRECTIONAL_COMBAT_PLAN.md](DIRECTIONAL_COMBAT_PLAN.md) records both the contact improvement and the longer crowd rounds, including the small six-player overlap regression.

## Boxing weight and paired exchanges

Boxing jab, cross, hook and uppercut clips now release in stages: the pelvis
drives first, the chest follows, and the striking hand accelerates late into the
existing contact time. Hands regather before the body fully returns to stance;
the torso also starts unwinding early enough to avoid crowding the opponent's
recovering head. The unused hand stays folded in guard. Contact correction caps
a hook's reach to retain its bent elbow instead of straightening it into a jab.
This does not increase simulation reach or move a fighter's collision box.

Real hit events distinguish Boxing jabs, crosses, hooks and uppercuts even after
the attacker has recovered. Their head/chest response differs in strength and
the lower body follows slightly later. Existing body/low-hit reactions, blocks,
interruptions and inert KOs retain their rules. Missed and dodged attacks do not
create hit reactions; contact correction does not chase an active dodge.

Open [the Boxing reference study](https://meetrick.github.io/stickman-auto-brawl/motion.html?pair=boxing)
for an effects-free, unscored jab/guard, cross/hit, curved hook/hit and
slip/counter sequence, with English/Korean bookmarks. The same matchup supports
a real live bout and diagonal starts. This authored study does not add a
guaranteed jab/cross/hook combination to the game: live Boxing still follows its
existing connected-combo and uppercut-finisher rules. Boxing establishes the
weight-transfer reference extended to the other disciplines below.
No Tekken assets, animation data or character moves are imported.

Validation covers complete mirrored strike cycles, planted feet, exact authored
bones, hook bend limits, recorded recoil identity, interruption/KO isolation,
all selectable studio controls and 24-fighter portrait/landscape Canvas commands.
Six before/after full-round comparisons (2/8/24 fighters, seeds 12/72) preserved
physics, statistics, KO order, team standings and RNG while rendering the new
motion layer.
Native pose sheets and an animated pose preview support visual review; interactive
browser playback and physical-phone performance remain unverified here.

## Weight transfer across all disciplines

The other four disciplines now use their own staged release channels rather
than moving the whole rig in unison or borrowing Boxing's timing. Contact stays
at the existing simulation marker. Kicks rechamber before the foot lowers;
hands regather while the body unwinds, with a grounded supporting leg.

| Discipline | Loading and release | Contact response |
| --- | --- | --- |
| Ninja | Fast low hip entry, delayed lead/rear palm, compressed sweep and low rush | Body folds for palms/rushes; knee compression for sweeps |
| Judo | Hands enter before the body drives; pull, lowered hip, brief load and release are separate | Different lead/collar pushes and a low foot-reap response |
| Kickboxing | Strong hip drive precedes the guarded punch or late shin/heel extension | Squared punches, deep body-kick compression and a turning heel recoil |
| Taekwondo | Long knee chamber during waist rotation, late extension and early rechamber | Straighter side-kick push versus head/chest recoil for high roundhouse/hook kicks |

Judo's held victim follows a short pull, tuck, load pause and release driven
only by actual hold progress. Detachment immediately returns to existing flight
and release blending. No held or post-KO clock is introduced. The foot reap's
presentation now aims low; its damage, defense rules and contact geometry do
not change. Contact correction fades away when a recoiling target is out of
limb reach, preserving the original high-kick arc instead of flattening it.

Recorded contacts preserve discipline, variant and signature identity after the
attacker recovers or is interrupted. Head responses travel down the body;
body/low contacts begin at the base. Guard compression differs by stance and
contact height without changing chip damage, stun, stamina or counter rules.
Scripted responses derive the same identity from their authored source contact.

The [Ninja](https://meetrick.github.io/stickman-auto-brawl/motion.html?pair=ninja),
[Judo](https://meetrick.github.io/stickman-auto-brawl/motion.html?pair=judo),
[Kickboxing](https://meetrick.github.io/stickman-auto-brawl/motion.html?pair=kickboxing)
and new [Taekwondo](https://meetrick.github.io/stickman-auto-brawl/motion.html?pair=taekwondo)
studies use these tracks with effects off. Taekwondo's close staged spacing
makes the high contact reachable by the original leg lengths. Its bookmarks
cover chambering, high roundhouse, turning hook and slip/side-kick counter in
English and Korean. Every matchup also supports a real live bout with level
or diagonal starts; scripted studies remain unscored.

Validation covers complete mirrored cycles, actual contacts across all styles,
grounded supports, bone lengths, hold/release, misses, guards, interruption,
cue expiry, inert KOs and all six studio selections. All 231 tests pass. Six
full-round comparisons against the previous main (2/8/24 fighters, seeds 12/72)
preserved physics, statistics, KO order, team standings and RNG while rendering
the new layer. Native contact sheets and
an animated pose preview support visual review; interactive browser playback
and physical-phone performance are not verified in this environment.

## Contextual KO silhouettes

A lethal contact records a static defeat descriptor: head hits fall onto the back, body hits curl sideways, Ninja low kicks leave bent knees and a bracing arm, rush/body collisions stretch the body out, and throws finish prone. The lethal impulse sets the left/right direction; a small variation derived from existing fighter stats adds limb differences without consuming combat RNG or depending on names/language. The descriptor is captured once, never replaced by later impacts. Settled floor poses preserve the original spine/limb lengths and remain independent of elapsed time. Dead airborne bodies retain the existing flight and collateral-damage behavior, and elimination order is still recorded at zero HP.

Descending KO bodies fold into their selected floor silhouette only near actual landing. The blend window is capped by the knock-up's predicted peak, so a small hop cannot pop halfway into the rest pose at its apex. Segment angles blend while preserving bone lengths; the simulation's height, velocity, tumble and body-collision eligibility are untouched. Grounded KOs settle immediately. After landing, every pose is completely static: no clock-based breathing, twitch, recovery, fade-out or extra settling timer. A round-end forced landing still freezes immediately under the existing rules.

Resting bodies use a fixed muted palette with opaque head fills, body-sized floor shadow and a background draw pass in both the main match and live motion studio. Airborne KO bodies retain their normal depth order. Prone heads show the back of the head rather than front-facing eyes. Tests cover all five forms, eight small variants, mirrored directions, exact bone lengths, real lethal/ally-body contacts, small-hop/apex behavior, immutable rest poses and draw ordering. A six-case comparison with the previous version (2/8/24 fighters, seeds 12/72) preserved physics, statistics, KO order, team results and RNG exactly. Native pose sheets were rendered for visual inspection; interactive browser and physical-phone playback were not verified in this environment.
