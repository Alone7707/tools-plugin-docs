# 事件、类型与错误

## `PluginEnterAction`

```ts
type PluginEnterAction = {
  code: string
  type: 'open' | 'text' | 'regex' | 'over' | 'img' | 'file'
  payload: string
  files?: string[]
}
```

| `type` | 来源 | `payload` |
| --- | --- | --- |
| `open` | 用户直接打开插件 | 通常为空串 |
| `text` | `features[].cmds` 字符串命中 | 搜索框文本 |
| `regex` | 正则指令命中 | 命中文本 |
| `over` | 长度区间命中 | 命中文本 |
| `img` | 图片指令或剪贴板图片 | 图片 data URL |
| `file` | 剪贴板文件候选，或剪贴板持有文件时按插件名打开 | 该入口匹配的绝对路径用 `\n` 连接 |

`code` 是功能编码；没有显式声明时通常为 `main`，剪贴板识别入口使用 `clipboard`。插件应以 `type` 判断是否能把 `payload` 当作文本，`img` 类型不要直接写入文本框。

`type` 为 `file` 时，`files` 是绝对路径数组，`payload` 是同一批路径用 `\n` 连接的结果（留给只读字符串的插件）。两条触发路径：用户点击剪贴板文件候选卡片，以及剪贴板持有文件、插件声明了 `clipboard:read` 时用户按插件名打开插件（此时它是默认进入动作）。

文件指令和剪贴板文件规则配置 `extensions` 后，这两条路径都会按扩展名过滤并排除文件夹。匹配忽略大小写；混合复制时 `files` 与 `payload` 仅包含匹配路径，没有匹配文件时不生成该入口。省略字段保持原行为，空数组不匹配文件。

独立窗口里的进入动作会被**规范化**，不保证仍带 `files`。需要在任何窗口都拿到文件列表的插件，不要依赖 `enterAction.files`，改为调用 `api.readClipboardFiles()`。

`api.readClipboardFiles()` 返回原始列表，不应用入口的 `extensions`；直接调用它时，插件负责过滤支持的格式和目录。

## 取消函数模式

所有 `on...` 监听器都返回取消函数：

```js
/** 订阅主题状态并在组件销毁时移除。 */
function subscribeTheme(api, onTheme) {
  if (!api || !api.onThemeChange) return () => {}
  const removeListener = api.onThemeChange(onTheme)
  // 监听器清理函数。
  return removeListener
}
```

对 `window.toolzen` 的 preload 事件也是同样约定：`onXxx(callback) => () => void`。

## 错误行为

