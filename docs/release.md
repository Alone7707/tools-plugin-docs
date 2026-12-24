# 6. 提交到 GitHub 发布

完成开发和本地调试后，向 [ToolZen 插件仓库](https://github.com/Alone7707/Toolzen-plugin) 提交 PR。插件商店不依赖 ToolZen 开发者后台，发布、审核和版本记录都在 GitHub 完成。

## 准备插件目录

在插件仓库根目录放置一个独立的插件目录，至少包含：

```text
Toolzen-plugin/
└── my_plugin/
    ├── manifest.json
    ├── package.json
    ├── pnpm-lock.yaml（或 package-lock.json）
    ├── vite.config.js
    ├── src/
    ├── README.md
    └── icon.png（如清单引用）
```

插件目录名作为 `sourceDir` 发布。`manifest.json` 的 `code` 全仓库唯一，`version` 使用 `X.Y.Z` 三段式版本号。已发布版本不可覆盖；修改代码、资源或清单时必须递增 `version`。

## 提交 PR

1. Fork [Alone7707/Toolzen-plugin](https://github.com/Alone7707/Toolzen-plugin)，或从仓库创建分支。
2. 将插件源码、清单、构建配置、README 和依赖锁文件提交到独立顶层目录。
3. 向 `main` 发起 Pull Request，说明插件用途、权限、兼容性声明和验证结果。
4. Pull Request 会触发构建校验；维护者会审核代码与权限。详细贡献说明见仓库的 [CONTRIBUTING.md](https://github.com/Alone7707/Toolzen-plugin/blob/main/CONTRIBUTING.md)。

提交 PR 时不要提交 `node_modules`、`dist`、本地缓存、日志或手动制作的 ZIP。

## 自动发布会发生什么

```text
main 更新
  ↓
GitHub Actions 读取插件目录与锁文件
  ↓ 构建 dist 并校验 manifest / 文件限制
发布 plugin-<code>-v<version> Release（package.zip）
  ↓
更新 catalog 分支的 index.json 与版本化静态资源
  ↓
客户端商店读取目录，校验大小和 SHA-256 后安装
```

- 版本化 ZIP 发布在 `plugin-<code>-v<version>` Release 的 `package.zip`。
- `catalog` 分支保存 `index.json` 和 `assets/<code>/<version>/...`，供客户端和官网读取。
- 客户端安装时下载完整插件包，按目录中的 `sizeBytes` 和 `sha256` 校验后保存到本地 `installed-plugins/`，后续从本地 `toolzen-plugin://` 加载，离线也可使用。
- 已安装旧版本的用户在客户端启动或网络恢复时，后台任务会发现目录中的新版本并下载替换本地版本；插件打开时优先使用本机副本。

## 发布前会校验什么

GitHub Actions 会读取构建后的 `dist`，校验：

- `manifest.json` 包含有效的 `code`、`name`、`version`、`description`、`author`、`entry`、`runtime`、`category`；
- `entry` 指向包内真实存在的 `.js` / `.mjs` 文件；
- 文件数量不超过 256 个，解压总大小不超过 32 MiB，ZIP 不超过 8 MiB，路径不超过 12 层；
- 资源路径和扩展名符合客户端安装白名单；
- 图标、截图等相对资源存在于包内；
- 同一版本已发布时包内容不可变化，否则必须提高版本号。

`permissions` 必须与实际行为一致；需要旧客户端拦截的能力请正确填写 `requires` / `optional` / `minApiLevel`，详见[版本与兼容性](/compatibility)和[权限与能力矩阵](/permissions)。例如整个插件依赖端口枚举时，应声明 `minApiLevel: 9`、`requires: ["ports:read"]`；结束进程能力可作为 `optional: ["ports:kill"]` 或按需声明。`permissions` 中必须同时声明实际调用的 `ports:read` / `ports:kill`。

## 审核与用户更新

维护者会在 PR 中检查功能说明、权限声明、入口安全、剪贴板规则和数据处理方式。修改 PR 时继续提交到同一分支；合并到 `main` 后自动构建并发布新目录。

如果用户仍停留在旧版本，客户端会按商店目录中的版本号执行更新；旧版本插件若调用自己未声明的权限，宿主会返回 `permission-denied`，并在消息中提示更新或重新安装插件。
