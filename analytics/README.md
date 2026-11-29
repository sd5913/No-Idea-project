# 试玩统计

`worker.mjs` 接收选择参与的会话及关卡事件，通过 `migrations/0001_playtest.sql` 初始化 Cloudflare D1。填写 `wrangler.example.toml` 的本地副本后部署。具体绑定、环境变量和保留规则见 [部署指南](../docs/deployment.md)。

`stats.html` 随正式版发布，部署时读取 `PLAYTEST_API_URL` 配置。本地测试通过项目测试命令运行，使用内存 SQLite。 [测试说明](../testfolder/README.md)
