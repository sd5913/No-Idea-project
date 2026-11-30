# Elemental Journey — Playtest Feedback 01

## 1. Playtest overview

| Item | Details |
| --- | --- |
| Participant | P01 (one classmate, anonymous) |
| Method | In-person gameplay and verbal feedback |
| Playtest date | 30 November 2026 |
| Evidence date | 30 November 2026 |
| Tested version | [Published web game (GitHub Pages)](https://sd5913.github.io/No-Idea-project/) |
| Exact build commit | Not recorded |
| Test scope | Ice 04, Ice 05 and Ice 08 |
| Device | MacBook Pro |
| Browser | Not recorded for the participant |
| Playtest duration | Approximately 5 minutes |
| Feedback items | 3 |

### Testing objectives

The playtest aimed to identify issues in visual interaction feedback, casting usability and level design. The participant feedback below is paraphrased from the in-person conversation.

## 2. Feedback and proposed revisions

### PT01-01 — Icebound Cave Gate (Ice 04): Gate changes size during melting

**Current behaviour.** When Fire is used to melt the snow or ice blocking the cave entrance, the visible gate appears to shrink and a larger arch appears behind it. The two arches overlap during the interaction.

**Participant feedback.** P01 suggested melting only the obstruction and keeping the gate's appearance unchanged.

**Team analysis.** The overlapping arches can obscure which part of the entrance is responding to Fire.

**Proposed revision.** Separate the obstruction's melt behaviour from the gate structure. Keep the gate's original size, position and proportions as the obstruction melts. Prevent a second arch from appearing and preserve the intended gate-opening and progression conditions.

**Suggested verification.** Cast Fire at the obstruction and check the full melt. Confirm that only the obstruction changes and a single, fixed arch stays visible. Pass through the entrance after melting and check that retry restores the initial obstruction.

#### Supporting evidence

| Figure 1. Ice obstruction before casting | Figure 2. Overlapping arches during melting |
| --- | --- |
| ![Icebound Cave Gate before casting](evidence/01-cave-gate-before.png) | ![Gate scaling and overlapping arches during melting](evidence/02-cave-gate-melting.png) |

### PT01-02 — Icicle Blockade (Ice 05): Limited Fire interaction range

**Current interaction.** The puzzle uses Fire to melt the overhead icicles.

**Participant feedback.** P01 reported having to move very close before a Fire cast affected the icicles. P01 suggested a modest increase in range to make casts easier to execute while preserving the challenge.

**Team analysis.** Figures 3 and 4 show different casting positions and aim angles. The effective range needs a controlled comparison with consistent aim.

**Proposed revision.** Moderately increase the effective Fire-to-icicle detection range in this room and align the casting effects with that range. Retain a distance limit so the player still needs to position and aim appropriately.

**Suggested verification.** Compare Fire casts before and after the revision from near, intermediate and distant positions, using comparable aim and hold duration. Check that the icicles melt reliably from a moderately greater distance, distant casts remain ineffective and the visual feedback matches activation. Check other Fire puzzles for regressions.

#### Supporting evidence

| Figure 3. Fire cast from farther away | Figure 4. Fire cast from closer to the icicles |
| --- | --- |
| ![Fire cast from farther away with the overhead icicles visible](evidence/03-icicle-cast-range.png) | ![Closer Fire cast angled up towards the icicles](evidence/04-icicle-close-range.png) |

*Figure 4 includes a small screenshot thumbnail at the lower-right edge.*

### PT01-03 — Steam Shaft (Ice 08): Underground-to-surface route needs clearer spatial structure

**Current layout and intended mechanic.** The current layout places a well next to a raised section of terrain. During the playtest, the team explained that the intended Fire and Water reaction should generate steam that lifts the character through an icy underground shaft to the surface.

**Participant feedback.** After the team's explanation, P01 suggested raising and thickening the relevant terrain so that it better supports and communicates the upward route.

**Team analysis.** The current layout makes the connection between the well, the vertical passage and the surface exit difficult to read.

**Proposed revision.** Increase the height and thickness of the relevant terrain, define the vertical shaft and adjust the surface exit and landing area to match the steam-powered route. Preserve the Fire and Water reaction and align visual terrain, collision geometry, steam lift and camera behaviour. Determine the final dimensions during the gameplay revision.

**Suggested verification.** Trigger the Fire and Water reaction and confirm that it produces steam. Ride the steam through the shaft, land at the surface exit and continue the level. Check the visual terrain against the collision geometry, look for places where the character could get stuck and confirm that the layout fits the Ice world. In the follow-up playtest, check whether a player can read the route without a verbal explanation.

#### Supporting evidence

![Current Steam Shaft layout](evidence/05-steam-shaft-current.png)

*Figure 5. Current level layout with the well beside the raised terrain.*

| Figure 6. Annotated design proposal for the shaft and terrain | Figure 7. Annotated design proposal for the surface exit |
| --- | --- |
| ![Annotated proposal showing the upward shaft route](evidence/06-steam-shaft-proposed.png) | ![Annotated proposal showing the surface exit](evidence/07-steam-shaft-exit-proposed.png) |

## 3. Improvement tracking

The suggested priorities are recommendations for team review.

| ID | Level | Identified issue | Suggested priority | Implementation status | Related Issue / PR | Retest |
| --- | --- | --- | --- | --- | --- | --- |
| PT01-01 | Ice 04 | Gate scaling and overlap during melting | High | Pending | — | Pending |
| PT01-02 | Ice 05 | Short Fire-to-icicle interaction range | High | Pending | — | Pending |
| PT01-03 | Ice 08 | Vertical shaft and surface exit structure | Medium–High | Pending | — | Pending |

## 4. Next steps and retesting

Review the three proposals and implement the agreed revisions in a separate gameplay change. Run technical checks and retest the affected rooms with players. After verification, record the implementation, related Issue or PR links, tested version, session date, outcomes and remaining limitations here.

## 5. Testing limitations

One participant gave verbal feedback during an in-person session of approximately five minutes. These findings are preliminary qualitative feedback from a sample too small to support statistical generalisation to all players. The team explained the Steam Shaft mechanic during the session, so independent discovery remains to be tested. Further playtesting is required after implementation.
