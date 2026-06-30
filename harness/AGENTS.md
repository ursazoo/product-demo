# AGENTS.md —— 商品管理后台

> 只写不读代码就不会知道的事。通用编程规范由 ESLint/Prettier/tsc 管，不写在这里。
>
> **本文件是制度层**：定义验收标准、检查流程、不可违反的铁律。不写死具体代码方案——那是 AI 该自己推导的。

## 技术栈

Vue 3 `<script setup>` + TypeScript(strict) + Vite + Tailwind 4 + Pinia + vue-router + shadcn-vue(reka-ui)。包管理器 **pnpm**。图标 lucide-vue-next，toast vue-sonner。路径 `@/` → `src/`。数据用 `src/mock/` 延迟 Promise 模拟，不接后端。

| 命令 | 用途 |
|------|------|
| `pnpm dev` | 开发服 |
| `npx vue-tsc -b` | 类型检查（比 build 快） |
| `pnpm build` | vue-tsc + vite build |
| `pnpm lint` / `pnpm format` | eslint / prettier |

## 目录约定

| 目录 | 放什么 | 注意事项 |
|------|--------|---------|
| `src/components/ui/` | shadcn-vue 组件 | **只调不改** |
| `src/types/` | 领域类型 + 派生计算函数 | — |
| `src/mock/` | 种子数据 + 延迟 API | — |
| `src/stores/` | Pinia setup store | 业务状态唯一来源 |
| `src/views/` | 页面级组件 | — |
| `src/components/` | 业务组件 | — |
| `src/composables/` | 可复用逻辑 | 尚未创建，后续添加时函数以 `use` 开头 |

## 关键业务规则

1. **软删除**：删除 = `deleted` 置 true，列表默认过滤。物理不移除。
2. **派生字段不存**：总库存 = Σ SKU stock、价格区间 = SKU price min~max，实时计算。改 SKU 后全链路同步。
3. **库存两态分开**：0 < 总库存 ≤ 阈值 → "库存紧张"（标红 badge）；总库存 = 0 → "售罄"（红色 destructive badge）。别混。
4. **草稿不计销量**：统计卡"总销量"排除 `status=draft`。
5. **SKU 编码同商品内唯一**：提交前校验。
6. **异步三态**：每个列表必须有 加载(skeleton) / 空态 / 数据 三种状态。

---

## 不可违反的铁律

### 异步路径必须有错误反馈

任何涉及异步操作（API 调用、路由参数加载）的代码路径，**必须**用 try/catch 包裹。失败时必须有可见反馈（toast 报错 / 错误提示），不允许静默卡死在加载态。

> 推论：`onMounted` 里的异步逻辑也是异步路径。

### Vue 响应式中的引用类型必须重新赋值

`ref` 包裹 `Set`、`Map`、`Array` 时，`.add()`、`.delete()`、`.push()`、`.splice()` 等变异方法**不会触发响应式更新**。必须创建新对象后整体重新赋值（如 `selectedIds.value = new Set(selectedIds.value)`）。

### 弹层不被遮挡

任何使用 Teleport / Portal 渲染的弹层（弹窗、下拉菜单、tooltip），必须在浏览器中验证不被 sticky header、其他固定定位元素遮挡。若遮挡，调整层级，不调整位置——弹层就应该是弹层。

---

## 功能完成标准（Definition of Done）

以下**每一项都必须做到**，否则功能不得标记 `passing`。这不是 checklist——是关卡：

1. `pnpm build` 零报错
2. `vue-tsc -b` 零报错
3. 在浏览器中**实际点击操作**核心交互。看代码推断不算
4. 涉及弹层时：在浏览器中验证弹层不被 page header 遮挡
5. 空态 / 边界态有对应 UI（不能白屏或永久骨架屏）
6. 故意触发一个异常，确认有 toast 或错误提示而非静默卡死
7. `tasks.md` 对应验收项全部打勾
8. **在 `PROGRESS.md` 中填写验收记录**（见下方规则）

---

## PROGRESS.md 验收记录规则

`PROGRESS.md` 不是已完成列表。每个功能标记 passing 时，条目下**必须包含至少一行具体验证证据**：

```
### 功能 N：XXX — passing
- build: ✅
- 浏览器验证: [具体做了什么、观察到什么结果]
```

**无效的验收记录（出现即视为未验证）**：
- 只有 `[x] 功能名`，下面没有任何验证记录
- 写"已验证""测试通过"等无具体内容的空话
- 没有打开浏览器、仅凭读代码就填写

**有效范例**：
- "打开 /products，确认 8 条商品正常渲染，skeleton 在加载期间可见"
- "点击新建商品按钮，弹窗打开；点击分类下拉，全部 5 个选项可见可点"
- "从列表点击商品名，成功跳转到 /products/p001，详情页数据正确展示"
- "选中分类=电子产品后列表只显示 4 条，再选状态=草稿后列表进一步过滤"

---

## 已知陷阱

### shadcn-vue
- **Checkbox**：批量选择场景下响应式脱节。列表全选/单选用原生 `<input type="checkbox">`。
- **Dialog**：未安装。弹窗用手写 `<Teleport to="body">` + 遮罩层。
- **Select**：Portal 渲染的 `SelectContent` 可能与 sticky header 层级冲突。做完后必须在浏览器中验证下拉不被遮挡。
- **未安装的组件**：`Textarea` 未安装。如需新增 shadcn 组件，先 `npx shadcn-vue add <name>`。

### Vue 响应式
- 见上方铁律「引用类型必须重新赋值」。

---

## 启动与工作流程

1. **启动前必读**：`PROGRESS.md` → `tasks.md` → 再动手
2. **WIP=1**：同时只做一个任务
3. **做完后**：
   a. 跑 `pnpm build` 确认零报错
   b. 启动 `pnpm dev`，浏览器中实际操作验证
   c. 在 `PROGRESS.md` 中**填写具体验收记录**（做了什么 + 观察结果）
   d. 在 `tasks.md` 中打勾对应验收项
   e. 状态改 `passing`，再开下一个
4. **踩到新坑**：补充到本文件「已知陷阱」部分

## 权限边界

- **免问**：读文件、`vue-tsc -b`、`pnpm dev`/`build`/`lint`/`format`、在约定目录加代码
- **先问**：装新依赖、改 `vite.config.ts`/`tsconfig*`/`package.json` 脚本
- **绝不**：改 `src/components/ui/` 源码、物理删数据
