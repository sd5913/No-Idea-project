# Elemental Journey Audio Development and Final Verification

[English](#english) · [中文](#中文)

## English

On 1 December 2026, local C3.2 verification ran on `feature/audio-integration` at `7f9a7a8`. The user manually approved audio settings, the final sound cues and the optimised BGM loop. This document records the C3.2 tests and performance and the C3.3 public release decision.

### Final audio design

C1 imported 24 original synthesised SFX. After playtesting, C2 retired footsteps, landings, the four casting onsets, sustained casting and the steam loop. New steam retains a one-shot cue. The jump sound plays only on a successful jump. C2.3 added shared Audio Settings to the main menu and HUD with live independent volume, mute and saved preferences. Reset restores 60% BGM, 65% SFX and unmutes audio. Valid older preferences carry over. Opening settings during gameplay blocks game input. Closing it restores focus to the canvas.

One Audio Manager unlocks after a trusted interaction. HTTP and HTTPS use one AudioContext, separate BGM and SFX gains and a shared per-file decode cache. Web Audio uses one music source for the C3.1 **1.540–218.360 s** loop. With `file://` or a decoding error, the native media element loops the full track. Volume changes, mute, menus, dialogs, retries and room changes preserve the music position. [Audio architecture, loop and listening steps](../../assets/audio/README.md)

C3.1 decoded the track at 222.120 seconds. Using 5 ms stereo peak windows at −60 dBFS, the original seam had 5.375 seconds of near silence. The selected loop has about 75 ms, and the largest sample jump is −75.95 dBFS. The largest sample peaks in representative overlaps were −8.84 dBFS at defaults and −4.95 dBFS with both groups at 100%. All tested samples had clipping headroom. The approved defaults and effect gains were retained. [Full peak measurements](../../assets/audio/README.md#mix-checks)

### Active and retired effects

| Group | Verified one-shots | Trigger |
| --- | --- | --- |
| Actions | `SFX_01` UI Click, `SFX_02` Element Select, `SFX_04` Jump | Once per successful interface action, actual element change or successful jump. Sliders are silent |
| Mechanisms and steam | `SFX_10` Reaction Confirmation, `SFX_11` Steam Start | One cue for each distinct mechanism result or new steam column |
| Progress | `SFX_12` Failure, `SFX_13` Treasure Pickup, `SFX_14` Victory | The first failure in an attempt, the Jungle or Ice treasure and final victory have their own cues. The final Volcano treasure plays only Victory |
| Elemental changes | `SFX_17` Ice Melt, `SFX_18` Ignite, `SFX_19` Growth | Full melt, new ignition or new growth |
| Earth changes | `SFX_20` Earth Wall, `SFX_21` Earth Harden, `SFX_22` Earth Soften | New wall or plug, actual hardening or washout by Water |
| Terrain and hazards | `SFX_23` Lava Cool, `SFX_24` Icicle Drop | Formation of a new lava stepping stone or the start of an icicle fall |

There are 16 active effects, zero awaiting integration and zero active SFX loops. The permanent archive contains `SFX_03` Footstep, `SFX_05` Landing, `SFX_06` Fire Casting, `SFX_07` Water Casting, `SFX_08` Earth Casting, `SFX_09` Grass Casting, `SFX_16` Sustained Casting and `SFX_27` Steam Loop. All eight keep their IDs, `retired` status and source WAVs. The production manager's preload, one-shot and loop entry points rejected retired effects in testing. Both builds exclude them. Standing, walking, running, landing, casting and riding steam are silent. [Events, rooms and source files](../../assets/audio/sfx/README.md#integrated-game-events)

| World | Representative regression checks |
| --- | --- |
| Jungle | Element changes and actual jumps, brambles and thorn failure in `j01`, earth hardening and washout in `j02`, growth and vine bridges in `j05`, steam from Water and ground fire in `j03`, and a single treasure cue in `j10` |
| Ice | Snowdrift in `i01`, full gate melt in `i05`, failure cue only after an icicle hit in `i06`, torch in `i07`, earth wall and wind in `i03`, hardening and avalanche stop in `i14`, steam lift in `i10` and treasure in `i15` |
| Volcano | Cooling and falling failure in `v01`, steam creation and extension in `v02`, rope ignition and bridge settling in `v03`, plugging and reopening with Earth or Water in `v06`, and victory in `v09` |

Fixed-step tests assert event IDs, counts and state. Invalid casts, extensions without a new effect, expiry and automatic respawn are silent. Chromium played all 16 active WAVs and verified cues through element changes, jumping, snow melting, new steam and victory. Follow-up checks captured `SFX_18` followed by `SFX_11` in `j03`, one `SFX_18` when lighting the torch in `i07`, and confirmed the voices played to completion. [Event and collision tests](../../testfolder/game.test.cjs) · [Browser audio tests](../../testfolder/audio.browser.spec.cjs)

### C3.2 verification

| Check | Result |
| --- | --- |
| `node assets/tools/validate.mjs` | Passed with 8 asset packs, 320 PNGs, 30 rooms and 25 source audio files |
| `npm --prefix testfolder run test:logic` | 65 passed, 0 failed, 0 skipped |
| `npm --prefix testfolder run test:browser` | 34 passed, 0 failed, 0 skipped. Chromium covered audio, settings, touch, gameplay and collision |
| `node scripts/build-pages.mjs` | `_site/` contained 137 runtime textures, 16 one-shot SFX and 0 BGM. The embedded manifest matched the files |
| `node scripts/build-pages.mjs --local-audio` | `_site-audio/` contained the same textures and effects plus one original MP3 |
| `git diff --check HEAD` | Passed |

After rebuilding local audio and then the public output, the team checked filenames, embedded manifests and SHA-256 hashes. All 159 public files matched a clean build byte for byte. The output included the runtime and excluded debug probes, private screenshots and test output. The public game ran under a local HTTP project subpath and made zero MP3 requests. All 25 source audio hashes matched the manifest and original commits, `fb09d93` for WAVs and `1e1f915` for the MP3.

Browser regressions observed the seam wrapping to the opening section and verified native full-track playback for `file://` and decoding errors. Tests injected blocked playback, missing files and restricted storage. Keyboard and touch covered both settings entry points, shared state, 0% and 100% on both sliders, live changes, mute and restore, Reset, persistence after refresh, pause and restored focus.

### C3.2 performance and compatibility

Measurements used Node.js 22.23.3, macOS arm64 and headless Chromium 159.0.8154.6. Each configuration used three fresh browser contexts. HTTP used localhost and `no-store`. All emulations ran on the same Mac CPU. Values are medians and ranges in milliseconds. HTTP BGM starts at trusted Start and ends when output first exceeds `|sample| > 0.002`. SFX timing uses node start or the media `playing` event. File-mode BGM uses `playing`. The actual first note begins around 1.58 seconds into the file.

| Configuration | MP3 read | Decode | First UI sound | First BGM signal or `playing` |
| --- | ---: | ---: | ---: | ---: |
| Desktop HTTP 1280×800 | 69 (68–74) | 251 (250–251) | 62 (62–190) | 381 (363–495) |
| Chromium Pixel 7 emulation 412×839 | 43 (42–44) | 253 (251–254) | 44 (43–45) | 349 (346–349) |
| Chromium iPhone 13 size and touch emulation 390×664 | 44 (43–45) | 252 (252–253) | 45 (44–46) | 349 (349–349) |
| Desktop `file://` | — | — | 60 (59–60) | 61 (60–62) |

The AudioBuffer reported 48 kHz stereo with 10,661,760 frames, or 85,294,080 bytes (81.34 MiB) of 32-bit PCM samples. After 12 desktop HTTP room selections and retries and 24 settings toggles there was one MP3 download, one decode, one music source and one AudioContext. The UI sound decoded once. File mode kept one native music instance across three selections and retries and six settings round trips. In each mode, a batch of 12 simultaneous one-shot requests accepted eight, released them all and played again afterwards. Touch emulation passed panel sizing, slider and resume checks. Low-memory startup time, peak memory and listening quality still need physical-device checks.

### C3.2 integration and distribution decision at the time

At that stage local and GitHub `main` pointed to `1e1f915`, the branch base. The audio branch was eight commits ahead, with 40 changed tracked paths covering audio assets, build, settings, event integration, tests and documentation. Branch review and collision regression covered triggers and pausing. Map geometry, art, animation, analytics and deployment workflow had no changes in that diff. The C3.2 workspace delivery added this record and the process index. [Branch base](https://github.com/sd5913/No-Idea-project/commit/1e1f915a10f1f8ebc26e2487f854bb80b339316b)

C3.2 technical QA passed. While approval was pending, the public build shipped SFX and the explicit local audio build also included BGM. The original MP3 was already in the source repository and Git history at that point.

### C3.3 public build

The project owner confirmed copyright approval and permission to distribute `BGM_01` with the public game. The manifest records `publicRelease.status = approved` and `confirmedBy = project-owner`. The default command generates `_site/` with BGM, and `--local-audio` keeps `_site-audio/` separate. The existing Pages workflow runs the default command and uploads `_site/`. [Audio source and build](../../assets/audio/README.md) · [Pages workflow](../../.github/workflows/game.yml)

- Both builds contain 16 one-shot SFX and the original MP3. Filenames, embedded manifests and all 17 SHA-256 hashes matched source assets. Eight retired effects remained excluded. All 25 source audio files matched `6258193` byte for byte. All 160 public files matched a clean build, with private screenshots, test output and debug probes excluded.
- Chromium played the standard build under the simulated Pages path `/No-Idea-project/`. The first trusted interaction requested `/No-Idea-project/assets/audio/bgm/bgm_shared_theme.mp3`. World changes, retry and settings used the same source. Playback crossed 218.360 s and returned to the opening section after 1.540 s. Music and effects had independent controls. Mute retained position and Reset restored 60% / 65% and unmuted. The unavailable message was hidden when BGM played. Missing manifest, 404, blocked playback and decode failure tests passed.
- Asset validation passed for 8 packs, 320 PNGs, 30 rooms and 25 source audio files. 65 logic and 35 Chromium tests passed with zero failures or skips. Both builds and `git diff --check HEAD` passed. GitHub Pages checks after deployment and physical Android and iOS tests were pending at this stage.

### Suggested pull request copy

**Title**

Ship the complete Elemental Journey audio experience in the public build

**Description**

#### Summary

Integrate 16 one-shot sound effects for player actions, progression, and elemental reactions across Jungle, Ice, and Volcano. Include the original `BGM_01` in the standard public build following the project owner's confirmation of copyright approval for the game release. Shared Audio Settings provide live independent volume, persisted preferences, mute, and a reset to 60% music and 65% effects. Music uses a 1.540–218.360 s Web Audio loop and a native full-track fallback.

#### Playtest decisions

Player feedback led to the permanent retirement of footsteps, landing, the four cast-start effects, sustained casting, and the environmental steam loop. New steam still plays its one-shot cue. The eight source WAVs remain archived. The user approved the final audio experience and optimised loop.

#### Verification

- Passed 65 logic and 35 Chromium tests, with zero failures or skips. Verified actual BGM playback and looping from the Pages-style project path, independent volume controls, uninterrupted room transitions, all 16 active effects, and graceful failure handling.
- Validated 25 source audio files and checked both packaged inventories against their source SHA-256 hashes. Confirmed the public build matches a clean build and excludes private review and test artifacts.

#### Build and review

- `node scripts/build-pages.mjs` generates `_site/` with 16 SFX and the original BGM. The existing Pages workflow publishes this output.
- `node scripts/build-pages.mjs --local-audio` generates the same audio inventory in `_site-audio/`. Serve either build on localhost to review the optimised loop. Opening the file directly uses the native full-track loop.

Physical Android and iOS testing and verification after GitHub Pages deployment remain pending.

## 中文

**Elemental Journey 音频开发与最终验收**

2026 年 12 月 1 日在本机对 `feature/audio-integration` 的 `7f9a7a8` 完成 C3.2 验收。用户已人工批准音频设置、最终声音反馈和优化后的 BGM 循环。本文保留 C3.2 的测试及性能记录，并记录 C3.3 的公开发布决定。

### 最终音频设计

C1 导入了 24 个原创合成 SFX。根据用户试玩，C2 永久退役了脚步、落地、四元素施法起音、持续施法和蒸汽循环。新汽柱保留单发启动音，起跳仅在实际跳起时发声。C2.3 提供主菜单和 HUD 共用的 Audio Settings，独立实时调节两路音量、静音并记住所选值，Reset 恢复 BGM 60%、SFX 65% 和关闭静音。有效历史偏好继续保存。游戏中打开设置会隔离玩法输入，关闭后恢复画布焦点。

一个 Audio Manager 在可信交互后解锁，HTTP 和 HTTPS 共用一个 AudioContext、独立 BGM 与 SFX 增益、按文件复用解码缓存。支持 Web Audio 时，由单个音乐声源执行 C3.1 的 **1.540–218.360 秒**循环。`file://` 或解码失败时由原生媒体元素整曲循环。音量变化、静音、菜单、弹窗、重试和切关都保留音乐进度。 [音频架构、循环与试听方法](../../assets/audio/README.md)

C3.1 解码确认原曲长 222.120 秒，以 5 ms 双声道峰值窗和 −60 dBFS 为门限，原接缝近静音为 5.375 秒，选定区间约为 75 ms，最大样本跳变为 −75.95 dBFS。代表性重叠组合在默认音量和双路 100% 下的最高采样峰值分别为 −8.84 和 −4.95 dBFS，所测样本均有削波余量。批准的默认值和各音效增益继续使用。 [完整峰值测量表](../../assets/audio/README.md#混音检查)

### 正式与退役音效

| 组别 | 已验收的单发音效 | 触发原则 |
| --- | --- | --- |
| 操作 | `SFX_01` UI Click、`SFX_02` Element Select、`SFX_04` Jump | 每次成功界面操作、实际换元素或实际起跳各发声一次。拖动音量滑杆保持静默。 |
| 机关与蒸汽 | `SFX_10` Reaction Confirmation、`SFX_11` Steam Start | 独立机关结果或新汽柱各发声一次。 |
| 进度 | `SFX_12` Failure、`SFX_13` Treasure Pickup、`SFX_14` Victory | 本次首次失败、丛林或冰雪宝物及最终胜利按各自事件触发。火山最终宝物只播放胜利音。 |
| 元素变化 | `SFX_17` Ice Melt、`SFX_18` Ignite、`SFX_19` Growth | 完全融开、新点燃或新生长时反馈。 |
| 土的变化 | `SFX_20` Earth Wall、`SFX_21` Earth Harden、`SFX_22` Earth Soften | 新墙或封堵、有效硬化或被水冲散时反馈。 |
| 地形与危险 | `SFX_23` Lava Cool、`SFX_24` Icicle Drop | 新岩浆踏石凝成或冰锥开始下落时反馈。 |

活动 SFX 共 16 个，待接入 0 个，活动循环 SFX 0 个。永久归档包括 `SFX_03` Footstep、`SFX_05` Landing、`SFX_06` Fire Casting、`SFX_07` Water Casting、`SFX_08` Earth Casting、`SFX_09` Grass Casting、`SFX_16` Sustained Casting 和 `SFX_27` Steam Loop。八项保留原 ID、`retired` 状态及原始 WAV。已通过生产管理器的预加载、单发和循环入口验证归档音效均被拒绝，两种构建均排除这些条目。站立、走跑、落地、施法过程和搭乘汽柱保持相应的静默。 [逐项事件、关卡和原文件](../../assets/audio/sfx/README.md#已接入的游戏事件)

| 世界 | 代表回归 |
| --- | --- |
| 丛林 | 换元素及实际起跳、`j01` 烧藤和荆棘失败、`j02` 土硬化及冲散、`j05` 草木与藤桥生成、`j03` 地火遇水产汽、`j10` 仅一次宝物声。 |
| 冰雪 | `i01` 雪堆、`i05` 冰门完整融开、`i06` 落冰后命中才播放失败声、`i07` 火把点亮、`i03` 土墙与挡风、`i14` 硬化及挡停雪崩、`i10` 产汽升井与 `i15` 宝物。 |
| 火山 | `v01` 冷凝踏石和掉落失败、`v02` 汽柱生成及续时、`v03` 绳索点燃与桥落稳、`v06` 封堵及土／水解封、`v09` 最终胜利。 |

固定步长测试断言事件 ID、次数及状态。无效施法、无状态变化的续时、自然到期和自动重生保持静默。Chromium 实际播放了全部 16 个活动 WAV，并通过具体游戏操作验证了换元素、起跳、融雪、新汽柱和胜利等反馈。补测在丛林 `j03` 捕捉到 `SFX_18` 后接 `SFX_11`，在冰洞 `i07` 捕捉到火把点亮时的一次 `SFX_18`，并确认声部实际播完。 [事件与碰撞测试](../../testfolder/game.test.cjs) · [真实浏览器音频测试](../../testfolder/audio.browser.spec.cjs)

### C3.2 验证结果

| 检查 | 实际结果 |
| --- | --- |
| `node assets/tools/validate.mjs` | 通过。8 个资源包、320 张 PNG、30 个房间、25 个源音频。 |
| `npm --prefix testfolder run test:logic` | 65 通过，0 失败，0 跳过。 |
| `npm --prefix testfolder run test:browser` | 34 通过，0 失败，0 跳过。Chromium 覆盖音频与设置、触控、玩法和碰撞回归。 |
| `node scripts/build-pages.mjs` | `_site/` 含 137 个运行时纹理、16 个单发 SFX、0 个 BGM。嵌入清单与磁盘文件一致。 |
| `node scripts/build-pages.mjs --local-audio` | `_site-audio/` 含相同的纹理和 16 个 SFX，加 1 首原 MP3。 |
| `git diff --check HEAD` | 通过。 |

按本地音频构建、公开构建的顺序重建后，核对两种构建的文件名、嵌入清单和 SHA-256。公开输出的 159 个文件与隔离目录中的干净构建逐字节一致，包含正式运行时，排除了调试探针、私有截图和测试输出。公开版在本机 HTTP 项目子路径下正常游戏，MP3 请求为 0。25 个源音频的哈希均与清单及原始提交版本一致。WAV 对照 `fb09d93`，MP3 对照 `1e1f915`。

浏览器回归实测在接近循环终点时回绕到首段，验证 `file://` 和解码异常时的原生整曲播放。拒播、文件缺失和存储受限通过故障注入覆盖。键盘和触控覆盖两处设置入口、共享状态、两路 0% 和 100%、即时调节、静音与恢复、Reset、偏好刷新、暂停及焦点恢复。

### C3.2 性能与兼容性

Node.js 22.23.3、macOS arm64、无头 Chromium 159.0.8154.6。每种配置取 3 个新浏览器上下文，HTTP 使用本机回环和 `no-store`，设备配置使用同一台 Mac 的 CPU。下表为中位数及范围，单位为毫秒。BGM HTTP 首信号从可信 Start 到 BGM 增益输出首次达到检测阈值 `|sample| > 0.002`。SFX 记录声音节点启动或收到媒体 `playing` 事件。文件模式 BGM 记录 `playing` 事件，原曲到首音还有约 1.58 秒。

| 配置 | MP3 读取 | 解码 | 首次 UI 音 | BGM 首信号或 `playing` |
| --- | ---: | ---: | ---: | ---: |
| 桌面 HTTP 1280×800 | 69（68–74） | 251（250–251） | 62（62–190） | 381（363–495） |
| Pixel 7 Chromium 模拟 412×839 | 43（42–44） | 253（251–254） | 44（43–45） | 349（346–349） |
| iPhone 13 尺寸与触控的 Chromium 模拟 390×664 | 44（43–45） | 252（252–253） | 45（44–46） | 349（349–349） |
| 桌面 `file://` | — | — | 60（59–60） | 61（60–62） |

真实 AudioBuffer 返回 48 kHz、双声道、10,661,760 帧，按 32 位浮点采样计算为 85,294,080 字节（81.34 MiB）。该数值只计 PCM 采样。桌面 HTTP 连续 12 次选关和重试、24 次开关设置后，仍只有 1 次 MP3 下载、1 次解码、1 个音乐声源和 1 个 AudioContext。UI 点击音只解码一次。`file://` 跨 3 次选关和重试、6 次设置往返保留一个原生音乐实例。两条路径各发出 12 个并发单发请求，均接受 8 个，全部回收且随后可再次播放。触控模拟通过面板尺寸、滑杆与恢复操作。计时为本机测量，低内存设备的启动时延、内存峰值及实际听感留待真机验证。

### C3.2 集成与当时的分发决定

本地和 GitHub 的 `main` 都指向 `1e1f915`，它也是当前分支基点。音频分支领先 8 个提交，基点之后的 40 个已提交路径集中于音频资源、构建、设置与事件接入、测试和文档。分支审阅及碰撞回归覆盖了触发和暂停接入。地图几何、美术、动画、统计和部署工作流在该差异中无变更。C3.2 的工作区交付为本记录和过程索引。 [分支基点](https://github.com/sd5913/No-Idea-project/commit/1e1f915a10f1f8ebc26e2487f854bb80b339316b)

C3.2 技术 QA 已通过。该阶段在等待授权确认期间，公开构建只包含 SFX，显式本地音频构建才打包 BGM。原 MP3 当时已存在于源仓库和 Git 历史。

### C3.3 正式公开构建

项目所有者确认现有 `BGM_01` 已获版权批准，并授权随《元素旅途》正式版公开发布。清单以 `publicRelease.status = approved` 和 `confirmedBy = project-owner` 记录这项确认。默认命令生成带 BGM 的 `_site/`，`--local-audio` 保留独立的 `_site-audio/`。现有 Pages 工作流执行默认命令并上传 `_site/`。 [音频来源及构建说明](../../assets/audio/README.md) · [Pages 工作流](../../.github/workflows/game.yml)

- 两种输出各含 16 个单发 SFX 和 1 个原始 MP3。磁盘文件名、嵌入清单以及 17 项 SHA-256 均与源资产一致，8 个退役音效继续排除。25 个源音频均与 `6258193` 字节一致。公开输出的 160 个文件与隔离目录中的干净构建逐字节一致，排除了私有截图、测试产物和调试探针。
- Chromium 在模拟 Pages 的 `/No-Idea-project/` 路径实测标准构建。首次有效交互才请求 `/No-Idea-project/assets/audio/bgm/bgm_shared_theme.mp3`，切换世界、重试和开关设置期间沿用同一个声源，实测跨过 218.360 秒边界回到 1.540 秒后的首段。背景音乐和音效各自可调，静音保留进度，Reset 恢复 60%／65% 与关闭静音。BGM 正常可用时，设置面板隐藏不可用提示。清单缺失、文件 404、拒播和解码失败的回归均通过。
- `node assets/tools/validate.mjs` 验证 8 个资源包、320 张 PNG、30 个房间及 25 个源音频。逻辑测试 65 项、Chromium 测试 35 项通过，0 失败、0 跳过。两种构建和 `git diff --check HEAD` 均通过。部署后的 GitHub Pages 和 Android、iOS 真机仍待验证。

### 建议的 PR 文案

**标题**

在公开构建中发布《元素旅途》的完整音频体验

#### 概要

接入用于玩家操作、进度和三世界元素反应的 16 个单发音效。项目所有者确认获准随游戏发布后，将原始 `BGM_01` 纳入标准公开构建。共用音频设置支持分别实时调节音量、保存偏好、静音，并可恢复 BGM 60% 与 SFX 65%。音乐使用 1.540–218.360 秒的 Web Audio 循环，备用方式为原生整曲循环。

#### 试玩决定

根据试玩反馈，永久退役脚步、落地、四种施法起音、持续施法与环境蒸汽循环。新汽柱保留单发提示，八个源 WAV 继续归档。用户批准了最终音频效果和优化循环。

#### 验证

- 65 项逻辑测试和 35 项 Chromium 测试通过，无失败或跳过。核对了 Pages 风格项目路径上的实际 BGM 播放及循环、独立音量、无中断切关、全部 16 个活动音效和故障处理。
- 校验了 25 个源音频和两种构建内各文件的 SHA-256。确认公开输出与干净构建相同，且排除了私有审阅与测试文件。

#### 构建与审阅

- `node scripts/build-pages.mjs` 生成带 16 项 SFX 和原 BGM 的 `_site/`，由现有 Pages 工作流发布。
- `node scripts/build-pages.mjs --local-audio` 在 `_site-audio/` 生成相同音频。通过 localhost 试听优化循环，直接打开本地文件则用原生整曲循环。

Android、iOS 真机测试及 Pages 部署后验证仍待进行。
