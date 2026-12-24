# 5. 构建插件包

本地调试通过后，在插件工程根目录执行正式构建：

```bash
pnpm build
```

构建会清空旧的 `dist`，重新生成客户端调试和发布校验使用的插件包：

```text
my_plugin/
└── dist/
    ├── manifest.json
    ├── README.md
    ├── icon.png
    └── index.js
```

## 构建前检查

- 更新 `manifest.json` 中的 `version` 和 `changelog`。
- 确认 `manifest.entry` 为构建产物中真实存在的 `.js` 或 `.mjs` 文件，例如 `index.js`。
- 确认 `permissions` 只包含插件实际使用的能力。
- 用到了较新的宿主能力时，检查 `minApiLevel`、`requires`、`optional` 是否与实现一致，详见[版本与兼容性](/compatibility)。
- 确认图标、截图和页面引用的包内资源都已随构建复制到 `dist`。
- 保存全部 `.vue`、`.js`、清单、README 和依赖锁文件。

## 发布包范围

GitHub Actions 会使用插件目录里的锁文件安装依赖、执行构建，并把 `dist` 打成 `package.zip`。提交 PR 时提交源码、`manifest.json`、构建配置、README、图标、依赖锁文件和必要资源即可；不要提交 `node_modules`、`dist`、本地日志或手动制作的 ZIP。

各版本的体积、路径和扩展名限制见[规范参考](/reference)。

构建完成后，进入[6. 提交到 GitHub 发布](/release)。
