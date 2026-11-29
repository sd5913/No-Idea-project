# 《元素旅途》自动化测试

逻辑测试直接运行 [engine.js](../web-game/engine.js)。浏览器测试构建正式版，再通过本地文件地址打开游戏，同时覆盖归档整合 Demo 与试玩统计。无需手动启动服务器。

## 运行

在 `testfolder` 内执行以下命令。需要 Node.js 22.13 或更高版本及 npm。Windows PowerShell 如限制脚本执行，可将 `npm` 和 `npx` 分别写成 `npm.cmd` 和 `npx.cmd`。

```sh
npm ci
npx playwright install chromium
npm test
```

当前工作区若已有 `.playwright-browsers` 缓存，可在 `testfolder` 内运行以下 PowerShell 命令，复用已下载的 Chromium。

```powershell
$env:PLAYWRIGHT_BROWSERS_PATH = Join-Path $PWD '.playwright-browsers'
npm.cmd test
```

- `npm run test:logic` 仅运行游戏逻辑测试，可在安装浏览器前运行。
- `npm run test:browser` 仅运行无头 Chromium 测试。
- `npm run test:browser -- --headed` 可在浏览器窗口中观察测试过程。

## 覆盖范围

| 分组 | 用例 |
| --- | --- |
| 启动与地图 | 检查页面启动、三个世界的关卡数量、30 关数据的编号和连接，以及选关后 HUD 显示 |
| 操作与弹窗 | 检查键盘移动、跳跃、选元素和地图弹窗的暂停与恢复。归档 Demo 仍有 Q 快捷切换，正式版按 1–4 选元素 |
| 施法与碰撞 | 检查提前松开时冻结施法进度、火烧枯藤移除碰撞、藤桥逐步变为可踩踏地形、岩浆踏石可站立 |
| 重试与进度 | 检查落入岩浆和按 `R` 后恢复关卡起点与机关，并保留本局通关和宝物记录 |
| 转场与结局 | 检查丛林、冰雪出口的宝物门槛，火山宝物触发结算，以及重玩清空进度 |
| 正式版回归 | 核对发布入口、Start、两级选关、世界镜头边界和加高后的藤蔓关卡。用代表关卡验证施法、推进和触屏操作 |
| 试玩统计 | 使用内存 SQLite 运行数据库迁移与 Worker 查询，验证在线去重和过期、选关分组、API 校验与清理，以及真实页面的统计同意与看板显示 |

逻辑测试每个用例重新载入游戏的模拟逻辑，并以游戏的固定步长推进。代表关卡的碰撞、转场和结局测试会设置角色位置或预置本局进度，再运行真实游戏逻辑。这批测试查验所有 30 关的地图数据，并在代表关卡验证玩法。

GitHub Actions 将浏览器 HTML 报告、失败截图和跟踪文件上传为 `browser-test-evidence`，可在对应 Run 的 Artifacts 中查看。统计测试用独立的本地内存数据。
