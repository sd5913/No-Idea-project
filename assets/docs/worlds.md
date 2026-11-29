# 世界地图接入

三张世界地图共用左上角原点，向右为正 x，向下为正 y，单位是像素。每关高 528 像素，默认地面基线 y = 425。所有房间图片均按关卡局部坐标对齐；世界内的位置等于局部 x 加 `room.offsetX`。雪山和火山另提供 `demoOffsetX`，从整个三世界 Demo 的起点计量。

## 绘制与碰撞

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
