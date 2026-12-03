# Weekly Progress and Collaboration

[English](#english) · [中文](#中文)

## English

Course dates use Hong Kong time in 2026. The task tables reproduce the iterations, dates and statuses shown in the group's GitHub Projects screenshot. The linked evidence records the dates of commits, releases and playtests. The board link and tutor access are awaiting team confirmation. [Team responsibilities](team-responsibilities.md) · [GitHub Issues](https://github.com/sd5913/No-Idea-project/issues?q=is%3Aissue)

### 5 November · First playable interaction

- **Goal and delivery.** Chen Junyu committed the Broken Bridge browser prototype. Players choose two elements, place a material and hold cast until the vine or stone bridge lets them cross the ravine. The demo collection preserves this prototype. [Prototype commit](https://github.com/sd5913/No-Idea-project/commit/c78d059) · [Demo index from the week](https://github.com/sd5913/No-Idea-project/commit/3123d40) · [Demo archive](../process/demos/README.md)
- **Follow-up.** Player instructions were added on 12 November. The team still needs to record any in-person verification and tutor feedback from 5 November.

### 12 November · Integrated core experience

- **Goal and delivery.** Zhou Ran rewrote the player README to explain the story, controls and elemental interactions. It also outlined the Ice and Volcano designs. The archived playable prototype covers Jungle. [Player guide commit](https://github.com/sd5913/No-Idea-project/commit/005db79) · [Version reviewed by the tutor](https://github.com/sd5913/No-Idea-project/commit/cd9d103)
- **Feedback and follow-up.** On 15 November the tutor flagged the prototype link's local path and differences between the documented elemental rules and the code. The tutor suggested testing casting range, facing and hold feedback. [Tutor feedback #1](https://github.com/sd5913/No-Idea-project/issues/1)

### 19 November · Week 11 · Playtest and feedback

| Task | Assignee | Board date | Status |
| --- | --- | --- | --- |
| [#10 Establish a complete game development specification](https://github.com/sd5913/No-Idea-project/issues/10) | Chen Junyu | 19 November | Done |

- **Available review evidence.** The 15 November feedback reviewed source code and documentation for this week. The meeting and any in-person testing on 19 November remain unverified. The first documented in-person playtest took place on 30 November. [Tutor feedback #1](https://github.com/sd5913/No-Idea-project/issues/1) · [First recorded playtest](../process/playtest/playtest-01.md)
- **Follow-up.** The three-world demo was committed on 25 November. Gameplay and browser tests and the GitHub Pages workflow followed on 26 November. [Three-world demo](https://github.com/sd5913/No-Idea-project/commit/8e45a8d) · [Initial tests](https://github.com/sd5913/No-Idea-project/commit/8ec053b) · [Deployment workflow PR #5](https://github.com/sd5913/No-Idea-project/pull/5)

### 26 November · Week 12 · Release candidate

| Task | Assignees | Board date | Status |
| --- | --- | --- | --- |
| [#2 Find art references and create art assets](https://github.com/sd5913/No-Idea-project/issues/2) | Zhou Ran and Chen Junyu | 26 November | Done |
| [#15 Establish CI for automated project checks](https://github.com/sd5913/No-Idea-project/issues/15) | Chen Junyu | 26 November | Done |
| [#11 Create three-world maps and standard art packs](https://github.com/sd5913/No-Idea-project/issues/11) | Chen Junyu | 28 November | Done |
| [#13 Produce audio, design the narrative and create CG](https://github.com/sd5913/No-Idea-project/issues/13) | Lu Yan | 28 November | Done |
| [#3 Adjust gameplay and develop the game](https://github.com/sd5913/No-Idea-project/issues/3) | Chen Junyu | 29 November | Done |
| [#4 Produce special events and animations](https://github.com/sd5913/No-Idea-project/issues/4) | Lu Yan | 29 November | Done |
| [#12 Develop the release from the existing assets and demo and deploy to GitHub Pages](https://github.com/sd5913/No-Idea-project/issues/12) | Chen Junyu | 30 November | Done |
| [#14 Playtest with peers, document feedback and adjust the game](https://github.com/sd5913/No-Idea-project/issues/14) | Lu Yan | 1 December | Done |

- **26–30 November · Build and release.** Chen Junyu added the first gameplay and browser tests and Pages workflow, delivered the high-fidelity browser game, archived the prototypes, improved texture loading and fixed seams between rooms. The release candidate record reports 17 local tests passing. Worker and D1 checks used simulated sessions. [Test record from the time](../process/demos/asset-review/docs/progress.md) · [Test and release setup](https://github.com/sd5913/No-Idea-project/commit/93738df) · [High-fidelity release](https://github.com/sd5913/No-Idea-project/commit/5ee4e79) · [Loading and seam fixes PR #7](https://github.com/sd5913/No-Idea-project/pull/7)
- **30 November · First documented in-person playtest.** Lu Yan recorded feedback from one classmate who tried the Pages build on a MacBook Pro for about five minutes. The player noticed overlapping arches during melting in Ice 04, limited Fire range in Ice 05 and an unclear upward route in Ice 08. The report contains seven screenshots and annotated proposals. [Playtest report and screenshots](../process/playtest/playtest-01.md)
- **1 December · Revisions from feedback.** Lu Yan separated the cave gate from the melting ice, increased the effective casting range for icicles and redesigned the route from the steam shaft to the surface. Background music, sound effects and volume controls were merged the same day. [Ice fixes PR #16](https://github.com/sd5913/No-Idea-project/pull/16) · [Audio PR #17](https://github.com/sd5913/No-Idea-project/pull/17)

### 3 December · Final tutor review

- **Preparation.** On 2 December Lu Yan recorded that all three Ice fixes passed developer retesting. Asset versioning, post-deployment Pages verification and updated story cutscenes were also merged. The online game, playtest report and CI results are available for the review. [Play online](https://sd5913.github.io/No-Idea-project/) · [Developer retest PR #20](https://github.com/sd5913/No-Idea-project/pull/20) · [Deployment verification PR #19](https://github.com/sd5913/No-Idea-project/pull/19) · [Cutscene PR #21](https://github.com/sd5913/No-Idea-project/pull/21) · [CI runs](https://github.com/sd5913/No-Idea-project/actions/workflows/game.yml)
- **D5 tutor feedback and release.** On 3 December 2026, the tutor reported that cast Grass, Fire and Earth, the ice over the `i05` gate and the dormant Volcano fissure were hard to distinguish. The tutor also asked to remove the left pool in `j04`. D5 improved the three visual cues and kept the right hot rock as the steam route. PR #22 merged, and the project confirmed deployment to GitHub Pages. Local visual acceptance passed along with 71 logic tests and 59 Chromium browser tests. [PR #22](https://github.com/sd5913/No-Idea-project/pull/22) · [D5 playtest and comparison images](../process/playtest/readability-polish.md)
- **D5.2 asset consistency audit.** The reviewed build was checked across all eight packs, 30 rooms and six offline preview entries. The audit found no release-blocking asset issues and identified Guide, documentation and provenance discrepancies. [Asset consistency audit](../process/playtest/asset-consistency-audit.md)
- **Pending.** Physical phone and Safari checks, an independent player retest and the tutor's follow-up review of the revised visuals remain open. [D5 follow-up](../process/playtest/readability-polish.md)

### Playtest record format

- **Task** plus build, device and browser.
- **Observation** of the step where the player paused, retried or needed help.
- **Decision** on the change, owner and related issue or pull request.
- **Retest** date, sample size, outcome and remaining limitations. Record enough detail to explain the observation.

The submission deadline is **6 December 2026 at 23:59 Hong Kong time**. Submit the URL of the project's public repository owned by `sd5913`.

## 中文

**每周进度与协作记录**

课程日期均为 2026 年香港时间。任务表照录小组 GitHub Projects 看板截图中的迭代、日期和状态。实际提交、发布及试玩日期以链接的记录为准。看板链接及导师访问权限待小组确认。 [小组分工](team-responsibilities.md) · [GitHub 任务列表](https://github.com/sd5913/No-Idea-project/issues?q=is%3Aissue)

### 11 月 5 日 · 首个可玩的互动

- **目标与交付。** Chen Junyu 提交「林间断桥」浏览器原型。玩家选择两种元素、放置材料并长按施法，待藤蔓桥或石桥完成后过峡谷。该原型已保存在 Demo 合集中。 [原型提交](https://github.com/sd5913/No-Idea-project/commit/c78d059) · [当周 Demo 索引](https://github.com/sd5913/No-Idea-project/commit/3123d40) · [Demo 归档](../process/demos/README.md)
- **后续。** 11 月 12 日补充了面向玩家的玩法说明。11 月 5 日的现场验证结果和导师意见仍待小组补录。

### 11 月 12 日 · 整合核心体验

- **目标与交付。** Zhou Ran 改写玩家 README，补充故事设定、基础操作和元素互动说明，也描述了冰雪与火山的设计方向。已留存的可玩原型为丛林关卡。 [玩家说明提交](https://github.com/sd5913/No-Idea-project/commit/005db79) · [导师评审所查阅的版本](https://github.com/sd5913/No-Idea-project/commit/cd9d103)
- **反馈与后续。** 11 月 15 日的导师评审指出试玩入口使用了本地路径、元素规则与原型代码有出入，并建议验证施法距离、朝向和长按反馈。 [导师反馈 #1](https://github.com/sd5913/No-Idea-project/issues/1)

### 11 月 19 日 · Week 11 · 试玩与反馈

| 任务 | 负责人 | 看板日期 | 状态 |
| --- | --- | --- | --- |
| [#10 编写完整的游戏开发规格](https://github.com/sd5913/No-Idea-project/issues/10) | Chen Junyu | 11 月 19 日 | Done |

- **已有评审证据。** 11 月 15 日的导师反馈是面向该周的源码与文档评审。11 月 19 日当天的会议和真人试玩结果待核实。首次留有现场试玩记录的日期为 11 月 30 日。 [导师反馈 #1](https://github.com/sd5913/No-Idea-project/issues/1) · [首次现场试玩](../process/playtest/playtest-01.md)
- **后续。** 11 月 25 日提交三世界整合 Demo，11 月 26 日加入玩法与浏览器测试，并配置 GitHub Pages 发布流程。 [三世界 Demo](https://github.com/sd5913/No-Idea-project/commit/8e45a8d) · [首批测试](https://github.com/sd5913/No-Idea-project/commit/8ec053b) · [发布流程 PR #5](https://github.com/sd5913/No-Idea-project/pull/5)

### 11 月 26 日 · Week 12 · 发布候选版

| 任务 | 负责人 | 看板日期 | 状态 |
| --- | --- | --- | --- |
| [#2 搜集美术参考并制作美术资产](https://github.com/sd5913/No-Idea-project/issues/2) | Zhou Ran、Chen Junyu | 11 月 26 日 | Done |
| [#15 建立自动化检查的 CI 工作流](https://github.com/sd5913/No-Idea-project/issues/15) | Chen Junyu | 11 月 26 日 | Done |
| [#11 制作三世界地图与美术资产包](https://github.com/sd5913/No-Idea-project/issues/11) | Chen Junyu | 11 月 28 日 | Done |
| [#13 制作音频、设计叙事与制作 CG](https://github.com/sd5913/No-Idea-project/issues/13) | Lu Yan | 11 月 28 日 | Done |
| [#3 调整玩法并开发游戏](https://github.com/sd5913/No-Idea-project/issues/3) | Chen Junyu | 11 月 29 日 | Done |
| [#4 制作特殊事件与动画](https://github.com/sd5913/No-Idea-project/issues/4) | Lu Yan | 11 月 29 日 | Done |
| [#12 基于现有资产和 Demo 开发正式版并部署到 GitHub Pages](https://github.com/sd5913/No-Idea-project/issues/12) | Chen Junyu | 11 月 30 日 | Done |
| [#14 组织同伴试玩、记录反馈并据此调整项目](https://github.com/sd5913/No-Idea-project/issues/14) | Lu Yan | 12 月 1 日 | Done |

- **11 月 26 日至 30 日 · 构建与上线。** Chen Junyu 建立首批玩法与浏览器测试及 Pages 工作流，随后交付高保真网页版，归档早期 Demo，并优化贴图加载、修复关卡画面接缝。发布候选版的同期记录显示本地通过 17 项测试，Worker 与 D1 使用模拟会话验证。 [同期测试记录](../process/demos/asset-review/docs/progress.md) · [测试与发布配置](https://github.com/sd5913/No-Idea-project/commit/93738df) · [高保真网页版](https://github.com/sd5913/No-Idea-project/commit/5ee4e79) · [加载与接缝修复 PR #7](https://github.com/sd5913/No-Idea-project/pull/7)
- **11 月 30 日 · 首次有记录的现场试玩。** Lu Yan 记录了一位同学用 MacBook Pro 试玩 GitHub Pages 版约 5 分钟的反馈。玩家指出冰雪第 4 关洞门融化时重叠、第 5 关冰锥施法距离过短，以及第 8 关蒸汽井上升路线不清楚。报告附有 7 张截图与设计标注图。 [试玩报告与截图](../process/playtest/playtest-01.md)
- **12 月 1 日 · 按反馈修订。** Lu Yan 将洞门结构与可融化冰块分开，扩大冰锥施法的有效范围，并重做蒸汽井通往地面的路线。同日合入背景音乐、音效与音量设置。 [冰雪修复 PR #16](https://github.com/sd5913/No-Idea-project/pull/16) · [音频集成 PR #17](https://github.com/sd5913/No-Idea-project/pull/17)

### 12 月 3 日 · 最终导师评审

- **评审准备。** 12 月 2 日，Lu Yan 记录了三项冰雪修订通过开发者复测的结果，并合入资源版本管理、Pages 发布后验证和新版剧情过场。评审可使用当前在线游戏、试玩报告和 CI 结果。 [在线版本](https://sd5913.github.io/No-Idea-project/) · [开发者复测 PR #20](https://github.com/sd5913/No-Idea-project/pull/20) · [发布验证 PR #19](https://github.com/sd5913/No-Idea-project/pull/19) · [过场 PR #21](https://github.com/sd5913/No-Idea-project/pull/21) · [CI 记录](https://github.com/sd5913/No-Idea-project/actions/workflows/game.yml)
- **D5 导师反馈与发布。** 2026 年 12 月 3 日，导师试玩发现施放后的草、火、土，`i05` 洞门冰层和火山待激活裂缝不易辨认，并要求移除 `j04` 左侧浅池。D5 增强了三处视觉提示，`j04` 保留右侧热石作为蒸汽路线。PR #22 已合并，项目已确认正式版部署至 GitHub Pages。本地人工视觉验收通过，71 项逻辑测试和 59 项 Chromium 浏览器测试全部通过。 [PR #22](https://github.com/sd5913/No-Idea-project/pull/22) · [D5 试玩与对照图](../process/playtest/readability-polish.md)
- **D5.2 资产一致性审计。** 已核对当时版本的 8 个资产包、30 个关卡和 6 个离线预览入口。未发现阻断该版本发布的资产问题，记录了 Guide、文档及素材来源方面的一致性问题。 [资产一致性审计](../process/playtest/asset-consistency-audit.md)
- **待验证。** 手机真机、Safari、独立玩家复测及导师对修改后画面的再次确认仍待完成。 [D5 后续验证](../process/playtest/readability-polish.md)

### 试玩记录格式

- **任务**及使用的版本、设备、浏览器。
- **观察**到玩家在哪一步停顿、重试，或需要何种提示。
- **决定**要改的内容、负责人、关联的 Issue 或 PR。
- **复测**日期、样本量、结果和仍存在的限制。记录足以说明现象的汇总即可。

最终提交截止为 **2026 年 12 月 6 日 23:59（香港时间）**。提交项目的 `sd5913` 公共仓库 URL。
