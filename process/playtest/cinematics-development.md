# 冰窟分界与 V1 过场开发记录

基线为 `feature/cinematics` 的 `23d881242ffbc3f8f24e18a0bdad92fb2fa93331`。剧情以本地批准包 `Elemental-Journey-Cinematics-V1` 为依据。

## i05 与 i06 的分界

原版在同一世界连续投影相邻关卡，边缘贴图也互相渐混。i06 左侧只有背景和雪地，允许角色向左跨回 i05，进洞后仍能看到雪地和原洞门。

D2 在 i06 地形左侧合入从顶到底的蓝灰岩壁，PNG 仍为 732 × 528。可见合成区域限制在左侧 64 px 内，从 y=0 延伸至地面衔接处。同步更新单关 PNG、冰雪长图与总览缩略图。原背景、晶簇、初始机关图和 i07 拼接延续原资产。运行时仅重生成 i05 和 i06 的 WebP，保证 i05/i06 两侧的像素不互相采样。

清单的 `collision.solids` 将左侧 48 px 标记为 `closedEntrance`，碰撞从画面上缘外延伸至地面。角色半宽 12 px，实际最左中心 x=60，入口和重试点为 x=83、y=425。岩壁仅在洞内一侧参与碰撞。切口也约束摄像机和绘制范围，洞外最多看到 i05 右边缘，洞内最左镜头起点为 i06 的 x=0；i07 仍能折返 i06。图层预览可切换碰撞叠层。 [i06 源图与几何预览](../../assets/worlds/ice/index.html)

## 正式版触发点

| 片段 | 时长 | 触发 | 正常播完、Skip 或 Escape 后 |
| --- | --- | --- | --- |
| PROLOGUE · THE CALL | 16.7 s | 主菜单 Start 或 Play again | 在 j01 交还控制权 |
| CHAPTER II · BEYOND THE TREES | 7.4 s | j10 拾取绿核后向右跨世界 | 在 i01 交还控制权 |
| INTO THE ICEBOUND CAVE | 6.9 s | 在 i05 完成 1.48 s 火融冰 | 按顺序记录 i05 通关和 i06 进入，在洞内出生；本局重访须重新融冰并步行跨过房间右缘 |
| CHAPTER III · THE LAST EMBER | 7.6 s | i15 拾取蓝核后向右跨世界 | 在 v01 交还控制权 |
| EPILOGUE · THE LIGHT RETURNS | 15.6 s | v09 拾取红核 | 使用实际宝物与通关数打开结算；缺少前两枚核心时采用 V1 替代字幕 |

总长 54.2 s。过场复用 V1 的分镜、双语文案、角色帧和粒子。冰窟最后一镜由 i06 新贴图绘制，角色从安全出生点 x=83 开始演出。原生模态对话框获取焦点并隔离输入。单一控制器以帧时间推进，后台隐藏时保留时间轴位置，缺图使用暗色底并继续字幕。正常和跳过共用一次性收尾。剧情暂停游戏时间，保留共享 BGM 的播放位置及音量偏好。i10 仍使用原短转场。

## 本地审阅

- 正式版运行 `node scripts/build-pages.mjs`，打开 `_site/index.html`。要以 HTTP 试玩，在仓库根目录运行 `python3 -m http.server 8000 --bind 127.0.0.1 --directory _site`，打开 `http://127.0.0.1:8000/`。
- 独立审阅运行 `node scripts/build-pages.mjs --local-audio`，打开 `_site-audio/review.html`。每段可重复播放。
- 桌面 1280 × 800 和移动端 390 × 844 的对比及五段代表帧见本机 `_site-audio/review/d2/index.html`。修改前没有可停留的最左点，截图取 i06 的 x=12；修改后角色实际走到 x=60 停下。后者的机位和角色位置用于检查岩壁、雪地交接与视野。

## 验证结果

