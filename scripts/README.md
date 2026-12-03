# Build and Release Tools

[English](#english) · [中文](#中文)

## English

Run `node scripts/build-pages.mjs` from the repository root. It uses `web-game/` and `assets/catalog.json` to generate `_site/index.html` and copies the release scripts, runtime textures and analytics dashboard. The Pages workflow passes the optional `PLAYTEST_API_URL`.

The standard build includes 16 one-shot sound effects and the original `BGM_01`, which has approval for public release with the game. The `--local-audio` flag packages the same audio manifest and files into the separate `_site-audio/` directory. [Audio build and listening guide](../assets/audio/README.md#build)

Both builds include the five approved V2.2 cutscenes. The local build's `_site-audio/review.html` lets reviewers replay any cutscene on its own.

The build prints a 32-character hexadecimal version. It computes each packaged file's SHA-256, sorts the files by relative path, hashes the list of paths and digests, then takes the first 128 bits. It includes the entry HTML before version injection, so changes to runtime data, `PLAYTEST_API_URL`, scripts, styles, templates or assets affect the version. Git, directory location and file timestamps have no effect. The local build also hashes its review page and scripts, so it has a distinct version.

The entry point exposes the version through `game-build` metadata and `game-data.buildVersion`. Scripts, styles, preloads, WebP and PNG images, and audio share the same `?v=` parameter. Both packages run over HTTP or directly from a local file when the output directory is kept intact. [Deployment and cache verification](../docs/deployment.md#github-pages)

`node scripts/verify-pages.mjs --describe _site` prints the entry version and key file SHA-256 hashes for deployment verification.

The Release API workflow runs `release-snapshot.mjs` to record the latest GitHub Release response in `release-api.json`. [Deployment guide](../docs/deployment.md)

After changing static room layers, backgrounds or effect PNGs, install Playwright and Chromium for `testfolder/`. Run `node scripts/prepare-web-textures.mjs` at the repository root and commit the corresponding WebPs in `web-game/textures/`. The release copies these runtime files directly, while asset previews still load layered PNGs. [Test dependency setup](../testfolder/README.md)

Repeat `--room=world/room` to update only the specified rooms. After revising the i05/i06 cave boundary, for example, run `node scripts/prepare-web-textures.mjs --room=ice/i05 --room=ice/i06`. The script still reads the neighbouring rooms' source images to compute the seams.

## 中文

**构建与发布工具**

在仓库根目录运行 `node scripts/build-pages.mjs`。脚本从 `web-game/` 和 `assets/catalog.json` 生成 `_site/index.html`，同时复制正式版脚本、运行纹理和统计看板。可选的 `PLAYTEST_API_URL` 由 Pages 工作流传入。

标准构建包含 16 个单发音效和获准随游戏公开发布的原始 `BGM_01`。运行 `node scripts/build-pages.mjs --local-audio` 可将相同音频清单和文件生成到独立的 `_site-audio/` 目录。 [音频构建与试听](../assets/audio/README.md#构建)

两种构建都接入获批的五段 V2.2 过场。独立审阅页位于本地构建的 `_site-audio/review.html`，可重复播放任意一段。

构建会输出 32 个十六进制字符。构建器对实际打包内容逐文件计算 SHA-256，按相对路径排序，再对路径和摘要列表计算 SHA-256 并取前 128 位。入口 HTML 以注入版本前的内容计入，因此有效运行数据、`PLAYTEST_API_URL`、脚本、样式、模板和资源改动都会影响版本。计算与 Git、目录位置或文件时间无关。本地构建还计入独立审阅页及脚本，因此有自己的版本号。

入口通过 `game-build` 元数据和 `game-data.buildVersion` 暴露版本。脚本、样式、预加载、WebP、PNG 和音频使用相同的 `?v=`。两种构建均可通过 HTTP 或直接打开本地文件，保留完整目录即可。 [发布与缓存验收](../docs/deployment.md#github-pages)

`node scripts/verify-pages.mjs --describe _site` 可输出供发布验证使用的入口版本与关键文件 SHA-256。

`release-snapshot.mjs` 由 Release API 工作流运行，记录 GitHub 最新 Release 的响应，生成 `release-api.json`。 [发布指南](../docs/deployment.md)

修改场景的静态图层、背景或特效 PNG 后，安装 `testfolder/` 的 Playwright 与 Chromium，在仓库根目录运行 `node scripts/prepare-web-textures.mjs`，并提交对应的 `web-game/textures/` WebP。正式版构建直接复制这些运行时图，素材预览仍加载分层 PNG。 [测试依赖安装](../testfolder/README.md)

只需更新指定房间时可重复传入 `--room=世界/房间`。例如修订 i05/i06 的洞口分界后，运行 `node scripts/prepare-web-textures.mjs --room=ice/i05 --room=ice/i06`。脚本仍使用相邻关卡源图计算有效接缝。
