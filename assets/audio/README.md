# Elemental Journey Audio Assets

[English](#english) · [中文](#中文)

## English

This pack manages the game's background music (BGM) and sound effects (SFX).

### Directory layout

- `bgm/` holds background music.
- `sfx/` holds active effects and permanently archived source WAVs. [Effect inventory and playback](sfx/README.md)
- `audio-manifest.json` lists BGM and SFX. File paths are relative to this directory. [Audio manifest](audio-manifest.json)
- `README.md` records the assets, production sources and integration guidance.

### Background music

| Asset ID | Name | File | Style |
| --- | --- | --- | --- |
| `BGM_01` | Shared Theme | [bgm/bgm_shared_theme.mp3](bgm/bgm_shared_theme.mp3) | Modern Chiptune / Pixel Game |

Both builds use one looping source across the main menu, Jungle, Ice, Volcano and transitions. Pausing in a dialog, retrying and toggling mute preserve playback position.

#### Loop boundaries

Chromium decodes the source MP3 at 48,000 Hz into stereo floating-point PCM with 10,661,760 frames, or 222.120 seconds. Using 5 ms windows and the absolute peak across both channels, 1.580 seconds at the start and 3.795 seconds at the end fall below −60 dBFS. The combined 5.375 seconds agrees with the earlier estimate of 5.39 seconds. Using stereo RMS at the same threshold gives 6.230 seconds.

The first note starts around 1.58 seconds. Another clear onset at about 215.2 seconds decays into the ending. `loopRegion.startSeconds` and `loopRegion.endSeconds` are 1.54 and 218.36. This keeps about 40 ms before the first note and preserves the ending's decay. Both samples at the original full-track seam are zero. The new seam's largest sample jump is −75.95 dBFS, and the combined peak windows below −60 dBFS span about 75 ms. The natural ending and the new onset remain audible. Listening on physical devices is pending.

Over HTTP and HTTPS, the existing AudioContext decodes the original track. One source loops at the manifest boundaries. The low-level seam wraps directly, using the original file. Decoding at 48 kHz takes about 81 MiB of PCM memory. On first use, the game waits for download and decoding. With `file://`, or when Web Audio cannot play the buffer, the media element loops the entire 0 to 222.12 seconds, including the original quiet sections.

File size was checked with `stat`. The audio parameters came from `afinfo`.

| File size | Estimated duration | Format | Bit rate | Sample rate | Channels |
| --- | --- | --- | --- | --- | --- |
| 5,330,880 bytes (about 5.08 MiB) | 222.12 seconds | MP3 | 192 kb/s | 48,000 Hz | 2 |

### Production and sources

A-Sun performed the original song *一直很安静*. AudioWrench converted E8r's piano arrangement to chiptune style. The manifest's `publicRelease` field records the project owner's C3.3 confirmation to include `BGM_01` in the public game. Independently verifiable permission from the relevant rights holders for the adaptation and public distribution remains pending. [E8r piano arrangement on NetEase Cloud Music](https://music.163.com/song?id=512983678) · [Audio manifest](audio-manifest.json)

### Sound effects

The user listened to and approved P0 V1 and Batch 2 V1 from C1.2. The two batches contain 24 original procedurally synthesised effects, created without third-party recordings or samples from existing music. C1.3 imported the original WAVs and checked each SHA-256 and PCM format. The delivery uses 48,000 Hz, signed 16-bit mono PCM, with 22 one-shots and two full-length loops. [Effect files and loop details](sfx/README.md)

Following playtesting, C2.2A.1 retired footsteps `SFX_03`, C2.2A.2 retired landings `SFX_05`, C2.2B.1 retired the four casting onsets `SFX_06`–`SFX_09` and sustained casting `SFX_16`, and C2.2C.1 retired steam loop `SFX_27`. All eight retain their original IDs and WAVs. The 16 active effects are integrated one-shots. Casting itself is silent. Actual reactions, mechanism changes and new steam columns have audible feedback. [Sound triggers](sfx/README.md#integrated-game-events)

SFX `integrationStatus` values are `integrated`, `not-integrated` and `retired`. The first two can be registered and packaged. Retired entries stay in the source manifest and are skipped by runtime registration, preloading and both builds.

### Mix checks

The original track peaks at −14.25 dBFS and has a full-track RMS of −30.97 dBFS. Source peaks for the 16 active effects range from −14.00 to −8.00 dBFS. Offline mixing overlaid each effect at 250 ms intervals within the selected loop and measured each channel's sample peaks separately. The failure sound followed the falling icicle by the actual 0.31 s game delay. Earth washout and lava cooling started together for the stress check.

| Event layered over BGM | Default 60% / 65% | Both at 100% |
| --- | --- | --- |
| UI click | −14.04 dBFS | −10.05 dBFS |
| Jump | −11.35 dBFS | −7.31 dBFS |
| Highest single elemental reaction | −10.72 dBFS | −6.71 dBFS |
| Failure after falling ice | −10.73 dBFS | −6.76 dBFS |
| Treasure pickup | −9.31 dBFS | −5.39 dBFS |
| Victory | −9.90 dBFS | −5.99 dBFS |
| Simultaneous earth washout and lava cooling | −8.84 dBFS | −4.95 dBFS |

All tested combinations had peak headroom. Keep the approved group defaults and per-effect gains. Evaluate the final balance of tone and loudness by listening.

### Naming

Use lowercase English and underscores. Name music `bgm_<theme-or-scene>.<extension>`, following `bgm_shared_theme.mp3`. Name effects `sfx_<event>.<extension>`. Give each asset a unique ID such as `BGM_01` or `SFX_01`.

Use forward slashes in paths relative to the pack and match filename case. The validator supports `.mp3`, `.ogg` and `.wav`.

### Build

| Command from the repository root | Output | Audio |
| --- | --- | --- |
| `node scripts/build-pages.mjs` | `_site/` | 16 one-shots and the original looping `BGM_01` for Pages |
| `node scripts/build-pages.mjs --local-audio` | `_site-audio/` | The same 16 one-shots and original looping `BGM_01` |

The builder copies the source files listed in the manifest to `assets/audio/` in each output. Both builds skip the eight retired effects. `--local-audio` keeps a separate local output. Pages runs the standard build and uploads `_site/`.

### Local listening

Run `node scripts/build-pages.mjs` and open `_site/index.html`. For HTTP, run `python3 -m http.server 8000 --bind 127.0.0.1 --directory _site` at the repository root and visit `http://127.0.0.1:8000/`. Click **Start**, **Game Guide** or **Audio Settings** to unlock sound. The game remains playable when playback is blocked or a file fails to load.

**Audio Settings** in the main menu and the speaker button in the HUD share a panel. Music and effects have live 0–100% sliders. **Mute All** silences both and keeps the selected values while music continues to advance. **Reset** restores 60% music, 65% effects and unmutes audio. Existing valid preferences still apply, including previously saved 35% music volume. Preferences use `elemental-journey.audio.v1`. If the BGM is missing from the manifest, the panel shows that music is unavailable. Players can still save music preferences and adjust effects. Opening the panel in a room pauses play. **Done** or Escape resumes it.

To listen at the seam, serve either build on localhost, click **Start**, turn off **Mute All**, then run these lines in the developer console. Starting at 218.06 seconds lets you hear the end and first note in quick succession.

```js
const audio = ElementalJourneyWeb.audio;
audio.stopBgm();
await audio.startBgm(218.06);
```

To compare the original loop, open the same build with `file://` and repeat the commands after a trusted click.

You can preview the steam-start effect through the manager during play.

```js
const audio = ElementalJourneyWeb.audio;
await audio.playSfx('SFX_11');
```

`stopBgm()` saves the position and `startBgm()` resumes it. After stopping, use `startBgm(offsetSeconds)` to choose a listening point. The general loop interface supports fades and asynchronous cancellation. The third argument of `startLoop(id, identity, volume)` is a per-loop gain from 0 to 1 and defaults to 1. `stopAllLoops()` clears loop sounds. `setBgmVolume()` and `setSfxVolume()` take 0 to 1, `setMuted()` takes a Boolean, and `resetPreferences()` restores defaults.

HTTP and HTTPS prefer Web Audio group gains. Local files use media elements. On devices that control media element volume directly, the panel prompts players to use device volume. In-game mute and 0% still work. If storage is restricted, preferences apply to the current page. During play, the selection sound plays when `1`–`4` or an element button changes the selected element. Holding `E`, the mouse or touch is silent during casting. Listen for the result when ice melts, vines burn or lava cools. A new steam column in i10 or v02 plays one cue. Moving near it, riding it or extending an active column is silent. [SFX files and triggers](sfx/README.md)

## 中文

**Elemental Journey 音频资产**

本包管理《元素旅途》的背景音乐（BGM）和音效（SFX）。

### 目录

- `bgm/` 存放背景音乐。
- `sfx/` 存放现用音效和永久归档的源 WAV。 [音效清单与播放要求](sfx/README.md)
- `audio-manifest.json` 按 `bgm` 和 `sfx` 记录素材，文件路径相对本目录。 [音频清单](audio-manifest.json)
- `README.md` 记录当前素材、制作来源和接入建议。

### 背景音乐

| 资产 ID | 名称 | 文件 | 风格 |
| --- | --- | --- | --- |
| `BGM_01` | Shared Theme | [bgm/bgm_shared_theme.mp3](bgm/bgm_shared_theme.mp3) | Modern Chiptune / Pixel Game |

标准构建和本地音频构建在主菜单、丛林、冰雪、火山和转场之间共用一个循环声源。打开暂停弹窗、重试或切换静音时保留播放位置。

#### 循环边界

Chromium 以 48,000 Hz 将原 MP3 解码为双声道浮点 PCM，共 10,661,760 帧，时长 222.120 秒。以 5 ms 窗测两个声道的绝对峰值，曲首 1.580 秒和曲尾 3.795 秒低于 −60 dBFS，合计 5.375 秒，与此前约 5.39 秒的估计吻合。同一门限按双声道 RMS 计为 6.230 秒。

约 1.58 秒出现首音，终止段约 215.2 秒还有一次明显起音，随后衰减。`loopRegion.startSeconds` 和 `loopRegion.endSeconds` 分别设为 1.54 秒和 218.36 秒，保留首音前约 40 ms 和尾音衰减。原整曲接缝的两个端点采样均为零，新接缝最大样本跳变为 −75.95 dBFS，低于 −60 dBFS 的峰值窗合计约 75 ms。自然收尾和新段起音仍保留，听感有待设备试听。

HTTP 和 HTTPS 通过现有 AudioContext 解码原曲，由一个循环声源执行清单中的采样边界。低电平接缝采用直接回绕，音频文件保持原样。48 kHz 解码约占 81 MiB PCM 内存，首次启动需等待下载和解码。直接打开 `file://` 或 Web Audio 无法播放该缓冲区时，媒体元素沿用 0 至 222.12 秒的原生整曲循环，保留原曲首尾的静音段。

文件大小用 `stat` 核对，音频参数来自 `afinfo`。

| 文件大小 | 估算时长 | 格式 | 码率 | 采样率 | 声道数 |
| --- | --- | --- | --- | --- | --- |
| 5,330,880 字节（约 5.08 MiB） | 222.12 秒 | MP3 | 192 kb/s | 48,000 Hz | 2 |

### 制作与来源

原曲为阿桑（A-Sun）演唱的《一直很安静》。以 E8r 钢琴版为素材，通过 AudioWrench 转换为 Chiptune 风格。清单的 `publicRelease` 字段记录了项目所有者在 C3.3 确认将 `BGM_01` 纳入公开构建的决定。改编及公开分发所涉及的权利人授权依据仍待独立核实。 [E8r 钢琴版（网易云音乐）](https://music.163.com/song?id=512983678) · [音频清单](audio-manifest.json)

### 音效

C1.2 交付的 P0 V1 和 Batch 2 V1 已由用户试听批准。两批共 24 个原创程序合成音效，制作过程未使用第三方录音或现有乐曲采样。C1.3 导入了原始 WAV 并逐个核对 SHA-256 和 PCM 参数。交付规格为 48,000 Hz、16 位有符号 PCM、单声道，共 22 个单发音效和 2 个整段循环音效。 [音效文件及循环边界](sfx/README.md)

根据用户试玩，C2.2A.1 永久退役脚步声 `SFX_03`，C2.2A.2 永久退役落地声 `SFX_05`，C2.2B.1 永久退役四元素施法起音 `SFX_06`–`SFX_09` 和持续施法声 `SFX_16`，C2.2C.1 永久退役蒸汽循环 `SFX_27`。八项均保留原 ID 和源 WAV。16 项活动音效均为已接入的单发音效。施法过程保持静默，实际反应、机关状态改变及新汽柱生成时可听到相应反馈。 [音效触发条件](sfx/README.md#已接入的游戏事件)

SFX 的 `integrationStatus` 值为 `integrated`（已接入）、`not-integrated`（待接入）或 `retired`（永久归档）。前两种状态的素材可注册并打包。归档条目保留在源清单中，运行时注册、预加载及两种构建均跳过该条目。

### 混音检查

原曲采样峰值为 −14.25 dBFS，整曲 RMS 为 −30.97 dBFS。16 个活动 SFX 的源峰值介于 −14.00 与 −8.00 dBFS。离线以每 250 ms 一个起点在选定循环内叠加各音效，两个声道分别测采样峰值。落冰后按实际机关延迟 0.31 秒播放失败音，冲散与凝石同时开始用于压力检查。

| 与 BGM 叠加的事件 | 默认 60%／65% | 两路 100% |
| --- | --- | --- |
| 界面点击 | −14.04 dBFS | −10.05 dBFS |
| 起跳 | −11.35 dBFS | −7.31 dBFS |
| 单次元素反应最高值 | −10.72 dBFS | −6.71 dBFS |
| 落冰后失败 | −10.73 dBFS | −6.76 dBFS |
| 宝物拾取 | −9.31 dBFS | −5.39 dBFS |
| 胜利 | −9.90 dBFS | −5.99 dBFS |
| 冲散与凝石同起压力检查 | −8.84 dBFS | −4.95 dBFS |

这些组合均有采样峰值余量。维持已批准的分组默认值和各音效增益。最终音色与响度的主观平衡以人工试听为准。

### 命名

文件名使用小写英文和下划线。BGM 使用 `bgm_<主题或场景>.<扩展名>`，沿用 `bgm_shared_theme.mp3` 的写法。SFX 使用 `sfx_<事件>.<扩展名>`。为每个素材分配唯一 ID，例如 `BGM_01` 或 `SFX_01`。

清单使用正斜杠书写包内相对路径，保留文件名大小写。校验器支持 `.mp3`、`.ogg` 和 `.wav`。

### 构建

| 命令（仓库根目录） | 生成目录 | 音频 |
| --- | --- | --- |
| `node scripts/build-pages.mjs` | `_site/` | 16 个单发 SFX 和原循环 `BGM_01`，用于 Pages 发布 |
| `node scripts/build-pages.mjs --local-audio` | `_site-audio/` | 相同的 16 个单发 SFX 和原循环 `BGM_01` |

构建器按清单复制原始音频到各自输出的 `assets/audio/`，两种构建均排除 8 个退役音效。`--local-audio` 保留独立的本地输出目录。Pages 工作流执行标准构建并上传 `_site/`。

### 本地试听

运行 `node scripts/build-pages.mjs` 后，打开 `_site/index.html`。也可在仓库根目录运行 `python3 -m http.server 8000 --bind 127.0.0.1 --directory _site`，在浏览器访问 `http://127.0.0.1:8000/`。点击 **Start**、**Game Guide** 或 **Audio Settings** 解锁播放。浏览器拒播或素材加载失败时，游戏照常运行。

主菜单的 **Audio Settings** 和游戏内的扬声器按钮打开同一个面板。背景音乐和音效各有一个即时生效的 0–100% 滑杆。**Mute All** 静音两路并记住所选音量，音乐继续计时。**Reset** 恢复默认值 BGM 60%、SFX 65% 和关闭静音。已有的有效偏好继续生效，包括原先保存的 35% 音乐音量。偏好沿用 `elemental-journey.audio.v1` 保存。清单缺少 BGM 时，面板会提示音乐不可用，玩家仍可保存音乐偏好并调节音效。在游戏内打开面板会暂停玩法，用 **Done** 或 Escape 关闭后继续。

试听循环接缝时，使用 localhost 访问任一构建，点击 **Start** 解锁，确认 **Mute All** 已关闭，然后在开发者工具的控制台执行以下三行。从第 218.06 秒开始，可很快听到曲尾和首音。

```js
const audio = ElementalJourneyWeb.audio;
audio.stopBgm();
await audio.startBgm(218.06);
```

如需对比原始循环，用 `file://` 打开同一构建，在可信点击后执行同样的命令。

在游戏中也可用管理器试听蒸汽生成音。

```js
const audio = ElementalJourneyWeb.audio;
await audio.playSfx('SFX_11');
```

`stopBgm()` 保存当前进度，`startBgm()` 从该进度恢复。停止后可用 `startBgm(offsetSeconds)` 显式指定试听起点。管理器的通用循环接口仍支持淡入淡出和异步取消。`startLoop(id, identity, volume)` 的第三个参数是单个循环的相对增益，接受 0–1，默认为 1。`stopAllLoops()` 清理循环声。`setBgmVolume()`、`setSfxVolume()` 接受 0–1，`setMuted()` 接受布尔值，`resetPreferences()` 恢复默认值。

HTTP 和 HTTPS 优先使用 Web Audio 分组增益。直接打开文件时使用媒体元素。媒体元素音量由设备控制时，设置面板会提示使用设备音量，游戏内静音和 0% 仍可用。浏览器限制存储时，偏好在当前页面内生效。进入游戏后，用 `1`–`4` 或触按元素按钮实际切换元素时会播放选择音。按住 `E`、鼠标或触屏施法时保持静默，可在融冰、烧藤或凝石完成时试听反馈。i10 或 v02 的新汽柱生成时会播放一声蒸汽音，靠近、搭乘及给有效汽柱续时均保持静默。 [SFX 文件与触发条件](sfx/README.md)
