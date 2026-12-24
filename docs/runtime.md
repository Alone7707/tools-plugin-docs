# 运行模型与目录结构

## 加载流程

```text
GitHub catalog
  ↓ 读取 index.json 中的版本、entryUrl、package.zip、sizeBytes、sha256
客户端安装
  ↓ 下载完整插件包并校验大小与 SHA-256
本地 installed-plugins/
  ↓ 解包后保存入口、图标、README 与资源
打开插件
  ↓ toolzen-plugin://... 本地协议
import 入口模块
  ↓ 取 mod.default
defineAsyncComponent 挂载 Vue 组件
  ↓ props: config / initialText / enterAction / api
```

商店插件安装后以本地完整包运行，不依赖每次打开时重新下载源码；断网或客户端重启后仍可使用。目录中的 `version` 是更新判定依据，发布新代码必须递增版本号。

## 入口组件契约

| prop | 类型 | 说明 |
| --- | --- | --- |
| `config` | `Record<string, string \| number \| boolean>` | manifest 默认配置与用户覆盖值合并后的结果 |
| `initialText` | `string` | 搜索词、剪贴板识别文本或跳转载荷；没有时为空串 |
| `enterAction` | `PluginEnterAction \| null` | 最近一次进入动作；包含 `code`、`type`、`payload`，文件进入动作还带 `files` |
| `api` | `ToolZenPluginApi \| null` | 当前插件实例的受控宿主 API；浏览器直开预览时可能为空 |

`api.getWindowType()` 可区分主窗口、独立窗口和悬浮窗，返回 `'main'` / `'detach'` / `'float'`。`api.isDev()` 可判断当前是否通过开发者专区本地调试。

## 开发目录与发布目录

```text
my_plugin/
├── manifest.json
├── package.json
├── vite.config.js
├── src/                # .vue 与 .js 开发源码
└── dist/               # 客户端本地调试和发布打包的输入
    ├── manifest.json   # 必需：元数据和运行配置
    ├── README.md       # 可选：说明文档
    ├── icon.svg        # 可选：清单引用的图标
    └── index.js        # 必需：构建后的 ESM Vue 入口
```

GitHub Actions 会把 `dist` 打成 `package.zip`。发布/安装限制：最多 256 个文件，ZIP 不超过 8 MiB，解压总大小不超过 32 MiB，路径最多 12 层。扩展名必须属于 `.js`、`.mjs`、`.json`、`.css`、`.html`、`.md`、`.svg`、`.txt`、`.png`、`.jpg`、`.jpeg`、`.webp`、`.gif`、`.ico`、`.woff`、`.woff2`、`.wasm`。

## 宿主标题栏

主窗体顶部标题栏由宿主负责，包含插件图标、插件名、返回启动器、拖动和双击分离。插件只通过 `api.setSubtitle()` 设置副标题，通过 `api.setDetachPayload()` 提供分离时的载荷。不要自绘标题栏，也不要写 `-webkit-app-region: drag`。

## 安全边界

插件与宿主处于同一渲染进程，不是 iframe 沙箱。不要将插件代码视为可信主进程代码，也不要把用户数据发送到未在说明中披露的服务。

权限声明支持 `clipboard:read`、`clipboard:write`、`clipboard:write-files`、`network:fetch`、`file:dialog`、`file:read`、`file:read-content`、`file:write`、`system:shell`、`schedule:request`、`lan:discover`、`lan:scan`、`screen:capture`、`feature:dynamic`、`feature:mainpush`、`ai:tools`、`ports:read`、`ports:kill`、`input:simulate`、`input:paste`、`db:documents`、`db:attachments`。声明应与实际行为一致。

正因为插件和宿主共用这个渲染层上下文，插件里的浏览器 `fetch` 受同源策略约束：目标服务不返回 CORS 头就会直接失败。跨域请求要走 `api.network.fetch()`，由宿主主进程代发，不受 CORS 限制。详见[网络](/api/network)。
