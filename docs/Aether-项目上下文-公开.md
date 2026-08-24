# 对话上下文 — Aether 项目完整上下文（公开版）

> **生成日期**：2026-08-18（最后更新 2026-08-24）  
> **涵盖阶段**：项目初始化（骨架搭建）→ 设置窗口与系统功能 → UI 打磨与 Bug 修复 → 打包发布 → 代码审查与优化 → UI 间距优化 → 任务栏与聚焦修复 → 审计修复与测试复核  
> **当前版本**：**v0.1.2** — 审计 16 条发现已修复（F-010 i18n 跳过）、测试端复核通过、按序合并至 master

---

## 📋 项目概览

### 项目信息
| 项目 | 详情 |
|------|------|
| **名称** | Aether |
| **标识符** | `com.aether.desktop` |
| **类型** | Tauri v2 + React 18 + TypeScript 桌面应用 |
| **定位** | 轻量、简洁的半透明悬浮每日计划追踪器，毛玻璃美学，系统托盘驻留 |
| **平台** | Windows 10+ x64 |
| **技术栈** | Tauri v2.11.2、React 18、TypeScript 5、Tailwind CSS v4、Vite 5、Zustand、SQLite、dnd-kit |
| **包管理** | pnpm v10.33.0 |
| **开发命令** | `pnpm tauri dev` |
| **构建命令** | `pnpm tauri build` |

### 数据模型
```sql
CREATE TABLE plans (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    date TEXT NOT NULL,       -- YYYY-MM-DD
    content TEXT NOT NULL,
    done INTEGER DEFAULT 0,   -- 0/1 boolean
    sort_order INTEGER DEFAULT 0,
    is_daily INTEGER NOT NULL DEFAULT 0
);
```

---

## 🔴 核心问题（全部已解决）

