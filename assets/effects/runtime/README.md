# Runtime Mechanisms and Effects

[English](#english) · [中文](#中文)

## English

The transparent PNGs cover vines, stone walls, flame, steam, spell hits, pooled water, debris, avalanches and rope bridges. [Texture dimensions](effects.json)

The game clips or draws vines and vine bridges in segments as they grow. It positions and scales steam, jets and avalanches using mechanism coordinates and progress. Each texture is a single frame that the game moves, fades or pulses over time.

The project's built-in ImageGen produced artwork that was separated into transparent PNGs. One set of prompts covered climbable vines, vine bridges, seedlings, earth walls, stone walls, flame, steam and ash. Another covered rolling avalanches, horizontal snow waves, the cave's iron gate, pooled water, magical flashes, ice and rock debris, rope and wooden beams. Both aimed for hand-painted artwork using palettes from Jungle, Ice and Volcano.

### Replacements in the high-fidelity game

| Prototype drawing | Release assets and behaviour |
| --- | --- |
| Procedural sprouts, leafy curves and vine bridges | `seedling`, `climbing-vine` and `vine-bridge`, revealed as they grow |
| Polygonal earth walls, solidified stone and ash | `earth-wall`, `stone-wall`, `ash` and `meltwater` |
| Procedural ground fire, lit torches and updrafts | `flame` and `steam`, positioned using the active mechanism area |
| Simple particles, blowing snow and avalanche shapes | `spell-flash`, `blizzard`, `avalanche` and `snow-debris` |
| Bridge ropes, beams and the locked cavern exit | `rope`, `crossbeam` and `cavern-gate`, displayed by mechanism state |
| Melting ice, heated wells and rising lava vents | The existing world textures for entrances, wells, vents and open gates change height, lighting or sprite with progress |

The browser still renders movement effects, aiming beams, lighting and transition colour blending to track the character, camera and mechanisms.

### D5 temporary elements

The transparent PNGs remain single-frame sources. The release uses their derived WebPs and applies a cosine brightness cycle with a coloured rim in Canvas 2D. The procedural fallback uses the same cycle. The effect follows temporary ground fire, spell-grown plants and raised earth walls. Scenery, torches and permanent terrain keep their own rendering.

| Element | Cycle | Brightness | Rim | Base lifetime | Fade before expiry |
| --- | ---: | ---: | --- | ---: | ---: |
| Fire | 0.8 s | 1.00–1.20 | Warm orange | 5 s | 0.8 s |
| Grass | 1.1 s | 1.00–1.15 | Yellow-green | 10 s | 0.65 s |
| Earth | 1.2 s | 1.00–1.10 | Warm yellow | 20 s | 0.6 s |

Reduced motion holds the cycle at its midpoint and removes the slight variation in ground-flame height. The effect uses the existing element timers and opacity fades. Grass switches to its burn effect when ignited, and the Earth highlight weakens as the wall softens or hardens. The wall keeps its shape during the brightness cycle. [Runtime rendering](../../../web-game/game.js) · [D5 playtest record](../../../process/playtest/readability-polish.md)

## 中文

**运行时机关与特效**

透明 PNG 素材覆盖藤蔓、石墙、火焰、蒸汽、法术命中、积水、残渣、雪崩和绳桥机关。纹理尺寸记录在 [effects.json](effects.json)。

藤蔓和藤桥由游戏按生长进度裁切或分段绘制。蒸汽、喷流和雪崩根据机关坐标与进度缩放。每张纹理是单帧画稿，游戏根据持续时间做位移、淡出和脉动。

素材使用内置 ImageGen 生成并拆分为透明 PNG。一组提示描述可攀爬藤蔓、藤桥、草芽、土墙、石墙、火焰、蒸汽和灰烬，另一组描述翻滚的雪崩、横向雪浪、冰洞铁门、积水、魔法闪光、冰石碎块、绳索和木梁。两组以手绘风格为目标，颜色参考项目的丛林、冰雪和火山地图。

### 高保真版替换记录

| 原 Demo 绘制 | 高保真游戏素材与表现 |
| --- | --- |
| 绘制草芽、带叶曲线和藤蔓桥 | `seedling`、`climbing-vine` 和 `vine-bridge`，按实际生长进度显露 |
| 多边形土墙、固化石块及灰渣 | `earth-wall`、`stone-wall`、`ash` 和 `meltwater` |
| 程序绘制的地火、点亮的火把和上升气流 | `flame` 和 `steam`，由机关的生效范围定位 |
| 简化粒子、飞雪和雪崩团 | `spell-flash`、`blizzard`、`avalanche` 和 `snow-debris` |
| 绳桥挂绳、木梁和带锁标记的冰洞出口 | `rope`、`crossbeam` 和 `cavern-gate`，随机关状态显示 |
| 冰层消融、加热后的井口、起伏岩浆喷口 | 沿用对应世界的入口、井口、喷口和开门纹理，按进度调整高度、光照或贴图 |

动作、瞄准光束、照明和转场混色由浏览器实时绘制，以跟随角色、镜头和机关坐标。

### D5 临时元素

透明 PNG 是单帧源素材。正式版读取派生 WebP，在 Canvas 2D 中用余弦周期调节亮度和有色轮廓。程序绘制的回退效果沿用同一周期。高光用于施法生成的地火、植物和土墙。场景摆设、火把和永久地形沿用各自的绘制逻辑。

| 元素 | 周期 | 亮度 | 轮廓 | 基础寿命 | 到期前淡出 |
| --- | ---: | ---: | --- | ---: | ---: |
| 火 | 0.8 秒 | 1.00–1.20 | 暖橙色 | 5 秒 | 0.8 秒 |
| 草 | 1.1 秒 | 1.00–1.15 | 黄绿色 | 10 秒 | 0.65 秒 |
| 土 | 1.2 秒 | 1.00–1.10 | 暖黄色 | 20 秒 | 0.6 秒 |

启用减少动态效果时，周期固定在中点，并取消地火高度的轻微起伏。高光沿用元素原有的计时与透明度淡出。草木点燃后切换为燃烧效果，土墙软化或加固时高光减弱。土墙在亮度周期内保持形状。 [运行时绘制](../../../web-game/game.js) · [D5 试玩记录](../../../process/playtest/readability-polish.md)
