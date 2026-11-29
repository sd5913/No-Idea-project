# 法师图集

[图集](mage-atlas.png) 尺寸为 512 × 384 像素，按 4 列 × 3 行排列，每格 128 × 128。图像有透明通道，缩放使用最近邻采样。可按[清单](mage-atlas.json)切图，也可直接加载每个条目的 `file` 独立帧。

| 用途 | 帧 ID |
| --- | --- |
| 朝向与动作姿势 | `idle-side-right`、`walk-right`、`cast-right`、`run-right`、`idle-front`、`idle-back` |
| 道具 | `wand`、`spellbook` |
| 对话头像 | `portrait-alert`、`portrait-surprised`、`portrait-smile`、`portrait-curious` |

`frame` 是图集上的裁切矩形。`pivot` 和 `bounds` 使用裁切后的帧内像素坐标，原点在左上。角色姿势的锚点为 (64, 112)。若引擎以左下角为原点、锚点范围为 0 到 1，可换算为 `(pivot.x / frame.w, 1 - pivot.y / frame.h)`。侧视姿势默认朝右，朝左时围绕角色锚点水平翻转。

例如 Canvas 2D 可用以下代码把角色脚下的锚点对准游戏坐标。每个动作当前提供一张姿势图，播放时长交由游戏动作系统设置。`cast-right` 已绘有施法特效。

```js
const { frame, pivot } = atlas.frames["idle-side-right"];
ctx.imageSmoothingEnabled = false;
ctx.drawImage(texture, frame.x, frame.y, frame.w, frame.h,
  playerX - pivot.x, playerY - pivot.y, frame.w, frame.h);
```
