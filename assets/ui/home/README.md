# Home Screen and Game Guide

[English](#english) · [中文](#中文)

## English

Open the preview to see desktop and narrow layouts. Start opens the integrated demo. Game Guide opens the story, controls and touch instructions. [Open the preview](index.html)

- `home-ui.json` lists the background, wordmark, element strip, buttons and panel. The background fills the viewport using `cover`. The desktop and narrow-screen focal positions are in `background.position`. [UI manifest](home-ui.json)
- `imageScale.interface` is 2. Interface images are exported at double resolution, so a 422 × 118 button displays at 211 × 59 logical pixels. Button art includes icons. Start and Game Guide use separate text layers. Switch art using `default`, `hover` and `pressed`.
- `guidePanel` is a 128 × 128 nine-slice texture with 18 source pixels on each edge. Scale the centre to fit the English paragraphs.
- Read player-facing copy from `story` and `controls` in `guide-copy.json`. Update the offline preview dialogue when editing the copy. In the game, Start's click handler loads the first room. [Guide copy](guide-copy.json)

## 中文

**主页与游戏介绍**

打开 [index.html](index.html) 可预览桌面和窄屏布局。Start 进入仓库整合版 Demo，Game Guide 打开包含故事背景、操作和触屏说明的弹窗。

- [home-ui.json](home-ui.json) 列出背景、标题、元素条、按钮与面板。背景按 `cover` 填满视口，桌面和窄屏的取景位置分别记录在 `background.position`。
- `imageScale.interface` 为 2，界面图片以两倍分辨率导出。例如 422 × 118 的按钮以 211 × 59 逻辑像素显示。按钮含图标，Start 与 Game Guide 使用独立文字层。按 `default`、`hover`、`pressed` 切换纹理。
- `guidePanel` 是 128 × 128 的九宫格纹理，四周各保留 18 个源像素。缩放中间区域以适配英文段落。
- 玩家可见文案从 [guide-copy.json](guide-copy.json) 的 `story` 和 `controls` 读取。编辑时同步更新离线预览里的对话框文字。实际游戏由 Start 的点击处理器载入首关。