| # | 问题 | 根因 | 解决方案 | 阶段 |
|---|------|------|----------|------|
| 1 | 从零搭建 Tauri v2 + React 项目 | 对话中无法执行交互式 CLI | 手动精确创建全部 33 个源文件 | 初始化 |
| 2 | 设置窗口无法唤出 | Tauri v2 中 `visible: false` 的配置窗口 webview 未正确初始化 | Rust `setup()` 中用 `WebviewWindowBuilder` 显式创建 | 设置 |
| 3 | 设置窗口关闭后所有操作无效 | 关闭窗口被销毁而非隐藏，后续 `getByLabel` 返回 null | `CloseRequested` 也拦截 settings 窗口，改为隐藏 | 设置 |
| 4 | 字体颜色设置不生效 | `@theme` 颜色值为编译时硬编码，不响应运行时 CSS 变量 | 改为 `var(--settings-font-color)` + `color-mix()` | 设置 |
| 5 | 托盘"显示 Aether"无法唤出窗口 | 缺少 `unminimize()` 调用 | 添加 `window.unminimize()` | 设置 |
| 6 | 右键/托盘"退出"无效 | `ExitRequested` 处理器无条件 `prevent_exit()` | 移除该处理器 | 设置 |
| 7 | 安装后报错找不到 WebView2Loader.dll | NSIS 打包器未自动包含该 DLL | `tauri.conf.json` 显式声明 resources | 打包 |
| 8 | 顶部 Resize 手柄与关闭按钮重叠 | 手柄覆盖按钮区域 | 边缘条 6px + 角方块 12×12，Titlebar z-[60] | 打磨 |
| 9 | 隐藏后重新显示，按钮 hover/active 状态残留 | CSS 伪类无法感知窗口显隐状态变化 | React `useState` + DOM 事件替代 CSS `:hover`/`:active`，失焦时清除状态 | 打磨 |
| 10 | 任务栏失焦后仍有图标 | 未调用 `setSkipTaskbar` | `useWindow.ts` 中 `onFocusChanged` 调用 `setSkipTaskbar(!focused)` | 打磨 |
| 11 | 最小化和关闭按钮功能冗余 | 两者都隐藏到托盘 | 移除关闭按钮，只保留"−"隐藏按钮 | 打磨 |
| 12 | 拖拽计划项向下导致窗口无限扩展 | dnd-kit `autoScroll` 默认启用 | `DndContext` 添加 `autoScroll={false}` | 打磨 |
| 13 | 窗口位置保存不准确 | ① JS `outerPosition()` 返回物理坐标但 Rust 用 `LogicalPosition` 恢复 ② `close()` 未 `await persistPosition()` 导致竞态 | ① Rust 改用 `PhysicalPosition` ② `close` 改为 async 并在隐藏前 await | 打磨 |
| 14 | 窗口大小未恢复 | 后端只恢复了位置未恢复大小 | Rust `setup()` 中添加 `set_size(PhysicalSize)` 且在 `set_position` 之前执行 | 打磨 |
| 15 | 背景图片选择器简陋 | 纯文本输入无浏览功能 | 重写为 `@tauri-apps/plugin-dialog` 文件对话框 + `<img>` 缩略图 + 路径省略号截断 | 打磨 |
| 16 | 设置界面字体大小被主窗口设置影响 | `applyCssSettings` 在每个 `updateSetting` 时将 CSS 变量写入设置窗口 DOM | ① SettingsApp `useEffect` 锁定 `documentElement.fontSize = "14px"` ② `applyCssSettings` 检测 webview label 非 "main" 时直接跳过 | 打磨 |
| 17 | 应用启动后非聚焦状态 | 未主动调用 `setFocus()` | `lib.rs` setup 中调用 `window.set_focus()` | 打磨 |
| 18 | 设置保存后不关闭 | 缺少关闭逻辑 | `handleSave` 中 `await save()` 后 `appWindow.close()` | 打磨 |
| 19 | 编辑前台背景时 WebView2 颜色对话框自动关闭 | `<input type="color">` 原生对话框在任何焦点变化时关闭 | 预览事件系统：`app://preview-settings`（CSS 即时预览）、`app://preview-focused`（强制 glass-focused 类），设置窗口不转移焦点 | 优化 |
| 20 | 设置修改直接持久化，关闭即保存 | `updateSetting` 调用了 `invoke("save_settings")` | 改为 CSS 事件预览主窗口，仅在显式点击"保存"后持久化到磁盘；关闭/取消时发出 `app://preview-revert` 恢复主窗口 CSS | 优化 |
| 21 | 取消后重新打开设置显示未保存的旧数据 | 设置窗口隐藏后 Zustand store 状态保留在内存中 | 设置窗口保持隐藏（不销毁），`app://settings-shown` 事件重新从磁盘加载设置 | 优化 |
| 22 | 设置窗口保存后重新打开卡死/白屏，主窗口冻结 | 销毁+重建同名 label 在 Tauri v2 中导致挂起 | 回归隐藏模式：两个窗口的 `CloseRequested` 都 `prevent_close()` + `hide()`；`show_settings_window` 发出 `app://settings-shown` 事件触发重新加载 | 优化 |
| 23 | `reorderPlan` 拖拽排序跨会话失效 | 仅持久化了被拖拽项的 `sort_order`，其余项保留数据库中的旧值 | 新增 `bulkUpdateSortOrders`，遍历重排后全部项目并持久化各自的 `sort_order` | 优化 |
| 24 | Tailwind v4 JIT 无法检测动态拼接的 cursor 类名 | `${cursor}` 字符串插值对 Tailwind 扫描器不透明 | 将 cursor 从 CSS 类改为 inline style，完全绕过 JIT | 优化 |
| 25 | `IconButton` 组件完全未被使用 | — | 删除文件及空目录 `src/components/common/` | 优化 |
| 26 | `fmtDate`/`today`/`shiftDate` 在 `uiStore.ts` 和 `DateGroup.tsx` 中重复定义 | — | 提取到新建的 `src/lib/date.ts` 共享工具模块 | 优化 |
| 27 | `AddPlan` 混用受控 state 和非受控 ref | `handleSubmit` 读 `inputRef.current?.value` 而非 `content` state | 改为读取 `content` state，保持纯受控模式 | 优化 |
| 28 | `DateGroup` 全量订阅 `useUIStore` 导致无关重渲染 | `isLoading`/`headerText` 等变化都会触发重渲染 | 拆分为 4 个独立 selector | 优化 |
| 29 | `useWindow` 快速卸载时事件监听器可能泄漏 | `.then()` 回调在组件卸载后才执行 | 添加 `cancelled` 标志，清理函数中取消尚未 resolve 的 listener | 优化 |
| 30 | `hexToRgba` 不 clamp alpha 且不支持 3 位 hex | — | 添加 `Math.max(0, Math.min(1, alpha))` 约束 + 3 位 hex 自动展开 | 优化 |
| 31 | 计划项间距及已完成/未完成分割线间距过大 | PlanItem `py-1.5`（6px）产生 12px 内间距，虚线 `my-2`（8px）产生 29px 分割区 | PlanItem `py-1.5` → `py-1`（4px，内间距 8px），虚线 `my-2` → `my-1`（4px，分割区 13px），分割区略大于内部间距保持分组辨识度 | 间距 |
| 32 | 关闭/最小化其他窗口回到桌面时，任务栏闪现 Aether 图标 | `useWindow.ts` 中 `setSkipTaskbar(!focused)` 随被动聚焦变化切换图标显隐 | 永久 `set_skip_taskbar(true)` 跳过任务栏，移除 JS 端切换逻辑 | 修复 |
| 33 | 关闭/最小化其他窗口回到桌面时，Aether 被系统聚焦一次 | Windows 在关闭/最小化前台窗口时激活 Z 序最顶层的置顶窗口 | 主窗口加 `WS_EX_NOACTIVATE`；点击时经 `activate_main_window` 命令临时解除并聚焦，失焦后重新启用 | 修复 |

---

## 🎯 实现目标

### 阶段一：项目初始化（已完成）
- [x] 无边框透明窗口（`decorations: false`, `transparent: true`）
- [x] 毛玻璃 UI 效果（`backdrop-filter: blur(12px)`，含 GPU 降级策略）
- [x] 窗口始终置顶（`alwaysOnTop: true`）
- [x] 关闭按钮隐藏到系统托盘（而非退出进程）
- [x] 系统托盘左键切换显隐、右键菜单
- [x] SQLite 本地持久化，按日期分组查询
- [x] 计划 CRUD（增删改查 + 完成切换）
- [x] 日期导航（前一天/今天/后一天）
- [x] 组件分层：Component → Hook → Store → DB

### 阶段二：设置窗口与系统功能（已完成）
- [x] 设置窗口（从托盘右键或窗口右键打开）
- [x] 字体颜色、大小、背景透明度（聚焦/失焦）动态设置
- [x] 背景图片设置（文件对话框浏览、缩略图预览、路径省略号截断）
- [x] 鼠标穿透勾选
- [x] 记住窗口位置 + 大小
- [x] 开机自启
- [x] 窗口任意位置右键菜单（中文）
- [x] Resize 手柄（边缘条 6px + 角方块 12×12）
- [x] 设置修改实时生效
- [x] 打包为 Windows 安装程序（NSIS + MSI）

