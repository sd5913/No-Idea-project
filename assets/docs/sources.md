# Asset Sources and Directory Migration

[English](#english) · [中文](#中文)

## English

Map geometry, mechanism positions and states follow the integrated three-world demo. Jungle also has separate prototype design notes. The interface and maps share one English list of room titles. [Integrated demo](../../process/demos/integrated/index.html) · [Jungle design](../../process/demos/jungle/JUNGLE_LEVEL_DESIGN.md) · [Room titles](../ui/game/levels.json)

The four reference filenames below come from the original manifests. The source images were not included in the current project delivery. The finished game loads PNGs listed in each pack. The project records do not identify the source artists or licences. [Other credits](../../docs/credits.md)

#### Mage

The mage was based on `character.png` and delivered as an RGBA atlas, frame manifest and separate PNGs.

#### Jungle

`jungle2.png` informed the composition. The finished pack includes forest and cave backgrounds, platforms and mechanisms.

#### Ice

`Snow Mountain.png` informed the shapes and palette of ridgelines, caverns and snowy terrain.

For D2, ImageGen created the i06 left wall from the existing cave map and terrain layer. The wall was composited into the room terrain. The map overview uses the same composite. [D2 development notes](../../process/playtest/cinematics-development.md)

#### Volcano

`Volcano.png` informed the shapes and palette of the caldera, cave halls, lava terrain and ruins.

### Audio

A-Sun performed the original song *一直很安静*. The shared `BGM_01` (Shared Theme) uses E8r's piano arrangement, converted to a chiptune style with AudioWrench. It plays in the main menu, Jungle, Ice, Volcano and world transitions. The project owner confirmed permission to release it with the game in C3.3. [E8r piano arrangement on NetEase Cloud Music](https://music.163.com/song?id=512983678) · [Audio asset guide](../audio/README.md)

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

以下文件名来自原有资产清单。四张参考原图均未随当前工程交付；加载成品使用各包清单中的 PNG。原图作者和许可在现有项目资料中没有记录。项目的其他来源记录见[致谢文档](../../docs/credits.md)。

#### 法师

角色以原参考图 `character.png` 为依据，交付物为 RGBA 图集、帧清单及独立 PNG。

#### 丛林

丛林的构图参考为 `jungle2.png`。成品包含森林、洞穴背景及平台、机关素材。

#### 冰雪

雪山参考为 `Snow Mountain.png`，用于山脊、冰洞和冰雪地表的造型与配色。

D2 的 i06 左壁以现有冰窟地图与地形层为参考，经 ImageGen 生成岩壁素材并合成进房间地形。地图总览使用同一段合成画面。 [D2 开发记录](../../process/playtest/cinematics-development.md)

#### 火山

火山参考为 `Volcano.png`，用于火山口、洞厅、熔岩地形和遗迹的造型与配色。

### 音频

原曲《一直很安静》由阿桑（A-Sun）演唱。共享 BGM `BGM_01`（Shared Theme）以 E8r 钢琴版为素材，经 AudioWrench 转换为 Chiptune 风格，用于主菜单、丛林、冰雪、火山及世界转场。项目所有者在 C3.3 确认已获准随游戏正式版公开发布。 [E8r 钢琴版（网易云音乐）](https://music.163.com/song?id=512983678) · [音频资产说明](../audio/README.md)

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
