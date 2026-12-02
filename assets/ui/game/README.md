# Gameplay HUD and Room Selector

[English](#english) · [中文](#中文)

## English

Open the preview to try the element bar, Retry, fullscreen and the two-level map. Press M, choose a world, then choose a room. Retry resets this preview's selected element to Fire. [Open the preview](index.html)

- Use `game-ui.json` to load world backgrounds, HUD icons, element slots and map row textures. `imageScale` specifies 1× backgrounds and 2× interface art. Each element slot has default, hover and selected states. The interface draws element names. [UI manifest](game-ui.json)
- Bind element order and keys using `elements.order` and each slot's `key`. The HUD shows WASD, Space and hold-E prompts. Connect these actions to the game's input and casting handlers.
- The panel and keycap `nineSliceInsetPx` values are in source image pixels. World and room titles share `hud.worldAndLevelNameFontSizeCssPx`.
- `levels.json` stores world and room IDs, display numbers and English names. `worlds` is menu order and `demoWorldOrder` is play order. Use the selected `world.id` and `level.id` to find the room in its pack. [Room names and IDs](levels.json)

## 中文

**游戏 HUD 与关卡选择器**

打开 [index.html](index.html) 可试用元素栏、重试、全屏和两级选关。按 M 打开地图，先选世界，再选小关。预览中的 Retry 会将当前预览的元素选择重置为 Fire。

- 按 [game-ui.json](game-ui.json) 加载世界背景、HUD 图标、元素槽与地图行纹理。`imageScale` 给出背景 1×、界面 2× 的尺寸约定。每个元素槽有默认、悬停、选中三态，元素名由界面绘制。
- 元素顺序与键位按 `elements.order` 和各槽的 `key` 绑定。HUD 显示 WASD、Space 和长按 E 的提示。将这些界面动作接到游戏已有输入和施法处理器。
- 面板和键帽的九宫格边距见各自的 `nineSliceInsetPx`，单位为源图像像素。世界与小关标题共用 `hud.worldAndLevelNameFontSizeCssPx`。
- [levels.json](levels.json) 保存世界和关卡的 ID、显示序号及英文名。`worlds` 是菜单顺序，`demoWorldOrder` 是游玩顺序。游戏切关用两级选择对应的 `world.id` 与 `level.id` 查找世界包里的房间。
