# Elemental Journey — Playtest 01 Development Summary

[English](#english) · [中文](#中文)

## English

The Ice World revisions respond to the three findings in [Playtest Feedback 01](playtest-01.md). The playtest report records the original observations and the status of each fix.

### Development sequence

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

### Reported development test counts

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

### B5 final verification

The 1 December 2026 run used Node.js 22.23.3 and Chromium on `feature/ice-playtest-fixes` at `02cbdeb3bd1057a04179c141196d8adf77b4d9fb`.

| Check | Actual result |
| --- | --- |
| `node assets/tools/validate.mjs` | Passed. 8 asset packages, 320 PNG files, 30 rooms and 1 audio file. |
| `npm --prefix testfolder test` | 26 logic tests and 17 browser tests passed. Zero failures or skips. |
| `node scripts/build-pages.mjs` | Built the formal offline game with 137 runtime textures. The 50 built WebPs, Ice sprite files, renderer and engine matched the production files byte for byte. The embedded Ice world data matched `world.json` after accounting for the generated texture paths. |
| `git diff --check HEAD` | Passed. |
| Original evidence integrity | All seven original PNGs matched the files archived at `f98b74c` and the B5 starting HEAD byte for byte. |

The user's B4.4 approval records the developer manual gameplay checks from that stage. Narrow-screen browser tests used simulated touch.

### Follow-up retest

The user's follow-up confirmation that PT01-01, PT01-02 and PT01-03 were resolved is recorded as a developer retest pass for each item. Independent player retesting and physical mobile device verification remain pending. [Room-by-room follow-up results](playtest-01.md#5-follow-up-retest)

### Development evidence

The preserved captures cover the key gameplay states. Gate and icicle evidence was recaptured from the B5 formal offline build because the B1 and B2 temporary captures were unavailable. The Steam Shaft prototype and production captures come from the B3.2 and B4.3 verification runs.

#### PT01-01 Cave Gate

- Original playtest evidence shows the frozen gate and overlapping arches during Fire casting. [Before casting](evidence/01-cave-gate-before.png) · [Original melt](evidence/02-cave-gate-melting.png)
- B5 automated browser evidence shows the same view before casting, at approximately half melt and after the ice clears. The frame stays in place throughout. [Closed](implementation-evidence/pt01-01-gate-closed.png) · [Partial melt](implementation-evidence/pt01-01-gate-partial-melt.png) · [Open](implementation-evidence/pt01-01-gate-open.png)

#### PT01-02 Icicle Blockade

- Original playtest evidence shows two casts from different positions and aim angles. [Farther cast](evidence/03-icicle-cast-range.png) · [Closer cast](evidence/04-icicle-close-range.png)
- B5 automated browser evidence compares two controlled positions in the same view. Facing right at room-local `x=220`, keyboard Fire targeted the ground. At `x=230` it locked onto the icicles. A separate pointer cast from `x=180` locked onto the icicles when held at the visible tip at `(369, 406)`. [Outside automatic range](implementation-evidence/pt01-02-keyboard-out-of-range.png) · [Inside automatic range](implementation-evidence/pt01-02-keyboard-in-range.png) · [Pointer tip hit](implementation-evidence/pt01-02-pointer-tip-hit.png)

#### PT01-03 Steam Shaft

- The original playtest view shows the short shelf beside the well. The B4.3 formal offline capture shows the new passage, ice cliff and steam route in play. [Original layout](evidence/05-steam-shaft-current.png) · [Final passage and ascent](implementation-evidence/pt01-03-steam-mid-shaft.png)
- B3.2 prototype evidence compares standing on the earlier low ceiling with the solid cliff stopping the leftward jump. [B3.1 and B3.2 prototype comparison](implementation-evidence/pt01-03-prototype-cliff-comparison.png)
- B4.3 automated browser evidence shows the blocked left jump in the final art and the successful crossing from the flat surface into `i12`. [Blocked left jump](implementation-evidence/pt01-03-solid-cliff-blocks-left-jump.png) · [Crossing into i12](implementation-evidence/pt01-03-i10-i12-crossing.png)

## 中文

**《元素旅途》试玩 01 开发总结**

这批冰雪世界修订对应首次试玩发现的三个问题。原始观察及各项修复进展见试玩报告。 [试玩反馈 01](playtest-01.md#中文)

### 开发顺序

| 阶段 | 工作与决定 |
| --- | --- |
| Task A | 追查洞门绘制、冰锥的两种锁定方式，以及蒸汽井的碰撞、升力和美术依赖。按房间规划修订和回归测试。 |
| B0 | 建立本地逻辑和 Chromium 浏览器测试基线。 |
| B1 | 把洞门拆成固定石拱与可融冰层，保留融化和通行规则。提交 `df5dbbd` 同步门体美术与冰雪地图预览。 |
| B2 | 将 `i06` 自动锁定距离增至 205 px，以可见冰锥轮廓检测指针命中。提交 `6d85cbb` 保留掉落危险和现有精灵。 |
| B3 | 制作地下通道、火与水的蒸汽升力、井道以及地面出口原型。 |
| B3.1 | 用户要求平整雪面后，将其延伸至房间边缘并加入双向高差过渡。B3 与 B3.1 记录在 `d41d422`。 |
| B3.2 | 用户发现可从左侧顶板绕行后，将实体冰崖向上延伸并保留下方通道。在 `edcc4f3` 验证左跳受阻和向右通行。 |
| B4.1 | 冻结几何方案，交付精确地形透明遮罩、机关位置、相邻房间和投影参考。 |
| B4.2 | 最终背景、地形和景物在项目外制作并由用户批准。 |
| B4.3 | 整合批准图层，更新地图衍生图，重新生成受影响的三个 WebP。对齐 249 px 高差两侧的 24 px 拼接区域与运行时投影。提交 `02cbdeb`。 |
| B4.4 | 用户手动试玩后批准正式游戏。三项开发者手动验证通过。 |
| B5 | 重新构建正式离线游戏，运行全套回归，检查证据归档并记录结果。 |

先验证几何，团队便能调整落脚点、封住左侧绕行路线，无需每次修订都重画地形。通过通行和碰撞验证后，精确遮罩为冰崖、通道、竖井和雪面提供了固定边界，也便于逐像素核对最终美术。

### 开发阶段测试通过数

下表记录各开发阶段报告的自动化通过数。原试玩与复测状态见试玩报告。 [试玩报告](playtest-01.md#中文)

| 阶段 | 逻辑测试 | 浏览器测试 |
| --- | ---: | ---: |
| B0 | 12 | 10 |
| B1 | 13 | 11 |
| B2 | 17 | 13 |
| B3 | 23 | 15 |
| B3.1 | 24 | 15 |
| B3.2 | 26 | 15 |
| B4.3 | 26 | 17 |

### B5 最终验证

2026 年 12 月 1 日使用 Node.js 22.23.3 和 Chromium，在 `feature/ice-playtest-fixes` 的 `02cbdeb3bd1057a04179c141196d8adf77b4d9fb` 上执行。

| 检查 | 实际结果 |
| --- | --- |
| `node assets/tools/validate.mjs` | 通过。8 个资产包、320 张 PNG、30 个房间和 1 个音频文件。 |
| `npm --prefix testfolder test` | 26 个逻辑测试、17 个浏览器测试通过，无失败或跳过。 |
| `node scripts/build-pages.mjs` | 生成带 137 个运行时纹理的正式离线游戏。构建中的 50 张 WebP、冰雪精灵、渲染器和引擎与正式源码逐字节一致。扣除生成的纹理路径后，内嵌的冰雪世界数据与 `world.json` 一致。 |
| `git diff --check HEAD` | 通过。 |
| 原始证据完整性 | 七张原始 PNG 与 `f98b74c` 归档及 B5 开始时的 HEAD 逐字节一致。 |

B4.4 的用户批准记录了该阶段的开发者手动游玩验证。窄屏浏览器测试使用模拟触控。

### 后续复测

用户确认 PT01-01、PT01-02 和 PT01-03 均已解决，各项均记为开发者复测通过。独立玩家复测和手机真机验证仍待进行。 [逐关复测结果](playtest-01.md#5-后续复测)

### 开发证据

这些截图覆盖关键玩法状态。因 B1 和 B2 的临时截图已无法取得，洞门与冰锥证据取自 B5 正式离线构建。蒸汽井的原型和正式版截图来自 B3.2 与 B4.3 验证。

#### PT01-01 洞门

- 原试玩证据显示冻结洞门及施火时重叠的拱门。 [施法前](evidence/01-cave-gate-before.png) · [原融化画面](evidence/02-cave-gate-melting.png)
- B5 浏览器自动化在同一视角记录了施法前、约融化一半及冰层完全消失时的画面。拱门全程固定。 [关闭](implementation-evidence/pt01-01-gate-closed.png) · [部分融化](implementation-evidence/pt01-01-gate-partial-melt.png) · [打开](implementation-evidence/pt01-01-gate-open.png)

#### PT01-02 冰锥路障

- 原试玩证据对应两次不同位置、不同瞄准角度的施法。 [较远施法](evidence/03-icicle-cast-range.png) · [较近施法](evidence/04-icicle-close-range.png)
- B5 浏览器自动化在同一视角比较两个固定位置。角色面右、位于局部 `x=220` 时，键盘火施法落在地面。到 `x=230` 时锁定冰锥。另一次指针施法从 `x=180` 长按可见尖端 `(369, 406)`，成功锁定。 [自动范围外](implementation-evidence/pt01-02-keyboard-out-of-range.png) · [自动范围内](implementation-evidence/pt01-02-keyboard-in-range.png) · [命中尖端](implementation-evidence/pt01-02-pointer-tip-hit.png)

#### PT01-03 蒸汽井

- 原试玩画面显示井边的矮平台。B4.3 正式离线截图显示新通道、冰崖和蒸汽路线。 [原布局](evidence/05-steam-shaft-current.png) · [最终通道与上升](implementation-evidence/pt01-03-steam-mid-shaft.png)
- B3.2 原型证据对比了站在原低顶板上的情况，以及实体冰崖阻止向左跳跃后的情况。 [B3.1 与 B3.2 原型对比](implementation-evidence/pt01-03-prototype-cliff-comparison.png)
- B4.3 浏览器自动化截图显示最终美术中的左跳受阻，以及从平坦雪面顺利进入 `i12`。 [左跳受阻](implementation-evidence/pt01-03-solid-cliff-blocks-left-jump.png) · [进入 i12](implementation-evidence/pt01-03-i10-i12-crossing.png)
