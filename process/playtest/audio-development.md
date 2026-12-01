# Elemental Journey 音频开发与最终验收

2026 年 12 月 1 日在本机对 `feature/audio-integration` 的 `7f9a7a8` 完成 C3.2 验收。用户已人工批准音频设置、最终声音反馈和优化后的 BGM 循环。本文保留 C3.2 的测试及性能记录，并记录 C3.3 的公开发布决定。

## 最终音频设计

C1 导入了 24 个原创合成 SFX。根据用户试玩，C2 永久退役了脚步、落地、四元素施法起音、持续施法和蒸汽循环。新汽柱保留单发启动音，起跳仅在实际跳起时发声。C2.3 提供主菜单和 HUD 共用的 Audio Settings，独立实时调节两路音量、静音并记住所选值，Reset 恢复 BGM 60%、SFX 65% 和关闭静音。有效历史偏好继续保存。游戏中打开设置会隔离玩法输入，关闭后恢复画布焦点。

一个 Audio Manager 在可信交互后解锁，HTTP 和 HTTPS 共用一个 AudioContext、独立 BGM 与 SFX 增益、按文件复用解码缓存。支持 Web Audio 时，由单个音乐声源执行 C3.1 的 **1.540–218.360 秒**循环。`file://` 或解码失败时由原生媒体元素整曲循环。音量变化、静音、菜单、弹窗、重试和切关都保留音乐进度。 [音频架构、循环与试听方法](../../assets/audio/README.md)

