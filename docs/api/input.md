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
