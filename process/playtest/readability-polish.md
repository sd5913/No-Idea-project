# Elemental Journey — Teacher Feedback and Readability Polish

3 December 2026 · `feature/readability-polish` · Main baseline `b120c65`

[English](#english) · [中文](#中文) · [Screenshots / 对比截图](#screenshots--对比截图)

## English

The tutor found that cast elements blended into the scenery, the cave ice read like surrounding snow, and the dormant lava vent looked like a ground prop. In Ancient Tree Hot Spring, the tutor asked to remove the left pool and keep the right hot rock.

| Area | Decision and change |
| --- | --- |
| Cast elements | A cosine cycle lifts brightness from 1.00 to 1.20 for Fire over 0.8 s, to 1.15 for Grass over 1.1 s, and to 1.10 for Earth over 1.2 s. Warm orange, yellow-green and warm yellow rims follow the flame, leaves and wall. The effect uses the game clock, holds at mid-cycle under reduced motion and follows the existing fade. The earth wall keeps a stable size during the cycle. Burning Grass and softening or heating Earth retain their reaction feedback. |
| Icebound Cave Gate, `i05` | A cyan-blue tint, pale ice edge and fine fracture lines give the ice depth below the original arch. The tint and detail share the existing melt clip. The frame is painted over the ice. The open gate, collision release and cave handoff follow the original sequence. |
| Updraft Fissure, `v02` | The reference matches the first water-reactive vent. A red-orange lip and amber core pulse over 1.55 s inside the original rock. Two small sparks rise from an idle vent and are disabled under reduced motion. The stock steam plume, erupting jet, sealed rock and cooled platform retain their separate silhouettes. Reviewed shared fissures in `v05`, `v06`, `v07` and `v08`. |
| Ancient Tree Hot Spring, `j04` | Removed the pool entry and its water layer. The original terrain and ground scenery fill the footprint. Updated the room map, continuous map, overview, embedded preview and release WebP. The room hint now sends players to the hot rock, then right from the top of the steam onto the ledge. The existing Guide covers general controls. |

Node.js 22.23.3 with Playwright Chromium verified the offline build. Asset validation covered 8 packs, 319 PNGs, 30 rooms and 25 audio files. The build packaged 137 runtime textures and 17 audio files. The full `npm test` run from `testfolder/` passed 71 logic tests and 59 browser tests, with zero failures or skips.

The desktop keyboard and 390 px emulated touch runs both reached `j05` using only the right hot rock. Casting Fire at the former pool creates a normal ground flame. The `j08` and `j10` pools still react. Chromium exercised the cave cinematic through completion and skip, v02 steam ascent and the temporary spell lifecycle. Captures include the procedural fallback and the reduced-motion mobile view.

Physical phone and Safari checks, independent first-time player retesting, and the tutor’s visual approval are pending.

## 中文

老师试玩时发现，释放后的草、火、土容易融入背景，冰洞门里的冰层和周围积雪相似，火山待激活的热裂缝看起来像地面摆件。老师同时要求删去古树热泉的左侧浅水池，只保留右侧热石。

| 范围 | 设计决策与改动 |
| --- | --- |
| 释放元素 | 使用游戏时钟做余弦呼吸。火为 0.8 秒、亮度 1.00–1.20，草为 1.1 秒、1.00–1.15，土为 1.2 秒、1.00–1.10。暖橙、黄绿与暖黄分别用于火焰、叶片和土墙边缘。减少动态效果时固定在中间亮度。高光随原有淡出收起，土墙在循环中尺寸固定。草的燃烧和土的软化、加热继续使用原有反应。 |
| 冰封洞门 `i05` | 冰体偏青蓝，边缘和主裂纹偏浅蓝白，内部保留深色冰面。石门外框覆在冰层之上，裂纹与高光沿原融化裁切一起消失。碰撞解除和冰洞过场沿用现有流程。 |
| 火山热裂缝 `v02` | 截图对应第一处施水启动的热裂缝。原岩石内部增加深红橙边缘、琥珀色熔岩芯和 1.55 秒脉冲。待激活时有两颗微小火星，减少动态效果时隐藏火星。蒸汽、喷发、封堵和冷却踏石分别保留原有轮廓。复核了 `v05`、`v06`、`v07`、`v08` 共用的素材。 |
| 古树热泉 `j04` | 删除浅水池配置和独立水层，露出原有地表。更新分关图、全景图、总览图、离线预览内嵌数据和正式版 WebP。提示指向给热石施水，升到蒸汽顶端后向右移到高台。Guide 仍提供共用操作说明。 |

### 本地验证

| 命令 | 结果 |
| --- | --- |
| `node assets/tools/validate.mjs` | 通过。8 个素材包、319 张 PNG、30 个房间、25 个音频文件。 |
| `node scripts/prepare-web-textures.mjs --room=jungle/j04` | 通过。重新生成 j04 的正式版背景。 |
| `node scripts/build-pages.mjs` | 通过。生成 `_site/index.html`，打包 137 个运行时纹理和 17 个音频文件。 |
| 在 `testfolder/` 执行 `npm test` | 逻辑 71 通过、0 失败。浏览器 59 通过、0 失败。跳过 0 项。 |

桌面键盘与 390 × 844 模拟触屏均从 j04 起点仅用热石蒸汽登台，随后进入 j05。原水池位置的火施法生成普通地火，j08 和 j10 的池水仍可产生蒸汽。桌面自动化在关闭 Hint 后等待游戏画布恢复焦点，再发送移动键。已核对 i05 的部分融化、完全融化、过场完整播放和跳过，以及 v02 施水后的上升路线。正常与减少动态模式下均验证了元素淡出、到期、重试和跨世界选关。

待确认项目为手机真机和 Safari 表现、初次玩家能否自行读懂这些元素与机关，以及老师对高光强度的视觉确认。

## Screenshots / 对比截图

The paired frames use the same room coordinates, camera and 1280 × 800 Chromium viewport for the main baseline and local build. Crops are enlarged equally. The animation sheet samples four phases of each cycle. / 对照图使用相同关卡坐标、镜头和 1280 × 800 视口，前后裁切按同一比例放大。动画图记录每轮四个相位。

| Capture / 画面 | Evidence / 证据 |
| --- | --- |
| Ground spells / 草、火、土 | [草](readability-evidence/01-grass.png) · [火](readability-evidence/02-fire.png) · [土](readability-evidence/03-earth.png) |
| i05 Icebound Cave Gate / 冰封洞门 | [前后对照](readability-evidence/04-i05-gate.png) · [融化阶段](readability-evidence/10-gate-melt.png) |
| v02 Updraft Fissure / 火山热裂缝 | [前后对照](readability-evidence/05-v02-fissure.png) · [机关状态与共用素材](readability-evidence/09-volcano-states.png) |
| j04 Ancient Tree Hot Spring / 古树热泉 | [前后对照](readability-evidence/06-j04-hot-rock.png) · [模拟手机](readability-evidence/11-mobile-j04.png) |
| Animation and appearance / 动画与外观 | [连续四帧](readability-evidence/07-pulse-sequence.png) · [三世界](readability-evidence/08-three-worlds.png) · [窄屏减少动态](readability-evidence/12-mobile-v02-reduced.png) · [程序绘制](readability-evidence/13-procedural-fallback.png) |