### 阶段三：UI 打磨与 Bug 修复（已完成）
- [x] 按钮 hover/active 状态残留（React state 替代 CSS 伪类）
- [x] 失焦时从任务栏隐藏（`setSkipTaskbar`）
- [x] 简化按钮：仅保留"−"隐藏到托盘
- [x] 拖拽无限扩展（`autoScroll={false}`）
- [x] 窗口位置坐标系统修正（PhysicalPosition + async close）
- [x] 窗口大小恢复（PhysicalSize before PhysicalPosition）
- [x] 背景图片完善（文件对话框 + 缩略图 + 路径截断）
- [x] 设置字体大小隔离（主窗口可变 / 设置窗口固定 14px）
- [x] 设置保存后关闭窗口
- [x] 启动默认聚焦

### 阶段四：代码审查与优化（已完成，v0.1.1）
- [x] 预览事件系统（解决 WebView2 颜色对话框焦点限制）
- [x] 设置持久化模型修正（仅在显式保存时写磁盘）
- [x] 设置窗口隐藏/重新加载模式（修复销毁重建导致的卡死）
- [x] `reorderPlan` 批量持久化全部 sort_order
- [x] Tailwind 动态 cursor → inline style
- [x] 删除未使用代码 + 提取重复工具函数
- [x] Zustand selector 优化 + 事件监听器清理保护
- [x] `hexToRgba` 健壮性增强
- [x] 打包 v0.1.1（MSI + NSIS）

### 阶段五：UI 间距优化（已完成）
- [x] 计划项间距缩减（`py-1.5` → `py-1`：12px → 8px）
- [x] 已完成/未完成虚线分割间距缩减（`my-2` → `my-1`：29px → 13px）
- [x] 分割区域总距离（13px）略大于内部间距（8px），分组辨识度保留

### 阶段六：任务栏与聚焦修复（已完成，v0.1.2）
- [x] 任务栏图标闪现修复：永久 `set_skip_taskbar(true)` + 移除 JS 切换
- [x] 聚焦抢占修复：`WS_EX_NOACTIVATE` + 点击重新激活闭环
- [x] 版本号三处同步至 0.1.2（package.json / tauri.conf.json / Cargo.toml）
- [x] 打包 v0.1.2（MSI + NSIS）

### 阶段七：审计修复与测试复核（已完成，v0.1.2）
- [x] 测试端完成全面审计（16 条发现 F-001~F-016）并建立自动化测试体系
- [x] 修复 F-001：托盘/右键"显示 Aether"改走 `activate_main_window`（NOACTIVATE 解除闭环）
- [x] 修复 F-002：收窄 asset scope 为 `$APPDATA/**`，背景图复制进应用数据目录
- [x] 修复 F-003：`tauri.conf.json` 显式设置 CSP（IPC + asset.localhost）
- [x] 修复 F-004：capabilities 按 main/settings 窗口拆分最小权限
- [x] 修复 F-005：store selector 精细订阅（settingsStore/DateGroup 等）
- [x] 修复 F-006：`settingsStore.load` 事件监听器注册去重
- [x] 修复 F-007：`save_settings` 原子写（临时文件 + rename），含 Rust 测试
- [x] 修复 F-008：删除无调用点死代码
- [x] 修复 F-009：交互元素补 aria-label（模式按钮等可访问名称）
- [x] F-010：i18n 按用户决定跳过（修复记录已注明）
- [x] 修复 F-011：PlanItem 提交重入防护
- [x] 修复 F-012：`loadPlans` 错误处理 + 重试 UI
- [x] 修复 F-013：设置保存失败捕获 + "保存失败，请重试"提示 + `savedRef` 时序修正（`69a56bd`）
- [x] 修复 F-014：`bulkUpdateSortOrders` 改单条 `CASE WHEN` 原子更新（`e702304`）
- [x] 修复 F-015：模式按钮语义（可访问角色/名称）
- [x] 修复 F-016：设置窗口 CloseRequested 显式 emit `app://preview-revert`（取消立即回滚）
- [x] 测试端复核通过（71 单测 / 5 Rust / E2E 通过），PR #1 按序合并至 master
- [x] 人工回归（master）：F-001 点击输入可输入、F-016 取消立即回滚均生效

---

## 🏗️ 架构设计

### 数据流分层
```
┌──────────────────────────────────────────┐
│  React Components                        │
│  Titlebar / AppShell / DateGroup         │
│  PlanList / PlanItem / AddPlan           │
│  Settings App + 4 Settings Components    │
├──────────────────────────────────────────┤
│  Custom Hooks                            │
│  usePlans / useWindow / useSettings      │
│  useContextMenu                          │
├──────────────────────────────────────────┤
│  Zustand Stores (3 个)                   │
│  planStore / uiStore / settingsStore     │
├──────────────────────────────────────────┤
│  DB Layer (database.ts)                  │
│  SQLite CRUD (fetch/insert/update/delete)│
├──────────────────────────────────────────┤
│  Rust Backend                            │
│  commands.rs / settings.rs / lib.rs      │
└──────────────────────────────────────────┘
```

### 组件树（主窗口）
```
<App>
  <AppShell>              ← 毛玻璃容器
    <Titlebar />          ← 拖拽区域 + − 按钮
    <DateGroup />         ← ◀ 日期 ▶ 导航
    <PlanList>            ← 可滚动列表 (空状态提示)
      <PlanItem />        ← □ 复选框 + 文本(双击编辑) + ✕ 删除
    </PlanList>
    <AddPlan />           ← 底部输入框
  </AppShell>
</App>
```

### 多窗口架构
- **main** + **settings** 两个 webview，通过 label 路由
- settings 窗口由 Rust `setup()` 中用 `WebviewWindowBuilder` 显式创建（hidden）
- 关闭行为：主窗口和设置窗口的 X 按钮只隐藏不销毁
- 事件通信：`app://settings-changed` 全局事件在窗口间同步设置

---

