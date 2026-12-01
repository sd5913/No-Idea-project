# 音效（SFX）

C1.2 的 P0 V1（14 个）与 Batch 2 V1（10 个）均已由用户试听批准。两批素材均为原创程序合成，未使用第三方录音或现有乐曲采样。C1.3 按交付原字节导入并登记，24 个 WAV 的 SHA-256 均与交付清单吻合。 [生产清单](../audio-manifest.json)

文件均为 48,000 Hz、16 位有符号 PCM、单声道 WAV，总计 908,256 字节。采样扫描未发现满幅削波。文件名遵循小写 `sfx_<事件>.wav` 约定，ID 的编号空缺沿用交付方案。

## 登记文件

| ID | 音效 | 文件 | 时长（秒） | 播放 |
| --- | --- | --- | ---: | --- |
| `SFX_01` | 界面点击 | [sfx_ui_click.wav](sfx_ui_click.wav) | 0.09 | 单发 |
| `SFX_02` | 元素切换 | [sfx_element_select.wav](sfx_element_select.wav) | 0.12 | 单发 |
| `SFX_03` | 脚步 | [sfx_footstep.wav](sfx_footstep.wav) | 0.11 | 单发 |
| `SFX_04` | 跳跃 | [sfx_jump.wav](sfx_jump.wav) | 0.18 | 单发 |
| `SFX_05` | 落地 | [sfx_land.wav](sfx_land.wav) | 0.16 | 单发 |
| `SFX_06` | 火元素施法 | [sfx_cast_fire.wav](sfx_cast_fire.wav) | 0.23 | 单发 |
| `SFX_07` | 水元素施法 | [sfx_cast_water.wav](sfx_cast_water.wav) | 0.23 | 单发 |
| `SFX_08` | 土元素施法 | [sfx_cast_earth.wav](sfx_cast_earth.wav) | 0.25 | 单发 |
| `SFX_09` | 草元素施法 | [sfx_cast_grass.wav](sfx_cast_grass.wav) | 0.24 | 单发 |
| `SFX_10` | 机关生效 | [sfx_reaction_confirm.wav](sfx_reaction_confirm.wav) | 0.29 | 单发 |
| `SFX_11` | 蒸汽启动 | [sfx_steam_start.wav](sfx_steam_start.wav) | 0.46 | 单发 |
| `SFX_12` | 关卡失败 | [sfx_fail.wav](sfx_fail.wav) | 0.38 | 单发 |
| `SFX_13` | 拾取宝物 | [sfx_treasure.wav](sfx_treasure.wav) | 0.52 | 单发 |
| `SFX_14` | 最终胜利 | [sfx_victory.wav](sfx_victory.wav) | 1.24 | 单发 |
| `SFX_16` | 持续施法循环 | [sfx_cast_sustain.wav](sfx_cast_sustain.wav) | 0.60 | 整段循环 |
| `SFX_17` | 冰雪融化 | [sfx_ice_melt.wav](sfx_ice_melt.wav) | 0.36 | 单发 |
| `SFX_18` | 火焰点燃 | [sfx_ignite.wav](sfx_ignite.wav) | 0.28 | 单发 |
| `SFX_19` | 草木生长 | [sfx_growth.wav](sfx_growth.wav) | 0.49 | 单发 |
| `SFX_20` | 土墙生成 | [sfx_earth_wall.wav](sfx_earth_wall.wav) | 0.37 | 单发 |
| `SFX_21` | 泥土硬化 | [sfx_earth_harden.wav](sfx_earth_harden.wav) | 0.33 | 单发 |
| `SFX_22` | 松土冲散 | [sfx_earth_soften.wav](sfx_earth_soften.wav) | 0.39 | 单发 |
| `SFX_23` | 岩浆冷却 | [sfx_lava_cool.wav](sfx_lava_cool.wav) | 0.49 | 单发 |
| `SFX_24` | 冰锥脱落 | [sfx_icicle_drop.wav](sfx_icicle_drop.wav) | 0.24 | 单发 |
| `SFX_27` | 蒸汽持续循环 | [sfx_steam_loop.wav](sfx_steam_loop.wav) | 1.40 | 整段循环 |

## 已接入的游戏事件

| ID | 触发条件 |
| --- | --- |
| `SFX_01` | Start、指南、地图、提示、选择世界或关卡、返回、关闭及手动重试或重玩等成功操作各发声一次。 |
| `SFX_02` | 键盘、鼠标或触屏输入实际切换当前元素时发声。 |
| `SFX_03` | 双脚着地且由玩家移动时，每累计 75 世界像素发声一次。常速 264 px/s 时约每 0.28 秒一次，间隔待试玩确认。 |
| `SFX_04` | 普通跳跃、允许的藤蔓跳跃和汽流顶端起跳实际执行时发声。 |
| `SFX_05` | 角色从空中下落并被有效支撑面接住时发声。 |
| `SFX_12` | 首次进入本次失败状态时发声，重生等待期间静默。 |
| `SFX_13` | 本局首次收集丛林或冰原宝物时发声。 |
| `SFX_14` | 最终宝物触发胜利时单独播放，在结算画面自然结束。 |

## 待接入的音效

- `SFX_16` 在持续施法期间启动，完成、取消、目标失效、暂停、重试或换房时停止。清单记录的循环采样区间为 `[0, 28800)`。
- `SFX_27` 在蒸汽成功激活后接续 `SFX_11`，升流到期或玩家离开相关区域时停止。清单记录的循环采样区间为 `[0, 67200)`。
- 同一反应播放对应的专用音效。只有缺少专用音效时才使用通用确认声 `SFX_10`。
- 循环声在运行时先试听 30–80 ms 的淡入和淡出，暂停、重试或换房时清理循环声源。

其余 16 个音效可通过现有接口试听。实体设备上的播放和混音待验收。 [本地试听](../README.md#本地试听)
