# Elemental Journey — Playtest Feedback 01

[English](#english) · [中文](#中文)

## English

### 1. Playtest overview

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

#### Testing objectives

The playtest aimed to identify issues in visual interaction feedback, casting usability and level design. The participant feedback below is paraphrased from the in-person conversation.

### 2. Feedback and proposed revisions

#### PT01-01 — Icebound Cave Gate (Ice 04): Gate changes size during melting

**Current behaviour.** When Fire is used to melt the snow or ice blocking the cave entrance, the visible gate appears to shrink and a larger arch appears behind it. The two arches overlap during the interaction.

**Participant feedback.** P01 suggested melting only the obstruction and keeping the gate's appearance unchanged.

**Team analysis.** The overlapping arches can obscure which part of the entrance is responding to Fire.

**Proposed revision.** Separate the obstruction's melt behaviour from the gate structure. Keep the gate's original size, position and proportions as the obstruction melts. Prevent a second arch from appearing and preserve the intended gate-opening and progression conditions.

**Suggested verification.** Cast Fire at the obstruction and check the full melt. Confirm that only the obstruction changes and a single, fixed arch stays visible. Pass through the entrance after melting and check that retry restores the initial obstruction.

##### Supporting evidence

| Figure 1. Ice obstruction before casting | Figure 2. Overlapping arches during melting |
| --- | --- |
| ![Icebound Cave Gate before casting](evidence/01-cave-gate-before.png) | ![Gate scaling and overlapping arches during melting](evidence/02-cave-gate-melting.png) |

#### PT01-02 — Icicle Blockade (Ice 05): Limited Fire interaction range

**Current interaction.** The puzzle uses Fire to melt the overhead icicles.

**Participant feedback.** P01 reported having to move very close before a Fire cast affected the icicles. P01 suggested a modest increase in range to make casts easier to execute while preserving the challenge.

**Team analysis.** Figures 3 and 4 show different casting positions and aim angles. The effective range needs a controlled comparison with consistent aim.

**Proposed revision.** Moderately increase the effective Fire-to-icicle detection range in this room and align the casting effects with that range. Retain a distance limit so the player still needs to position and aim appropriately.

**Suggested verification.** Compare Fire casts before and after the revision from near, intermediate and distant positions, using comparable aim and hold duration. Check that the icicles melt reliably from a moderately greater distance, distant casts remain ineffective and the visual feedback matches activation. Check other Fire puzzles for regressions.

##### Supporting evidence

| Figure 3. Fire cast from farther away | Figure 4. Fire cast from closer to the icicles |
| --- | --- |
| ![Fire cast from farther away with the overhead icicles visible](evidence/03-icicle-cast-range.png) | ![Closer Fire cast angled up towards the icicles](evidence/04-icicle-close-range.png) |

*Figure 4 includes a small screenshot thumbnail at the lower-right edge.*

#### PT01-03 — Steam Shaft (Ice 08): Underground-to-surface route needs clearer spatial structure

**Current layout and intended mechanic.** The current layout places a well next to a raised section of terrain. During the playtest, the team explained that the intended Fire and Water reaction should generate steam that lifts the character through an icy underground shaft to the surface.

**Participant feedback.** After the team's explanation, P01 suggested raising and thickening the relevant terrain so that it better supports and communicates the upward route.

**Team analysis.** The current layout makes the connection between the well, the vertical passage and the surface exit difficult to read.

**Proposed revision.** Increase the height and thickness of the relevant terrain, define the vertical shaft and adjust the surface exit and landing area to match the steam-powered route. Preserve the Fire and Water reaction and align visual terrain, collision geometry, steam lift and camera behaviour. Determine the final dimensions during the gameplay revision.

**Suggested verification.** Trigger the Fire and Water reaction and confirm that it produces steam. Ride the steam through the shaft, land at the surface exit and continue the level. Check the visual terrain against the collision geometry, look for places where the character could get stuck and confirm that the layout fits the Ice world. In the follow-up playtest, check whether a player can read the route without a verbal explanation.

##### Supporting evidence

![Current Steam Shaft layout](evidence/05-steam-shaft-current.png)

*Figure 5. Current level layout with the well beside the raised terrain.*

| Figure 6. Annotated design proposal for the shaft and terrain | Figure 7. Annotated design proposal for the surface exit |
| --- | --- |
| ![Annotated proposal showing the upward shaft route](evidence/06-steam-shaft-proposed.png) | ![Annotated proposal showing the surface exit](evidence/07-steam-shaft-exit-proposed.png) |

### 3. Improvement tracking

The suggested priorities are recommendations for team review.

| ID | Level | Identified issue | Suggested priority | Implementation status | Implementation commits | Developer retest | Independent player retest |
| --- | --- | --- | --- | --- | --- | --- | --- |
| PT01-01 | Ice 04 / `i05` | Gate scaling and overlap during melting | High | Completed | `df5dbbd` | Passed | Pending |
| PT01-02 | Ice 05 / `i06` | Short Fire-to-icicle interaction range | High | Completed | `6d85cbb` | Passed | Pending |
| PT01-03 | Ice 08 / `i10` | Vertical shaft and surface exit structure | Medium–High | Completed | `d41d422`, `edcc4f3`, `02cbdeb` | Passed | Pending |

### 4. Implementation and verification

Automated technical verification passed on the formal offline build at `02cbdeb`. The user's B4.4 approval records the developer manual gameplay checks from that stage. [Development test counts and screenshot provenance](playtest-01-development.md) · [Follow-up retest](#5-follow-up-retest)

#### PT01-01 — Icebound Cave Gate

**Root cause.** The renderer scaled the original ice-and-arch image during melting while drawing a second, larger arch behind it. That made the stone frame appear to change size.

**Implemented.** The room uses one fixed stone arch and a separate ice sprite. Only the ice is clipped as Fire progresses. The 1.48-second melt retains progress when casting stops, and the gate blocks movement until melting completes. Retry restores the obstruction. The room data, sprite manifest, initial object layer, room map, continuous Ice map, overview and offline asset preview were synchronised.

**Verification.** Automated checks passed for the fixed arch bounds, interrupted and resumed melting, the collision release, passage to `i06` and retry. The independent retest will check whether players can tell what melts and when they can enter. [Gate evidence](playtest-01-development.md#pt01-01-cave-gate)

#### PT01-02 — Icicle Blockade

**Root cause.** Keyboard auto-targeting used a 182 px limit against a fixed anchor. Pointer hit detection used a separate 94 px radius around the same anchor. The visible tip at room coordinates `(369, 406)` was about 98.4 px from the anchor at `(415, 319)`, so it missed the old hit region.

**Implemented.** This room's automatic Fire range increased from 182 to 205 px. Mouse and direct touch use the icicle silhouette with 5 px edge tolerance and the existing 290 px cast reach. The outline and beam aim follow the sprite during melting and falling. The 1.32-second melt, falling hazard and PNG/WebP artwork were retained. The targeting code, room data and embedded preview data were updated.

**Verification.** Automated checks passed for keyboard range limits, mouse and simulated touch targeting, tip and empty-space detection, melt continuation, safe passage, the falling hazard and retry. The snowdrift and ground-Fire regression checks also passed. The independent retest will assess the range in normal play. Tapping the icicle tip on a physical mobile device remains unverified. [Icicle evidence](playtest-01-development.md#pt01-02-icicle-blockade)

#### PT01-03 — Steam Shaft

**Root cause.** The well sat next to a short raised shelf with lower ground beyond it. The old lift and terrain lacked a clear shaft and a continuous surface exit. The first flat-surface prototype also let the player return over the left ceiling.

**Implemented.** The final room has an underground passage, a solid left ice cliff, a 115 px shaft, a nine-second steam lift to `y=136` and a 394 px flat snowy surface at `y=176`. The route keeps Fire followed by Water, and the bidirectional link to `i12` converts a 249 px elevation difference. The approved background, terrain and scenery were integrated with the existing well and steam. The room map, Ice map, overview and panorama were synchronised, and the affected WebPs and runtime projection now align the snow line across the elevation change.

**Verification.** Automated checks passed for terrain Alpha against collision, well and steam rendering, lift activation, cliff blocking, the surface landing, both directions across the seam and retry. The route passed with keyboard and simulated narrow-screen touch. The independent retest will check whether players can discover the route without a verbal explanation. [Steam Shaft evidence](playtest-01-development.md#pt01-03-steam-shaft)

### 5. Follow-up retest

The user confirmed that the three reported issues were resolved. The developer retest outcomes below are separate from the 30 November 2026 participant session.

| ID | Result | Confirmed outcome |
| --- | --- | --- |
| PT01-01 | Passed | A single arch kept its size and position while the ice melted. |
| PT01-02 | Passed | Fire reached the icicles from farther away than in the original playtest. |
| PT01-03 | Passed | The revised steam route through the vertical shaft and onto the surface exit worked in gameplay. |

For the next independent player session, record the build, device, browser, observed interactions and any help needed. Check direct touch and the narrow-screen route on a physical mobile device.

### 6. Testing limitations

One participant gave verbal feedback during an in-person session of approximately five minutes. These findings are preliminary qualitative feedback from a sample too small to support statistical generalisation to all players. The team explained the Steam Shaft mechanic during the original session, so independent discovery remains to be tested. Independent player retesting and physical mobile device verification are pending for all three rooms.

## 中文

**《元素旅途》试玩反馈 01**

### 1. 试玩概况

| 项目 | 详情 |
| --- | --- |
| 参与者 | P01（一位匿名同学） |
| 方法 | 现场游玩与口头反馈 |
| 试玩日期 | 2026 年 11 月 30 日 |
| 证据日期 | 2026 年 11 月 30 日 |
| 试玩版本 | [已发布网页版（GitHub Pages）](https://sd5913.github.io/No-Idea-project/) |
| 构建提交 | 未记录 |
| 范围 | 冰雪 04、05 和 08 |
| 设备 | MacBook Pro |
| 浏览器 | 未记录 |
| 时长 | 约 5 分钟 |
| 反馈条数 | 3 |

#### 试玩目标

观察视觉反馈、施法易用性和关卡设计中的问题。下文根据现场口头反馈转述。

### 2. 反馈与修订提案

#### PT01-01 · 冰封洞门（冰雪 04）· 融化时门体变形

**当时表现。** 用火融化堵住洞口的冰雪时，可见洞门似乎缩小，背后出现更大的拱门。两个拱门在过程中重叠。

**玩家反馈。** P01 建议只融化堵塞物，保持门体外观固定。

**团队分析。** 重叠的拱门会让人难以看出洞口哪部分正在响应火元素。

**建议修订。** 将堵塞物的消融和门体结构分开。融化期间维持门体的位置、尺寸与比例，避免第二道拱门出现，并保留开门和继续通关的条件。

**建议验证。** 对堵塞物施火并观察完整消融过程，确认只有堵塞物变化，画面只显示一个固定拱门。融化后穿过洞口，然后重试确认堵塞恢复。

##### 截图证据

| 图 1. 施法前的冰层 | 图 2. 融化中重叠的拱门 |
| --- | --- |
| ![施法前的冰封洞门](evidence/01-cave-gate-before.png) | ![融化时门体缩放、拱门重叠](evidence/02-cave-gate-melting.png) |

#### PT01-02 · 冰锥路障（冰雪 05）· 火元素交互距离短

**当时操作。** 解谜需要用火融化头顶冰锥。

**玩家反馈。** P01 表示必须靠得很近，施火才会作用于冰锥。建议适度增加距离，让施法更容易，同时保留挑战。

**团队分析。** 图 3 和图 4 中的施法站位及瞄准角度不同。有效距离需要在瞄准一致的条件下比较。

**建议修订。** 适度增大本关火元素检测冰锥的距离，并对齐施法特效。保留距离限制，让玩家仍需选择合适位置和瞄准方向。

**建议验证。** 比较修订前后在近、中、远三个位置的施法，保持瞄准与按住时间相近。确认中距离能稳定融化，过远施法仍无效，且视觉反馈符合实际命中。对其他火元素谜题做回归检查。

##### 截图证据

| 图 3. 较远处施火 | 图 4. 靠近冰锥施火 |
| --- | --- |
| ![较远处施火，画面显示头顶冰锥](evidence/03-icicle-cast-range.png) | ![靠近冰锥向上施火](evidence/04-icicle-close-range.png) |

*图 4 的右下角带有一张截图缩略图。*

#### PT01-03 · 蒸汽井（冰雪 08）· 地下通往地面的路线不清楚

**当时布局与预期玩法。** 水井旁有一段较高地形。试玩时团队解释，火和水应产生蒸汽，将角色沿地下冰井托到地面。

**玩家反馈。** 听完说明后，P01 建议提高并加厚对应地形，使向上路径更清晰，也更符合玩法。

**团队分析。** 原布局中水井、竖直通道与地面出口的联系不明显。

**建议修订。** 提高并加厚地形，明确竖井，调整地面出口和落脚区。保留火与水反应，并对齐地形画面、碰撞几何、蒸汽升力和镜头。具体尺寸在玩法修订时确定。

**建议验证。** 触发火与水反应并确认产生蒸汽。乘蒸汽升到地面出口，再继续通关。核对画面与碰撞，检查角色可能卡住的位置和画面是否符合冰雪世界风格。后续试玩观察玩家能否自行发现路线。

##### 截图证据

![原蒸汽井布局](evidence/05-steam-shaft-current.png)

*图 5. 原关卡布局，水井位于较高地形旁。*

| 图 6. 竖井与地形的标注设计 | 图 7. 地面出口的标注设计 |
| --- | --- |
| ![向上穿过蒸汽井的路线设计](evidence/06-steam-shaft-proposed.png) | ![地面出口设计](evidence/07-steam-shaft-exit-proposed.png) |

### 3. 修订跟踪

优先级为提交给团队评审的建议。

| ID | 关卡 | 发现的问题 | 建议优先级 | 实现状态 | 实现提交 | 开发者复测 | 独立玩家复测 |
| --- | --- | --- | --- | --- | --- | --- | --- |
| PT01-01 | 冰雪 04 / `i05` | 融化时门体缩放且重叠 | 高 | 完成 | `df5dbbd` | 通过 | 待进行 |
| PT01-02 | 冰雪 05 / `i06` | 火元素作用冰锥的距离过短 | 高 | 完成 | `6d85cbb` | 通过 | 待进行 |
| PT01-03 | 冰雪 08 / `i10` | 竖井和地面出口结构不清楚 | 中高 | 完成 | `d41d422`、`edcc4f3`、`02cbdeb` | 通过 | 待进行 |

### 4. 实现与验证

`02cbdeb` 的正式离线构建通过自动化技术验证。B4.4 的用户批准记录了该阶段的开发者手动游玩检查。 [测试数量和截图来源](playtest-01-development.md#中文) · [后续复测](#5-后续复测)

#### PT01-01 · 冰封洞门

**原因。** 渲染器融化时缩放原来的冰层与拱门合成图，同时在后面绘制另一个更大的拱门，导致石框看似改变大小。

**实现。** 使用一个固定石拱和独立冰精灵。施火进度只裁切冰层。融化需要 1.48 秒，停止施法保留进度。融化完成前不能通行，重试恢复冰层。同步更新房间数据、精灵清单、初始机关层、房间图、冰雪连续地图、总览与离线资产预览。

**验证。** 自动化检查了固定拱门尺寸、停止后继续融冰、解除碰撞、进入 `i06` 和重试。独立复测将观察玩家能否看懂融化对象和进入时机。 [洞门证据](playtest-01-development.md#pt01-01-洞门)

#### PT01-02 · 冰锥路障

**原因。** 键盘自动锁定使用相对固定锚点 182 px 的限制。指针以同一锚点和 94 px 半径做命中检测。可见尖端在房间坐标 `(369, 406)`，离锚点 `(415, 319)` 约 98.4 px，落在原命中范围之外。

**实现。** 本关自动火元素范围从 182 增至 205 px。鼠标和直接触控使用冰锥轮廓，保留 5 px 边缘容差与原有 290 px 施法距离。轮廓和光束在消融及下落期间跟随冰锥。保留 1.32 秒消融、掉落危险和 PNG/WebP 画面。更新锁定代码、房间数据及内嵌预览数据。

**验证。** 自动化检查了键盘距离边界、鼠标与模拟触控、尖端和空白区域命中、继续融化、安全通行、下落危险及重试。雪堆和地面火元素回归通过。独立复测将检查正常游玩距离，真机触碰尖端仍待验证。 [冰锥证据](playtest-01-development.md#pt01-02-冰锥路障)

#### PT01-03 · 蒸汽井

**原因。** 水井旁是短平台，平台后地面较低。原蒸汽升力与地形没有形成清楚的竖井和连续地面出口。首个平雪面原型还允许玩家从左侧顶板上方返回。

**实现。** 最终房间包含地下通道、左侧实体冰崖、115 px 宽竖井、持续九秒并上升至 `y=136` 的蒸汽，以及 `y=176` 处 394 px 宽的平整雪面。路线继续用先火后水的顺序，双向连接 `i12` 时转换 249 px 高差。将批准的背景、地形、景物与原水井及蒸汽合成。同步更新房间地图、冰雪地图、总览和全景。受影响的 WebP 与运行时投影使雪线在高差两侧对齐。

**验证。** 自动化检查了地形透明遮罩与碰撞、水井和蒸汽绘制、升力激活、冰崖阻挡、地面落脚、双向过界及重试。键盘和模拟窄屏触控均走通。独立复测将观察玩家能否自行发现路线。 [蒸汽井证据](playtest-01-development.md#pt01-03-蒸汽井)

### 5. 后续复测

用户确认三个问题均已解决。下表是开发者复测，试玩者的原始体验记录日期为 2026 年 11 月 30 日。

| ID | 结果 | 已确认表现 |
| --- | --- | --- |
| PT01-01 | 通过 | 融冰时只出现一个拱门，位置与大小固定。 |
| PT01-02 | 通过 | 可以在比原试玩更远的位置用火作用于冰锥。 |
| PT01-03 | 通过 | 可以乘蒸汽沿改造后的竖井到达地面出口。 |

下一轮独立试玩需记录构建版本、设备、浏览器、实际操作及是否需要提示。使用手机真机验证直接触控和窄屏路线。

### 6. 测试限制

仅一位参与者进行了约 5 分钟的现场试玩，并提供口头反馈。样本只支持初步定性观察，无法推及所有玩家。团队在原试玩中解释了蒸汽井机制，玩家能否独立发现仍待验证。三个房间仍待独立玩家复测和手机真机验证。
