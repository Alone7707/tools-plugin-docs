# 规范参考

## 第三方插件交付链路

```text
创建 Vue + Vite 插件工程
  ↓
持续构建 dist，在客户端开发者专区登记调试
  ↓
执行 pnpm build 生成正式 dist 并本地自测
  ↓
向 GitHub 插件仓库提交源码与锁文件 PR
  ↓
GitHub Actions 构建并校验 package.zip
  ↓
发布版本化 Release，并更新 catalog 分支
  ↓
客户端读取公开目录，校验 SHA-256 后安装到本机
  ↓
通过 toolzen-plugin:// 本地协议离线加载
```

插件源码仓库：[Alone7707/Toolzen-plugin](https://github.com/Alone7707/Toolzen-plugin)。商店公开目录位于该仓库的 `catalog` 分支。

## 发布包硬性限制

| 项目 | 限制 |
| --- | --- |
| 文件数量 | 不超过 256 个 |
| ZIP 体积 | 不超过 8 MiB |
| 解压总大小 | 不超过 32 MiB |
| 目录深度 | 不超过 12 层 |
| 入口扩展名 | `.js` 或 `.mjs` |
| 资源扩展名 | `.js`、`.mjs`、`.json`、`.css`、`.html`、`.md`、`.svg`、`.txt`、`.png`、`.jpg`、`.jpeg`、`.webp`、`.gif`、`.ico`、`.woff`、`.woff2`、`.wasm` |
| 路径字符 | 仅允许字母、数字、`_`、`-`、`.`、`/`；禁止绝对路径、`..`、空目录段和重复路径 |
| 版本包 | 已发布版本不可覆盖，代码、清单或资源变化必须递增 `version` |

## 运行时硬约束

- 入口模块必须是原生 ESM，并默认导出 Vue 组件，或使用宿主规定的命名导出。
- 源码可正常从 `vue` 导入 API；模板构建时映射到宿主 `window.Vue`，插件不可重复打包 Vue。
- 插件运行在渲染层，不提供 `require`、`fs`、`electron` 或 `ipcRenderer`。
- `api` 可能为空，必须按能力检测后调用。
- 本地调试插件由客户端在 `127.0.0.1` 临时托管；商店安装的插件保存到本机 `installed-plugins/`，通过 `toolzen-plugin://` 加载。
- 安装在旧版本上的插件打开时优先使用本地副本；商店有新版本时客户端会根据目录版本更新。
- 自定义样式使用 `plugin-` 前缀；宿主标题栏、返回按钮和分离行为由宿主负责。

## 事实来源

运行时契约对应客户端的 `RemotePluginHost` 与 `pluginApi.ts`；发布包校验对应 [Toolzen-plugin](https://github.com/Alone7707/Toolzen-plugin) 仓库的 `.github/scripts/publish-plugins.mjs`；商店目录由 `catalog` 分支的 `index.json` 和版本化静态资源组成。本独立站点记录的是面向插件开发者的公开契约，不承诺内部 IPC 通道稳定。
