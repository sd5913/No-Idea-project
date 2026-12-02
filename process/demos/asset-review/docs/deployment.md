# Deployment and Playtest Analytics

[English](#english) · [中文](#中文)

## English

### GitHub Pages

1. In **Settings → Pages → Build and deployment**, set Source to **GitHub Actions**.
2. Merge the code into `main` through a pull request. The workflow runs tests, publishes the integrated build as `index.html`, then checks that the live game and `stats.html` can be downloaded. To run it manually, select **Game tests and Pages** in Actions with `main` selected.
3. After the first successful deployment, open the game and check the map. You can also open the site from the workflow's `github-pages` environment. [GitHub Pages game](https://sd5913.github.io/No-Idea-project/)

Run `node scripts/build-pages.mjs` to produce the local `_site/` build. To roll back a release, use a new pull request to restore the relevant changes from the last stable version, then rerun the workflow from `main`.

### Enable playtest analytics

The game runs online and offline without analytics configuration. Before enabling analytics, agree with the group and tutor that you need to collect these events.

1. Create a D1 database in a Cloudflare account the team can manage. Copy `analytics/wrangler.example.toml` to `analytics/wrangler.toml` and set the D1 name, ID and Pages origin, such as `https://sd5913.github.io`. The GitHub project path is outside the origin.
2. Use Wrangler 4.36 or a later 4.x version and run these commands in `analytics/`.

   ```sh
   npx wrangler@4 login
   npx wrangler@4 d1 migrations apply elemental-journey-playtest --remote
   npx wrangler@4 deploy
   ```

3. In GitHub **Settings → Secrets and variables → Actions → Variables**, set `PLAYTEST_API_URL` to the deployed Worker origin and run the Pages workflow again. This value appears in public HTML. Keep Cloudflare credentials and API tokens in your account or CI Secrets. Commit only the example configuration. The team deploys the Worker manually, so Pages needs no Cloudflare token.
4. Open the game in two separate browsers and opt in through **Playtest analytics** in both. Check that the dashboard's online count rises. Close one page, wait 90 seconds and refresh the dashboard. After using the map to pick a room, check that its events appear in the room-selection group. Opting out stops that page's heartbeats and events.

### Data definitions and retention

- **Online sessions** are distinct random session IDs with a heartbeat in the past 90 seconds. A visible page sends a heartbeat every 30 seconds after opt-in.
- **Participating sessions** counts distinct random session IDs from the past seven days. Reloading the page starts a fresh session.
- **Route completion rate and time** include regular runs that have a start event and no room-selection events. Completion is recorded after collecting all three treasures and clearing every room. The game clock pauses while dialogs are open or the page is in the background. The room event table groups events by route type at the time of the action.
- **Retention and access.** A scheduled Worker task removes heartbeats after about one day and game events after about 14 days, plus the wait for the next cleanup. The dashboard returns aggregates. The database stores random IDs, events, rooms and timestamps. Cloudflare uses request IPs to rate-limit writes. The database excludes names, email addresses, device fingerprints and IP addresses.
- **Playtest sample.** Data comes from players who opt in. Use a separate test environment before a class demo and the production environment for real playtests. State the sample and time window when reporting results.

### API and test artifacts

- **Release API snapshot** runs at GitHub Release publication or on demand. It reads the latest formal release and writes the HTTP status, elapsed time, version, publication time and link to the `release-api` artifact. It records a 404 when no formal release exists. It uses GitHub's built-in read-only token.
- **Game tests and Pages** stores the HTML report and failure evidence in `browser-test-evidence`. The game remains playable if the analytics Worker is unavailable.

[GitHub Pages custom workflows](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages) · [GitHub Releases REST API](https://docs.github.com/en/rest/releases/releases#get-the-latest-release) · [Cloudflare D1 migrations](https://developers.cloudflare.com/d1/reference/migrations/)

## 中文

**发布与试玩统计**

### GitHub Pages

1. 在仓库 **Settings → Pages → Build and deployment** 中将 Source 设为 **GitHub Actions**。
2. 通过 PR 将代码合入 `main`。工作流先运行测试，再把整合版发布成 `index.html`，并检查线上游戏与 `stats.html` 可以下载。也可从 Actions 手动运行 `Game tests and Pages`，分支选 `main`。
3. 首次部署成功后，打开 [GitHub Pages 试玩入口](https://sd5913.github.io/No-Idea-project/) 并检查地图。也可以从本次工作流的 `github-pages` 环境打开站点。

本地打包使用 `node scripts/build-pages.mjs`，产物位于 `_site/`。发布回滚通过新的 PR 恢复上一稳定版本的相关改动，再从 `main` 运行工作流。

### 启用试玩统计

游戏在缺少统计配置时仍可离线和在线正常游玩。启用统计前，先与小组和导师确认确实需要采集这些试玩事件。

1. 在团队可管理的 Cloudflare 账户中创建 D1 数据库。复制 `analytics/wrangler.example.toml` 为 `analytics/wrangler.toml`，填入 D1 数据库名称、ID 和实际 Pages 的 origin，例如 `https://sd5913.github.io`。GitHub 项目页的仓库路径不属于 origin。
2. 使用 Wrangler 4.36 或更新的 4.x 版本，从 `analytics/` 执行以下命令。

   ```sh
   npx wrangler@4 login
   npx wrangler@4 d1 migrations apply elemental-journey-playtest --remote
   npx wrangler@4 deploy
   ```

3. 在 GitHub **Settings → Secrets and variables → Actions → Variables** 中创建 `PLAYTEST_API_URL`，值是部署后的 Worker origin。重新运行 Pages 工作流。该值会写入公开 HTML，可直接查看。Cloudflare 登录凭据和 API token 留在账户或 CI Secrets 内，仓库中仅提交示例配置。当前手动部署 Worker，Pages 工作流不需要 Cloudflare token。
4. 用两个独立浏览器打开游戏，在「试玩统计」中各自选择参与。打开看板并验证在线会话数上升。关闭其中一页后，等待 90 秒再刷新。使用地图选关后，查看对应事件是否归入「使用选关」。退出同意后，此页面的心跳和事件停止发送。

### 数据的含义和保留时间

- **在线会话**取最近 90 秒内有心跳的随机会话 ID。参与统计且页面可见时每 30 秒发送一次心跳。它表示选择参与的活跃浏览器会话。
- **参与统计会话**按最近七天的随机会话 ID 去重。每次重新打开整页会开始一个新会话。
- **路线通关率与耗时**只使用有起点记录、且没有选关事件的正常路线局。取得三件宝物并完成全部关卡后记录通关。耗时来自游戏时钟，弹窗打开或切到后台时暂停。关卡事件表按操作发生时的路线类型分组。
- **保留与访问**由 Worker 的计划任务清理。心跳记录最多保留约一天加上等到下次清理的时间，游戏事件约保留 14 天加上等到下次清理的时间。看板只返回汇总数据。数据库保存随机 ID、事件、关卡和时间，不保存姓名、邮箱、设备指纹或 IP。Cloudflare 的限流使用请求 IP 保护写入。
- **试玩样本**来自选择参与的玩家。课堂演示前可用独立环境测试，真实试玩写到正式环境。描述结果时注明参与样本和统计窗口。

### API 与测试产物

- **Release API snapshot** 在 GitHub Release 发布时或手动运行。它读取仓库的最新正式 Release，将状态码、耗时、版本号、发布时间和链接保存为 `release-api` Artifact。无正式 Release 时保留 404 记录。工作流使用 GitHub 内置的只读令牌。
- **Game tests and Pages** 的 `browser-test-evidence` Artifact 保存测试 HTML 报告与失败证据。发布互相独立于试玩统计，Worker 故障时游戏可继续运行。

参考 [GitHub Pages 自定义工作流](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages)、[GitHub Releases REST API](https://docs.github.com/en/rest/releases/releases#get-the-latest-release) 和 [Cloudflare D1 迁移](https://developers.cloudflare.com/d1/reference/migrations/)。