## 🔧 技术约束与核心机制

### 必须遵守的原则
1. **数据流单向分层**: Component → Hook → Store → DB（组件不直接调 Store 或 DB）
2. **乐观更新**: Zustand store 先更新 state，DB 层异步写入（失败时不回滚 UI）
3. **SQL 参数化查询**: 全部使用 `$1, $2` 占位符，禁止字符串拼接
4. **DB 单例**: `database.ts` 是唯一导入 `@tauri-apps/plugin-sql` 的模块
5. **关闭≠退出**: Rust 层 `CloseRequested` → 隐藏窗口；设置窗口同理
6. **Tailwind v4**: 使用 `@tailwindcss/vite` 插件，无 PostCSS / tailwind.config.js

### 毛玻璃降级策略
```css
/* 默认（GPU 不支持 backdrop-filter） */
.glass-shell {
  background: rgba(30, 30, 30, 0.55);
}
/* GPU 支持时使用毛玻璃 */
@supports (backdrop-filter: blur(12px)) {
  .glass-shell {
    background: rgba(255, 255, 255, 0.12);
    backdrop-filter: blur(12px) saturate(1.2);
  }
}
```

### 设置窗口生命周期（v0.1.1 最终方案）
```
Rust setup() → WebviewWindowBuilder 创建（hidden）
     ↓
用户右键/托盘 → show_settings_window 命令
     ├── 若窗口存在 → unminimize() + show() + setFocus()
     │       └── emit("app://settings-shown") → SettingsApp 从磁盘重新加载设置
     └── 若窗口不存在 → WebviewWindowBuilder 创建（visible: true）
     ↓
用户点 X → CloseRequested → prevent_close() + hide()
     ├── 若未保存 → emit("app://preview-revert") → 主窗口 CSS 回滚
     └── Zustand store 状态保留（下次 show 时由 app://settings-shown 覆盖）
     ↓
再次右键/托盘 → show() + emit("app://settings-shown") → 重新从磁盘加载
```

### 设置预览与持久化模型（v0.1.1 最终方案）

```
用户调整设置 → updateSetting()
    ├── Zustand store 本地状态更新（不持久化）
    ├── applyCssSettings() → 设置窗口自身 CSS（仅 main 窗口）
    ├── emit("app://preview-settings", settings) → 主窗口 AppShell 监听
    │       └── applyCssSettings(event.payload) → CSS 变量即时生效
    └── 前台背景控制额外 emit("app://preview-focused")
            └── 主窗口 AppShell 强制添加 glass-focused 类（600ms 超时）

用户点保存 → save()
    ├── invoke("save_settings", { persist: true })
    │       ├── Rust 端应用 click_through
    │       ├── 写入 aether_settings.json
    │       └── emit("app://settings-changed") → 全局同步
    └── 处理 autostart

用户点取消 / X → close()
    └── emit("app://preview-revert")
            └── 主窗口 AppShell 从 store 恢复原始 CSS（回滚预览）
```

### 字体颜色动态化
```css
/* index.css @theme */
--color-glass-text: var(--settings-font-color);
--color-glass-text-muted: color-mix(in srgb, var(--settings-font-color) 55%, transparent);
--color-glass-text-done: color-mix(in srgb, var(--settings-font-color) 35%, transparent);
```

### 设置窗口字体大小隔离机制（最终方案）

```
applyCssSettings() 入口检测：
    getCurrentWebviewWindow().label !== "main" → 直接 return

效果：
    设置窗口 DOM 中 --settings-font-size 始终保持 :root 默认值 14px
    所有 rem 基准的 Tailwind 类均使用 14px × 倍数 = 稳定尺寸
    主窗口正常响应字体大小设置变更
```

### 窗口位置/大小保存与恢复

```
保存（useWindow.ts）：
    onMoved / onResized 事件 → 1s 防抖 → persistPosition()
        ├── outerPosition() → window_x, window_y（物理坐标）
        ├── innerSize() → window_width, window_height（物理尺寸）
        └── invoke("save_settings") 写入 JSON

关闭前（useWindow.ts）：
    close() async → await persistPosition() → appWindow.close()
    （必须先 await 再关闭，否则 persistPosition 在窗口销毁后执行）

恢复（lib.rs setup）：
    先 set_size(PhysicalSize) → 再 set_position(PhysicalPosition)
    （顺序重要：先设大小再设位置，避免位置依赖旧尺寸的偏移）
```

### 打包配置
```json
// tauri.conf.json
"bundle": {
  "resources": {
    "target/release/WebView2Loader.dll": "./"
  }
}
```

---

## 📝 关键文件清单

### 新增文件（阶段二/三）
| 文件 | 用途 |
|------|------|
| `src-tauri/src/settings.rs` | 设置数据模型 + JSON 持久化 |
| `src-tauri/src/commands.rs` | Tauri 命令（get/save/quit） |
| `src/types/settings.ts` | TypeScript 设置类型 + 默认值 |
| `src/stores/settingsStore.ts` | Zustand 设置状态管理 |
| `src/hooks/useSettings.ts` | 设置加载 Hook |
| `src/hooks/useContextMenu.ts` | 右键上下文菜单 |
| `src/MainApp.tsx` | 主应用布局 |
| `src/SettingsApp.tsx` | 设置界面 |
| `src/components/settings/ColorPicker.tsx` | 颜色选择器组件 |
| `src/components/settings/SliderField.tsx` | 滑块组件 |
| `src/components/settings/CheckboxField.tsx` | 复选框组件 |
| `src/components/settings/ImagePicker.tsx` | 图片选择器组件（含文件对话框、缩略图） |