- `node assets/tools/validate.mjs` 通过。验证了 8 个素材包、320 张 PNG、30 个房间和 25 个源音频文件。
- `npm --prefix testfolder test` 通过 65 个逻辑测试和 44 个 Chromium 测试，失败和跳过均为 0。保留原 35 个浏览器用例，新增 9 个过场与洞窟用例，覆盖真实输入触发、自然播完、跳过、后台停表、地图跳关、结局计数、缺图和 320 px 触屏。
- 两种构建各包含 137 个运行时纹理、16 个单发 SFX 和 1 个循环 BGM。25 个源音频与基线字节一致，两份构建中的 17 个音频也分别与源文件的 SHA-256 一致。Chromium 验证了本地文件和 HTTP 项目子路径、过场中的 BGM 连续播放，以及 Web Audio 循环回绕。
- `git diff --check HEAD` 通过。验证在本机完成，移动端使用 Chromium 触控模拟。真机和 GitHub Actions 待验证。

## 后续可审阅的视觉细节

V2 可评估洞口溶雪和岩层颗粒的前后景深度、窄幅视口下的核心构图，以及演出与正式关卡角色入场动作的衔接。这些是开发审阅项。

<details>
<summary>冰壁生成记录</summary>

使用内置 ImageGen，输入为修订前的 `assets/worlds/ice/maps/i06/map.png` 和 `terrain.png`。在 Chromium Canvas 中裁切、缩放并合成，沿用原雪地覆盖岩壁底部。原始生成中间稿保存在本机 `_site-audio/review/d2/i06-wall-cutout.png`。正式源素材为 [i06 terrain.png](../../assets/worlds/ice/maps/i06/terrain.png)。

