# 数据存储

每个插件按 `pluginCode` 获得独立存储命名空间。相同 key 在不同插件之间互不冲突。

## db

`db` 用于保存 JSON 可序列化的数据。

### db.put

```ts
api.db.put(key: string, value: unknown): boolean
```

```js
const saved = api && api.db
  ? api.db.put('draft', { text: text.value, savedAt: Date.now() })
  : false
```

### db.get

```ts
api.db.get<T>(key: string): T | null
```

```js
const draft = api && api.db ? api.db.get('draft') : null
const draftText = draft && typeof draft.text === 'string' ? draft.text : ''
```

### db.remove

```ts
api.db.remove(key: string): boolean
```

```js
if (api && api.db) api.db.remove('draft')
```

## dbStorage

`dbStorage` 保存字符串，语义与浏览器 `localStorage` 相同。

### dbStorage.setItem

```ts
api.dbStorage.setItem(key: string, value: string): void
```

```js
if (api && api.dbStorage) api.dbStorage.setItem('theme', 'dark')
```

### dbStorage.getItem

```ts
api.dbStorage.getItem(key: string): string | null
```

```js
const theme = api && api.dbStorage ? api.dbStorage.getItem('theme') : null
```

### dbStorage.removeItem

```ts
api.dbStorage.removeItem(key: string): void
```

```js
if (api && api.dbStorage) api.dbStorage.removeItem('theme')
```

不要在插件存储中保存密码、访问令牌或其他不必要的敏感信息。

## 文档型数据库（`db.documents`）

需要 `db:documents` 权限。

上面 `db.put/get/remove` 是**同步的键值存储**，适合存一小份配置。数据一多、或者需要并发安全，
就该用这一组：

| | `db.put/get/remove` | `db.documents.*` |
|---|---|---|
| 形态 | 同步 | 异步 |
| 版本控制 | 无 | `_rev`，冲突可见 |
| 批量 | 无 | `bulkDocs` / `allDocs` |
| 单条上限 | 受浏览器 localStorage 限制 | 1 MB |
| 总量上限 | 几 MB | 100 MB |

**为什么老的三个方法不升级成新的**：它们是同步的，而文档型必须走主进程。把 `db.get` 改成异步的话，
老代码 `const v = api.db.get('k')` 会拿到一个 Promise——读不到数据却不报错，比崩溃更难查。

### `_id` 的字符规则

**只能包含字母、数字、`.`、`_`、`-`，长度 1-200。**

`_id` 同时也是磁盘上的文件名。冒号、斜杠、`* ? | " < >` 一律拒——**冒号尤其要注意**：
它是 Windows 上 NTFS 的备用数据流分隔符，`rename` 直接回 `EINVAL`。同一份插件代码在
macOS / Linux 上测得好好的，到 Windows 用户那里会**全部写入失败**。要表达层级用 `.` 或 `-`。

```js
await api.db.documents.put({ _id: 'user.1', name: '张三' })  // ✅
await api.db.documents.put({ _id: 'user:1', name: '张三' })  // ❌ invalid
```

### db.documents.put

```ts
api.db.documents.put(doc: PluginDbDoc): Promise<PluginDbResult>
```

- **新建**：只给 `_id`。同 id 已存在时回 `conflict`（两个实例同时「新建」同一条时，不会有一方静默获胜）。
- **更新**：必须带上上次拿到的 `_rev`。不带或带错一律 `conflict`。

```js
const created = await api.db.documents.put({ _id: 'note.1', text: '第一版' })
// created = { ok: true, id: 'note.1', rev: 'abc123' }

const updated = await api.db.documents.put({ _id: 'note.1', _rev: created.rev, text: '第二版' })
```

### db.documents.get

```ts
api.db.documents.get(id: string): Promise<PluginDbDoc | null>
```

### db.documents.remove

```ts
api.db.documents.remove(target: string | PluginDbDoc): Promise<PluginDbResult>
```

传 id 字符串无条件删；传 `{ _id, _rev }` 时 `_rev` 对不上回 `conflict`
（「确认删的是我读到的那个」）。

### db.documents.bulkDocs

```ts
api.db.documents.bulkDocs(docs: PluginDbDoc[]): Promise<PluginDbResult[]>
```

**逐条独立**：一条失败不影响其它条，结果按入参顺序一一对应。删除用 `{ _id, _deleted: true }`。

```js
const results = await api.db.documents.bulkDocs([
  { _id: 'a.1', n: 1 },
  { _id: 'a.2', n: 2 },
  { _id: 'a.1', _deleted: true }
])
```

### db.documents.allDocs

```ts
api.db.documents.allDocs(filter?: string | string[]): Promise<PluginDbDoc[]>
```

三种形态：省略 = 全部；字符串 = 按 `_id` 前缀；数组 = 按 id 逐个取。结果按 `_id` 升序。

```js
const all = await api.db.documents.allDocs()
const users = await api.db.documents.allDocs('user.')
const picked = await api.db.documents.allDocs(['user.1', 'user.2'])
```

### 冲突处理：`conflict` 是正常分支

收到 `conflict` 说明「你读到的东西已经被别人改过了」。重新 `get`、合并、再写即可。
这正是 `_rev` 的全部意义——让并发写从「静默覆盖」变成「看得见的冲突」。

```js
async function incrementCounter() {
  for (let attempt = 0; attempt < 3; attempt += 1) {
    const doc = await api.db.documents.get('counter')
    const next = { _id: 'counter', count: (doc?.count || 0) + 1 }
    if (doc) next._rev = doc._rev
    const result = await api.db.documents.put(next)
    if (result.ok) return result.rev
    if (result.code !== 'conflict') throw new Error(result.message)
  }
  throw new Error('重试三次仍然冲突')
}
```

## 附件（`db.attachments`）

需要 `db:attachments` 权限。存图片、PDF、导出文件这类二进制，单个上限 10 MB。

### db.attachments.post

```ts
api.db.attachments.post(id: string, data: Uint8Array | ArrayBuffer | number[], type?: string): Promise<PluginDbResult>
```

**只建不改**：同一个 id 已存在时回 `conflict`。典型用法是一次性写入一张图 / 一个导出文件；
允许覆盖就意味着一份已经发给别人的引用可能在背后被换掉。要换内容就换个 id。

```js
const bytes = await api.db.attachments.get('shot.1')
// 存一张图片
await api.db.attachments.post('shot.1', fileBytes, 'image/png')
```

### db.attachments.get / getType / remove

```ts
api.db.attachments.get(id: string): Promise<Uint8Array | null>
api.db.attachments.getType(id: string): Promise<string | null>
api.db.attachments.remove(id: string): Promise<boolean>
```

`remove` 之后可以重建同 id 的附件，配额也会随之回收。

```js
const bytes = await api.db.attachments.get('shot.1')
if (bytes) {
  const url = URL.createObjectURL(new Blob([bytes], { type: await api.db.attachments.getType('shot.1') }))
  img.src = url
}
```

## 存储占用（`db.usage`）

```ts
api.db.usage(): Promise<{ usedBytes: number; limitBytes: number }>
```

**不需要权限**——只是读一个数字，看不到任何内容。写入前先看一眼还剩多少，
比写到一半才发现满了要好。

```js
const { usedBytes, limitBytes } = await api.db.usage()
const remaining = limitBytes - usedBytes
```
