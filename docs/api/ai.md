# AI 能力

> **ToolZen 平台 AI 已停用。** 客户端不再提供统一模型、平台账号额度或 `api.ai()` 模型调用；插件需要 AI 能力时，应使用自己的服务商配置和 `api.network.fetch()`，或使用纯本地逻辑。

## 兼容入口

为了不让历史插件直接崩溃，当前宿主仍保留以下兼容行为：

| 接口 / 能力 | 当前行为 |
| --- | --- |
| `api.ai(options, callback)` | 返回一个带 `abort()` 的 rejected Promise，错误消息为「ToolZen 平台 AI 已停用，请使用插件自己的模型配置」 |
| `api.allAiModels()` | 固定返回空数组 `[]`，不再列出平台模型 |
| `api.hasCapability('ai:chat')` | 返回 `false`；`ai:chat` 已从宿主能力清单移除，不再属于 apiLevel 8 |
| manifest `requires: ["ai:chat"]` | 宿主会在打开前拦截旧插件，并提示「此插件依赖已停用的 ToolZen 平台 AI，请等待插件适配自定义服务商」 |

不要再把 `ai:chat` 写入新插件的 `permissions`、`requires` 或 `optional`。使用旧平台 AI 的插件应移除该依赖，按下面的方式接入自己的模型服务。

## 使用自己的模型服务

第三方插件可以在自己的设置界面中配置服务商、地址、模型和密钥，并通过以下方式保存与调用：

- 普通配置项放入 manifest 的 `config`，用户覆盖值由宿主保存。
- 需要保存较长配置或本地数据时使用 `api.db.documents.*`（需要 `db:documents`）；不要在 `config` 中放数组、对象或密钥。
- 跨域请求使用 `api.network.fetch()`（需要 `network:fetch`），请求由宿主主进程代发，不受浏览器同源策略限制。
- 目标服务支持 CORS 时也可以使用浏览器 `fetch`，但它在渲染层执行，跨域会被拒绝。

```js
// manifest: "permissions": ["network:fetch"]
const response = await api.network.fetch('https://api.example.com/v1/chat/completions', {
  method: 'POST',
  headers: [['Content-Type', 'application/json'], ['Authorization', 'Bearer ' + apiKey]],
  body: JSON.stringify({
    model,
    messages: [{ role: 'user', content: text }]
  })
})

if (!response.ok) {
  api.toast(`模型请求失败：${response.status} ${response.statusText}`)
  return
}

const data = await response.json()
const content = data?.choices?.[0]?.message?.content || ''
```

不同服务商的请求格式、流式响应和错误码由插件自己处理；ToolZen 不再提供平台账号登录、额度池或统一计费。插件应在界面中说明请求发往的服务、保存了哪些配置，并给用户明确的停止、重试和清除配置入口。

## `ai:tools` 与 `api.registerTool`

宿主仍保留 `ai:tools` 能力（apiLevel 8）和 `api.registerTool(definition, handler)` 注册接口，用于把插件能力注册为宿主 AI 运行时可调用的工具。它不代表插件获得了模型调用能力，也不能替代 `api.ai()`。

```js
api.registerTool(
  {
    name: 'search_notes',
    description: '在用户的本地笔记里搜索关键词，返回匹配的标题与摘要。',
    parameters: {
      type: 'object',
      properties: { keyword: { type: 'string', description: '搜索关键词' } },
      required: ['keyword']
    }
  },
  async ({ arguments: args }) => {
    return searchLocalNotes(String(args.keyword)).slice(0, 5)
  }
)
```

- 需要 `permissions: ["ai:tools"]`；未声明权限或 `definition.name` / `description` 为空时返回 `false`。
- `handler` 的返回值会转成字符串作为工具结果；结果过长时会被截断。模型传入的参数不可信，插件仍需校验。
- 工具名在单个插件内唯一；插件退出时自动注销。
- 平台 AI 停用后，不要假设宿主一定有模型会调用这些工具；插件自己的 AI 功能应直接调用自己配置的服务商。

## 老客户端与迁移建议

在旧客户端上，`api.ai` / `api.allAiModels` 可能不存在。迁移代码请先做存在性判断，并把平台 AI 当作不可用：

```js
const hasPlatformAi = typeof api?.ai === 'function'
  && typeof api?.hasCapability === 'function'
  && api.hasCapability('ai:chat')

if (!hasPlatformAi) {
  // 展示自己的模型配置界面，或使用本地规则功能
}
```

- 不要把平台密钥、账号令牌写入插件包或本地存储。
- 不要在循环或后台空转中调用模型服务；为用户提供取消和超时。
- 旧插件若必须依赖平台 AI，应提升版本并迁移到自有服务商；仅修改 manifest 不能恢复已经停用的平台模型接口。
