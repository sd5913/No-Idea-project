# Playtest Analytics

[English](#english) · [中文](#中文)

## English

`worker.mjs` receives sessions and room events from players who opt in. `migrations/0001_playtest.sql` creates the Cloudflare D1 schema. Fill in a local copy of `wrangler.example.toml` before deploying. [Bindings, environment variables and retention](../docs/deployment.md#enable-playtest-analytics)

`stats.html` ships with the release. Configure `PLAYTEST_API_URL` at deployment. The project test command runs the analytics tests against an in-memory SQLite database. [Test guide](../testfolder/README.md)

## 中文

**试玩统计**

`worker.mjs` 接收选择参与的会话及关卡事件，通过 `migrations/0001_playtest.sql` 初始化 Cloudflare D1。填写 `wrangler.example.toml` 的本地副本后部署。具体绑定、环境变量和保留规则见 [部署指南](../docs/deployment.md)。

`stats.html` 随正式版发布，部署时读取 `PLAYTEST_API_URL` 配置。本地测试通过项目测试命令运行，使用内存 SQLite。 [测试说明](../testfolder/README.md)
