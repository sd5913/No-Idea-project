# Contributing to Elemental Journey

[English](#english) · [中文](#中文)

## English

### Project structure

| Path | Purpose |
| --- | --- |
| [web-game/](web-game/README.md) | Release levels, gameplay, rendering and interface |
| [assets/](assets/README.md) | Artwork, room geometry and asset validation |
| [testfolder/](testfolder/README.md) | Node.js logic tests and Playwright browser tests |
| [process/](process/README.md) | Earlier demos and design notes |

Verify gameplay changes for the three worlds in the built web game. Identify the affected rooms in the commit message.

### Changing the game

- **Rooms and mechanisms.** In `jungleLevels`, `iceLevels` or `fireLevels`, define terrain, mechanisms and transitions using the existing room IDs. Use room-local coordinates and derive the player's global position using the room's `start` offset. Make sure `resetLevel()` restores any temporary mechanism state.
- **Input and casting.** Reuse `startCast()`, `updateCast()` and `stopCast()` for keyboard and pointer input. Test hits, release and retry when changing casting so held progress clears at room transitions.
- **Physics and rendering.** Update movement, physics and timers in the fixed step in `advance()`. Supply collidable terrain through `collisionSurfaces()`. Check both the artwork and landing area when changing a vine bridge, moving platform or similar mechanism.
- **Progress.** Keep room mechanism state distinct from the current run's cleared rooms and treasures. When changing retry, exits or the ending, verify that falling and retry preserve the run and that replay from the results screen clears it.

### Testing and acceptance

Run `node scripts/build-pages.mjs` from the repository root and open `_site/index.html` in a browser. Automated tests require Node.js 22.13 or later. Run these commands from `testfolder` on first setup, then use `npm test` for later runs.

```sh
npm ci
npx playwright install chromium
npm test
```

See the test guide for installation, running individual suites and Windows commands. [Test guide](testfolder/README.md)

| Change | Verification |
| --- | --- |
| Single-room terrain, mechanism or hint | Enter the room via the map, follow the intended solution, then check retry and the entrance to the next room |
| Shared input, collision, casting or progress | Run the full suite and retest a representative room in each affected world. Verify pointer and touch where applicable |
| Interface, canvas or styling | Check the HUD, map and affected dialogs on desktop and at narrow widths |
| Test dependencies | Include the dependency declaration and lockfile, then reinstall and run the tests |

Assert observable behaviour. Logic tests advance the simulation in fixed steps. Browser tests exercise input and interface through the actual page. Add a case when fixing a regression the existing tests would miss.

### Branches, commits and review

1. Create a personal branch from the intended target. Changes to `main` go through a pull request for review.
2. Inspect and stage the changes in VS Code Source Control. Write a commit message describing the change and leave out local dependencies, browser caches, test reports and personal settings.
3. Push the branch and describe the purpose, scope and checks in the pull request. Explain any checks you could not run. For shared gameplay changes, ask a reviewer to repeat the relevant player actions.
4. Before merging, check the available review and test results and scan the README for conflict markers.

### Release checks

The release workflow builds from `main` and publishes to GitHub Pages. Its output is `_site/`, and the entry point is the generated `index.html`. [Deployment, playtest analytics and rollback](docs/deployment.md)

## 中文

**《元素旅途》工程规范**

### 项目结构

| 路径 | 用途 |
| --- | --- |
| [web-game/](web-game/README.md) | 正式版的关卡、玩法、渲染和界面 |
| [assets/](assets/README.md) | 素材、关卡几何和资源校验 |
| [testfolder/](testfolder/README.md) | Node.js 逻辑测试和 Playwright 浏览器测试 |
| [process/](process/README.md) | 旧版 Demo 和设计资料 |

三世界玩法的改动从构建后的正式版入口验证。提交中应说明受影响的关卡。

### 修改游戏

- **关卡与机关。** 在 `jungleLevels`、`iceLevels` 或 `fireLevels` 中定义地形、机关和转场，沿用现有的关卡 ID。房间内的位置使用局部坐标，角色的全局位置通过关卡的 `start` 偏移换算。新增临时机关状态时，让 `resetLevel()` 能恢复机关的初始行为。
- **输入与施法。** 键盘和指针操作沿用 `startCast()`、`updateCast()` 和 `stopCast()`。修改施法时同时验证命中、松开按键和重试，避免长按进度跨关残留。
- **物理与绘制。** 在 `advance()` 的固定步长更新中处理移动、物理和计时，通过 `collisionSurfaces()` 提供可碰撞地形。修改藤桥、移动平台等机关时，同时检查画面和实际落脚范围。
- **进度。** 区分关卡机关状态和本局通关、宝物记录。修改重试、出口或结局时，检查掉落和重试保留本局记录，以及结算页重玩清空记录。

### 测试与验收

在仓库根目录运行 `node scripts/build-pages.mjs`，再用浏览器打开 `_site/index.html`。自动化测试需要 Node.js 22.13 或更高版本。在 `testfolder` 中首次运行以下命令，后续可直接运行 `npm test`。

```sh
npm ci
npx playwright install chromium
npm test
```

安装、分组运行及 Windows 命令见 [测试说明](testfolder/README.md)。

| 改动 | 验证 |
| --- | --- |
| 单关地形、机关或提示 | 从地图进入受影响关卡，走一遍预期解法，再检查重试和下一关入口 |
| 共享输入、碰撞、施法或进度 | 运行整套测试，在受影响的世界各复测一个代表关卡。涉及指针或触屏时，额外验证对应操作 |
| 界面、画布或样式 | 检查桌面和窄屏下的 HUD、地图及改动涉及的弹窗 |
| 测试依赖 | 提交依赖声明和锁文件，在重新安装依赖后运行测试 |

自动化用例以可观察的规则为断言。逻辑测试用固定步长推进状态，浏览器测试通过实际页面操作验证输入和界面。修复现有用例无法发现的回归时，为该行为补充用例。

### 分支、提交与评审

1. 从计划合入的分支创建个人分支。提交到 `main` 的改动通过个人分支和 Pull Request 评审。
2. 在 VS Code 源代码管理中检查并暂存本次改动。按实际修改编写提交说明，排除本地依赖、浏览器缓存、测试报告和个人配置。
3. 推送个人分支，在 Pull Request 中写明改动目的、影响范围和已执行的验证。有无法验证的项目时，说明原因。触及共享玩法时，请评审者复测对应的玩家操作。
4. 合并前检查可用的评审和测试结果，并确认 README 中没有合并冲突标记。

### 发布检查

发布工作流从 `main` 构建正式版并发布到 GitHub Pages。发布包在 `_site/`，入口是打包后的 `index.html`。具体设置、试玩统计和回滚方法见 [发布指南](docs/deployment.md)。
