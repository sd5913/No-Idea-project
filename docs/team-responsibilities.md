# Team Responsibilities

[English](#english) · [中文](#中文)

## English

### Team members and GitHub accounts

| Member | GitHub username |
| --- | --- |
| Chen Junyu | `Channing-lulu` |
| Lu Yan | `JescoLu` |
| Zhou Ran | `ANSEL-cmd` |

### Task assignments

| GitHub issue | Assignees |
| --- | --- |
| [#10 Establish a complete game development specification](https://github.com/sd5913/No-Idea-project/issues/10) | Chen Junyu |
| [#2 Searching for the creation of art assets](https://github.com/sd5913/No-Idea-project/issues/2) | Zhou Ran and Chen Junyu |
| [#3 Adjusting games and game development](https://github.com/sd5913/No-Idea-project/issues/3) | Chen Junyu |
| [#4 Producing special events and animations](https://github.com/sd5913/No-Idea-project/issues/4) | Lu Yan |
| [#11 Develop game map & art assets based on style reference, and create standard asset package](https://github.com/sd5913/No-Idea-project/issues/11) | Chen Junyu |
| [#12 Formal game development and GitHub Pages deployment based on existing assets and demo](https://github.com/sd5913/No-Idea-project/issues/12) | Chen Junyu |
| [#13 Audio production, narrative design, and CG production](https://github.com/sd5913/No-Idea-project/issues/13) | Lu Yan |
| [#14 Conduct playtesting with peers, document feedback, and adjust the project](https://github.com/sd5913/No-Idea-project/issues/14) | Lu Yan |
| [#15 Establish CI workflow for automated project checks](https://github.com/sd5913/No-Idea-project/issues/15) | Chen Junyu |

### Contributions and evidence

| Work | Contributors | Deliverables and evidence |
| --- | --- | --- |
| Player guide and project documentation | Zhou Ran and Chen Junyu | Zhou Ran rewrote the early player README. Chen Junyu organised the release instructions, repository structure and playable demo archive. [Early player README](https://github.com/sd5913/No-Idea-project/commit/005db79) · [Release documentation and archive](https://github.com/sd5913/No-Idea-project/commit/4444a86) |
| Automated and regression testing (#14, #15) | Chen Junyu and Lu Yan | Chen Junyu added the initial gameplay logic and browser tests. Lu Yan added regression coverage for Ice rooms, audio, cutscenes and deployment, and recorded developer retesting for all three Ice fixes. [Initial tests](https://github.com/sd5913/No-Idea-project/commit/8ec053b) · [Ice rooms](https://github.com/sd5913/No-Idea-project/pull/16) · [Audio](https://github.com/sd5913/No-Idea-project/pull/17) · [Cutscenes](https://github.com/sd5913/No-Idea-project/pull/21) · [Deployment tests](https://github.com/sd5913/No-Idea-project/pull/19) · [Developer retest](../process/playtest/playtest-01.md#5-follow-up-retest) |
| Loading performance and deployment verification (#12) | Chen Junyu and Lu Yan | Chen Junyu improved texture and interactive asset loading and fixed seams between rooms. Lu Yan added asset versioning and automated checks that the live Pages build and key files match the deployment. [Loading](https://github.com/sd5913/No-Idea-project/commit/93cff12) · [Seam fix](https://github.com/sd5913/No-Idea-project/commit/06d3f68) · [Deployment verification](https://github.com/sd5913/No-Idea-project/pull/19) |
| D5 tutor feedback and readability | Lu Yan | PR #22 implements the spell and obstacle readability changes, simplifies the `j04` steam route and adds regression coverage. [PR #22](https://github.com/sd5913/No-Idea-project/pull/22) · [D5 playtest evidence](../process/playtest/readability-polish.md) |
| Playtest analytics and dashboard | Chen Junyu | Implemented opt-in playtest analytics, a Cloudflare Worker, D1 database and dashboard, with related tests. [Implementation](https://github.com/sd5913/No-Idea-project/commit/93738df) · [Analytics setup](../analytics/README.md) |

[Weekly progress](progress.md) · [Playtest notes](../process/playtest/playtest-01.md)

## 中文

**小组分工表 · Team Responsibilities**

### 成员与 GitHub 账号 · Team Members and GitHub Accounts

| 成员 / Member | GitHub 账号 / Username |
| --- | --- |
| Chen Junyu | `Channing-lulu` |
| Lu Yan | `JescoLu` |
| Zhou Ran | `ANSEL-cmd` |

### 任务分工 · Task Assignments

| 任务 | GitHub Issue | 负责人 / Assignees |
| --- | --- | --- |
| 编写完整的游戏开发规格 | [#10 Establish a complete game development specification](https://github.com/sd5913/No-Idea-project/issues/10) | Chen Junyu |
| 搜集美术参考并制作美术资产 | [#2 Searching for the creation of art assets](https://github.com/sd5913/No-Idea-project/issues/2) | Zhou Ran、Chen Junyu |
| 调整玩法并开发游戏 | [#3 Adjusting games and game development](https://github.com/sd5913/No-Idea-project/issues/3) | Chen Junyu |
| 制作特殊事件与动画 | [#4 Producing special events and animations](https://github.com/sd5913/No-Idea-project/issues/4) | Lu Yan |
| 参考风格图制作地图与美术资产，整理标准资产包 | [#11 Develop game map & art assets based on style reference, and create standard asset package](https://github.com/sd5913/No-Idea-project/issues/11) | Chen Junyu |
| 基于现有资产和 Demo 开发正式版并部署到 GitHub Pages | [#12 Formal game development and GitHub Pages deployment based on existing assets and demo](https://github.com/sd5913/No-Idea-project/issues/12) | Chen Junyu |
| 制作音频、设计叙事与制作 CG | [#13 Audio production, narrative design, and CG production](https://github.com/sd5913/No-Idea-project/issues/13) | Lu Yan |
| 组织同伴试玩、记录反馈并据此调整项目 | [#14 Conduct playtesting with peers, document feedback, and adjust the project](https://github.com/sd5913/No-Idea-project/issues/14) | Lu Yan |
| 建立 CI 工作流来自动检查项目 | [#15 Establish CI workflow for automated project checks](https://github.com/sd5913/No-Idea-project/issues/15) | Chen Junyu |

### 实际贡献与证据 · Contributions and Evidence

| 工作 / Work | 贡献者 / Contributors | 交付与证据 / Deliverables and Evidence |
| --- | --- | --- |
| 玩家说明与项目文档 / Player guide and project documentation | Zhou Ran、Chen Junyu | Zhou Ran 改写早期面向玩家的 README。Chen Junyu 整理正式版运行文档、目录结构和可玩 Demo 归档。 [早期玩家 README](https://github.com/sd5913/No-Idea-project/commit/005db79) · [正式版文档与归档](https://github.com/sd5913/No-Idea-project/commit/4444a86) |
| 自动化测试与回归验证 / Automated and regression testing（#14、#15） | Chen Junyu、Lu Yan | Chen Junyu 建立首批玩法逻辑和浏览器测试。Lu Yan 补充冰雪关卡、音频、过场和发布回归测试，并记录三项冰雪修订的开发者复测结果。 [首批测试](https://github.com/sd5913/No-Idea-project/commit/8ec053b) · [冰雪关卡](https://github.com/sd5913/No-Idea-project/pull/16) · [音频](https://github.com/sd5913/No-Idea-project/pull/17) · [过场](https://github.com/sd5913/No-Idea-project/pull/21) · [发布测试](https://github.com/sd5913/No-Idea-project/pull/19) · [开发者复测](../process/playtest/playtest-01.md#5-follow-up-retest) |
| 加载性能与发布后验证 / Loading performance and deployment verification（#12） | Chen Junyu、Lu Yan | Chen Junyu 优化场景贴图和交互资源的加载，并修复相邻关卡的画面接缝。Lu Yan 加入资源版本管理，并自动核对 Pages 上线后的构建和关键文件。 [资源加载](https://github.com/sd5913/No-Idea-project/commit/93cff12) · [接缝修复](https://github.com/sd5913/No-Idea-project/commit/06d3f68) · [上线验证](https://github.com/sd5913/No-Idea-project/pull/19) |
| D5 导师反馈与辨识度优化 | Lu Yan | PR #22 改善元素和机关辨识度，简化 `j04` 蒸汽路线，并补充回归覆盖。 [PR #22](https://github.com/sd5913/No-Idea-project/pull/22) · [D5 试玩证据](../process/playtest/readability-polish.md) |
| 试玩统计与看板 / Playtest analytics and dashboard | Chen Junyu | 实现玩家自愿参与的试玩统计、Cloudflare Worker、D1 数据库与统计看板，并加入相关测试。 [实现提交](https://github.com/sd5913/No-Idea-project/commit/93738df) · [统计配置](../analytics/README.md) |


[每周进度 / Weekly progress](progress.md) · [试玩记录 / Playtest notes](../process/playtest/playtest-01.md)