> Use case: stylized-concept. Asset type: isolated foreground terrain cutout for the left edge of the original Elemental Journey Ice Cavern (i06) side-view game room. Image 1 is the existing i06 room reference for its cool blue-grey palette, illustrated shading and scale; image 2 is the original opaque ground rock reference for its matte slate texture. Generate only one vertical, impassable LEFT cavern side wall as a transparent PNG cutout, vertically continuous from ceiling through the floor join. The solid stone is flush with the LEFT edge from the top to the bottom. Its right silhouette is natural and irregular with shallow broad ledges, a few restrained blue ice seams and frosted highlights, lit gently from the right. Give the wall layered textured rock in desaturated slate blue (#273342, #45576d, #647c93) and subtle pale frost. Orthographic side-on 2D painted game art, dark enough to read as a solid foreground edge against the misty reference. The final wall will be a slim roughly 60-by-430-pixel strip in the room, so keep silhouette variation restrained and keep rock solid across at least two-thirds of its own widest width at every height. Fill the crop vertically with the rock, with transparency only to the right of its outer contour. One wall only, no opening or arch, door, portal, artificial blocks, large crystals, snowfield, ground platform, backdrop, character, typography, UI, or duplicate piece.

</details>

## D4 接入获批 V2.2

基线为 `feature/cinematics-v2` 的 `717460c1862df2c1e5bc940b3160687290c3d05d`。用户完成了本地 `Elemental-Journey-Cinematics-V2.2` 的视觉审阅并批准该版本。分镜以该包的 `cinematics-v2.js` 为准。

- **V2** 加入前景层、光线变化和魔法书投影。实际洞门的暗部掩盖进洞切换，雪花接续火星，开场渐暗的森林在完整结局中重新发光。
- **V2.1** 根据评审将核心共鸣改为共用一条椭圆，核心等距收拢，单核独立显现。森林至冰原的前 4.5 秒共用一条运镜，2 秒换字幕时镜头继续推进，世界切换由雪雾掩盖。
- **V2.2** 移除森林蒙太奇末镜的外出暖黄遮罩。12.9 秒附近沿用森林光线，13 秒两侧共享构图，法师和对比层经过 0.6 秒逐渐显现，保留获批标题的渐显时点。

### 正式播放与交接

正式模块使用 V2.2 的画面、双语字幕、粒子和整段淡入淡出，沿用 V1 的播放控制器及五个真实触发点。每局播放记录、暂停模拟、焦点恢复、Skip 与 Escape、后台停表、缺图回退和减少动态效果由正式控制器处理。独立审阅页仍随本地构建提供，使用相同分镜及游戏 Audio Manager。

| 片段 | 时长 | 镜头 | 触发及结束 |
| --- | ---: | ---: | --- |
| 开场 | 15.0 s | 4 | Start 或 Play again 触发，回到 j01 出生点 |
| 森林进入冰原 | 7.5 s | 3 | j10 拾取绿核后向右跨世界，在 i01 继续 |
| 进入冰窟 | 7.0 s | 3 | i05 成功融冰后播放，结束时按顺序记一次 i05 通关和 i06 进入，交还控制于 `(83, 425)` |
| 冰原进入火山 | 7.5 s | 3 | i15 拾取蓝核后向右跨世界，在 v01 继续 |
| 结局 | 17.0 s | 4 | v09 拾取红核后播放，随后显示原胜利界面和真实计数 |

总长 54.0 秒，共 17 镜。冰窟使用真实 i05 开门素材以及 i06 岩壁和垂冰。进洞首镜从实际施法位置开始，原型审阅的固定参考位置为 `x=365`。结局使用实际核心集合。只取得红核时共鸣无轨道，取得红核和另一枚核心时两枚共用一轨。缺核组合保留替代字幕和 `THE JOURNEY CONTINUES`。

开场及两段跨世界过场在已批准的末尾 0.22 秒叠化到暂停中的实际游戏画面。这个显示层衔接保留原型画布取景，并让角色从现有的 j01 出生点或 i01、v01 跨界位置继续。结局照常进入胜利界面。减少动态效果下按静态镜头呈现并直接交还控制，保持现有窄屏字幕排版。

### 渲染对照与回归

在本机 Chromium 以 HTTP 项目子路径运行获批原型和正式构建。正式版通过 Start、真实跨界、融冰和拾取触发，再以确定性帧时间取样。33 组 960 × 540 画布像素和中英字幕一致，覆盖全部 17 镜、红核替代分支及下表时点。读取原型资源和构建资源的 154 个文件，逐字节一致。

| 检查 | 实际采样结果 |
| --- | --- |
| 森林至冰原 | 1.999、2.001、2.2 秒运镜连续，2 秒相邻帧平均 RGB 差为 0.3859，4.499 与 4.501 秒雪雾帧差为 0 |
| 核心共鸣 | 4.6 和 6.1 秒同一轨道，三核心等角排列，收拢时维持椭圆比例 |
| 森林至终幕 | 12.6、12.9、12.999、13.001、13.3、13.6 秒与获批画布一致，13 秒相邻帧平均 RGB 差为 0.0008，法师在 13.3 秒半显、13.6 秒全显 |

本机截图和测量记录可在 `_site-audio/review/d4/index.html` 查看，包含桌面 1280 × 800 和移动端模拟 390 × 844 的正式界面。运行 `node scripts/build-pages.mjs` 后打开 `_site/index.html` 试玩完整游戏，或运行 `node scripts/build-pages.mjs --local-audio` 后打开 `_site-audio/review.html` 单看五段。截图证据留在本地忽略目录。

本机通过 70 项逻辑测试和 54 项 Chromium 测试，失败和跳过均为 0。保留原有 118 项，新增 6 项覆盖三个视觉断点、全部缺核组合、冰窟画面及实际关卡交接。回归也覆盖 E.1 施法中断、连续 BGM 与既有循环点、离线播放、项目子路径、版本化资源及部署 SHA-256 核验。素材校验覆盖 8 个包、320 张 PNG、30 个房间、25 个源音频。两种构建各有 137 张运行时纹理、16 个单发音效和 1 个循环 BGM，`git diff --check HEAD` 通过。

D4 的结果属于用户视觉审阅和本地开发验证。独立玩家复测、实体手机验证及 D4 远端工作流运行仍待完成。
