# 模拟操作

模拟键盘与鼠标，以及把内容粘贴进用户在用的其它程序。

这一组是**唯一能操作操作系统输入设备**的能力，调用时按键与鼠标事件是真的发到系统上的。
所以它和别的 API 有几处不同，下面每条都是契约、不是建议。

::: warning 需要权限
| 能力 | 管什么 |
|---|---|
| `input:simulate` | 模拟按键、移动鼠标、点击、逐字输入、把文件拖出去 |
| `input:paste` | 把文本 / 文件 / 图片粘贴进外部程序 |

**两项刻意分开**：前者只是「往当前焦点发事件」，用户能看见、能打断；后者会**改写用户剪贴板**
并把焦点从宿主交还给别的程序，它能让一段内容凭空出现在用户没预期的应用里。
:::

## 结果形状

所有方法都**不抛错**，统一返回：

```ts
type InputResult = {
  ok: boolean
  code?: 'invalid' | 'unsupported' | 'no-target' | 'no-focus' | 'failed'
  message?: string
}
```

| `code` | 含义 | 插件该怎么做 |
|---|---|---|
| `invalid` | 参数不合法（键名不认识、坐标不是数字、文本为空等） | 修正调用，或提示用户 |
| `unsupported` | 当前环境不支持（原生模块没加载上、老客户端没这条通道） | 隐藏相关入口 |
| `no-target` | 没有可粘贴的目标窗口 | 提示用户「先在别的程序里操作，再唤起插件」 |
| `no-focus` | **交还焦点失败，为了不盲打而中止** | 提示用户目标程序可能已关闭 |
| `failed` | 执行过程中出错 | 展示 `message` |

## isAvailable

当前环境是否支持输入模拟。**不需要权限**。

```ts
await api.input.isAvailable() // => boolean
```

原生模块在部分环境加载不上（平台缺依赖、打包漏带二进制）。先用它问一句，
把入口藏起来，比等用户点了才报一句看不懂的错误好。

```js
if (await api.input.isAvailable()) {
  // 显示模拟相关的按钮
}
```

## 模拟按键

```ts
api.input.tapKey(key: string, modifiers?: string[]): Promise<InputResult>
```

**键名**沿用 uTools 那一套小写短名：

| 类别 | 可用键名 |
|---|---|
| 修饰键 | `ctrl` / `shift` / `alt` / `command`（等价 `cmd` / `meta` / `win` / `super`） |
| 编辑导航 | `enter` / `tab` / `space` / `esc` / `backspace` / `delete` / `insert` / `home` / `end` / `pageup` / `pagedown` |
| 方向键 | `up` / `down` / `left` / `right` |
| 单个字母数字 | 直接写 `'v'` / `'5'` |
| 符号 | `-` `=` `[` `]` `\` `;` `'` `,` `.` `/` `` ` `` |
| 功能键 | `f1` … `f24` |
| 小键盘 | `numpad0` … `numpad9` |
| 其它 | `capslock` / `numlock` / `scrolllock` / `pause` / `printscreen` / `menu` |

```js
// Windows / Linux 粘贴
await api.input.tapKey('v', ['ctrl'])

// macOS 粘贴
await api.input.tapKey('v', ['command'])

// 保存
await api.input.tapKey('s', ['ctrl'])
```

**一项修饰键认不出来就整次拒绝**，不是「跳过坏的那个」——半个组合键比不按更糟：
用户以为按了 Ctrl+V，实际只按了 V，一个 `v` 就敲进他的文档。

不管成功失败，宿主都保证按键被松开。底层卡住时会强制 release，不会把某个键按死在用户机器上。

## 鼠标

```ts
api.input.moveMouse(x: number, y: number): Promise<InputResult>
api.input.click(x?: number, y?: number): Promise<InputResult>
api.input.doubleClick(x?: number, y?: number): Promise<InputResult>
api.input.rightClick(x?: number, y?: number): Promise<InputResult>
```

坐标是**物理像素**，与 `api.getCursorScreenPoint()` 同一套（多显示器下负坐标合法）。

| 规则 | 说明 |
|---|---|
| 坐标要么都给、要么都不给 | 不给就在当前鼠标位置点；只给一个会被拒 |
| 只接受真正的数字 | `'100'` 这种字符串会被拒。坐标上的宽容转换等于把写错的调用变成「鼠标飞到左上角点了一下」 |
| 移动 + 点击合成一次调用 | 比分开两次更稳，中间不会出现「移过去了但还没点」的可见中间态 |

```js
// 在指定位置点一下
await api.input.click(400, 300)

// 在当前鼠标位置双击
await api.input.doubleClick()
```

## 逐字输入

```ts
api.input.typeText(text: string): Promise<InputResult>
```

**只支持 ASCII 可打印字符**（外加换行与制表符）。

