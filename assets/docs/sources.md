# Asset Sources and Directory Migration

[English](#english) · [中文](#中文)

## English

Map geometry, mechanism positions and states follow the integrated three-world demo. Jungle also has separate prototype design notes. The interface and maps share one English list of room titles. [Integrated demo](../../process/demos/integrated/index.html) · [Jungle design](../../process/demos/jungle/JUNGLE_LEVEL_DESIGN.md) · [Room titles](../ui/game/levels.json)

The four external references below are named in the original manifests. Their original files are outside the delivered packs, which contain the finished artwork. The creators, source URLs and licences for those references still need verification. [Other credits](../../docs/credits.md)

#### Mage

The mage was based on `character.png` and delivered as an RGBA atlas, frame manifest and separate PNGs.

#### Jungle

`jungle2.png` informed the composition. The finished pack includes forest and cave backgrounds, platforms and mechanisms.

#### Ice

`Snow Mountain.png` informed the shapes and palette of ridgelines, caverns and snowy terrain.

For D2, ImageGen created the i06 left wall from the existing cave map and terrain layer. The wall was composited into the room terrain. The map overview uses the same composite. [D2 development notes](../../process/playtest/cinematics-development.md)

#### Volcano

`Volcano.png` informed the shapes and palette of the caldera, cave halls, lava terrain and ruins.

### Interface and generated assets

The Home and Game UI packs appear in the asset-package commit `2679403` with their PNGs, manifests and preview pages. Their guides describe the files, dimensions and states. The original creators, upstream sources and licences still need confirmation. [Home UI guide](../ui/home/README.md) · [Game UI guide](../ui/game/README.md)

The runtime effects pack records the ImageGen artwork that was separated into transparent PNGs. The release uses derived WebPs for room backgrounds, the home and HUD backgrounds, and runtime effects. Canvas 2D adds the D5 element highlights, ice tint and vent pulse during play. The PNGs provide the source artwork, and the static previews show the initial appearance. [Effect production notes](../effects/runtime/README.md) · [Texture generation](../../scripts/README.md) · [D5 changes](../../process/playtest/readability-polish.md)

### Audio

A-Sun performed the original song *一直很安静*. The shared `BGM_01` (Shared Theme) uses E8r's piano arrangement, converted to a chiptune style with AudioWrench. It plays in the main menu, Jungle, Ice, Volcano and world transitions. The manifest records the project owner's decision to include it in the public build at C3.3. Independently verifiable permission from the relevant rights holders for the adaptation and public distribution with the game remains pending. The SFX pack records original procedural synthesis. [E8r piano arrangement on NetEase Cloud Music](https://music.163.com/song?id=512983678) · [Audio asset guide](../audio/README.md)

### Migration from earlier folders

The catalog is `assets/catalog.json` from the repository root. Replace the older `assets/assets/` prefix with `assets/`. These paths are relative to `assets/`.

| Old directory | Current directory |
| --- | --- |
| `character-assets/` | [characters/mage/](../characters/mage/) |
| `home-page-assets/` | [ui/home/](../ui/home/) |
| `game-page-assets/` | [ui/game/](../ui/game/) |
| `jungle-assets/` | [worlds/jungle/](../worlds/jungle/) |
| `ice-assets/` | [worlds/ice/](../worlds/ice/) |
| `volcano-assets/` | [worlds/volcano/](../worlds/volcano/) |

## 中文

**素材来源与目录迁移**

地图几何、机关位置及状态参考[三世界整合版 Demo](../../process/demos/integrated/index.html)。丛林另有[原型关卡设计](../../process/demos/jungle/JUNGLE_LEVEL_DESIGN.md)。界面包与地图沿用同一份[英文关卡表](../ui/game/levels.json)。

以下四张外部参考图的文件名来自原有资产清单。正式资产包交付的是成品美术，参考原图在交付范围之外。参考图的作者、原始来源链接及许可证仍待核实。 [致谢文档](../../docs/credits.md)

#### 法师

角色以原参考图 `character.png` 为依据，交付物为 RGBA 图集、帧清单及独立 PNG。

#### 丛林

丛林的构图参考为 `jungle2.png`。成品包含森林、洞穴背景及平台、机关素材。

#### 冰雪

雪山参考为 `Snow Mountain.png`，用于山脊、冰洞和冰雪地表的造型与配色。

D2 的 i06 左壁以现有冰窟地图与地形层为参考，经 ImageGen 生成岩壁素材并合成进房间地形。地图总览使用同一段合成画面。 [D2 开发记录](../../process/playtest/cinematics-development.md)

#### 火山

火山参考为 `Volcano.png`，用于火山口、洞厅、熔岩地形和遗迹的造型与配色。

### 界面与生成资源

主页和游戏界面包的 PNG、清单及预览页可追溯至资产包提交 `2679403`。两包的指南记录了文件、尺寸和状态。原始作者、上游来源及许可证仍待确认。 [主页界面指南](../ui/home/README.md) · [游戏界面指南](../ui/game/README.md)

运行时特效包记录了经 ImageGen 生成并拆分为透明 PNG 的画稿。正式版使用派生 WebP 绘制分关背景、主页与 HUD 背景及运行时特效。D5 的元素高光、冰层调色和喷口脉冲由 Canvas 2D 实时绘制。原始 PNG 美术仍作为源素材，静态预览用于查看其初始画面。 [特效制作说明](../effects/runtime/README.md) · [纹理生成](../../scripts/README.md) · [D5 改动](../../process/playtest/readability-polish.md)

### 音频

原曲《一直很安静》由阿桑（A-Sun）演唱。共享 BGM `BGM_01`（Shared Theme）以 E8r 钢琴版为素材，经 AudioWrench 转换为 Chiptune 风格，用于主菜单、丛林、冰雪、火山及世界转场。清单记录了项目所有者在 C3.3 确认将该音乐纳入公开构建的决定。改编及随游戏公开分发所涉及的权利人授权依据仍待独立核实。音效包记录为原创程序合成。 [E8r 钢琴版（网易云音乐）](https://music.163.com/song?id=512983678) · [音频资产说明](../audio/README.md)

### 旧项目迁移

当前清单位于仓库根目录的 `assets/catalog.json`。若引用过双层目录，将路径前缀 `assets/assets/` 更新为 `assets/`。下表记录早期包名与当前包目录，均相对 `assets/`。

| 原目录 | 现目录 |
| --- | --- |
| `character-assets/` | [characters/mage/](../characters/mage/) |
| `home-page-assets/` | [ui/home/](../ui/home/) |
| `game-page-assets/` | [ui/game/](../ui/game/) |
| `jungle-assets/` | [worlds/jungle/](../worlds/jungle/) |
| `ice-assets/` | [worlds/ice/](../worlds/ice/) |
| `volcano-assets/` | [worlds/volcano/](../worlds/volcano/) |