C3.1 解码确认原曲长 222.120 秒，以 5 ms 双声道峰值窗和 −60 dBFS 为门限，原接缝近静音为 5.375 秒，选定区间约为 75 ms，最大样本跳变为 −75.95 dBFS。代表性重叠组合在默认音量和双路 100% 下的最高采样峰值分别为 −8.84 和 −4.95 dBFS，所测样本均有削波余量。批准的默认值和各音效增益继续使用。 [完整峰值测量表](../../assets/audio/README.md#混音检查)

## 正式与退役音效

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

## C3.2 验证结果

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

## C3.2 性能与兼容性

Node.js 22.23.3、macOS arm64、无头 Chromium 159.0.8154.6。每种配置取 3 个新浏览器上下文，HTTP 使用本机回环和 `no-store`，设备配置使用同一台 Mac 的 CPU。下表为中位数及范围，单位为毫秒。BGM HTTP 首信号从可信 Start 到 BGM 增益输出首次达到检测阈值 `|sample| > 0.002`。SFX 记录声音节点启动或收到媒体 `playing` 事件。文件模式 BGM 记录 `playing` 事件，原曲到首音还有约 1.58 秒。

| 配置 | MP3 读取 | 解码 | 首次 UI 音 | BGM 首信号或 `playing` |
| --- | ---: | ---: | ---: | ---: |
| 桌面 HTTP 1280×800 | 69（68–74） | 251（250–251） | 62（62–190） | 381（363–495） |
| Pixel 7 Chromium 模拟 412×839 | 43（42–44） | 253（251–254） | 44（43–45） | 349（346–349） |
| iPhone 13 尺寸与触控的 Chromium 模拟 390×664 | 44（43–45） | 252（252–253） | 45（44–46） | 349（349–349） |
| 桌面 `file://` | — | — | 60（59–60） | 61（60–62） |

真实 AudioBuffer 返回 48 kHz、双声道、10,661,760 帧，按 32 位浮点采样计算为 85,294,080 字节（81.34 MiB）。该数值只计 PCM 采样。桌面 HTTP 连续 12 次选关和重试、24 次开关设置后，仍只有 1 次 MP3 下载、1 次解码、1 个音乐声源和 1 个 AudioContext。UI 点击音只解码一次。`file://` 跨 3 次选关和重试、6 次设置往返保留一个原生音乐实例。两条路径各发出 12 个并发单发请求，均接受 8 个，全部回收且随后可再次播放。触控模拟通过面板尺寸、滑杆与恢复操作。计时为本机测量，低内存设备的启动时延、内存峰值及实际听感留待真机验证。

## C3.2 集成与当时的分发决定

本地和 GitHub 的 `main` 都指向 `1e1f915`，它也是当前分支基点。音频分支领先 8 个提交，基点之后的 40 个已提交路径集中于音频资源、构建、设置与事件接入、测试和文档。分支审阅及碰撞回归覆盖了触发和暂停接入。地图几何、美术、动画、统计和部署工作流在该差异中无变更。C3.2 的工作区交付为本记录和过程索引。 [分支基点](https://github.com/sd5913/No-Idea-project/commit/1e1f915a10f1f8ebc26e2487f854bb80b339316b)

C3.2 技术 QA 已通过。该阶段在等待授权确认期间，公开构建只包含 SFX，显式本地音频构建才打包 BGM。原 MP3 当时已存在于源仓库和 Git 历史。

## C3.3 正式公开构建

项目所有者确认现有 `BGM_01` 已获版权批准，并授权随《元素旅途》正式版公开发布。清单以 `publicRelease.status = approved` 和 `confirmedBy = project-owner` 记录这项确认。默认命令生成带 BGM 的 `_site/`，`--local-audio` 保留独立的 `_site-audio/`。现有 Pages 工作流执行默认命令并上传 `_site/`。 [音频来源及构建说明](../../assets/audio/README.md) · [Pages 工作流](../../.github/workflows/game.yml)

- 两种输出各含 16 个单发 SFX 和 1 个原始 MP3。磁盘文件名、嵌入清单以及 17 项 SHA-256 均与源资产一致，8 个退役音效继续排除。25 个源音频均与 `6258193` 字节一致。公开输出的 160 个文件与隔离目录中的干净构建逐字节一致，排除了私有截图、测试产物和调试探针。
- Chromium 在模拟 Pages 的 `/No-Idea-project/` 路径实测标准构建。首次有效交互才请求 `/No-Idea-project/assets/audio/bgm/bgm_shared_theme.mp3`，切换世界、重试和开关设置期间沿用同一个声源，实测跨过 218.360 秒边界回到 1.540 秒后的首段。背景音乐和音效各自可调，静音保留进度，Reset 恢复 60%／65% 与关闭静音。BGM 正常可用时，设置面板隐藏不可用提示。清单缺失、文件 404、拒播和解码失败的回归均通过。
- `node assets/tools/validate.mjs` 验证 8 个资源包、320 张 PNG、30 个房间及 25 个源音频。逻辑测试 65 项、Chromium 测试 35 项通过，0 失败、0 跳过。两种构建和 `git diff --check HEAD` 均通过。部署后的 GitHub Pages 和 Android、iOS 真机仍待验证。

## 建议的英文 PR 文案

**Title**

Ship the complete Elemental Journey audio experience in the public build

**Description**

### Summary

Integrate 16 one-shot sound effects for player actions, progression, and elemental reactions across Jungle, Ice, and Volcano. Include the original `BGM_01` in the standard public build following the project owner's confirmation of copyright approval for the game release. Shared Audio Settings provide live independent volume, persisted preferences, mute, and a reset to 60% music and 65% effects. Music uses a 1.540–218.360 s Web Audio loop and a native full-track fallback.

### Playtest decisions

Player feedback led to the permanent retirement of footsteps, landing, the four cast-start effects, sustained casting, and the environmental steam loop. New steam still plays its one-shot cue. The eight source WAVs remain archived. The user approved the final audio experience and optimised loop.

### Verification

- Passed 65 logic and 35 Chromium tests, with zero failures or skips. Verified actual BGM playback and looping from the Pages-style project path, independent volume controls, uninterrupted room transitions, all 16 active effects, and graceful failure handling.
- Validated 25 source audio files and checked both packaged inventories against their source SHA-256 hashes. Confirmed the public build matches a clean build and excludes private review and test artifacts.

### Build and review

- `node scripts/build-pages.mjs` generates `_site/` with 16 SFX and the original BGM. The existing Pages workflow publishes this output.
- `node scripts/build-pages.mjs --local-audio` generates the same audio inventory in `_site-audio/`. Serve either build on localhost to review the optimised loop. Opening the file directly uses the native full-track loop.

Physical Android and iOS testing and verification after GitHub Pages deployment remain pending.
