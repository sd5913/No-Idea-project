# 每周进度与协作记录

课程日期均为 2026 年香港时间。任务表照录小组 GitHub Projects 看板截图中的迭代、日期和状态。实际提交、发布及试玩日期以链接的记录为准。看板链接及导师访问权限待小组确认。 [小组分工](team-responsibilities.md) · [GitHub 任务列表](https://github.com/sd5913/No-Idea-project/issues?q=is%3Aissue)

## 11 月 5 日 · 首个可玩的互动

- **目标与交付。** Chen Junyu 提交「林间断桥」浏览器原型。玩家选择两种元素、放置材料并长按施法，待藤蔓桥或石桥完成后过峡谷。该原型已保存在 Demo 合集中。 [原型提交](https://github.com/sd5913/No-Idea-project/commit/c78d059) · [当周 Demo 索引](https://github.com/sd5913/No-Idea-project/commit/3123d40) · [Demo 归档](../process/demos/README.md)
- **后续。** 11 月 12 日补充了面向玩家的玩法说明。11 月 5 日的现场验证结果和导师意见仍待小组补录。

## 11 月 12 日 · 整合核心体验

- **目标与交付。** Zhou Ran 改写玩家 README，补充故事设定、基础操作和元素互动说明，也描述了冰雪与火山的设计方向。已留存的可玩原型为丛林关卡。 [玩家说明提交](https://github.com/sd5913/No-Idea-project/commit/005db79) · [导师评审所查阅的版本](https://github.com/sd5913/No-Idea-project/commit/cd9d103)
- **反馈与后续。** 11 月 15 日的导师评审指出试玩入口使用了本地路径、元素规则与原型代码有出入，并建议验证施法距离、朝向和长按反馈。 [导师反馈 #1](https://github.com/sd5913/No-Idea-project/issues/1)

## 11 月 19 日 · Week 11 · 试玩与反馈

| 任务 | 负责人 | 看板日期 | 状态 |
| --- | --- | --- | --- |
| [#10 编写完整的游戏开发规格](https://github.com/sd5913/No-Idea-project/issues/10) | Chen Junyu | 11 月 19 日 | Done |

- **已有评审证据。** 11 月 15 日的导师反馈是面向该周的源码与文档评审。11 月 19 日当天的会议和真人试玩结果待核实。首次留有现场试玩记录的日期为 11 月 30 日。 [导师反馈 #1](https://github.com/sd5913/No-Idea-project/issues/1) · [首次现场试玩](../process/playtest/playtest-01.md)
- **后续。** 11 月 25 日提交三世界整合 Demo，11 月 26 日加入玩法与浏览器测试，并配置 GitHub Pages 发布流程。 [三世界 Demo](https://github.com/sd5913/No-Idea-project/commit/8e45a8d) · [首批测试](https://github.com/sd5913/No-Idea-project/commit/8ec053b) · [发布流程 PR #5](https://github.com/sd5913/No-Idea-project/pull/5)

## 11 月 26 日 · Week 12 · 发布候选版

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

## 12 月 3 日 · 最终导师评审

- **评审准备。** 12 月 2 日，Lu Yan 记录了三项冰雪修订通过开发者复测的结果，并合入资源版本管理、Pages 发布后验证和新版剧情过场。评审可使用当前在线游戏、试玩报告和 CI 结果。 [在线版本](https://sd5913.github.io/No-Idea-project/) · [开发者复测 PR #20](https://github.com/sd5913/No-Idea-project/pull/20) · [发布验证 PR #19](https://github.com/sd5913/No-Idea-project/pull/19) · [过场 PR #21](https://github.com/sd5913/No-Idea-project/pull/21) · [CI 记录](https://github.com/sd5913/No-Idea-project/actions/workflows/game.yml)
- **待记录。** 评审后补录导师反馈、截止前的改动及负责人。独立玩家复测和手机真机验证仍待进行。 [试玩限制与后续验证](../process/playtest/playtest-01.md#6-testing-limitations)

## 试玩记录格式

- **任务**及使用的版本、设备、浏览器。
- **观察**到玩家在哪一步停顿、重试，或需要何种提示。
- **决定**要改的内容、负责人、关联的 Issue 或 PR。
- **复测**日期、样本量、结果和仍存在的限制。记录足以说明现象的汇总即可。

最终提交截止为 **2026 年 12 月 6 日 23:59（香港时间）**。提交项目的 `sd5913` 公共仓库 URL。