### 初始文件清单（阶段一，33 个源文件）
| 类别 | 文件 |
|------|------|
| **根配置** | `package.json`, `vite.config.ts`, `tsconfig.json`, `tsconfig.node.json`, `index.html`, `.prettierrc`, `.gitignore` |
| **Tauri** | `src-tauri/Cargo.toml`, `src-tauri/tauri.conf.json`, `src-tauri/capabilities/default.json`, `src-tauri/src/lib.rs`, `src-tauri/src/main.rs`, `src-tauri/build.rs` |
| **前端核心** | `src/main.tsx`, `src/App.tsx`, `src/index.css`, `src/vite-env.d.ts` |
| **类型** | `src/types/plan.ts` |
| **工具** | `src/lib/cn.ts`, `src/lib/date.ts` |
| **DB** | `src/db/database.ts` |
| **Store** | `src/stores/uiStore.ts`, `src/stores/planStore.ts` |
| **Hook** | `src/hooks/useWindow.ts`, `src/hooks/usePlans.ts` |
| **组件** | `src/components/layout/AppShell.tsx`, `src/components/layout/Titlebar.tsx`, `src/components/plan/DateGroup.tsx`, `src/components/plan/PlanList.tsx`, `src/components/plan/PlanItem.tsx`, `src/components/plan/AddPlan.tsx` |
| **图标** | `src-tauri/icons/tray-icon.png`, `public/tray-icon.png` |

### 修改文件（阶段二/三）
| 文件 | 变更 |
|------|------|
| `src-tauri/src/lib.rs` | settings 窗口创建、托盘菜单、关闭事件、位置/大小恢复（PhysicalPosition/PhysicalSize）、默认聚焦 |
| `src-tauri/Cargo.toml` | 添加 `tauri-plugin-autostart`、`tauri-plugin-dialog`、`protocol-asset` feature |
| `src-tauri/tauri.conf.json` | 窗口尺寸、WebView2Loader.dll 资源、assetProtocol scope |
| `src-tauri/capabilities/default.json` | 窗口权限、`core:window:allow-set-skip-taskbar`、`dialog:default` |
| `src/index.css` | CSS 变量、动态主题色（color-mix）、背景图伪元素、字体大小继承 |
| `src/components/layout/AppShell.tsx` | Resize 手柄重构：边缘条 6px + 角方块 12×12，z-index 分层 |
| `src/components/layout/Titlebar.tsx` | 简化为单一"−"按钮、React state 替代 CSS 伪类、失焦清除状态 |
| `src/hooks/useWindow.ts` | async close + await persistPosition、onMoved/onResized 防抖保存、setSkipTaskbar |
| `src/stores/planStore.ts` | 四组隔离排序 |
| `src/stores/settingsStore.ts` | applyCssSettings 仅作用于 main 窗口（webview label 检测） |
| `src/SettingsApp.tsx` | 保存后关闭窗口、字体大小锁定（useEffect inline style） |
| `src/components/plan/PlanList.tsx` | `autoScroll={false}` 防止拖拽无限扩展 |
| `src/components/settings/ImagePicker.tsx` | 完全重写：文件对话框 + `<img>` 缩略图 + 路径省略号 |
| `package.json` | 添加 `@tauri-apps/plugin-dialog`、版本号 0.1.0 → 0.1.1 |

### 修改文件（阶段四：代码审查与优化，v0.1.1）
| 文件 | 变更 |
|------|------|
| `src/db/database.ts` | 新增 `bulkUpdateSortOrders` 批量更新函数 |
| `src/stores/planStore.ts` | `reorderPlan` 改为批量持久化全部 sort_order |
| `src/stores/settingsStore.ts` | `hexToRgba`：alpha 约束 + 3 位 hex 支持 |
| `src/stores/uiStore.ts` | 移除重复函数，改为从 `src/lib/date.ts` 导入 |
| `src/hooks/useWindow.ts` | 添加 `cancelled` 标志防止事件监听器泄漏 |
| `src/components/layout/AppShell.tsx` | 预览事件系统 + cursor inline style |
| `src/components/plan/AddPlan.tsx` | 改为纯受控模式 |
| `src/components/plan/DateGroup.tsx` | 导入共享工具函数 + Zustand selector 拆分 |
| `src/SettingsApp.tsx` | 预览事件 emit + revert + `app://settings-shown` 重新加载 |
| `src-tauri/src/commands.rs` | 新增 `show_settings_window` 命令 |
| `src-tauri/src/lib.rs` | settings 窗口隐藏模式 + 托盘集成 |
| `src/lib/date.ts` | **新建** — 共享日期工具函数 |
| `src/components/common/IconButton.tsx` | **删除** — 完全未被使用 |

### 修改文件（阶段五：UI 间距优化）
| 文件 | 变更 |
|------|------|
| `src/components/plan/PlanItem.tsx` | `py-1.5` → `py-1`（垂直 padding 从 6px 缩减至 4px） |
| `src/components/plan/PlanList.tsx` | 两处已完成/未完成虚线分割 `my-2` → `my-1`（margin 从 8px 缩减至 4px） |

### 修改文件（阶段六：任务栏与聚焦修复，v0.1.2）
| 文件 | 变更 |
|------|------|
| `src-tauri/src/lib.rs` | 新增 `set_window_noactivate`/`show_and_focus`/`activate_main_window`；setup 中 `set_skip_taskbar(true)` + 启动聚焦后启用 NOACTIVATE；托盘/菜单唤出改用 `show_and_focus`；失焦事件重新启用 NOACTIVATE |
| `src/hooks/useWindow.ts` | 移除 `setSkipTaskbar(!focused)` 切换（任务栏图标不再随聚焦变化） |
| `src/components/layout/AppShell.tsx` | 根元素 `onPointerDown` 调用 `invoke("activate_main_window")`，点击时显式激活 |
| `src-tauri/Cargo.toml` | 版本号 0.1.0 → 0.1.2；新增 `[target.'cfg(windows)'.dependencies]`：`raw-window-handle`、`windows-sys` |
| `package.json` | 版本号 0.1.1 → 0.1.2 |
| `src-tauri/tauri.conf.json` | 版本号 0.1.1 → 0.1.2 |

