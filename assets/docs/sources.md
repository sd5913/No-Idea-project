# 素材来源与目录迁移

地图几何、机关位置及状态参考[三世界整合版 Demo](../../process/demos/integrated/index.html)。丛林另有[原型关卡设计](../../process/demos/jungle/JUNGLE_LEVEL_DESIGN.md)。界面包与地图沿用同一份[英文关卡表](../ui/game/levels.json)。

以下文件名来自原有资产清单。四张参考原图均未随当前工程交付；加载成品使用各包清单中的 PNG。原图作者和许可在现有项目资料中没有记录。项目的其他来源记录见[致谢文档](../../docs/credits.md)。

### Mage

角色以原参考图 `character.png` 为依据，交付物为 RGBA 图集、帧清单及独立 PNG。

### Jungle

丛林的构图参考为 `jungle2.png`。成品包含森林、洞穴背景及平台、机关素材。

### Ice

雪山参考为 `Snow Mountain.png`，用于山脊、冰洞和冰雪地表的造型与配色。

D2 的 i06 左壁以现有冰窟地图与地形层为参考，经 ImageGen 生成岩壁素材并合成进房间地形。地图总览使用同一段合成画面。 [D2 开发记录](../../process/playtest/cinematics-development.md)

### Volcano

火山参考为 `Volcano.png`，用于火山口、洞厅、熔岩地形和遗迹的造型与配色。

## 音频

原曲《一直很安静》由阿桑（A-Sun）演唱。共享 BGM `BGM_01`（Shared Theme）以 E8r 钢琴版为素材，经 AudioWrench 转换为 Chiptune 风格，用于主菜单、丛林、冰雪、火山及世界转场。项目所有者在 C3.3 确认已获准随游戏正式版公开发布。 [E8r 钢琴版（网易云音乐）](https://music.163.com/song?id=512983678) · [音频资产说明](../audio/README.md)

## 旧项目迁移

当前清单位于仓库根目录的 `assets/catalog.json`。若引用过双层目录，将路径前缀 `assets/assets/` 更新为 `assets/`。下表记录早期包名与当前包目录，均相对 `assets/`。

| 原目录 | 现目录 |
| --- | --- |
| `character-assets/` | [characters/mage/](../characters/mage/) |
| `home-page-assets/` | [ui/home/](../ui/home/) |
| `game-page-assets/` | [ui/game/](../ui/game/) |
| `jungle-assets/` | [worlds/jungle/](../worlds/jungle/) |
| `ice-assets/` | [worlds/ice/](../worlds/ice/) |
| `volcano-assets/` | [worlds/volcano/](../worlds/volcano/) |
