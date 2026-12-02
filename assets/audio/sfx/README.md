# Sound Effects (SFX)

[English](#english) · [中文](#中文)

## English

The user auditioned and approved both C1.2 deliveries, P0 V1 (14 effects) and Batch 2 V1 (10 effects). Both contain original procedural synthesis created without third-party recordings or samples from existing music. C1.3 imported and registered all 24 original WAVs and matched each SHA-256 to the delivery manifest. [Production manifest](../audio-manifest.json)

All files are 48,000 Hz, signed 16-bit mono PCM WAVs, totalling 908,256 bytes. A sample scan found no full-scale clipping. Filenames follow lowercase `sfx_<event>.wav`. Gaps in IDs follow the original delivery.

### Active effects

| ID | Effect | File | Duration (s) | Playback |
| --- | --- | --- | ---: | --- |
| `SFX_01` | UI click | [sfx_ui_click.wav](sfx_ui_click.wav) | 0.09 | One-shot |
| `SFX_02` | Element selection | [sfx_element_select.wav](sfx_element_select.wav) | 0.12 | One-shot |
| `SFX_04` | Jump | [sfx_jump.wav](sfx_jump.wav) | 0.18 | One-shot |
| `SFX_10` | Reaction confirmation | [sfx_reaction_confirm.wav](sfx_reaction_confirm.wav) | 0.29 | One-shot |
| `SFX_11` | Steam start | [sfx_steam_start.wav](sfx_steam_start.wav) | 0.46 | One-shot |
| `SFX_12` | Room failure | [sfx_fail.wav](sfx_fail.wav) | 0.38 | One-shot |
| `SFX_13` | Treasure pickup | [sfx_treasure.wav](sfx_treasure.wav) | 0.52 | One-shot |
| `SFX_14` | Victory | [sfx_victory.wav](sfx_victory.wav) | 1.24 | One-shot |
| `SFX_17` | Ice melt | [sfx_ice_melt.wav](sfx_ice_melt.wav) | 0.36 | One-shot |
| `SFX_18` | Ignition | [sfx_ignite.wav](sfx_ignite.wav) | 0.28 | One-shot |
| `SFX_19` | Plant growth | [sfx_growth.wav](sfx_growth.wav) | 0.49 | One-shot |
| `SFX_20` | Earth wall | [sfx_earth_wall.wav](sfx_earth_wall.wav) | 0.37 | One-shot |
| `SFX_21` | Earth hardening | [sfx_earth_harden.wav](sfx_earth_harden.wav) | 0.33 | One-shot |
| `SFX_22` | Earth washout | [sfx_earth_soften.wav](sfx_earth_soften.wav) | 0.39 | One-shot |
| `SFX_23` | Lava cooling | [sfx_lava_cool.wav](sfx_lava_cool.wav) | 0.49 | One-shot |
| `SFX_24` | Falling icicle | [sfx_icicle_drop.wav](sfx_icicle_drop.wav) | 0.24 | One-shot |

### Archived effects

Playtesting led to the permanent retirement of footsteps (C2.2A.1), landing (C2.2A.2), the four casting onsets and sustained casting (C2.2B.1), and the steam loop (C2.2C.1). Movement now makes a sound only on a successful jump. Walking, running, moving in the air and landing are silent. Both brief and held casts are silent. Reactions and puzzle outcomes provide feedback. These eight entries keep their IDs and source WAVs with `retired` status.

| ID | Archived effect | Source file |
| --- | --- | --- |
| `SFX_03` | Footstep | [sfx_footstep.wav](sfx_footstep.wav) |
| `SFX_05` | Landing | [sfx_land.wav](sfx_land.wav) |
| `SFX_06` | Fire casting onset | [sfx_cast_fire.wav](sfx_cast_fire.wav) |
| `SFX_07` | Water casting onset | [sfx_cast_water.wav](sfx_cast_water.wav) |
| `SFX_08` | Earth casting onset | [sfx_cast_earth.wav](sfx_cast_earth.wav) |
| `SFX_09` | Grass casting onset | [sfx_cast_grass.wav](sfx_cast_grass.wav) |
| `SFX_16` | Sustained casting loop | [sfx_cast_sustain.wav](sfx_cast_sustain.wav) |
| `SFX_27` | Sustained steam loop | [sfx_steam_loop.wav](sfx_steam_loop.wav) |

### Integrated game events

| ID | Trigger |
| --- | --- |
| `SFX_01` | One sound per successful Start, Guide, Map, Hint, world or room selection, Back, Close, manual Retry or Replay |
| `SFX_02` | Keyboard, mouse or touch changes the selected element |
| `SFX_04` | A normal jump, permitted vine jump or jump at the top of a steam column actually begins |
| `SFX_12` | The current attempt first enters failure. The respawn wait is silent |
| `SFX_13` | The first collection of the Jungle or Ice treasure in a run |
| `SFX_14` | The final treasure triggers victory. This sound plays on its own and ends naturally on the results screen |

#### Elemental reactions and environmental effects

| ID | Actual trigger | Main rooms |
| --- | --- | --- |
| `SFX_10` | Reusing an earth wall to block wind, stopping an avalanche, a wooden bridge settling, or using Earth to reopen a plugged vent | i03, i14, v03, v09, v06 |
| `SFX_11` | Steam first activates or regenerates after expiry. Extending an active column is silent | Water on ground fire, pools in j04/j08/j10, well in i10, vents in v02/v05/v07/v08 |
| `SFX_17` | A snowdrift, ice gate or icicles finish melting | i01, i05, i06 |
| `SFX_18` | New ground fire, ignited plants, burned brambles, a lit torch, a heated well or a burned rope | j01, j07, i07, i10, v03, v09 and valid free-cast terrain |
| `SFX_19` | New vegetation, a climbable vine or vine bridge appears, or a bridge's span changes visibly | j03, j05, j07, j09, i02, i08, i10, i12 and valid ground in all three worlds |
| `SFX_20` | A new earth wall is placed on valid terrain or Earth first plugs a vent | i03, i14, v06 and valid free-cast terrain |
| `SFX_21` | Fire hardens loose soil or an earth wall into stone | j02, j06, i14 and loose soil or walls in all worlds |
| `SFX_22` | Water washes out loose soil, an earth wall or a vent plug | j02, j06, v06 and earth walls in all worlds |
| `SFX_23` | A lava stepping stone forms, or a new one forms upstream after the old one drifts | v01, v04, v06, v09 |
| `SFX_24` | One cue when the icicle starts falling. If it hits the player about 0.31 s later, play `SFX_12` separately | i06 |

Use one dedicated effect per state change. The general confirmation sound marks a distinct outcome. Burning a rope and the bridge settling are separate events, as are hardening an earth wall and stopping an avalanche. Empty or invalid casts, extensions without a new effect, natural expiry and frame updates are silent.

Movement near, on or between active steam columns is silent, as is resuming after a pause. Play the one-shot only for new steam. [Local listening](../README.md#local-listening)

## 中文

**音效（SFX）**

C1.2 的 P0 V1（14 个）与 Batch 2 V1（10 个）均已由用户试听批准。两批素材均为原创程序合成，未使用第三方录音或现有乐曲采样。C1.3 按交付原字节导入并登记，24 个 WAV 的 SHA-256 均与交付清单吻合。 [生产清单](../audio-manifest.json)

文件均为 48,000 Hz、16 位有符号 PCM、单声道 WAV，总计 908,256 字节。采样扫描未发现满幅削波。文件名遵循小写 `sfx_<事件>.wav` 约定，ID 的编号空缺沿用交付方案。

### 活动音效

| ID | 音效 | 文件 | 时长（秒） | 播放 |
| --- | --- | --- | ---: | --- |
| `SFX_01` | 界面点击 | [sfx_ui_click.wav](sfx_ui_click.wav) | 0.09 | 单发 |
| `SFX_02` | 元素切换 | [sfx_element_select.wav](sfx_element_select.wav) | 0.12 | 单发 |
| `SFX_04` | 跳跃 | [sfx_jump.wav](sfx_jump.wav) | 0.18 | 单发 |
| `SFX_10` | 机关生效 | [sfx_reaction_confirm.wav](sfx_reaction_confirm.wav) | 0.29 | 单发 |
| `SFX_11` | 蒸汽启动 | [sfx_steam_start.wav](sfx_steam_start.wav) | 0.46 | 单发 |
| `SFX_12` | 关卡失败 | [sfx_fail.wav](sfx_fail.wav) | 0.38 | 单发 |
| `SFX_13` | 拾取宝物 | [sfx_treasure.wav](sfx_treasure.wav) | 0.52 | 单发 |
| `SFX_14` | 最终胜利 | [sfx_victory.wav](sfx_victory.wav) | 1.24 | 单发 |
| `SFX_17` | 冰雪融化 | [sfx_ice_melt.wav](sfx_ice_melt.wav) | 0.36 | 单发 |
| `SFX_18` | 火焰点燃 | [sfx_ignite.wav](sfx_ignite.wav) | 0.28 | 单发 |
| `SFX_19` | 草木生长 | [sfx_growth.wav](sfx_growth.wav) | 0.49 | 单发 |
| `SFX_20` | 土墙生成 | [sfx_earth_wall.wav](sfx_earth_wall.wav) | 0.37 | 单发 |
| `SFX_21` | 泥土硬化 | [sfx_earth_harden.wav](sfx_earth_harden.wav) | 0.33 | 单发 |
| `SFX_22` | 松土冲散 | [sfx_earth_soften.wav](sfx_earth_soften.wav) | 0.39 | 单发 |
| `SFX_23` | 岩浆冷却 | [sfx_lava_cool.wav](sfx_lava_cool.wav) | 0.49 | 单发 |
| `SFX_24` | 冰锥脱落 | [sfx_icicle_drop.wav](sfx_icicle_drop.wav) | 0.24 | 单发 |

### 归档音效

用户试玩后决定永久退役脚步声（C2.2A.1）、落地声（C2.2A.2）、四元素起音及持续施法声（C2.2B.1）、蒸汽循环（C2.2C.1）。后续版本仅在实际起跳时播放移动音效，走路、跑步、腾空移动和落地保持静默。施法从短按到持续按住均保持静默，元素音效反馈在实际反应及解谜结果发生时播放。以下八项以 `retired` 状态保留原 ID 和源 WAV。

| ID | 归档音效 | 源文件 |
| --- | --- | --- |
| `SFX_03` | 脚步 | [sfx_footstep.wav](sfx_footstep.wav) |
| `SFX_05` | 落地 | [sfx_land.wav](sfx_land.wav) |
| `SFX_06` | 火元素起音 | [sfx_cast_fire.wav](sfx_cast_fire.wav) |
| `SFX_07` | 水元素起音 | [sfx_cast_water.wav](sfx_cast_water.wav) |
| `SFX_08` | 土元素起音 | [sfx_cast_earth.wav](sfx_cast_earth.wav) |
| `SFX_09` | 草元素起音 | [sfx_cast_grass.wav](sfx_cast_grass.wav) |
| `SFX_16` | 持续施法循环 | [sfx_cast_sustain.wav](sfx_cast_sustain.wav) |
| `SFX_27` | 蒸汽持续循环 | [sfx_steam_loop.wav](sfx_steam_loop.wav) |

### 已接入的游戏事件

| ID | 触发条件 |
| --- | --- |
| `SFX_01` | Start、指南、地图、提示、选择世界或关卡、返回、关闭及手动重试或重玩等成功操作各发声一次。 |
| `SFX_02` | 键盘、鼠标或触屏输入实际切换当前元素时发声。 |
| `SFX_04` | 普通跳跃、允许的藤蔓跳跃和汽流顶端起跳实际执行时发声。 |
| `SFX_12` | 首次进入本次失败状态时发声，重生等待期间静默。 |
| `SFX_13` | 本局首次收集丛林或冰原宝物时发声。 |
| `SFX_14` | 最终宝物触发胜利时单独播放，在结算画面自然结束。 |

#### 元素反应和环境音效

| ID | 实际触发 | 主要关卡 |
| --- | --- | --- |
| `SFX_10` | 沿用现有土墙再次挡风、雪崩被挡停、木桥落稳、用土重新打开已封堵的喷口。 | i03、i14、v03、v09、v06 |
| `SFX_11` | 汽柱首次激活或到期后重新生成。延长现有汽柱时静默。 | 地火遇水、j04／j08／j10 积水、i10 井口、v02／v05／v07／v08 裂缝 |
| `SFX_17` | 雪堆、冰门或冰锥完全融开。 | i01、i05、i06 |
| `SFX_18` | 新地火出现、草木着火、枯藤烧毁、火把点亮、井口加热或绳索烧断。 | j01、j07、i07、i10、v03、v09 及合法自由施法地面 |
| `SFX_19` | 新植被、可攀爬藤蔓或藤桥生成，或藤桥明显改变跨度。 | j03、j05、j07、j09、i02、i08、i10、i12 及三世界合法地面 |
| `SFX_20` | 合法放置新土墙，或首次以土封堵喷口。 | i03、i14、v06 及合法自由施法地面 |
| `SFX_21` | 火将现有松土或土墙硬化成石。 | j02、j06、i14 及各世界的松土和土墙 |
| `SFX_22` | 水冲散松土、土墙或喷口堵料。 | j02、j06、v06 及各世界的土墙 |
| `SFX_23` | 新岩浆踏石生成，或旧石下滑后在上游重新凝出新石。 | v01、v04、v06、v09 |
| `SFX_24` | 冰锥开始下落时播放一次。约 0.31 秒后若命中玩家，另播原失败声 `SFX_12`。 | i06 |

同一个状态变化使用一个专用音效。通用确认音用于独立结果，烧断绳索与木桥实际落稳分别发生，硬化土墙与雪崩被挡停也分别发生。空放、无效施法、未产生新效果的续时、自然到期和逐帧更新保持静默。

已有汽柱附近的移动、搭乘、在多根汽柱间移动以及暂停后恢复均保持静默。蒸汽音效只在新汽柱生成时单发。 [本地试听](../README.md#本地试听)
