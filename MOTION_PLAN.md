# Cinematic motion rollout

The combat simulation is already functional. This work changes presentation,
not health, hit timing, reach, AI, RNG, ranking or knockout physics.

1. [x] Add an authored full-body rig and a two-character motion studio.
   Start with Boxing and Taekwondo. Separate the staged motion study from a
   real simulated bout; make effects optional and show contact frames.
2. [x] Author run, braking, stance and grounded attack sequences. Add foot
   contact locking and short pose transitions. Verify bone lengths, grounded
   support, interruption and immutable defeated bodies.
3. [x] Connect the motion layer to normal matches, extending the rig to all
   five styles. Preserve held, airborne and legacy attack poses as fallbacks.
   Verify deterministic combat with/without rendering, mobile portrait and
   landscape, reduced motion, replay and 24-fighter rendering cost.
4. Test and commit each chunk, merge, publish both the game and studio,
   and provide a reviewable visual result.

## Visual acceptance

- A support foot stays in the same world position through its contact phase.
- The torso has separate waist and chest motion; elbows and knees follow
  authored arcs instead of snapping between unreachable end targets.
- Run → brake → ready and attack → guard have short, continuous transitions.
- Boxing has compact guards, shoulder-led punches and low slips. Taekwondo
  has a side-on stance, a distinct knee chamber and long grounded kicks.
- Attacks remain readable without trails, flashes, hit-stop or camera shake.
- Staged defenses and reactions are explicitly labeled as choreography;
  simulated bout contacts are driven only by real combat events.

## Refinement after this rollout

The foundation was reviewed with Boxing/Taekwondo before adding Ninja's low
sweeps, Judo's grip/hip throw and Kickboxing's body/heel kicks to the same rig.
The studio now offers selectable Boxing/Taekwondo, Ninja/Kickboxing,
Judo/Kickboxing and Kickboxing/Boxing studies and live bouts; normal matches
use all five disciplines. Further clip polish should be judged
in the effects-free studio first, not inferred from passing geometry tests.

## Grounded fighting-game exchanges

The next refinement uses original procedural choreography inspired by the
weight transfer and exchange rhythm of 3D fighting games. No game assets,
animation data or named character moves are imported.

1. [x] Separate coiling, late acceleration, contact, follow-through and
   rechambering. Strengthen the Boxing jab/cross/hook/uppercut and Taekwondo
   chambered body/high kicks while retaining the existing contact times.
2. [x] Drive distinct head/body recoil, guard compression and defensive
   recovery from actual combat events. Keep visual state renderer-owned.
3. [x] Align the effects-free study's exchanges and counter beats with the
   authored tracks; apply the layer in both live bouts and normal crowds.
4. [x] Check complete motion cycles, rendering isolation, inert KOs, team
   behavior and 24-fighter Canvas integration; commit each chunk.

Release through a PR with the shared module/style versions refreshed.
Browser playback and physical-device performance still need interactive review;
validated Canvas commands and a native pose preview do not substitute for it.

## Remaining-discipline refinement

1. [x] Ninja: low alternating palms, rising palm, rotating sweep and a low
   driving rush; low-contact victim knee compression.
2. [x] Judo: two-hand entry, pull/hip loading and paired held-body motion,
   with clear miss/interruption/release behavior.
3. [x] Kickboxing: its own guarded punches, hip-driven body kick and heel
   follow-through rather than reusing Boxing's punch clips.
4. [x] Add selectable effects-free studies/live bouts for these disciplines;
   validate complete cycles, actual grab pairing, team/KO isolation and the
   mobile-size 24-fighter Canvas path. Release via signed commits and a PR.

## Contextual KO rest poses

- [x] Capture a lethal-contact descriptor without consuming RNG; author five
  mirrored floor silhouettes with small stat-derived limb/style variations.
- [x] Keep actual flight/collateral physics and zero-HP elimination timing;
  blend descending poses by landing height and preserve exact bone lengths.
- [x] Freeze completely at ground contact or forced round-end settlement.
  Draw settled bodies dimmer, with floor shadows, behind active fighters.
- [x] Verify static/mirrored geometry, small-hop apex behavior, draw ordering,
  KO immutability and unchanged prior-version physics/results/RNG samples.

The added silhouette and landing layers are presentation-only. They do not
add an after-landing ragdoll, recovery animation or clock-driven corpse motion.

## Boxing exchange reference: weight, rhythm and paired response

This iteration establishes a Boxing reference before another all-style polish
pass. The live Boxing combination still ends in its existing uppercut; a staged
jab/cross/hook study is a visual comparison, not a new combo rule. All motions
are independently authored; no Tekken assets or animation data are imported.

1. [x] Author separate jab, cross, hook and uppercut timing. Load the hips,
   release the waist before the chest, accelerate the striking arm late, and
   regather the guard before the body returns. Keep the other hand protecting
   the head. Preserve the existing exact contact time, grounded feet and reach.
   Keep a hook's bent elbow even during contact correction.
2. [x] Carry recorded Boxing strike identity into presentation cues. Show a
   quick jab recoil, heavier cross recoil and a hook's larger head/chest turn.
   Delay lower-body response slightly behind the head; retain head/body/low
   distinctions, real guards, interruption and completely inert settled KOs.
3. [x] Add an effects-free Boxing/Boxing study with jab/cross/hook and a
   slip/counter, localized bookmarks and the existing live-bout option.
   Validate full cycles, paired contacts, feet, hook bends, cue lifetime,
   same-seed results/RNG, mobile-size Canvas integration and study controls.
4. Review an actual-pose preview, refresh public module versions, run the
   full suite and sign each implementation commit. Release through a PR;
   merge only the tested tree and verify Pages serves that exact tree.

Acceptance: the load, contact and return must be distinguishable without any
effects; jab/cross stay straight at contact while hooks retain a bent elbow;
the guard hand remains folded. A miss has no victim reaction, an interrupted
strike immediately yields to the actual hit/defense state, and rendering cannot
change damage, hit timing, RNG, team interactions or placement. Review actual
browser playback and physical phones separately if those tools are unavailable;
geometry tests and a static preview cannot establish perceived animation quality.

The first pose-sheet review exposed crowding between the recovering hook
attacker and the victim's returning head. The torso now starts unwinding as the
hands regather, keeping some forward weight without holding full follow-through.
