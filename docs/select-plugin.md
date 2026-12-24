# 3. 选择插件

代码开发完成后，先运行 `pnpm dev` 或 `pnpm build` 生成 `dist`，再在 ToolZen 客户端登记该目录，让客户端生成本地调试入口。

## 打开开发者专区

打开 ToolZen「设置」，点击侧栏的「开发者专区」。开发者专区会以独立窗口打开，不需要申请开发者账号或登录 ToolZen 后台。

![开发者专区](/images/developer-zone.png)

## 选择插件目录

在开发者专区点击「选择 dist 目录」，选择包含构建产物 `manifest.json` 的 `dist` 目录；也可以把 `dist` 目录或其中的 `manifest.json` 拖到窗口任意位置。

```text
my_plugin/
└── dist/
    ├── manifest.json
    └── index.js
```

选择的目录必须满足：

- `manifest.json` 位于所选 `dist` 目录根部。
- `manifest.entry` 指向 `dist` 内真实存在的 `.js` 或 `.mjs` 文件。
- 入口是原生 ESM，并默认导出 Vue 组件。
- 不依赖 Node.js、Electron 主进程或 `require`。

登记成功后，客户端会显示插件名称、编码、版本和本地托管状态。这里的本地入口仅供当前电脑调试，不要把本地地址写入发布清单。

## 兼容字段覆盖

调试插件的 `manifest.json` 是本地插件记录的唯一来源。重新登记或自动重载时，`permissions`、`requires`、`optional`、`minApiLevel` 会以调试清单为准整体覆盖；同编码旧安装记录的残留字段不会保留。

## 进入下一步

插件登记成功后，进入[4. 调试](/debugging)，打开插件并验证修改后的代码。