- Electron IPC 失败会由 preload 去掉通道名和包装错误，只保留可读的首行错误信息后重新抛出。
- API 返回 `boolean` 时，`false` 表示动作未完成或被宿主拒绝；不要把它当作异常字符串。
- 剪贴板方法未获得对应权限时不会抛错，读取返回空字符串（`readClipboardFiles` 返回空数组），写入返回 `false`。
- `registerShortcut` 注册不上时不抛错，返回 `false`；原因（写法不合法 / 被占用）写在插件控制台里。
- `screenColorPick` 取消返回 `null`；`api.screenColorPick` 将主进程 `{ sRGBHex }` 转换为 `{ hex }`。
- 原生文件对话框取消时分别返回空数组和空字符串；未声明 `file:dialog` 时不弹框。
- 文件读取接口未声明 `file:read` 时不抛错，返回空信封：`file.scan` 返回 `{ ok: false, code: 'NOT_SUPPORTED', entries: [], errors: [], truncated: false }`，`file.exists` 返回 `{ ok: false, code: 'NOT_SUPPORTED', exists: [...] }`（`exists` 仍是与输入**等长**的 `false` 数组，保持按下标对应），`file.reveal` 返回 `false`，`readClipboardFiles` 返回空数组。
- `file.rename` 未声明 `file:write` 时逐项返回 `results[].ok === false`、`code: 'NOT_SUPPORTED'`，诊断口径 `items[].status` 为 `failed`、`reason` 为 `permission-denied`，整批调用本身不抛错；`file.grant` 则返回 `{ ok: false, granted: [] }`，并把这类路径逐项写进 `rejected`，`reason` 为 `permission-denied`。授权范围之外的源路径不会被改动，只会计入 `not-granted`。
- `file.write` 未声明 `file:write` 时返回 `{ ok: false, code: 'not-granted', message: '需要声明 file:write 权限' }`（注意 `code` 是 `not-granted` 而不是 `NOT_SUPPORTED`，与 `rename` 的信封口径不同）；`file.read` 未声明 `file:read-content` 时返回 `{ ok: false, code: 'invalid', message: '需要声明 file:read-content 权限' }`。两者都只受理本会话已授权集合内的路径，未授权的路径回 `not-granted`。
- `api.ports.list()` 不抛异常，统一返回 `{ ok, ports, code?, message?, requiredPermission? }`：`code: 'unsupported'` 表示客户端版本过低或没有端口枚举接口；`code: 'permission-denied'` 表示插件未声明 `ports:read`，同时带 `requiredPermission: 'ports:read'`；`code: 'failed'` 表示系统命令或底层枚举失败，`message` 保留真实原因。未声明权限时不会调用宿主。
- `api.ports.kill()` 权限不足时返回 `{ ok: false, code: 'permission-denied', requiredPermission: 'ports:kill' }`，不是 `invalid`；`confirmed: true` 仍是硬门槛，渲染层和主进程各校验一次。系统层面的权限拒绝使用 `denied`，进程不存在使用 `not-found`，参数问题使用 `invalid`，老宿主无接口使用 `unsupported`。
- `api.lan.*` 未声明 `lan:discover` 时 `advertise` / `discover` 回 `{ ok: false, code: 'invalid' }`（`discover` 的 `peers` 是空数组），`stop` 回 `false`，一个组播包都不会发出去。组播被网络屏蔽时 `advertise` / `discover` 回 `{ ok: false, code: 'unavailable' }`——这与「搜到 0 个对端」（`ok: true, peers: []`）是**两种不同的含义**，插件应当区别对待。
- `api.lan.getInterfaces` / `scan` / `cancelScan` 是**另一项权限**（`lan:scan`，4 级），未声明时：`getInterfaces` 回空数组，`scan` 回 `{ ok: false, code: 'invalid', devices: [] }`，`cancelScan` 回 `false`；老宿主上这三条通道不存在，也是同样的降级形状，不会抛错。
- `scan` 的失败结果与成功结果**形状一致**（`devices` 恒为数组、`coverage` 恒在），插件可以一套代码解构。`code` 取值：`'ok'`（完整跑完）、`'timeout'`（撞上时长上限，`devices` 是已扫到的部分）、`'cancelled'`（被取消，`devices` 同样是已扫到的部分，但此时 `ok` 为 `false`）、`'invalid'`（参数或网段不合法）、`'too-many'`（并发超过上限或 `requestId` 重入）。
- `scan` 的 `networkId` 必须逐字命中本机某块网卡**当前**的网段（地址与掩码都要对上），否则回 `'invalid'` 且一个包都不发。`coverage.truncated` 为 `true` 说明网段超过 1024 台主机、只扫了前面一段；`coverage.total` 报的是网段实际大小而不是实际取到的条数。
- 在线判定只认 `evidence`：`'port-open'` 或 `'host-rejected'`。**系统 ARP 缓存不参与判定**——`mac` 为空只表示读不到，不代表设备不在线；反过来说，防火墙静默丢弃的设备不会出现在 `devices` 里。
- `api.renderQrCode` 文本为空时回 `{ ok: false, code: 'invalid' }`；文本超出二维码容量时回 `{ ok: false, code: 'failed' }`，不会返回一张扫不出来的图。它不需要权限。
- `file.rename` 的单项失败不会中断整批，每个条目各有 `results[].code` / `items[].status` 和 `reason` / `error`；顶层 `ok` 只在全部成功时为 `true`，`code` 取第一条失败项的错误码；一次调用超过 5000 项会直接报错。
- `file.scan` 遇到不存在的路径也不抛错：该路径进 `errors`，`code` 为 `ENOENT`，不会出现在 `entries` 里，也不影响其他条目的返回。
- `api.network.fetch` 未声明 `network:fetch` 时**直接抛 `TypeError`**（消息点明缺少哪个权限），不会发出请求。
- `api.network.fetch` 的网络失败抛带 `code` 的 `TypeError`（例如 `ENOTFOUND`、`ETIMEDOUT`、`ECONNREFUSED`、`ABORT_ERR`、`EFBIG`）；`init.signal` 触发的中断以 `AbortError` 收尾；浏览器预览等没有主进程的环境抛 `NOT_SUPPORTED`。详见[网络](/api/network)。
- 显示器查询与坐标换算只返回几何信息，不授予截图、窗口移动或文件读写权限。
- 插件入口加载失败会在宿主显示错误和“重新加载”操作，插件本身无法绕过入口校验。

## 与标准浏览器能力的关系

插件可使用标准 `fetch`、DOM、`localStorage` 和 Vue 运行时。插件与宿主共用渲染层上下文，浏览器 `fetch` 因此受同源策略约束：目标服务不返回 CORS 头就会直接失败（报 `Failed to fetch`）。要访问跨域服务（例如用户自建的模型网关）改用 `api.network.fetch()`，请求由宿主主进程发出，不受 CORS 限制，签名与返回值与标准 `fetch` 一致；它需要 `network:fetch` 权限，未声明时抛 `TypeError`。复制文本优先使用 `api.copyText`，因为窗口失焦时浏览器剪贴板策略可能拒绝直接写入。
