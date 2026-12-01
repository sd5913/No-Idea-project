# 构建与发布工具

在仓库根目录运行 `node scripts/build-pages.mjs`。脚本从 `web-game/` 和 `assets/catalog.json` 生成 `_site/index.html`，同时复制正式版脚本、运行纹理和统计看板。可选的 `PLAYTEST_API_URL` 由 Pages 工作流传入。

标准构建包含 16 个单发音效和获准随游戏公开发布的原始 `BGM_01`。运行 `node scripts/build-pages.mjs --local-audio` 可将相同音频清单和文件生成到独立的 `_site-audio/` 目录。 [音频构建与试听](../assets/audio/README.md#构建)

`release-snapshot.mjs` 由 Release API 工作流运行，记录 GitHub 最新 Release 的响应，生成 `release-api.json`。 [发布指南](../docs/deployment.md)

修改场景的静态图层、背景或特效 PNG 后，安装 `testfolder/` 的 Playwright 与 Chromium，在仓库根目录运行 `node scripts/prepare-web-textures.mjs`，并提交对应的 `web-game/textures/` WebP。正式版构建直接复制这些运行时图，素材预览仍加载分层 PNG。 [测试依赖安装](../testfolder/README.md)
