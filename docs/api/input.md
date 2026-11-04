# 输入

本页讲**插件怎么拿到输入**：打开时带入的文本、进入事件里的载荷。

想**模拟**键盘鼠标（往别的程序里敲字、点鼠标、粘贴内容），看 [模拟操作](/api/simulate)。

## initialText

插件打开时带入的初始文本，没有内容时为空字符串。

```vue
<script setup>
defineProps({
  /** 插件打开时带入的初始文本。 */
  initialText: { type: String, default: '' }
})
</script>
```

## enterAction

描述本次进入插件的功能编码、触发方式和载荷。

```vue
<script setup>
defineProps({
  /** 当前进入动作。 */
  enterAction: { type: Object, default: null }
})
</script>
```

## 处理后续输入

插件保持打开时，新的搜索文本通过 `onPluginEnter` 进入：

```js
const removeEnter = api && api.onPluginEnter
  ? api.onPluginEnter((action) => {
      if (action.type !== 'img') {
        text.value = action.payload || ''
      }
    })
  : null
```

图片进入动作的 `payload` 是 data URL。文件进入动作的 `type` 是 `'file'`：`payload` 是绝对路径用 `\n` 连接的结果，完整路径数组在 `action.files` 里。更多类型见[事件](/api/events)。

文件指令或剪贴板文件规则声明 `extensions` 时，`action.files` 和 `payload` 使用同一份过滤后的路径列表。扩展名匹配忽略大小写，配置后排除文件夹；没有匹配文件时不显示快捷识别入口。省略字段保持原行为，空数组不匹配文件。详细字段与 Markdown 示例见[清单](/manifest#剪贴板文件与快捷识别)。
