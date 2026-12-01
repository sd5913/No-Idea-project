# Elemental Journey 音频资产

本包管理《元素旅途》的背景音乐（BGM）和音效（SFX）。

## 目录

- `bgm/` 存放背景音乐。
- `sfx/` 存放现用音效和永久归档的源 WAV。 [音效清单与播放要求](sfx/README.md)
- `audio-manifest.json` 按 `bgm` 和 `sfx` 记录素材，文件路径相对本目录。 [音频清单](audio-manifest.json)
- `README.md` 记录当前素材、制作来源和接入建议。

## 背景音乐

| 资产 ID | 名称 | 文件 | 风格 |
| --- | --- | --- | --- |
| `BGM_01` | Shared Theme | [bgm/bgm_shared_theme.mp3](bgm/bgm_shared_theme.mp3) | Modern Chiptune / Pixel Game |

标准构建和本地音频构建在主菜单、丛林、冰雪、火山和转场之间共用一个循环声源。打开暂停弹窗、重试或切换静音时保留播放位置。

### 循环边界

Chromium 以 48,000 Hz 将原 MP3 解码为双声道浮点 PCM，共 10,661,760 帧，时长 222.120 秒。以 5 ms 窗测两个声道的绝对峰值，曲首 1.580 秒和曲尾 3.795 秒低于 −60 dBFS，合计 5.375 秒，与此前约 5.39 秒的估计吻合。同一门限按双声道 RMS 计为 6.230 秒。

约 1.58 秒出现首音，终止段约 215.2 秒还有一次明显起音，随后衰减。`loopRegion.startSeconds` 和 `loopRegion.endSeconds` 分别设为 1.54 秒和 218.36 秒，保留首音前约 40 ms 和尾音衰减。原整曲接缝的两个端点采样均为零，新接缝最大样本跳变为 −75.95 dBFS，低于 −60 dBFS 的峰值窗合计约 75 ms。自然收尾和新段起音仍保留，听感有待设备试听。

HTTP 和 HTTPS 通过现有 AudioContext 解码原曲，由一个循环声源执行清单中的采样边界。低电平接缝采用直接回绕，音频文件保持原样。48 kHz 解码约占 81 MiB PCM 内存，首次启动需等待下载和解码。直接打开 `file://` 或 Web Audio 无法播放该缓冲区时，媒体元素沿用 0 至 222.12 秒的原生整曲循环，保留原曲首尾的静音段。

文件大小用 `stat` 核对，音频参数来自 `afinfo`。

| 文件大小 | 估算时长 | 格式 | 码率 | 采样率 | 声道数 |
| --- | --- | --- | --- | --- | --- |
| 5,330,880 字节（约 5.08 MiB） | 222.12 秒 | MP3 | 192 kb/s | 48,000 Hz | 2 |

## 制作与来源

原曲为阿桑（A-Sun）演唱的《一直很安静》。以 E8r 钢琴版为素材，通过 AudioWrench 转换为 Chiptune 风格。项目所有者在 C3.3 确认现有 `BGM_01` 已获版权批准，并授权随《元素旅途》正式版公开发布。清单的 `publicRelease` 字段记录这项确认。 [E8r 钢琴版（网易云音乐）](https://music.163.com/song?id=512983678)

## 音效

C1.2 交付的 P0 V1 和 Batch 2 V1 已由用户试听批准。两批共 24 个原创程序合成音效，制作过程未使用第三方录音或现有乐曲采样。C1.3 导入了原始 WAV 并逐个核对 SHA-256 和 PCM 参数。交付规格为 48,000 Hz、16 位有符号 PCM、单声道，共 22 个单发音效和 2 个整段循环音效。 [音效文件及循环边界](sfx/README.md)

根据用户试玩，C2.2A.1 永久退役脚步声 `SFX_03`，C2.2A.2 永久退役落地声 `SFX_05`，C2.2B.1 永久退役四元素施法起音 `SFX_06`–`SFX_09` 和持续施法声 `SFX_16`，C2.2C.1 永久退役蒸汽循环 `SFX_27`。八项均保留原 ID 和源 WAV。16 项活动音效均为已接入的单发音效。施法过程保持静默，实际反应、机关状态改变及新汽柱生成时可听到相应反馈。 [音效触发条件](sfx/README.md#已接入的游戏事件)

SFX 的 `integrationStatus` 值为 `integrated`（已接入）、`not-integrated`（待接入）或 `retired`（永久归档）。前两种状态的素材可注册并打包。归档条目保留在源清单中，运行时注册、预加载及两种构建均跳过该条目。

## 混音检查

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

## 命名

文件名使用小写英文和下划线。BGM 使用 `bgm_<主题或场景>.<扩展名>`，沿用 `bgm_shared_theme.mp3` 的写法。SFX 使用 `sfx_<事件>.<扩展名>`。为每个素材分配唯一 ID，例如 `BGM_01` 或 `SFX_01`。

清单使用正斜杠书写包内相对路径，保留文件名大小写。校验器支持 `.mp3`、`.ogg` 和 `.wav`。

## 构建

| 命令（仓库根目录） | 生成目录 | 音频 |
| --- | --- | --- |
| `node scripts/build-pages.mjs` | `_site/` | 16 个单发 SFX 和原循环 `BGM_01`，用于 Pages 发布 |
| `node scripts/build-pages.mjs --local-audio` | `_site-audio/` | 相同的 16 个单发 SFX 和原循环 `BGM_01` |

构建器按清单复制原始音频到各自输出的 `assets/audio/`，两种构建均排除 8 个退役音效。`--local-audio` 保留独立的本地输出目录。Pages 工作流执行标准构建并上传 `_site/`。

## 本地试听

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