| 限制 | 原因 |
|---|---|
| 中文、Emoji 一律拒 | 没有对应的物理键，底层打不出来；中文输入法还会截走字符键，把 `z` 变成 `z'`、`1` 变成「啊」 |
| 检测到非 ASCII **直接拒绝** | 不「尽力打出一部分」——半截内容比不打更糟 |
| 长度上限 500 字符 | 逐字符模拟，几千字会占用用户机器好几秒，期间键盘都被占着 |

需要 Unicode 请用 [`input.paste.text`](#粘贴文本文件图片)，那条路走剪贴板，对中文、Emoji、多行完全可靠。

保留这条接口的理由：有些程序（终端、密码框）**不接受粘贴，只接受按键**。

```js
// 终端里逐字敲一条命令
await api.input.typeText('ls -la')

// 中文会被拒：{ ok: false, code: 'invalid', message: '逐字输入只支持 ASCII…' }
await api.input.typeText('你好')
```

## 拖拽文件

```ts
api.input.startDrag(paths: string[]): Promise<InputResult>
```

把文件拖出插件窗口，交给别的程序。

::: danger 必须在真实的 dragstart 里调用
```js
function onDragStart(event) {
  event.preventDefault()   // 必须先取消默认行为
  api.input.startDrag(['C:\\path\\to\\file.txt'])
}
```

Electron 的拖拽只有「文件交给系统」这一半，真正的拖动由系统在**鼠标按住**的状态下完成。
不在真实鼠标事件里调用，就什么都不会发生，也不报错。
:::

## 粘贴进外部程序

```ts
api.input.paste.text(text: string): Promise<InputResult>
api.input.paste.files(paths: string[]): Promise<InputResult>
api.input.paste.image(source: string | Uint8Array | number[]): Promise<InputResult>
```

这一组不是「往当前焦点发按键」，而是**一整套交接**：

1. 收起宿主窗口；
2. 把系统焦点交还给**用户唤起宿主之前正在用的那个程序**；
3. **复核交还是否真的成功**；
4. 才模拟粘贴（借剪贴板，粘完立刻写回原内容）。

### 为什么必须复核焦点

隐藏窗口时 **Windows 不会自动把焦点还给上一个窗口**——实测会落到桌面或终端上。
这时若直接模拟 Ctrl+V，内容会打进一个用户完全没预期的窗口里，比「什么都没粘上」糟糕得多。

所以宿主在**主窗口显示之前**就记下了当时的系统前台窗口句柄，粘贴时用它还回去，并复核结果。
交还失败时一律回 `code: 'no-focus'` 并**中止**。

### 会临时改写剪贴板

`paste` 借剪贴板才能把 Unicode 内容送出去，所以会先存原值、粘完恢复。

唯一保不住的情况是目标程序**异步**读取剪贴板（少数应用会延迟到下一次事件循环），
那属于目标程序的行为。

### 用法

```js
// 文本
await api.input.paste.text('来自 ToolZen 的内容')

// 文件（不存在的路径会被剔除）
await api.input.paste.files(['C:\\a.pdf', 'C:\\b.png'])

// 图片：路径 / data URL / 字节数组三选一
await api.input.paste.image('C:\\shot.png')
await api.input.paste.image(dataUrl)
await api.input.paste.image(await api.readClipboardImage()) // 若返回字节
```

没有可用目标窗口时回 `code: 'no-target'`。典型原因：用户直接从启动器打开插件，
之前没在任何外部程序里操作过。

## 平台现状

三个平台都有实现，但**只有 Windows 做过端到端实测**：

| 平台 | 状态 |
|---|---|
| Windows | 完整验证（含焦点交接与粘贴落点） |
| macOS | 实现完整，但未经真机验证。需要用户在「系统设置 → 隐私与安全性 → 辅助功能」里授权本应用 |
| Linux | 实现完整，但未经真机验证。Wayland 下可能被拒绝 |

拿不准时先用 `api.input.isAvailable()` 问一句。

## 完整示例

```vue
<script setup>
import { ref } from 'vue'

defineProps({
  api: { type: Object, default: null }
})

const message = ref('')

/** 先把结果告诉用户，再决定要不要继续。 */
async function pasteIntoApp() {
  const result = await api.input.paste.text('由 ToolZen 插件写入的内容')
  if (!result.ok) {
    // 按 code 走不同的提示：no-target / no-focus 是用户能自己解决的
    message.value = result.message || '粘贴失败'
    return
  }
  message.value = '已粘贴'
}

/** 只在支持的环境里显示入口。 */
const supported = ref(false)
void (async () => { supported.value = await api.input.isAvailable() })()
</script>

<template>
  <main class="plugin-paste">
    <button v-if="supported" @click="pasteIntoApp">粘贴到刚才的程序</button>
    <p v-else>当前环境不支持输入模拟</p>
    <p v-if="message">{{ message }}</p>
  </main>
</template>
```
