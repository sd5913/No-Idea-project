# Elemental Journey 资产工程

运行时藤蔓、机关状态与环境特效见[运行时美术包](effects/runtime/README.md)。

美术和策划可以打开各美术包的预览审图。开发者从 `catalog.json` 查找包入口，再按包内清单定位图像、音频和数据文件。八个包涵盖角色、界面、运行时特效、世界地图和音频。所有预览可在本地浏览器打开。

| 包 | 预览 | 接入文件 |
| --- | --- | --- |
| 法师 | [12 格图集](characters/mage/mage-atlas.png) | [图集清单](characters/mage/mage-atlas.json) · [帧与锚点](characters/mage/README.md) |
| 主页 | [Start 与 Game Guide](ui/home/index.html) | [UI 清单](ui/home/home-ui.json) · [按钮与文案](ui/home/README.md) |
| 游戏界面 | [HUD 与两级地图](ui/game/index.html) | [UI 清单](ui/game/game-ui.json) · [状态与交互](ui/game/README.md) |
| 运行时特效 | [PNG 素材目录](effects/runtime/) | [特效清单](effects/runtime/effects.json) |
| 丛林 · 10 关 | [分层预览](worlds/jungle/index.html) | [关卡数据](worlds/jungle/world.json) · [纹理清单](worlds/jungle/jungle-assets.json) |
| 雪山 · 11 关 | [分层预览](worlds/ice/index.html) | [关卡数据](worlds/ice/world.json) · [纹理清单](worlds/ice/ice-assets.json) |
| 火山 · 9 关 | [分层预览](worlds/volcano/index.html) | [关卡数据](worlds/volcano/world.json) · [纹理清单](worlds/volcano/volcano-assets.json) |
| 音频 | — | [音频清单](audio/audio-manifest.json) · [音频资产说明](audio/README.md) |

## 第一次接入

1. 将需要的包连同内部目录一起复制到游戏的资源目录。例如要加载雪山第一关，可以直接显示 `worlds/ice/maps/i01/map.png` 核对构图。
2. 接入可交互场景时，读取该包的 `world.json`，按 `staticRenderOrder` 画静态层，再创建机关与角色。坐标、锚点、碰撞和三个世界的数据差异见[地图接入说明](docs/worlds.md)。
3. 从 [levels.json](ui/game/levels.json) 读取英文关名，按关卡 ID 连接 HUD 与地图。存档保存 ID。雪山的第四个显示项是 `i05`。
4. 将主页 Start 绑定到场景启动函数。素材预览的 Start 链接到[归档整合 Demo](../process/demos/integrated/index.html)。正式游戏的本地构建入口见[仓库首页](../README.md)。

## 目录与维护

| 目录或文件 | 用途 |
| --- | --- |
| [catalog.json](catalog.json) | 工程入口。`directory` 相对本文件，其余包路径相对该目录 |
| [characters/](characters/) | 图集、独立帧、帧矩形和像素锚点 |
| [ui/](ui/) | 主页、HUD、地图选择器、界面状态图和英文文案 |
| [worlds/](worlds/) | 分关地图、独立素材、关卡坐标和导入说明 |
| [audio/](audio/) | 背景音乐、音效目录和音频清单 |
| [docs/sources.md](docs/sources.md) | 设计、美术和音频来源，以及旧目录到新目录的对应关系 |
| [tools/validate.mjs](tools/validate.mjs) | 核对文件引用、PNG 尺寸、图集、关卡顺序、图层与音频 |

在仓库根目录运行下列命令。脚本使用 Node.js 内置模块，沿用项目的 Node.js 22.13 或更高版本。它也可以在其他工作目录通过绝对路径运行。

```sh
node assets/tools/validate.mjs
```

音频校验检查清单版本、BGM 和 SFX 数组、资产 ID 的唯一性，以及引用文件是否位于包内、使用受支持的扩展名且为非空文件。

新增纹理时，把文件名、实际尺寸和锚点写入对应包清单。路径用正斜杠，大小写与磁盘一致。变更地图时，同时更新关卡数据、离线预览内嵌的数据、分关 PNG 和总览图。新增包时登记到总目录。项目交付时保留目录结构，以便查阅预览和来源。