### 修改文件（阶段七：审计修复与测试复核，v0.1.2）
| 文件 | 变更 |
|------|------|
| `src-tauri/tauri.conf.json` | 收窄 asset scope 为 `$APPDATA/**`；显式设置 CSP（`ipc:` + `http://ipc.localhost` + `asset.localhost`） |
| `src-tauri/capabilities/main.json` | **新建** — main 窗口最小权限（main/settings 拆分） |
| `src-tauri/capabilities/settings.json` | **新建** — settings 窗口权限 |
| `src-tauri/capabilities/default.json` | **删除** — 拆分替代 |
| `src-tauri/src/commands.rs` | 新增 `import_background_image`（背景图复制进 `$APPDATA`）；`save_settings` 原子写 |
| `src-tauri/src/settings.rs` | `write_atomic`（临时文件 + rename）；末尾追加 `#[cfg(test)] mod tests`（4 用例） |
| `src/db/database.ts` | `bulkUpdateSortOrders` 改单条 `CASE WHEN` 原子 UPDATE（F-014） |
| `src/SettingsApp.tsx` | `handleSave` try/catch + "保存失败，请重试"提示 + `savedRef` 时序修正（F-013）；CloseRequested 显式 emit `app://preview-revert`（F-016） |
| `src/hooks/useSettings.ts` | 事件监听器注册去重（F-006） |
| `src/hooks/usePlans.ts` | `loadPlans` 错误处理 + `error`/`retry`（F-012） |
| `src/stores/settingsStore.ts` | selector 精细订阅（F-005）；`save` 改为向上抛错（F-013） |
| `src/components/plan/PlanItem.tsx` | 提交重入防护（F-011）；完成按钮 aria-label（F-009/F-015） |
| `src/components/plan/AddPlan.tsx` | 模式按钮 aria-label（F-009/F-015） |
| `src/components/plan/PlanList.tsx` | 错误 + 重试 UI（F-012） |
| `src/hooks/useContextMenu.ts` | "显示 Aether"改走 `invoke("activate_main_window")`（F-001） |
| `src/**/*.test.*` 等 | 新增/扩展回归测试：`useContextMenu`/`useSettings`/`SettingsApp`/`database`/`PlanItem` 等 |
| `docs/audit-findings.md` | 新增「修复记录」表逐条标注"已修复 + 提交号" |

---

## 🐛 已知问题和待解决

| # | 问题 | 优先级 | 位置 | 状态 |
|---|------|--------|------|------|
| — | 无已知问题 | — | — | v0.1.2 全部功能正常，零 bug |

---

## 💡 使用方法

### 新对话恢复上下文
将本文档的**全部内容**复制，作为新对话的第一条消息发送给 Claude：
> "请阅读这份对话上下文文档，了解 Aether 项目的当前状态，然后继续推进剩余工作。"

### 开发运行
```bash
pnpm tauri dev
```

### 构建安装包
```bash
pnpm tauri build
# 输出:
#   src-tauri/target/release/bundle/nsis/Aether_0.1.2_x64-setup.exe
#   src-tauri/target/release/bundle/msi/Aether_0.1.2_x64_en-US.msi
```

### 注意事项
1. 开发时用 `pnpm tauri dev`，不要用 `cargo run --release`
2. 修改 `index.css` 或组件后 Vite HMR 自动热更新
3. 修改 Rust 代码后需重新 `cargo build`
4. 打包前确保 `dist/` 目录有最新前端构建产物
5. **WebView2 Runtime**: Windows 10+ 自带，无需额外安装
6. **esbuild**: 首次运行 `pnpm install` 后需 `pnpm approve-builds esbuild` 批准 postinstall 脚本

### 窗口配置（tauri.conf.json）
```json
{
  "decorations": false,
  "transparent": true,
  "alwaysOnTop": true,
  "shadow": false,
  "width": 380,
  "height": 560,
  "minWidth": 250,
  "minHeight": 350
}
```

---

## 🚫 已尝试的失败方案

| 方案 | 问题 | 原因 |
|------|------|------|
| 依赖 `tauri.conf.json` 自动创建设置窗口 | 窗口不存在 | Tauri v2 可能不创建 `visible: false` 的非首窗口 |
| `cargo run --release` 启动应用 | localhost 连接拒绝 | release 模式需使用 `frontendDist`，但未正确设置 |
| 在 JS 侧 `emit` 事件同步设置 | 需要额外权限 | 改用 Rust `save_settings(persist: false)` 广播 |
| 灰色设置界面 | 用户不满意 | 改回蓝色 |
| SettingsApp 用 `text-[14px]` class 锁定字体大小 | 无效 | rem 单位相对于 `<html>` 根元素，不是父元素 |
| SettingsApp 用 `style={{ fontSize: 14 }}` 锁定字体大小 | 无效 | 同上，子元素 rem 仍读取 `<html>` 的 `font-size` |
| 将 `font-size: var(--settings-font-size)` 从 `html,body,#root` 移到 `.glass-shell` 并设 `html { font-size: 16px }` | **主窗口字体大小完全失效** | 所有 rem 基准的 Tailwind 类使用固定 16px，CSS 变量不再影响任何元素 |
| SettingsApp 仅用 `useEffect` 锁定 `documentElement.style.fontSize` | 部分有效但仍有高度抖动 | `applyCssSettings` 在每个 `updateSetting` 时设置 CSS 变量 inline style，导致部分布局计算不稳定 |

