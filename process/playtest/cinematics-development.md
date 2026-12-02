# Ice Cavern Boundary and V1 Cutscene Development

[English](#english) · [中文](#中文)

## English

The baseline is `23d881242ffbc3f8f24e18a0bdad92fb2fa93331` on `feature/cinematics`. The story follows the approved local package `Elemental-Journey-Cinematics-V1`.

### Boundary between i05 and i06

The original renderer projected consecutive rooms continuously within a world and blended their texture edges. The left edge of i06 contained background and snow, so the player could cross back into i05 and still see the snow and the original gate after entering the cavern.

D2 added a blue-grey rock wall from top to bottom on the left side of i06 terrain. The PNG stays 732 × 528. The visible composite occupies the leftmost 64 px from y=0 to the ground join. The room PNG, Ice panorama and overview thumbnail were updated. The original background, crystals, initial objects and i07 join were retained. Runtime WebPs were regenerated only for i05 and i06 so their boundary no longer samples pixels across the join.

The manifest's `collision.solids` marks the leftmost 48 px as `closedEntrance`, extending from above the viewport to the ground. With a player half-width of 12 px, the furthest left player centre is x=60. Entry and retry use x=83, y=425. The wall collides only on the cavern side. The cut also bounds the camera and rendering. Outside, the view stops at i05's right edge. Inside, the leftmost camera origin is i06 x=0. The player can still return to i06 from i07. The layer preview can show the collision overlay. [i06 artwork and geometry preview](../../assets/worlds/ice/index.html)

### Release triggers

| Sequence | Duration | Trigger | After completion, Skip or Escape |
| --- | --- | --- | --- |
| PROLOGUE · THE CALL | 16.7 s | Start or Play again | Return control in j01 |
| CHAPTER II · BEYOND THE TREES | 7.4 s | Collect the green core in j10 and cross right into the next world | Return control in i01 |
| INTO THE ICEBOUND CAVE | 6.9 s | Finish the 1.48 s Fire melt in i05 | Record i05 cleared and i06 entered in order, then spawn inside. On a revisit in the same run, melt the ice again and walk across the right edge |
| CHAPTER III · THE LAST EMBER | 7.6 s | Collect the blue core in i15 and cross right into the next world | Return control in v01 |
| EPILOGUE · THE LIGHT RETURNS | 15.6 s | Collect the red core in v09 | Open results with the actual treasure and room counts. Use the alternate V1 subtitles if either earlier core is missing |

The five sequences total 54.2 seconds and reuse V1 storyboards, bilingual copy, character frames and particles. The final cavern shot uses the new i06 texture and starts at the safe spawn x=83. A native modal dialog takes focus and isolates input. One controller advances on frame time and keeps its position while the page is hidden. Missing images fall back to a dark background with subtitles. Completion and skipping share one finalisation path. The sequence pauses the game clock while preserving BGM position and volume preferences. i10 retains its original short transition.

### Local review

- Run `node scripts/build-pages.mjs` and open `_site/index.html`. For HTTP, run `python3 -m http.server 8000 --bind 127.0.0.1 --directory _site` in the repository root and open `http://127.0.0.1:8000/`.
- Run `node scripts/build-pages.mjs --local-audio` and open `_site-audio/review.html` to replay each sequence individually.
- The local `_site-audio/review/d2/index.html` contains comparisons at desktop 1280 × 800 and mobile 390 × 844 and five representative frames. The before image uses i06 x=12 because the old version had no stopping point at the left boundary. The after image shows the actual stop at x=60. The latter camera and player position let reviewers inspect the wall, snow join and view.

### Verification

- `node assets/tools/validate.mjs` passed for 8 asset packs, 320 PNGs, 30 rooms and 25 source audio files.
- `npm --prefix testfolder test` passed 65 logic and 44 Chromium tests with zero failures or skips. Nine new cutscene and cavern tests joined the previous 35 browser tests. They cover real input, natural completion, skipping, background timing, map room selection, ending counts, missing art and touch at 320 px.
- Each build contained 137 runtime textures, 16 one-shot SFX and one looping BGM. The 25 source audio files matched the baseline byte for byte. The 17 audio files in each build matched the corresponding source SHA-256. Chromium verified local files, HTTP project paths, continuous BGM during cutscenes and Web Audio loop wraparound.
- `git diff --check HEAD` passed. Checks ran locally and mobile coverage used Chromium touch emulation. Physical devices and GitHub Actions verification were pending at this stage.

### Visual details for further review

V2 could review depth in the melting snow and rock particles, core framing at narrow widths, and the transition from a cutscene into the character's entrance animation.

<details>
<summary>Ice wall generation record</summary>

The built-in ImageGen used the earlier `assets/worlds/ice/maps/i06/map.png` and `terrain.png` as references. The generated art was cropped, scaled and composited in Chromium Canvas, with existing snow covering the wall base. The intermediate cutout was saved locally at `_site-audio/review/d2/i06-wall-cutout.png`. [Production i06 terrain](../../assets/worlds/ice/maps/i06/terrain.png)

> Use case: stylized-concept. Asset type: isolated foreground terrain cutout for the left edge of the original Elemental Journey Ice Cavern (i06) side-view game room. Image 1 is the existing i06 room reference for its cool blue-grey palette, illustrated shading and scale; image 2 is the original opaque ground rock reference for its matte slate texture. Generate only one vertical, impassable LEFT cavern side wall as a transparent PNG cutout, vertically continuous from ceiling through the floor join. The solid stone is flush with the LEFT edge from the top to the bottom. Its right silhouette is natural and irregular with shallow broad ledges, a few restrained blue ice seams and frosted highlights, lit gently from the right. Give the wall layered textured rock in desaturated slate blue (#273342, #45576d, #647c93) and subtle pale frost. Orthographic side-on 2D painted game art, dark enough to read as a solid foreground edge against the misty reference. The final wall will be a slim roughly 60-by-430-pixel strip in the room, so keep silhouette variation restrained and keep rock solid across at least two-thirds of its own widest width at every height. Fill the crop vertically with the rock, with transparency only to the right of its outer contour. One wall only, no opening or arch, door, portal, artificial blocks, large crystals, snowfield, ground platform, backdrop, character, typography, UI, or duplicate piece.

</details>

## 中文

**冰窟分界与 V1 过场开发记录**

基线为 `feature/cinematics` 的 `23d881242ffbc3f8f24e18a0bdad92fb2fa93331`。剧情以本地批准包 `Elemental-Journey-Cinematics-V1` 为依据。

### i05 与 i06 的分界

原版在同一世界连续投影相邻关卡，边缘贴图也互相渐混。i06 左侧只有背景和雪地，允许角色向左跨回 i05，进洞后仍能看到雪地和原洞门。

D2 在 i06 地形左侧合入从顶到底的蓝灰岩壁，PNG 仍为 732 × 528。可见合成区域限制在左侧 64 px 内，从 y=0 延伸至地面衔接处。同步更新单关 PNG、冰雪长图与总览缩略图。原背景、晶簇、初始机关图和 i07 拼接延续原资产。运行时仅重生成 i05 和 i06 的 WebP，保证 i05/i06 两侧的像素不互相采样。

清单的 `collision.solids` 将左侧 48 px 标记为 `closedEntrance`，碰撞从画面上缘外延伸至地面。角色半宽 12 px，实际最左中心 x=60，入口和重试点为 x=83、y=425。岩壁仅在洞内一侧参与碰撞。切口也约束摄像机和绘制范围，洞外最多看到 i05 右边缘，洞内最左镜头起点为 i06 的 x=0；i07 仍能折返 i06。图层预览可切换碰撞叠层。 [i06 源图与几何预览](../../assets/worlds/ice/index.html)

### 正式版触发点

| 片段 | 时长 | 触发 | 正常播完、Skip 或 Escape 后 |
| --- | --- | --- | --- |
| PROLOGUE · THE CALL | 16.7 s | 主菜单 Start 或 Play again | 在 j01 交还控制权 |
| CHAPTER II · BEYOND THE TREES | 7.4 s | j10 拾取绿核后向右跨世界 | 在 i01 交还控制权 |
| INTO THE ICEBOUND CAVE | 6.9 s | 在 i05 完成 1.48 s 火融冰 | 按顺序记录 i05 通关和 i06 进入，在洞内出生；本局重访须重新融冰并步行跨过房间右缘 |
| CHAPTER III · THE LAST EMBER | 7.6 s | i15 拾取蓝核后向右跨世界 | 在 v01 交还控制权 |
| EPILOGUE · THE LIGHT RETURNS | 15.6 s | v09 拾取红核 | 使用实际宝物与通关数打开结算；缺少前两枚核心时采用 V1 替代字幕 |

总长 54.2 s。过场复用 V1 的分镜、双语文案、角色帧和粒子。冰窟最后一镜由 i06 新贴图绘制，角色从安全出生点 x=83 开始演出。原生模态对话框获取焦点并隔离输入。单一控制器以帧时间推进，后台隐藏时保留时间轴位置，缺图使用暗色底并继续字幕。正常和跳过共用一次性收尾。剧情暂停游戏时间，保留共享 BGM 的播放位置及音量偏好。i10 仍使用原短转场。

### 本地审阅

- 正式版运行 `node scripts/build-pages.mjs`，打开 `_site/index.html`。要以 HTTP 试玩，在仓库根目录运行 `python3 -m http.server 8000 --bind 127.0.0.1 --directory _site`，打开 `http://127.0.0.1:8000/`。
- 独立审阅运行 `node scripts/build-pages.mjs --local-audio`，打开 `_site-audio/review.html`。每段可重复播放。
- 桌面 1280 × 800 和移动端 390 × 844 的对比及五段代表帧见本机 `_site-audio/review/d2/index.html`。修改前没有可停留的最左点，截图取 i06 的 x=12；修改后角色实际走到 x=60 停下。后者的机位和角色位置用于检查岩壁、雪地交接与视野。

### 验证结果

- `node assets/tools/validate.mjs` 通过。验证了 8 个素材包、320 张 PNG、30 个房间和 25 个源音频文件。
- `npm --prefix testfolder test` 通过 65 个逻辑测试和 44 个 Chromium 测试，失败和跳过均为 0。保留原 35 个浏览器用例，新增 9 个过场与洞窟用例，覆盖真实输入触发、自然播完、跳过、后台停表、地图跳关、结局计数、缺图和 320 px 触屏。
- 两种构建各包含 137 个运行时纹理、16 个单发 SFX 和 1 个循环 BGM。25 个源音频与基线字节一致，两份构建中的 17 个音频也分别与源文件的 SHA-256 一致。Chromium 验证了本地文件和 HTTP 项目子路径、过场中的 BGM 连续播放，以及 Web Audio 循环回绕。
- `git diff --check HEAD` 通过。验证在本机完成，移动端使用 Chromium 触控模拟。真机和 GitHub Actions 待验证。

### 后续可审阅的视觉细节

V2 可评估洞口溶雪和岩层颗粒的前后景深度、窄幅视口下的核心构图，以及演出与正式关卡角色入场动作的衔接。这些是开发审阅项。

<details>
<summary>冰壁生成记录</summary>

使用内置 ImageGen，输入为修订前的 `assets/worlds/ice/maps/i06/map.png` 和 `terrain.png`。在 Chromium Canvas 中裁切、缩放并合成，沿用原雪地覆盖岩壁底部。原始生成中间稿保存在本机 `_site-audio/review/d2/i06-wall-cutout.png`。正式源素材为 [i06 terrain.png](../../assets/worlds/ice/maps/i06/terrain.png)。

> 用途为风格化概念美术。为《元素旅途》横版冰窟 i06 左缘制作独立前景地形。参考图 1 提供冷蓝灰配色、绘画明暗和比例，参考图 2 提供不透明地面岩石的哑光板岩质感。生成一块透明 PNG 的不可通行左岩壁，从顶部连续到地面衔接处，实心岩石沿左边贴边。右缘自然起伏，带浅而宽的岩檐、少量蓝色冰缝和霜亮，由右侧柔光照亮。分层岩石使用低饱和板岩蓝（#273342、#45576d、#647c93）和浅霜。采用正侧视角的二维绘画，岩壁须比雾景背景更暗以显出实体边缘。成品约为 60 × 430 像素的窄条，轮廓变化克制，每处实心宽度至少为最大宽度的三分之二。岩壁填满裁切高度，透明仅位于右侧轮廓以外。画面只有一面墙，排除开口、拱门、门、传送门、人造块、大晶簇、雪地、地面平台、背景、角色、文字、界面和重复部件。

</details>
