# Elemental Journey — Playtest 01 Development Summary

The Ice World revisions respond to the three findings in [Playtest Feedback 01](playtest-01.md). The playtest report records the original observations and the status of each fix.

## Development sequence

| Stage | Work and decision |
| --- | --- |
| Task A | Traced the gate renderer, the two icicle targeting paths, and the Steam Shaft's collision, lift and artwork dependencies. Planned room-specific revisions and regression coverage. |
| B0 | Established the local logic and Chromium browser test baseline. |
| B1 | Split the cave gate into a fixed arch and melting ice, preserving the melt and passage rules. Synchronised the gate art and Ice map previews in `df5dbbd`. |
| B2 | Extended `i06` automatic targeting to 205 px and matched pointer hit detection to the visible icicle shape. Preserved the falling hazard and existing sprites in `6d85cbb`. |
| B3 | Prototyped the underground passage, Fire and Water steam lift, shaft and surface exit. |
| B3.1 | After the user requested a flat snowy surface, extended it to the room boundary and added the bidirectional elevation transition. B3 and B3.1 are recorded in `d41d422`. |
| B3.2 | After the user identified a route over the left ceiling, extended the solid ice cliff upward while preserving the passage below. Verified the blocked jump and rightward exit in `edcc4f3`. |
| B4.1 | Handed off the frozen geometry with an exact terrain Alpha mask, object placement, and neighbouring room and projection references. |
| B4.2 | The final background, terrain and scenery were produced externally and approved by the user. |
| B4.3 | Integrated the approved layers, synchronised the map derivatives, regenerated the three affected WebPs, and aligned the 24 px seam and runtime projection across the 249 px elevation difference. Commit `02cbdeb`. |
| B4.4 | The user approved the final formal game after manual gameplay. Developer manual gameplay verification passed for all three items. |
| B5 | Rebuilt the formal offline game, ran the full regression suite, checked the evidence archive and documented the results. |

Validating geometry first let the team adjust the landing and close the left-ceiling bypass without repainting the terrain after each revision. Once traversal and collision were approved, the exact mask gave the artist stable boundaries for the ice cliff, passage, shaft and snowy surface. The same mask made it possible to verify the final artwork pixel by pixel.

## Reported development test counts

These figures count passing automated checks reported at each development stage. The original participant session and follow-up status are in the [playtest report](playtest-01.md).

| Stage | Logic tests | Browser tests |
| --- | ---: | ---: |
| B0 | 12 | 10 |
| B1 | 13 | 11 |
| B2 | 17 | 13 |
| B3 | 23 | 15 |
| B3.1 | 24 | 15 |
| B3.2 | 26 | 15 |
| B4.3 | 26 | 17 |

## B5 final verification

The 1 December 2026 run used Node.js 22.23.3 and Chromium on `feature/ice-playtest-fixes` at `02cbdeb3bd1057a04179c141196d8adf77b4d9fb`.

| Check | Actual result |
| --- | --- |
| `node assets/tools/validate.mjs` | Passed. 8 asset packages, 320 PNG files, 30 rooms and 1 audio file. |
| `npm --prefix testfolder test` | 26 logic tests and 17 browser tests passed. Zero failures or skips. |
| `node scripts/build-pages.mjs` | Built the formal offline game with 137 runtime textures. The 50 built WebPs, Ice sprite files, renderer and engine matched the production files byte for byte. The embedded Ice world data matched `world.json` after accounting for the generated texture paths. |
| `git diff --check HEAD` | Passed. |
| Original evidence integrity | All seven original PNGs matched the files archived at `f98b74c` and the B5 starting HEAD byte for byte. |

The user's B4.4 approval records the developer manual gameplay checks from that stage. Narrow-screen browser tests used simulated touch.

## Follow-up retest

The user's follow-up confirmation that PT01-01, PT01-02 and PT01-03 were resolved is recorded as a developer retest pass for each item. Independent player retesting and physical mobile device verification remain pending. [Room-by-room follow-up results](playtest-01.md#5-follow-up-retest)

## Development evidence

The preserved captures cover the key gameplay states. Gate and icicle evidence was recaptured from the B5 formal offline build because the B1 and B2 temporary captures were unavailable. The Steam Shaft prototype and production captures come from the B3.2 and B4.3 verification runs.

### PT01-01 Cave Gate

- Original playtest evidence shows the frozen gate and overlapping arches during Fire casting. [Before casting](evidence/01-cave-gate-before.png) · [Original melt](evidence/02-cave-gate-melting.png)
- B5 automated browser evidence shows the same view before casting, at approximately half melt and after the ice clears. The frame stays in place throughout. [Closed](implementation-evidence/pt01-01-gate-closed.png) · [Partial melt](implementation-evidence/pt01-01-gate-partial-melt.png) · [Open](implementation-evidence/pt01-01-gate-open.png)

### PT01-02 Icicle Blockade

- Original playtest evidence shows two casts from different positions and aim angles. [Farther cast](evidence/03-icicle-cast-range.png) · [Closer cast](evidence/04-icicle-close-range.png)
- B5 automated browser evidence compares two controlled positions in the same view. Facing right at room-local `x=220`, keyboard Fire targeted the ground. At `x=230` it locked onto the icicles. A separate pointer cast from `x=180` locked onto the icicles when held at the visible tip at `(369, 406)`. [Outside automatic range](implementation-evidence/pt01-02-keyboard-out-of-range.png) · [Inside automatic range](implementation-evidence/pt01-02-keyboard-in-range.png) · [Pointer tip hit](implementation-evidence/pt01-02-pointer-tip-hit.png)

### PT01-03 Steam Shaft

- The original playtest view shows the short shelf beside the well. The B4.3 formal offline capture shows the new passage, ice cliff and steam route in play. [Original layout](evidence/05-steam-shaft-current.png) · [Final passage and ascent](implementation-evidence/pt01-03-steam-mid-shaft.png)
- B3.2 prototype evidence compares standing on the earlier low ceiling with the solid cliff stopping the leftward jump. [B3.1 and B3.2 prototype comparison](implementation-evidence/pt01-03-prototype-cliff-comparison.png)
- B4.3 automated browser evidence shows the blocked left jump in the final art and the successful crossing from the flat surface into `i12`. [Blocked left jump](implementation-evidence/pt01-03-solid-cliff-blocks-left-jump.png) · [Crossing into i12](implementation-evidence/pt01-03-i10-i12-crossing.png)
