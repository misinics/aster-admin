# 后台基础框架样式规范

## 设计方向

当前后台固定为统一后台框架的科技型工具台风格：

- 工作区优先承载数据、表格、筛选和表单，不做营销式 hero。
- 页面保持高信息密度，但整体外壳必须轻、克制、低对比。
- 保留 neutral/zinc、muted 侧栏和 inset 内容面板，同时加入冷青蓝运行信号、低透明网格和细状态线。
- 所有样式使用 Tailwind class 和 `src/assets/index.css` 的框架级 token/component layer，不新增 SCSS/Sass。
- 图标统一使用 `lucide-vue-next`。
- 组件优先使用 `shadcn-vue` 源码组件。

## 颜色

| 角色 | 用途 |
| --- | --- |
| Cold Signal | 主按钮、焦点态、当前导航线、运行状态条 |
| Muted Sidebar | 左侧主导航背景，使用浅色中性面，不使用深色大块 |
| Inset Workspace | 右侧内容区以圆角边框面板嵌入 sidebar 背景 |
| Card Surface | 内容容器、查询区、信息卡，使用近白色表面加细边框 |
| Signal Soft | 筛选区、表头、hover、选中 tab 的浅色底 |
| Warning / Info / Destructive | 审核、同步、风险等状态徽标，只作为小面积点缀 |

## 页面骨架

业务页统一使用 `PageShell`：

- `eyebrow`：模块域，如 `Business`、`System`
- `title`：页面标题
- `description`：一句页面说明
- `actions`：右上角页面操作区

页面内容按以下顺序组织：

1. 页面标题区
2. 运行信号区，使用 `PageShell` 的 `signals` slot
3. 查询/筛选区
4. 主内容区
5. 分页/状态区
6. 抽屉或弹窗表单

## 布局密度

| 区域 | 规范 |
| --- | --- |
| Sidebar | 268px 展开，76px 收起 |
| Header | 58px desktop，56px mobile |
| Tabs | 40px |
| Main padding | desktop 14px，mobile 8px |
| Card radius | 8px |
| Card gap | 12px |
| Button height | 32px/36px 按 shadcn 尺寸使用 |

## 区域质感

- Sidebar 使用浅色 muted 背景和品牌块，当前菜单使用白底、冷色细边框、轻阴影和发光窄条标识。
- Header 使用极浅冷色渐层、全局搜索槽和图标操作，不做重阴影。
- Tabs 留在右侧 inset 面板内部，当前页签使用顶部冷色线和小状态点。
- Content 使用低透明网格工作区底色，页面内容落在 `fm-page-panel` 内。
- 页面标题区不再做独立卡片，运行信号和内容容器成为主视觉。

## 列表页

列表型页面先固定这些区域：

- 查询区：一行优先，移动端自动换行。
- 工具区：刷新、列设置、主操作按钮位置固定。
- 表格区：表头浅灰，行高稳定，移动端表格容器内横向滚动。
- 运行信号区：4 列 desktop，2 列中屏，1 列 mobile，只显示真正有业务含义的系统状态。
- 空状态：使用 dashed border 或 muted 背景，不做夸张插画。
- 分页区：固定在表格容器底部。

## 状态和交互

- hover 只使用颜色、背景、边框变化，不使用会导致布局跳动的 scale。
- focus-visible 必须可见。
- disabled 状态仍保留控件结构，用于框架占位。
- 暗色模式保留，但默认视觉以浅色后台为主。

## 当前阶段

当前阶段优先迁移系统管理能力。后续接入新业务模块时不得破坏已固定的页面骨架。
