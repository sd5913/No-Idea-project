# Elemental Journey — Asset Consistency Audit

[English](#english) · [中文](#中文) · [Asset packs / 资产包](#asset-packs--资产包) · [Room audit / 关卡核对](#room-audit--关卡核对)

## English

The D5.2 audit on 3 December 2026 and the D5.3 fixes on 4 December 2026 used Hong Kong dates and the branch `feature/asset-consistency-audit`. The baseline is `bb32005efd82160418e712d6ef69e02cac0a5316`, the merge of PR #22. The team reviewed the D5.2 findings before approving the consistency fixes. [PR #22](https://github.com/sd5913/No-Idea-project/pull/22) · [D5 visual acceptance](readability-polish.md)

The audit checked asset completeness and traceability across eight packs, 30 rooms, six offline preview entries and the reviewed build. Chromium decoded 319 PNGs, 50 runtime WebPs and 25 source audio files. Each room map matches its continuous-map slice. Regeneration in isolation confirmed 26 identical WebPs and small decoded colour differences in the other 24. The reviewed build used the artwork and textures that had passed visual review. [Asset inventory](asset-consistency-evidence/asset-inventory.json) · [Pixel comparisons](asset-consistency-evidence/pixel-comparison.json)

D5.2 found no P0 issue. D5.3 aligned the Game Guide, V2.2 build description, runtime integration notes and delivery records. The provenance notes now identify the outstanding visual sources and distinguish the recorded project-owner decision to release the BGM from independently verifiable rights-holder permission. Physical phone and Safari tests, an independent player retest, the tutor's follow-up visual review and source-rights verification remain open.

### Current version verification

This record documents the completed asset consistency checks, verification and documentation updates within the audit owner's scope for the reviewed build. Teammates can continue developing the game and updating its assets.

## 中文

D5.2 于 **2026 年 12 月 3 日**审计，D5.3 于 **12 月 4 日**修复，日期均为香港时间。分支为 `feature/asset-consistency-audit`，基线为 PR #22 合并提交 `bb32005efd82160418e712d6ef69e02cac0a5316`。D5.2 报告已由团队人工审阅，修复范围为 Guide、文档和证据归档。 [PR #22](https://github.com/sd5913/No-Idea-project/pull/22) · [D5 试玩与视觉验收](readability-polish.md)

本轮检查源包、预览和正式构建之间的完整性及可追溯性。源 PNG 提供美术，正式版使用打包的 PNG 精灵、派生 WebP 及实时 Canvas 2D 效果。离线预览与世界总览展示关卡初始状态。归档 Demo、退役音效和开发证据分别保留其历史用途。 [世界接入说明](../../assets/docs/worlds.md) · [制作和来源记录](../../assets/docs/sources.md) · [归档索引](../README.md)

## Asset packs / 资产包

| Pack / 包 | Source / 源文件 | Release / 正式包 | Audit result / 核对结果 |
| --- | --- | --- | --- |
| Mage | 13 PNG | 1 PNG | 512 × 384 图集与 12 张独立帧裁切逐像素匹配，透明边界和清单锚点对应。独立帧供接入和审阅。 |
| Home UI | 12 PNG | 9 PNG + 1 WebP | 文件与尺寸齐全。离线预览可打开 Guide，Start 可进入归档 Demo。D5.2 发现下攀文案缺项，D5.3 已同步。 |
| Game UI | 29 PNG | 23 PNG + 3 WebP | 状态图和九宫格规格对应。地图、Retry 和元素选择可用，预览的 30 个关名及顺序与正式清单一致。 |
| Runtime Effects | 16 PNG | 16 WebP | 16 张派生纹理临时重生成后字节一致。D5 动态高光由 Canvas 2D 绘制。 |
| Jungle | 81 PNG | 13 PNG + 10 WebP | 10 关的图层、地图、预览和正式构建均已检查。j04 最新地表已同步。 |
| Ice | 90 PNG | 24 PNG + 11 WebP | 11 张房间背景精确裁自源全景，11 关的地图和预览通过核对。i05 保留分离的冰层与固定石框。 |
| Volcano | 78 PNG | 17 PNG + 9 WebP | 9 张房间背景精确裁自源全景，9 关的机关、状态素材和预览通过核对。 |
| Audio | 1 MP3 + 24 WAV | 1 MP3 + 16 WAV | 25 个源文件均可解码，大小和 SHA-256 与清单一致。BGM 解码为 222.12 秒，循环区间有效。8 个退役 WAV 保留在源包。 |

源包路径和大小写通过核对。两种构建均打包 87 张 PNG、50 张 WebP 和 17 个音频文件，媒体文件与对应输入字节一致。j03 和 j08 的 `initial-objects.png` 均是被房间引用的全透明占位层，两张内容相同。 [资产包清单](../../assets/catalog.json) · [归档清单与浏览器摘要](asset-consistency-evidence/asset-inventory.json)

## Room audit / 关卡核对

核对项目包括 `world.json`、独立 PNG 图层、分关图、连续地图、总览、离线预览内嵌数据、正式 WebP、引擎的机关与初始碰撞，以及正式 Hint。30 张分关图均与各自连续地图切片逐像素一致。按声明顺序重合成 PNG 图层，最大单通道差为 2/255。总览按实际缩略位置逐关对照。Ice 和 Volcano 的完整内嵌数据一致，Jungle 的预览字段与源数据一致。 [逐关像素摘要](asset-consistency-evidence/pixel-comparison.json)

| Room / 关卡 | Mechanism and hint / 机关与提示核对 | Regenerated WebP / 重生成 |
| --- | --- | --- |
| j01 | 枯藤位置、初始碰撞及火反应对应 | 轻微色差 |
| j02 | 溪道与两块松土落脚面对应 | 轻微色差 |
| j03 | 高崖与草藤攀爬路线对应 | 轻微色差 |
| j04 | 原池址为原有地表，热石和施水登台提示对应 | 字节一致 |
| j05 | 两岸边界与藤桥通路对应 | 轻微色差 |
| j06 | 两块松土台与落脚面对应 | 轻微色差 |
| j07 | 两处枯藤、中央落脚点与两岸藤蔓对应 | 轻微色差 |
| j08 | 浅池、水面、高台及火生蒸汽对应 | 轻微色差 |
| j09 | 漂移平台起点与两侧溪岸对应 | 轻微色差 |
| j10 | 水池、藤桥、宝物门槛与雪山出口对应 | 轻微色差 |
| i01 | 雪堆可火融，蒸汽为备选路线 | 轻微色差 |
| i02 | 双冰桩与藤桥对应 | 轻微色差 |
| i03 | 两阵风与土墙挡风对应 | 轻微色差 |
| i05 | 冰层、石框、碰撞解除及入洞过场对应 | 字节一致 |
| i06 | 垂冰目标、坠落危险及洞内实体对应 | 字节一致 |
| i07 | 暗洞、两支火把及出口解锁对应 | 轻微色差 |
| i08 | 草藤起点、攀爬高度及冰崖对应 | 字节一致 |
| i10 | 火加热、水生蒸汽及接入 i12 的地面对应 | 字节一致 |
| i12 | 近岸播种、水长藤桥及高差连接对应 | 字节一致 |
| i14 | 土墙、火加固及雪崩对应 | 轻微色差 |
| i15 | 宝物台、拾取位置及火山出口对应 | 轻微色差 |
| v01 | 凝固踏石位置、寿命及提示对应 | 轻微色差 |
| v02 | 热裂缝、施水、蒸汽及高台对应 | 轻微色差 |
| v03 | 初始吊桥及先近绳、后远绳的顺序对应 | 轻微色差 |
| v04 | 三个冷却点、滑动踏石及高度顺序对应 | 轻微色差 |
| v05 | 热裂缝、汽柱及悬台对应 | 轻微色差 |
| v06 | 四处喷口、封堵、冷却踏石及喷发对应 | 轻微色差 |
| v07 | 上下热裂缝、汽柱顶点及平台对应 | 轻微色差 |
| v08 | 两处气孔、汽柱高度及跨越路线对应 | 轻微色差 |
| v09 | 凝石、吊桥、宝物台及结算条件对应 | 轻微色差 |

临时重生成 50 张 WebP，6 张房间纹理及全部 20 张非房间纹理与仓库文件字节一致。其余 24 张房间纹理解码后的平均单通道差为 0.08604–1.54202/255，最大单通道差为 24/255。像素对照支持这些差异属于轻微编码色差，检查未见过时的场景内容。本轮以仓库中的现有贴图为验证对象，临时生成物仅用于对照。 [纹理生成说明](../../scripts/README.md) · [逐关像素摘要](asset-consistency-evidence/pixel-comparison.json)

## D5 source art and runtime / D5 源素材与运行时

| Area / 范围 | Evidence and decision / 证据与保留理由 |
| --- | --- |
| A · Grass / Fire / Earth | `seedling.png`、`flame.png`、`earth-wall.png` 各自派生 WebP。亮度与轮廓、减少动态效果及生命周期由运行时处理，素材不可用时使用同周期的程序绘制。 [特效指南](../../assets/effects/runtime/README.md) |
| B · Ice `i05` | `cave-entry-ice.png` 和 `open-cave-entry.png` 组成静态初始画面。正式版在原冰层上绘制青蓝高光和裂纹，与融冰共用裁切，再绘制固定石门框。保留原 PNG，使叠层只施加一次并随冰层消失。 [冰雪接入说明](../../assets/worlds/ice/INTEGRATION.txt) |
| C · Volcano fissures | `open-fissure.png` 提供 v02、v05、v06、v07、v08 使用的敞开岩石或基座。待激活汽孔的脉冲和火星、v06 的喷发和封堵由运行时按状态绘制。分关蒸汽 PNG 作为状态参考，正式汽柱使用共用 `steam.webp`。 [火山接入说明](../../assets/worlds/volcano/INTEGRATION.txt) |
| D · Jungle `j04` | 水池、水面引用和火生蒸汽反应已移除。原池址的 95 × 11 px 与原地表图层合成、分关图及连续地图一致。总览该区与去水图的平均单通道差为 1.57/255，与旧水池图的差为 30.66/255。预览、WebP 和 Hint 已同步。右侧热石可施水通关，j08 和 j10 的池水反应正常。 [丛林接入说明](../../assets/worlds/jungle/INTEGRATION.txt) · [j04 配置](../../assets/worlds/jungle/world.json) |

## Findings and fixes / 问题与修复

| Priority / 优先级 | D5.2 finding / 发现 | D5.3 disposition / 处理 |
| --- | --- | --- |
| P0 | 未发现阻断当时版本运行或打包的问题 | 本轮使用已验收的资产进行核验。 |
| P1-1 | 构建说明英文仍标为 V1 | 已同步为五段已验收的 V2.2。 [构建说明](../../scripts/README.md) |
| P1-2 | 正式 Guide 单独追加 `S or ↓`，文案清单和离线预览缺项 | 下攀说明纳入清单，离线预览同步。浏览器回归核对两处的完整操作顺序，并检查下攀说明只出现一次。 [Guide 文案](../../assets/ui/home/guide-copy.json) · [离线预览](../../assets/ui/home/index.html) · [浏览器回归](../../testfolder/browser.spec.cjs) |
| P1-3 | D5 实时高光、静态预览与派生纹理的关系记录不足 | 已补参数、生命周期、减少动态效果及三个世界的接入说明。 [运行时指南](../../assets/effects/runtime/README.md) · [世界接入](../../assets/docs/worlds.md) |
| P1-4 | 周进度仍将 12 月 3 日导师反馈列为待记录 | 已补 D5 反馈、PR #22 合并及项目确认部署、本地视觉验收、历史测试数、D5.2 审计与待复测项。 [周进度](../../docs/progress.md) |
| P1-5 | 外部参考图、UI 美术来源及 BGM 权利人许可仍有资料缺口 | 已整理可核验的素材来历和项目发布确认。四张参考图、两套 UI 美术的来源与许可及音乐改编和公开分发的权利人依据仍待团队核实。 [素材来源](../../assets/docs/sources.md) · [音频接入](../../assets/audio/README.md#制作与来源) · [致谢](../../docs/credits.md) |
| P2 | 交付记录入口分散，派生纹理与贡献证据可更易查阅 | 已补 D5、审计、纹理生成说明和 PR #22 贡献索引。大范围扩充校验脚本及精简发布素材均留作可选事项，保留重复占位图、备用精灵和历史证据。 [项目说明](../../README.md) · [资产说明](../../assets/README.md) · [团队记录](../../docs/team-responsibilities.md) |

## Verification / 验证

### D5.2 baseline / 审计基线

| Check / 项目 | Observed result / 实际结果 |
| --- | --- |
| `node assets/tools/validate.mjs` | 8 个包、319 张 PNG、30 关、25 个源音频通过。 |
| `node scripts/build-pages.mjs` 与 `--local-audio` | 两种构建通过，审计基线的正式构建为 `aa4fb8ed41e27b997ab391de3946bdd9`。 |
| 临时运行 `node scripts/prepare-web-textures.mjs` | 50 张 WebP 逐张完成字节与解码像素对照。 |
| `testfolder/` 内 `npm test` | 71 项逻辑和 59 项 Chromium 浏览器测试通过，0 失败、0 跳过。 |
| 六个离线预览入口 | 法师图集、Home UI、Game UI 和三个世界的预览通过。逐关查看 30 个房间的图层与碰撞预览。 |
| 正式构建浏览器检查 | 本地 HTTP 加载全部 30 关并检查 Hint。以 `file://` 打开 j04、i05 和 v02，核对 BGM 原生播放，并打开 5 段本地过场审阅。所查会话的 Console 和 Network 错误均为 0。 |
| 历史 Demo | ZIP 完整性检查通过，Home UI 的 Start 可打开归档整合版。 |

审计证据保留汇总、文件身份和逐关像素指标。JSON 中的文件路径均从仓库根目录起算。 [资产与浏览器摘要](asset-consistency-evidence/asset-inventory.json) · [像素比较摘要](asset-consistency-evidence/pixel-comparison.json)

### D5.3 verification / 一致性修复复核

资产校验、正式构建及 `git diff --check HEAD` 通过。正式构建版本为 `000d5e9e3a9518706fa52e9db99010b6`。完整 `npm test` 再次通过 71 项逻辑和 59 项 Chromium 浏览器测试，0 失败、0 跳过。更新后的离线启动用例逐项核对了正式版、素材预览及文案清单中的六条 Guide 操作。

用同一 Chromium 视口 1280 × 800 对照基线与修复后版本。正式 Guide 的标记和截图一致，草、火、土、i05 冰门、v02 裂缝和 j04 热石的六个固定取样画面逐像素一致。变更仅涉及 Guide 文案及其回归、文档和归档摘要。PNG、WebP、音频、地图数据和归档 Demo 均保持原样。

### Current version verification and pending checks / 当前版本验证与待验证项

手机真机、Safari 的可用性与听感、独立玩家复测、导师对修改后效果的再次确认，以及尚无可核验依据的素材来源与许可仍待确认。两阶段均核对本地构建，线上部署实际字节留待单独核验。30 关均已核对加载与配置，通关验证覆盖回归用例中的代表路线。

本人负责的现阶段资产一致性检查、验证和文档维护已完成，结果以本轮核验的版本为准。其他组员可以继续开发游戏及更新资产。
