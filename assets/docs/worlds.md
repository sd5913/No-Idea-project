# World Map Integration

[English](#english) · [中文](#中文)

## English

All three worlds use a top-left origin, with positive x to the right and positive y down, measured in pixels. Rooms are 528 pixels tall, with a default ground baseline of y = 425. Room images align to local coordinates. Add `room.offsetX` to local x for the world position. Ice and Volcano also supply `demoOffsetX`, measured from the start of the three-world demo.

### Rendering and collision

1. Find the world pack in the catalog and load its `world.json`. Look up the room by ID and use its `width` and `height` for the canvas. English room names are in `ui/game/levels.json`.
2. Use `room.layers.map` for a complete starting view. To show layers separately, draw the layers present in that room in `world.renderOrder`. Terrain, water and lava stack differently by world.
3. For interactive rooms, draw layers in `staticRenderOrder` and then draw individual platforms and mechanisms. The `initial-objects` layer already combines those mechanisms in their starting state. Use either that layer or the individual objects to avoid drawing them twice.
4. Use `collision.ground` for terrain, `platforms[].bounds` for platforms and `objects[].initialCollision` for mechanisms that start solid. Respawn at `spawn`. Some ground collision extends below the canvas. Interaction points, image pivots and collision shapes are stored separately.
5. Use `exit.next` to link rooms. Jungle and Ice require their treasure at the final exit. Collecting the final Volcano treasure shows the results. Game logic updates gate opening, melting, platform movement and timers.

| Pack | Texture manifest and pivots | Drawing dynamic objects |
| --- | --- | --- |
| Jungle | `sprites` is indexed by ID. `file` is relative to the pack and `pivot` uses image pixels | Use `platforms` bounds and the `objects` pivots, targets and state fields. Use `pools`, `vineBanks` and `climbableCliffs` where needed |
| Ice and Volcano | Look up `path` by `id` in the `sprites` array. `pivot` ranges from 0 to 1 | Draw sprites in `placements` order into their `bounds`. `owner` identifies the mechanism or rule. When the placement is sized as a rectangle, draw it from the top-left |

In Ice `i01`, `mound` uses `snowdrift`. Draw it from `placements` and use `initialCollision` until Fire melts it, then remove the sprite and collision. In Volcano `v01`, casting Water creates a cooled platform through `activatedPlatform`. Key stored mechanism state by world, room and mechanism ID.

Each preview can toggle its layers and collision. The `*-overview.png` shows the set of rooms, and `*-map.png` shows the continuous panorama. Load individual rooms at runtime to avoid decoding the entire panorama for one room.

The release packages one WebP per room, generated from the PNG layers in `staticRenderOrder`. The live renderer draws mechanism sprites and their current effects above that background. The offline previews use the PNG layers and the world overview shows initial room states. D5 keeps the `i05` ice tint and fracture highlights and the Volcano vent pulse in the live renderer. Jungle `j04` has the right-side hot rock as its steam target, and its PNG compositions and room WebP reflect the removed pool. [Texture generation](../../scripts/README.md) · [Runtime effects](../effects/runtime/README.md) · [Jungle](../worlds/jungle/INTEGRATION.txt) · [Ice](../worlds/ice/INTEGRATION.txt) · [Volcano](../worlds/volcano/INTEGRATION.txt)

## 中文

**世界地图接入**

三张世界地图共用左上角原点，向右为正 x，向下为正 y，单位是像素。每关高 528 像素，默认地面基线 y = 425。所有房间图片均按关卡局部坐标对齐；世界内的位置等于局部 x 加 `room.offsetX`。雪山和火山另提供 `demoOffsetX`，从整个三世界 Demo 的起点计量。

### 绘制与碰撞

1. 从总目录找到世界包，按清单加载 `world.json`。以 ID 查找房间，按该房间的 `width` 和 `height` 创建画布。英文小关名称由 `ui/game/levels.json` 管理。
2. 完整初始画面可直接读 `room.layers.map`。要控制图层显隐，按 `world.renderOrder` 绘制当前房间实际包含的图层。地形、水与岩浆的遮挡顺序因世界而异。
3. 可交互场景按 `staticRenderOrder` 绘制静态图层，然后绘制独立平台和机关。`initial-objects` 提供这些机关开场时的合成图，叠加独立机关会重复绘制。
4. 地面碰撞使用 `collision.ground`，平台使用 `platforms[].bounds`，开场有实体阻挡的机关使用 `objects[].initialCollision`。复活位置读 `spawn`。部分地面碰撞框延伸至画布底部以外。交互点、图片锚点和碰撞形状分别保存。
5. 通过 `exit.next` 连接下一关。丛林和雪山最后一关均有宝物条件，火山最后一关在拾取宝物时结算。开门、熔化、平台移动和计时由游戏逻辑更新。

| 包 | 纹理清单与锚点 | 动态物体的画法 |
| --- | --- | --- |
| 丛林 | `sprites` 按 ID 索引，`file` 为包内路径，`pivot` 单位为源图像像素 | 使用 `platforms` 的边界及 `objects` 的锚点、交互目标和状态字段。按需使用 `pools`、`vineBanks`、`climbableCliffs` |
| 雪山、火山 | `sprites` 是数组，通过 `id` 查 `path`，`pivot` 范围为 0 到 1 | 按 `placements` 的顺序把精灵画进 `bounds`；`owner` 对应控制该摆件的机关或场景规则。已按矩形放置时直接以左上角绘制 |

例如雪山 `i01` 的 `mound` 对应 `snowdrift`。开场按 `placements` 显示雪堆，并启用 `initialCollision`；火元素融化成功后移除该摆件和碰撞。火山 `v01` 的冷却踏石在施水后由 `activatedPlatform` 创建。跨房间存储机关状态时，用世界 ID、关卡 ID、机关 ID 联合定位。

各世界预览均可分别开关图层和碰撞。文件夹里的 `*-overview.png` 用于查看整组关卡，`*-map.png` 给出连续全景。运行时可以分关加载，避免为单个房间解码整张长图。

正式版为每关打包一张 WebP，由 `staticRenderOrder` 指定的 PNG 图层生成。运行时在该背景之上绘制机关精灵和当前状态的特效。离线预览读取 PNG 图层，世界总览展示关卡初始状态。D5 的 `i05` 冰层调色与裂纹高光、火山喷口脉冲均在运行时绘制。丛林 `j04` 的蒸汽目标为右侧热石，PNG 合成图与分关 WebP 均已同步去除浅水池。 [纹理生成](../../scripts/README.md) · [运行时特效](../effects/runtime/README.md) · [丛林](../worlds/jungle/INTEGRATION.txt) · [冰雪](../worlds/ice/INTEGRATION.txt) · [火山](../worlds/volcano/INTEGRATION.txt)
