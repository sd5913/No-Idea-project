# Elemental Journey · 元素旅途

[Play online / 在线试玩](https://sd5913.github.io/No-Idea-project/) · [Course repository / 课程项目仓库](https://github.com/sd5913/No-Idea-project) · [English](#english) · [中文](#中文)

## English

Elemental Journey is a single-player browser game for players who enjoy platforming and environmental puzzles. Play as a mage and use Fire, Water, Earth and Grass to change the terrain and recover three treasures across 30 rooms in Jungle, Ice and Volcano. Fire clears brambles, and Grass grows climbable vines. Scene animations and sound effects show how obstacles react. Five skippable cutscenes tell the story, and a looping soundtrack accompanies play.

### Play the game

Open the game in a desktop or mobile browser and choose **Start**. Choose **Game Guide** from the home screen for the story and controls. The hosted game runs without installation or a build step. [GitHub Pages](https://sd5913.github.io/No-Idea-project/)

To run locally, download or clone the full repository and use Node.js 22.13 or later. From the repository root, run the following command.

```sh
node scripts/build-pages.mjs
```

Open the generated `_site/index.html` in your browser and choose **Start**. Keep the full `_site/` directory together to play offline. A local server is optional.

| Action | Input |
| --- | --- |
| Move | A / D or ← / → |
| Jump | Space, W, or ↑ |
| Climb a vine | W / ↑ to climb and S / ↓ to descend |
| Select an element | 1 Fire, 2 Water, 3 Earth, 4 Grass, or click an element |
| Cast | Hold E to cast ahead, or press and hold a target on the canvas |
| Map, retry, and hints | M for the world and room map, R to retry, H for a hint |

The scene fills the viewport. Choose a spell element from the **Runic Compass** in the lower-right corner. The compass shows the selected element at its centre. On touchscreens, movement and casting buttons sit in the lower corners. Falling or choosing **Retry** resets the current room while keeping rooms cleared and treasures collected in that run. Refreshing the page or choosing **Play again** starts a new run.

### Platforms and known limitations

The automated browser tests use Chromium and include simulated touch at narrow screen sizes. The revised Ice rooms 04, 05 and 08 still await testing on a physical phone. The interface is in English, and cutscenes include English and Chinese text. [Test coverage](testfolder/README.md) · [Playtest limitations](process/playtest/playtest-01.md#6-testing-limitations)

### Team workflow and playtest evidence

- The team responsibilities table lists members, GitHub usernames and issue assignees. Pull requests and commits show implementation, review and testing. The weekly record gathers delivery evidence and marks gaps in the record. [Team responsibilities](docs/team-responsibilities.md) · [Issues](https://github.com/sd5913/No-Idea-project/issues?q=is%3Aissue) · [Pull requests](https://github.com/sd5913/No-Idea-project/pulls?q=is%3Apr) · [Commit history](https://github.com/sd5913/No-Idea-project/commits/main/) · [Weekly progress](docs/progress.md)
- The tutor’s feedback on the early prototype covers access to a playable build, casting feedback and follow-up testing. [Tutor feedback](https://github.com/sd5913/No-Idea-project/issues/1)
- On 30 November 2026, one classmate played the hosted game in person and reported three issues in the Ice world involving the melting cave gate, icicle casting range and steam shaft route. All three fixes passed developer retesting. An independent player retest is pending. [Playtest task](https://github.com/sd5913/No-Idea-project/issues/14) · [Playtest notes and screenshots](process/playtest/playtest-01.md) · [Fixes](https://github.com/sd5913/No-Idea-project/pull/16) · [Retest results](process/playtest/playtest-01.md#5-follow-up-retest)
- D5 addresses the 3 December tutor feedback on spell and obstacle readability and the `j04` steam route. The asset consistency audit checked all eight packs and 30 rooms in the reviewed build. [Merged PR #22](https://github.com/sd5913/No-Idea-project/pull/22) · [D5 playtest record](process/playtest/readability-polish.md) · [Asset consistency audit](process/playtest/asset-consistency-audit.md)

### Testing and deployment

The test guide covers installation and commands. GitHub Actions runs game logic tests, Chromium browser tests and asset validation. On `main`, it also builds, deploys and verifies the GitHub Pages game. [Local tests](testfolder/README.md) · [CI and deployment runs](https://github.com/sd5913/No-Idea-project/actions/workflows/game.yml) · [Contributing guide](CONTRIBUTING.md)

Playing and building the game require no account or secrets. To enable optional playtest analytics, set the public Worker origin in the `PLAYTEST_API_URL` GitHub Actions variable. Keep Cloudflare credentials in the account or in CI Secrets. [Deployment and credential setup](docs/deployment.md#enable-playtest-analytics) · [Example configuration](analytics/wrangler.example.toml)

### Repository structure

| Directory | Contents |
| --- | --- |
| [web-game/](web-game/README.md) | Game interface, logic and rendering |
| [assets/](assets/README.md) | Character art, interface art, effects, maps, audio and asset manifests |
| [process/](process/README.md) | Early demos and their archive, design notes and playtest evidence |
| [testfolder/](testfolder/README.md) | Logic and Playwright browser tests |
| [analytics/](analytics/README.md) | Optional playtest analytics Worker, migrations and dashboard |
| [scripts/](scripts/README.md) | Build and release tools |
| [docs/](docs/README.md) | Deployment, progress and credits |

### Credits, asset sources and AI use

The credits cover code, tools, analytics data and external services. The asset notes cover visual references, the soundtrack and synthesised sound effects. The authors and licences of four early visual references still need verification. Generative AI assisted with drafting code, debugging, writing tests and documentation, and creating artwork for the ice cavern wall. [Credits](docs/credits.md) · [Visual sources](assets/docs/sources.md) · [Audio sources](assets/audio/README.md#production-and-sources) · [Ice cavern artwork notes](process/playtest/cinematics-development.md)

## 中文

《元素旅途》是面向喜欢平台跳跃和环境解谜的玩家的单人网页游戏。玩家扮演法师，观察机关并选择火、水、土或草，改变地形，穿过丛林（10 关）、冰雪（11 关）和火山（9 关），取回三件宝物。火能烧开枯藤，草能长出可攀爬的藤蔓。场景动画和音效反馈机关状态，五段可跳过的剧情过场串联旅程，并配有循环背景音乐。

### 开始游玩

用桌面或移动浏览器打开在线版，点击 **Start**。初次游玩可在首页打开 **Game Guide** 查看故事和操作。在线游玩无需安装或构建。 [GitHub Pages](https://sd5913.github.io/No-Idea-project/)

本地运行需要完整的仓库和 Node.js 22.13 或更高版本。下载或克隆仓库后，在仓库根目录运行以下命令。

```sh
node scripts/build-pages.mjs
```

用浏览器打开生成的 `_site/index.html`，点击 **Start**。保留完整的 `_site/` 目录即可离线游玩，无需启动服务器。

| 操作 | 按键 |
| --- | --- |
| 左右移动 | A / D 或 ← / → |
| 跳跃 | Space、W 或 ↑ |
| 沿藤蔓攀爬 | W / ↑ 向上，S / ↓ 向下 |
| 选元素 | 1 火、2 水、3 土、4 草，也可点击右下角的元素 |
| 施法 | 长按 E 朝角色面前施法，或直接按住画面中的目标 |
| 地图、重试、提示 | M 打开两级地图，R 重试当前关，H 查看提示 |

游戏画面铺满浏览器视口。点击右下角**符文罗盘**上的元素图标即可切换，罗盘中央显示当前元素。触屏设备的移动、跳跃、攀爬和施法按钮悬浮在左右下角。坠落或重试会恢复当前关的机关和起点，并保留本局已完成的关卡和已取得的宝物。刷新页面或点击结算页的 **Play again** 会开始新的一局。

### 平台与已知限制

自动化浏览器测试使用 Chromium，也模拟了窄屏触控。冰雪世界第 4、5、8 关修订后的手机真机验证仍待进行。游戏界面为英文，剧情过场包含中英文字。 [测试范围](testfolder/README.md) · [试玩限制](process/playtest/playtest-01.md#6-testing-limitations)

### 团队协作与试玩证据

- 小组分工表列出成员、GitHub 账号和任务负责人。PR 和提交历史展示实现、评审和测试，每周进度汇总各课周的交付证据和待补记录。 [小组分工表](docs/team-responsibilities.md) · [任务列表](https://github.com/sd5913/No-Idea-project/issues?q=is%3Aissue) · [Pull Requests](https://github.com/sd5913/No-Idea-project/pulls?q=is%3Apr) · [提交历史](https://github.com/sd5913/No-Idea-project/commits/main/) · [每周进度](docs/progress.md)
- 导师反馈记录包含对早期原型的试玩链接、施法反馈及后续验证要求。 [导师反馈](https://github.com/sd5913/No-Idea-project/issues/1)
- 2026 年 11 月 30 日，一位同学现场试玩网页版，反馈了冰雪世界的洞门融化、冰锥施法距离和蒸汽井路线三个问题。修订均已通过开发者复测，下一轮独立玩家复测待进行。 [试玩任务](https://github.com/sd5913/No-Idea-project/issues/14) · [试玩与截图](process/playtest/playtest-01.md) · [修订 PR](https://github.com/sd5913/No-Idea-project/pull/16) · [复测结果](process/playtest/playtest-01.md#5-follow-up-retest)
- D5 根据 12 月 3 日导师反馈改善元素和机关辨识度，简化 `j04` 蒸汽路线。本轮资产一致性审计核对了当时构建中的全部 8 个资产包及 30 关。 [已合并的 PR #22](https://github.com/sd5913/No-Idea-project/pull/22) · [D5 试玩记录](process/playtest/readability-polish.md) · [资产一致性审计](process/playtest/asset-consistency-audit.md)

### 测试与发布

测试说明包含安装和运行步骤。GitHub Actions 运行玩法逻辑测试、Chromium 浏览器测试和素材校验，合入 `main` 后构建并验证 GitHub Pages 上的游戏。 [本地测试](testfolder/README.md) · [CI 与发布记录](https://github.com/sd5913/No-Idea-project/actions/workflows/game.yml) · [贡献规范](CONTRIBUTING.md)

游玩和标准构建均无需账号或密钥。若要启用可选的试玩统计，在 GitHub Actions 的 `PLAYTEST_API_URL` 变量中配置公开的 Worker origin，Cloudflare 凭据保存在账户或 CI Secrets 中。 [部署与凭据配置](docs/deployment.md#启用试玩统计) · [统计示例配置](analytics/wrangler.example.toml)

### 仓库结构

| 目录 | 内容 |
| --- | --- |
| [web-game/](web-game/README.md) | 正式版的界面、玩法逻辑和美术渲染 |
| [assets/](assets/README.md) | 角色、界面、特效、地图、音频及资产清单 |
| [process/](process/README.md) | 早期 Demo 及其归档、设计记录和试玩证据 |
| [testfolder/](testfolder/README.md) | 游戏逻辑与 Playwright 浏览器测试 |
| [analytics/](analytics/README.md) | 可选的试玩统计 Worker、迁移和看板 |
| [scripts/](scripts/README.md) | 正式版构建与发布工具 |
| [docs/](docs/README.md) | 部署指南、过程记录和素材来源 |

### 致谢、素材来源与 AI 使用

致谢文档记录代码、工具、统计数据和接口来源。素材文档记录美术参考、BGM 和合成音效。四张早期美术参考图的作者和许可仍待核实。生成式 AI 用于辅助代码草拟、排错、测试、文档和冰窟岩壁素材制作。 [致谢](docs/credits.md) · [美术来源](assets/docs/sources.md) · [音频来源](assets/audio/README.md#制作与来源) · [冰窟岩壁制作记录](process/playtest/cinematics-development.md)
