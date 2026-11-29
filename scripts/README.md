# 构建与发布工具

在仓库根目录运行 `node scripts/build-pages.mjs`。脚本从 `web-game/` 和 `assets/catalog.json` 生成 `_site/index.html`，同时复制正式版脚本、运行纹理和统计看板。可选的 `PLAYTEST_API_URL` 由 Pages 工作流传入。

`release-snapshot.mjs` 由 Release API 工作流运行，记录 GitHub 最新 Release 的响应，生成 `release-api.json`。 [发布指南](../docs/deployment.md)
