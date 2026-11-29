# Elemental Journey · 元素旅途

[GitHub Pages 正式版 / Play the release](https://sd5913.github.io/No-Idea-project/) · [中文](#中文) · [English](#english)

## 中文

《元素旅途》是一款横版元素解谜游戏。用火、水、土、草改变地形，依次穿过丛林（10 关）、冰雪（11 关）和火山（9 关），取回三个世界的宝物。

### 本地试玩正式版

需要 Node.js 22.13 或更高版本。在仓库根目录运行：

```sh
node scripts/build-pages.mjs
```

用浏览器打开生成的 `_site/index.html`，点击 **Start**。整个 `_site/` 可以离线使用。

| 操作 | 按键 |
| --- | --- |
| 左右移动 | A / D 或 ← / → |
| 跳跃 | Space、W 或 ↑ |
| 沿藤蔓攀爬 | W / ↑ 向上，S / ↓ 向下 |
| 选元素 | 1 火、2 水、3 土、4 草，也可点击元素栏 |
| 施法 | 长按 E 朝角色面前施法，或直接按住画面中的目标 |
| 地图、重试、提示 | M 打开两级地图，R 重试当前关，H 查看提示 |

触屏可使用画面下方的移动、跳跃、攀爬和施法按钮。坠落或重试会恢复当前关的机关和起点，通关和宝物记录保留到本局结束。结算页的 **Play again** 会重置本局进度。

### 仓库结构

| 目录 | 内容 |
| --- | --- |
| [web-game/](web-game/README.md) | 正式版的界面、玩法逻辑和美术渲染 |
| [assets/](assets/README.md) | 美术清单、角色、界面、运行时特效和地图资产 |
| [process/](process/README.md) | 早期 Demo、设计记录和可解压的离线归档 |
| [testfolder/](testfolder/README.md) | 游戏逻辑与 Playwright 浏览器测试 |
| [analytics/](analytics/README.md) | 可选的试玩统计 Worker、迁移和看板 |
| [scripts/](scripts/README.md) | 正式版构建与发布工具 |
| [docs/](docs/README.md) | 部署指南、过程记录和素材来源 |

通过 PR 合入 `main` 后，**Game tests and Pages** 会构建正式版并自动发布。仓库的 Pages 发布来源应为 **GitHub Actions**。工作流上传 `_site/`，Demo 归档随源码保存在 `process/`。 [贡献规范](CONTRIBUTING.md) · [部署指南](docs/deployment.md)

## English

Elemental Journey is a browser-based side-scrolling puzzle game. Play as a mage and use fire, water, earth, and grass to recover three treasures across 30 rooms in Jungle, Ice, and Volcano.

To play the release locally, run `node scripts/build-pages.mjs` from the repository root with Node.js 22.13 or later. Open `_site/index.html` in your browser and press **Start**. The game runs offline with the full `_site/` directory.

| Action | Input |
| --- | --- |
| Move | A / D or ← / → |
| Jump | Space, W, or ↑ |
| Climb a vine | W / ↑ to climb and S / ↓ to descend |
| Select an element | 1 Fire, 2 Water, 3 Earth, 4 Grass, or click an element |
| Cast | Hold E to cast ahead, or press and hold a target on the canvas |
| Map, retry, and hints | M for the world and room map, R to retry, H for a hint |

Touch controls appear below the scene. The map lets you choose a world and then a room. Retry restores the room and keeps the current run’s progress. **Play again** clears that progress.

The release builds from `web-game/` and `assets/`. The GitHub Actions workflow builds and publishes it from `main`. Development demos and the offline archive are under `process/`. [Release source](web-game/README.md) · [Demos](process/README.md) · [Tests](testfolder/README.md) · [Deployment](docs/deployment.md)

The project grew out of **Pixel Nature**, an individual Assignment 3 elemental sandbox. [Credits and sources](docs/credits.md)
