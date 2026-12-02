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

| ID | Level | Identified issue | Suggested priority | Implementation status | Implementation commits | Developer retest | Independent player retest |
| --- | --- | --- | --- | --- | --- | --- | --- |
| PT01-01 | Ice 04 / `i05` | Gate scaling and overlap during melting | High | Completed | `df5dbbd` | Passed | Pending |
| PT01-02 | Ice 05 / `i06` | Short Fire-to-icicle interaction range | High | Completed | `6d85cbb` | Passed | Pending |
| PT01-03 | Ice 08 / `i10` | Vertical shaft and surface exit structure | Medium–High | Completed | `d41d422`, `edcc4f3`, `02cbdeb` | Passed | Pending |

## 4. Implementation and verification

Automated technical verification passed on the formal offline build at `02cbdeb`. The user's B4.4 approval records the developer manual gameplay checks from that stage. [Development test counts and screenshot provenance](playtest-01-development.md) · [Follow-up retest](#5-follow-up-retest)

### PT01-01 — Icebound Cave Gate

**Root cause.** The renderer scaled the original ice-and-arch image during melting while drawing a second, larger arch behind it. That made the stone frame appear to change size.

**Implemented.** The room uses one fixed stone arch and a separate ice sprite. Only the ice is clipped as Fire progresses. The 1.48-second melt retains progress when casting stops, and the gate blocks movement until melting completes. Retry restores the obstruction. The room data, sprite manifest, initial object layer, room map, continuous Ice map, overview and offline asset preview were synchronised.

**Verification.** Automated checks passed for the fixed arch bounds, interrupted and resumed melting, the collision release, passage to `i06` and retry. The independent retest will check whether players can tell what melts and when they can enter. [Gate evidence](playtest-01-development.md#pt01-01-cave-gate)

### PT01-02 — Icicle Blockade

**Root cause.** Keyboard auto-targeting used a 182 px limit against a fixed anchor. Pointer hit detection used a separate 94 px radius around the same anchor. The visible tip at room coordinates `(369, 406)` was about 98.4 px from the anchor at `(415, 319)`, so it missed the old hit region.

**Implemented.** This room's automatic Fire range increased from 182 to 205 px. Mouse and direct touch use the icicle silhouette with 5 px edge tolerance and the existing 290 px cast reach. The outline and beam aim follow the sprite during melting and falling. The 1.32-second melt, falling hazard and PNG/WebP artwork were retained. The targeting code, room data and embedded preview data were updated.

**Verification.** Automated checks passed for keyboard range limits, mouse and simulated touch targeting, tip and empty-space detection, melt continuation, safe passage, the falling hazard and retry. The snowdrift and ground-Fire regression checks also passed. The independent retest will assess the range in normal play. Tapping the icicle tip on a physical mobile device remains unverified. [Icicle evidence](playtest-01-development.md#pt01-02-icicle-blockade)

### PT01-03 — Steam Shaft

**Root cause.** The well sat next to a short raised shelf with lower ground beyond it. The old lift and terrain lacked a clear shaft and a continuous surface exit. The first flat-surface prototype also let the player return over the left ceiling.

**Implemented.** The final room has an underground passage, a solid left ice cliff, a 115 px shaft, a nine-second steam lift to `y=136` and a 394 px flat snowy surface at `y=176`. The route keeps Fire followed by Water, and the bidirectional link to `i12` converts a 249 px elevation difference. The approved background, terrain and scenery were integrated with the existing well and steam. The room map, Ice map, overview and panorama were synchronised, and the affected WebPs and runtime projection now align the snow line across the elevation change.

**Verification.** Automated checks passed for terrain Alpha against collision, well and steam rendering, lift activation, cliff blocking, the surface landing, both directions across the seam and retry. The route passed with keyboard and simulated narrow-screen touch. The independent retest will check whether players can discover the route without a verbal explanation. [Steam Shaft evidence](playtest-01-development.md#pt01-03-steam-shaft)

## 5. Follow-up retest

The user confirmed that the three reported issues were resolved. The developer retest outcomes below are separate from the 30 November 2026 participant session.

| ID | Result | Confirmed outcome |
| --- | --- | --- |
| PT01-01 | Passed | A single arch kept its size and position while the ice melted. |
| PT01-02 | Passed | Fire reached the icicles from farther away than in the original playtest. |
| PT01-03 | Passed | The revised steam route through the vertical shaft and onto the surface exit worked in gameplay. |

For the next independent player session, record the build, device, browser, observed interactions and any help needed. Check direct touch and the narrow-screen route on a physical mobile device.

## 6. Testing limitations

One participant gave verbal feedback during an in-person session of approximately five minutes. These findings are preliminary qualitative feedback from a sample too small to support statistical generalisation to all players. The team explained the Steam Shaft mechanic during the original session, so independent discovery remains to be tested. Independent player retesting and physical mobile device verification are pending for all three rooms.
