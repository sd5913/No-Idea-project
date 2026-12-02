# 正式网页版

在仓库根目录运行 `node scripts/build-pages.mjs`，用浏览器打开 `_site/index.html`。正式版可在本地文件模式下运行，也可由 GitHub Pages 托管。

| 文件 | 职责 |
| --- | --- |
| [play.html](play.html) | 主页、画布、HUD、地图和结果弹窗的 HTML 片段 |
| [game.css](game.css) | 主页、游戏画面和触控布局 |
| [game.js](game.js) | 读取美术清单，绘制角色、地图和机关，连接英文界面 |
| [engine.js](engine.js) | 三世界关卡、角色移动、碰撞、施法、镜头、进度和统计接入 |
| [cinematics.js](cinematics.js) 与 [cinematics.html](cinematics.html) | V2.2 双语过场、播放状态及图层 |
| [resource-url.mjs](resource-url.mjs) | 构建和运行时共用的相对资源 URL 版本规则 |

用 `node scripts/build-pages.mjs --local-audio` 构建后，打开 `_site-audio/review.html` 单独试看五段过场。 [过场开发与验收记录](../process/playtest/cinematics-development.md)

关卡几何来自 [assets/worlds/](../assets/worlds/README.md)，按关卡 ID 与引擎中的机关对应。修改碰撞或地图尺寸时同步更新素材层、预览和关卡清单。 [测试说明](../testfolder/README.md) · [发布指南](../docs/deployment.md)
