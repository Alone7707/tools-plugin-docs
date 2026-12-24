# ToolZen Electron 插件文档

基于 Rspress 的 ToolZen 第三方插件开发文档站点。该目录已从桌面端仓库独立，可以单独安装依赖、启动和构建。

```bash
pnpm install
pnpm dev       # http://localhost:9999
pnpm build
pnpm preview
```

站点内容位于 `docs/`。ToolZen 插件商店由 GitHub 仓库 [Alone7707/Toolzen-plugin](https://github.com/Alone7707/Toolzen-plugin) 的 `main` 分支和 GitHub Actions 发布链路维护，不再依赖 ToolZen 后台账号。

本地调试由 ToolZen 客户端动态托管；发布前需要执行 `pnpm build` 验证产物，最终由 GitHub Actions 从插件源码构建版本包并更新 `catalog` 分支。

## 页面范围

- `example.md`：1. 下载插件模板。
- `getting-started.md`：2. 开发。
- `manifest.md`：插件 `manifest.json` 全字段参考。
- `select-plugin.md`：3. 在开发者专区选择插件目录。
- `debugging.md`：4. 调试。
- `build-plugin.md`：5. 构建插件包。
- `release.md`：6. 向 GitHub 插件仓库提交 PR 并发布。
- `api/plugin-api.md`：API 分类总览。
- `api/events.md`、`window.md`、`shortcut.md`、`copy.md`、`input.md`：事件、窗口、快捷键、复制和输入 API。
- `api/file.md`：文件与剪贴板文件 API（读取、扫描、授权、重命名）。
- `api/system.md`、`screen.md`、`user.md`：系统、屏幕和用户 API。
- `api/db.md`、`features.md`：数据存储和动态指令 API。

文档中的接口以 ToolZen 当前客户端实现为快照；发生 API 变更时，应同步更新 API 参考页面。
