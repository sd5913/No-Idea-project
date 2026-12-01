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

本地音频测试构建可在主菜单、丛林、冰雪、火山和转场之间共用一个循环播放实例。打开暂停弹窗、重试或切换静音时保留播放位置。

本地 Chromium 实测原曲回绕成功。双声道播放采样显示曲尾至曲头约 5.39 秒低于 −60 dBFS，整曲循环会有可察觉的停顿。设备试听仍待验收。

文件大小用 `stat` 核对，音频参数来自 `afinfo`。

| 文件大小 | 估算时长 | 格式 | 码率 | 采样率 | 声道数 |
| --- | --- | --- | --- | --- | --- |
| 5,330,880 字节（约 5.08 MiB） | 222.12 秒 | MP3 | 192 kb/s | 48,000 Hz | 2 |

## 制作与来源

原曲为阿桑（A-Sun）演唱的《一直很安静》。以 E8r 钢琴版为素材，通过 AudioWrench 转换为 Chiptune 风格。当前文件用于本地资产准备，原曲改编、钢琴版录音使用及公开分发的授权仍待核实。 [E8r 钢琴版（网易云音乐）](https://music.163.com/song?id=512983678)

## 音效

C1.2 交付的 P0 V1 和 Batch 2 V1 已由用户试听批准。两批共 24 个原创程序合成音效，制作过程未使用第三方录音或现有乐曲采样。C1.3 导入了原始 WAV 并逐个核对 SHA-256 和 PCM 参数。交付规格为 48,000 Hz、16 位有符号 PCM、单声道，共 22 个单发音效和 2 个整段循环音效。 [音效文件及循环边界](sfx/README.md)

根据用户试玩，C2.2A.1 永久退役脚步声 `SFX_03`，C2.2A.2 永久退役落地声 `SFX_05`，C2.2B.1 永久退役四元素施法起音 `SFX_06`–`SFX_09` 和持续施法声 `SFX_16`，C2.2C.1 永久退役蒸汽循环 `SFX_27`。八项均保留原 ID 和源 WAV。16 项活动音效均为已接入的单发音效。施法过程保持静默，实际反应、机关状态改变及新汽柱生成时可听到相应反馈。 [音效触发条件](sfx/README.md#已接入的游戏事件)

SFX 的 `integrationStatus` 值为 `integrated`（已接入）、`not-integrated`（待接入）或 `retired`（永久归档）。前两种状态的素材可注册并打包。归档条目保留在源清单中，运行时注册、预加载及两种构建均跳过该条目。

## 命名

文件名使用小写英文和下划线。BGM 使用 `bgm_<主题或场景>.<扩展名>`，沿用 `bgm_shared_theme.mp3` 的写法。SFX 使用 `sfx_<事件>.<扩展名>`。为每个素材分配唯一 ID，例如 `BGM_01` 或 `SFX_01`。

清单使用正斜杠书写包内相对路径，保留文件名大小写。校验器支持 `.mp3`、`.ogg` 和 `.wav`。

## 构建

| 命令（仓库根目录） | 生成目录 | 音频 |
| --- | --- | --- |
| `node scripts/build-pages.mjs` | `_site/` | 16 个单发 SFX，生成清单中的 `bgm` 为空 |
| `node scripts/build-pages.mjs --local-audio` | `_site-audio/` | 16 个单发 SFX 和原循环 `BGM_01`，仅供本地试听 |

构建器按清单复制音频到对应输出的 `assets/audio/`。`_site-audio/` 由 Git 忽略，Pages 发布使用 `_site/`。分开生成输出目录也保留了此前的本地试听版本。Pages 的打包规则仅适用于发布产物，GitHub 仓库历史中的 MP3 访问仍需单独核查授权。

## 本地试听

运行本地音频构建命令后，打开 `_site-audio/index.html`。也可在仓库根目录运行 `python3 -m http.server 8000 --bind 127.0.0.1 --directory _site-audio`，在浏览器访问 `http://127.0.0.1:8000/`。点击 **Start**、**Game Guide** 或 **Audio Settings** 解锁播放。浏览器拒播或素材加载失败时，游戏照常运行。

主菜单的 **Audio Settings** 和游戏内的扬声器按钮打开同一个面板。背景音乐和音效各有一个即时生效的 0–100% 滑杆。**Mute All** 静音两路并记住所选音量，音乐继续计时。**Reset** 恢复暂定默认值 BGM 60%、SFX 65% 和关闭静音。已有的有效偏好继续生效，包括原先保存的 35% 音乐音量。偏好沿用 `elemental-journey.audio.v1` 保存。公开构建会提示音乐不可用，玩家仍可设置音乐偏好并调节音效。在游戏内打开面板会暂停玩法，用 **Done** 或 Escape 关闭后继续。

点击后，可在浏览器开发者工具的控制台用同一个管理器试听蒸汽生成音。

```js
const audio = ElementalJourneyWeb.audio;
await audio.playSfx('SFX_11');
```

`startBgm()` 和 `stopBgm()` 启停同一个 BGM 实例，继续播放时保留进度。管理器的通用循环接口仍支持淡入淡出和异步取消。`startLoop(id, identity, volume)` 的第三个参数是单个循环的相对增益，接受 0–1，默认为 1。`stopAllLoops()` 清理循环声。`setBgmVolume()`、`setSfxVolume()` 接受 0–1，`setMuted()` 接受布尔值，`resetPreferences()` 恢复默认值。

HTTP 和 HTTPS 优先使用 Web Audio 分组增益。直接打开文件时使用媒体元素。媒体元素音量由设备控制时，设置面板会提示使用设备音量，游戏内静音和 0% 仍可用。浏览器限制存储时，偏好在当前页面内生效。进入游戏后，用 `1`–`4` 或触按元素按钮实际切换元素时会播放选择音。按住 `E`、鼠标或触屏施法时保持静默，可在融冰、烧藤或凝石完成时试听反馈。i10 或 v02 的新汽柱生成时会播放一声蒸汽音，靠近、搭乘及给有效汽柱续时均保持静默。 [SFX 文件与触发条件](sfx/README.md)