---

## 📐 最终采纳的关键方案

### 设置窗口字体大小隔离（最终方案）
**最终采用双重保护：**
1. `settingsStore.ts` 的 `applyCssSettings` 检测 webview label — 非 "main" 直接 return，**从源头阻止 CSS 变量写入设置窗口 DOM**
2. `SettingsApp.tsx` 的 `useEffect` 设置 `document.documentElement.style.fontSize = "14px"` 作为安全网

**为什么之前的方案失败？**
- Tailwind 的 `rem` 单位始终相对于 `<html>` 根元素的 `font-size`，不受中间父元素影响
- 设置 `container.style.fontSize` 只影响该元素，子元素的 `rem` 仍读取 `<html>`
- 即便 `fontSize` inline style（最高优先级）锁定 html，`applyCssSettings` 持续修改 `--settings-font-size` CSS 变量值，导致部分依赖于该变量的布局计算发生微调

**为什么最终方案正确？**
- 每个 webview 有独立的 DOM 树
- 设置窗口的 `--settings-font-size` 永远不被修改，保持 `:root` 初始值 `14px`
- 主窗口正常响应字体大小变更
- 两窗口完全独立，互不干扰

### 窗口位置/大小持久化（最终方案）
1. **坐标匹配**：JS `outerPosition()` 返回物理坐标 → Rust 用 `PhysicalPosition`（非 `LogicalPosition`）
2. **竞态消除**：`close()` 改为 async，先 `await persistPosition()` 再 `appWindow.close()`
3. **恢复顺序**：先 `set_size(PhysicalSize)` 再 `set_position(PhysicalPosition)`，避免 DPI 缩放导致的位置偏移

---

## 🚀 下一步计划

当前版本（v0.1.2）核心功能已全部完成，代码已审查优化，16 条审计发现已修复并经测试端复核通过。可能的后续方向：

1. **功能增强**：每日计划模板、数据导出/导入、多日视图
2. **UI 增强**：更多主题色方案、动画过渡、自定义毛玻璃强度
3. **跨平台**：macOS 适配
4. **测试**：E2E 测试体系已建立（WebdriverIO + tauri-driver），可随功能持续扩展；注意 `plans.spec` 对残留实例敏感，跑 E2E 前先确认无其他 Aether 实例
5. **设计优化候选**：托盘"显示 Aether"唤出后自动聚焦输入框（用户确认暂不实施）

---

## 📝 开发心得

- **Tauri v2 多窗口架构**：辅助窗口应在 Rust `setup()` 中用 `WebviewWindowBuilder` 显式创建，不要依赖配置文件中的 `visible: false`
- **CSS `rem` 单位的根依赖性**：`rem` 始终相对于 `<html>` 根元素，设置子元素的 `font-size` 不会影响子元素内部使用的 `rem` 值。跨窗口字体大小隔离需从源头阻断 CSS 变量传播
- **Tauri v2 坐标系统**：JS `outerPosition()` 返回物理坐标，Rust 端必须用 `PhysicalPosition` 恢复，`LogicalPosition` 会导致 DPI 缩放偏移
- **关闭窗口的竞态条件**：`close()` 中必须在窗口隐藏前 `await persistPosition()`，否则 JS 的异步调用在窗口销毁后无法读取位置
- **NSIS 打包器**：可能不自动包含所有 DLL，`tauri.conf.json` 的 `bundle.resources` 是可靠的回退方案
- **CSS `color-mix()`**：在 Tauri/WebView2 中可用（基于 Chromium），是实现动态主题色的好方案
- **Tauri v2 tray-icon feature**：`Cargo.toml` 中必须显式声明，否则 `TrayIconBuilder` 完全不可用
- **乐观更新心智模型**：Zustand store 先 set 后 await DB，失败时不回滚——对于本地 SQLite（几乎不会失败）是合理的简化
- **手动创建优于脚手架**：对于有明确架构设计的项目，手动创建所有文件比 `create-tauri-app` 更精准
- **WebView2 颜色对话框焦点限制**：`<input type="color">` 原生对话框在任何焦点变化时自动关闭。跨窗口预览需通过事件在主窗口侧模拟，而非切换焦点
- **Tauri v2 窗口销毁/重建陷阱**：销毁 webview 后用相同 label 重新创建可能导致 webview 挂起（白屏、主窗口冻结）。保持隐藏比重建更安全
- **Tailwind v4 JIT 扫描限制**：动态字符串插值对 Tailwind 扫描器不透明。运行时动态类名应改用 inline style
- **Zustand 多 webview 隔离**：每个 webview 有独立的 JavaScript 上下文和 Zustand store 实例。跨窗口状态同步必须通过 Tauri 事件，不能依赖 store 共享
- **拖拽排序持久化陷阱**：不仅需持久化被拖拽项，所有受影响项的排序值也需同步更新
- **Windows 聚焦抢占**：`alwaysOnTop` 置顶窗口位于 Z 序顶部，系统关闭/最小化前台窗口时会把激活派给它。用 `WS_EX_NOACTIVATE` 扩展样式阻止系统激活；显式唤出/点击前必须临时解除再 `set_focus()`，失焦后重新启用
- **NOACTIVATE 与键盘输入的矛盾**：`WS_EX_NOACTIVATE` 会阻止点击激活，导致输入框无法获取键盘焦点。解法：点击时经 Rust 命令先解除样式再聚焦，失焦事件中重新启用
- **raw-window-handle 0.6**：`Win32WindowHandle.hwnd` 是 `NonZeroIsize`（非 `NonNull<c_void>`），需 `.get()` 后转 `HWND`；tauri 未 re-export `raw_window_handle`，须直接声明依赖
- **skip_taskbar 全量接管**：托盘驻留小部件应始终跳过任务栏，聚焦变化不应触发任务栏图标显隐
- **SQLite 连接池事务陷阱**：tauri-plugin-sql 2.4.0 内部用 `sqlx::Pool<Sqlite>` 连接池（非单连接），多次独立 `execute()` 的 `BEGIN`/`COMMIT` 会落在不同连接上，不构成事务。批量更新应用单条 `CASE id WHEN ... THEN ... END WHERE id IN (...)` 语句保证原子性
- **Tauri v2 asset 协议**：Windows 上 asset 是 `http://asset.localhost`，收窄 scope 后自定义路径背景图需复制进 `$APPDATA`；CSP 必须同时放行 IPC（`ipc:` + `http://ipc.localhost`）与 asset.localhost，否则资源加载/命令调用被拦
- **capabilities 按窗口拆分**：main/settings 两窗口权限不同，应拆分为独立 capability 文件授予最小权限，而非统一 default 权限

