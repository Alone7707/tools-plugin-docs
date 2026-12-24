# Electron Bridge（内部参考）

`window.toolzen` 是 preload 脚本通过 `contextBridge` 暴露给宿主自身页面和内部窗口的桥接对象。它服务于主窗口、插件窗口、开发者专区与若干专用覆盖层，**不是第三方插件 SDK**。

第三方插件代码必须使用组件收到的 `api` prop；只有 [受控插件 API](/api/plugin-api) 中明确列出的方法才构成稳定插件契约。不要把 `window.toolzen` 内部方法写进插件业务代码。

> 本页不再维护完整内部方法清单。当前宿主不再提供旧版账号、开发者申请或插件后台通道；插件商店和发布流程已迁移到 GitHub。内部 bridge 仍可能随客户端版本调整，第三方插件不应依赖。