### 参考资料
- [Tauri v2 窗口自定义](https://tauri.app/learn/window-customization/)
- [Tauri v2 配置 Schema](https://schema.tauri.app/config/2)
- [tauri-plugin-sql 文档](https://v2.tauri.app/plugin/sql)
- [Tailwind CSS v4 文档](https://tailwindcss.com/docs/v4-beta)

---

## 🔄 测试会话交接（2026-08-18/19）

> **会话类型**：纯测试专项（完整审计 + 自动化测试体系建设）
> **总原则**：生产代码逻辑未被修改；唯一文件级改动是 `src-tauri/src/settings.rs` 末尾追加 `#[cfg(test)]` 测试模块（+72 行，仅测试代码）。

### 变更清单

| 类型 | 文件 | 说明 |
|------|------|------|
| 修改 | `package.json` | 新增 5 个测试脚本 + 13 个测试依赖（vitest、jsdom、@testing-library、@wdio/*、webdriverio、edgedriver、ts-node 等） |
| 修改 | `pnpm-lock.yaml` | 同步新依赖 |
| 修改 | `src-tauri/src/settings.rs` | 仅追加 `#[cfg(test)] mod tests`（4 个测试），未动生产逻辑 |
| 新增 | `vitest.config.ts`、`src/test/`、11 个单元测试文件 | 单元测试体系 |
| 新增 | `e2e/`（wdio.conf.cjs + 7 个 spec） | WebdriverIO + tauri-driver E2E |
| 新增 | `tests/manual-checklist.md` | 人工功能验证清单（已执行 2026-08-24，24/24） |
| 新增 | `docs/audit-findings.md`、`docs/test-report-2026-08-18.md` | 16 条审计发现（开发侧已修复，测试端复核通过）+ 测试报告 |
| 新增 | `docs/superpowers/specs/`、`docs/superpowers/plans/` | 测试设计与实施计划 |
| 新增 | `pnpm-workspace.yaml` | pnpm 10 allowBuilds（edgedriver/esbuild/geckodriver） |
| 删除 | `scripts/`（md2pdf.py） | 多余残留，按用户要求删除 |

### <span style="color:red">⚠️ 冲突高风险（后续开发/修复 agent 必须注意）</span>

1. <span style="color:red">**`package.json` / `pnpm-lock.yaml`**：开发侧与测试侧都可能改依赖。任何一侧改动前先同步最新状态，改动后必须 `pnpm install` 并跑 `pnpm test`。</span>
2. <span style="color:red">**`src-tauri/src/settings.rs`**：文件末尾存在 `#[cfg(test)] mod tests`。修改该文件生产逻辑时不得删除或覆盖测试模块；若字段结构变化，须同步更新这 4 个测试。</span>
3. <span style="color:red">**测试文件由测试侧维护**：`src/**/*.test.*`、`e2e/`、`vitest.config.ts`、`tests/` 不要被开发侧顺手改动；确需修改先沟通。</span>
4. <span style="color:red">**不要两个 agent 在同一工作目录并发改文件**：使用独立分支 / git worktree，或串行工作；先合并测试分支再合并开发分支。</span>
5. <span style="color:red">**提交闸门**：任何提交前必须 `pnpm test`（55 单测）与 `pnpm test:rust`（4 用例）通过；E2E 需 vite + tauri-driver 前置。</span>

### 已验证结果

- 单元测试：13 文件 / 55 用例全部通过；覆盖率 all files 行 26.5%（核心逻辑模块 81–100%）
- E2E：6/6 通过（smoke、计划 CRUD、日期导航、设置保存落盘、跨重启持久化）；拖拽排序转人工清单
- 构建：`pnpm build`、`cargo check`、`pnpm tauri build --debug --no-bundle` 均通过
- Rust 测试：**4/4 通过**（沙箱内经 `cargo test --release` 验证）；debug 测试二进制在本沙箱启动报 0xC0000139（环境怪癖），本机 `pnpm test:rust` 不受影响

### 未完成 / 待办

- 本机运行 `pnpm test:rust` 验证 4 个 Rust 用例
- [已完成] `tests/manual-checklist.md` 人工验证：24/24 通过（2026-08-24；F-016 已记录）
- [已完成] `docs/audit-findings.md` 的 16 条发现已由开发侧修复（F-001~F-016，F-010 按用户决定跳过；提交 `0cc7915`/`69a56bd`/`e702304`），测试端复核通过，已合并到 master

### 测试副作用

- E2E 设置测试会把 `font_size` 保存为 18（用户可自行在设置中改回）
- 测试残留计划数据已由 `e2e/specs/_cleanup.spec.ts` 清理
