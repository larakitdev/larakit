<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../docs/images/logo-dark.svg">
    <img alt="Larakit" src="../../docs/images/logo.svg" width="320">
  </picture>
</h1>

<p align="center">
  <b>面向 Laravel 的后台管理面板。</b>
</p>

<p align="center">
  <a href="https://demo.larakit.com"><img alt="体验在线演示" src="../../docs/images/demo-button.svg" height="52"></a>
  &nbsp;
  <a href="../../docs/README.md"><img alt="阅读文档" src="../../docs/images/docs-button.svg" height="52"></a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/larakit"><img alt="npm" src="https://img.shields.io/npm/v/larakit?label=npm"></a>
  <a href="https://crates.io/crates/larakit"><img alt="crates.io" src="https://img.shields.io/crates/v/larakit"></a>
  <a href="https://pkg.go.dev/github.com/larakitdev/larakit-go"><img alt="Go Reference" src="https://pkg.go.dev/badge/github.com/larakitdev/larakit-go.svg"></a>
  <a href="../../LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-blue"></a>
</p>

<p align="center">

[English](../../README.md) · [Türkçe](README.tr.md) · [Español](README.es.md) · [Deutsch](README.de.md) · [Français](README.fr.md) · [日本語](README.ja.md) · **简体中文**

</p>

使用项目本身的语言来声明界面：表格、表单、操作、详情视图（Infolist）和仪表盘。Larakit 通过内置在包中的精致 React
UI 来渲染它们，因此你的项目无需 Node，也无需前端构建步骤。所有语言共用同一套 JSON 协议，从而获得完全一致的
界面、主题和插件生态。目前已支持 [Laravel Go](https://laravel.com/go) 与 [Laravel Rust](https://laravel.com/rust)。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../../docs/images/dashboard-dark.png">
  <img alt="包含统计卡片、折线图、条形图、柱状图和环形图的 Larakit 仪表盘" src="../../docs/images/dashboard.png">
</picture>

Larakit 仍处于 1.0 之前的阶段，次版本更新仍可能调整 API。具体变更请查阅[更新日志](../../CHANGELOG.md)。

## 快速开始

### 1. 安装 Larakit

在 Laravel Go 或 Laravel Rust 项目目录下运行：

```bash
npx larakit install
```

它会自动识别项目语言、在 `/admin` 配置后台面板、可选添加基于数据库的角色权限与用户菜单，并在写入前列出所有
将修改的文件供你确认。详情参阅[安装指南](../../docs/getting-started/installation.md)。

### 2. 生成资源、自定义页面与小部件

```bash
npx larakit make resource Post
npx larakit make page Settings
npx larakit make widget Overview
```

每条命令都会在 `admin/`（Go）或 `src/admin/`（Rust）生成可直接注册到面板的起始文件。按步骤搭建请参考
[你的第一个界面](../../docs/getting-started/first-screen.md)。

### 3. 零 JavaScript 原生扩展

无需覆盖核心组件、无需编写任何 JS，即可直接在 Go 或 Rust 中添加带样式的顶栏链接（`Link`）、服务端执行的
`TopbarActions`，以及可挂载到 22 个界面插槽的声明式 `RenderHook` 元素：

```go
panel := &larakit.Panel{
	Name:   "Admin",
	Path:   "/admin",
	Access: func(r *web.Request) bool { return auth.Check(r) },
	Links: []larakit.Link{
		{
			Label: "Docs", Href: "https://larakit.com", Icon: "book",
			Color: "indigo", Variant: "soft", Size: "sm",
			Badge: "v1", BadgeColor: "success",
		},
	},
	TopbarActions: []action.Action[larakit.None]{
		larakit.HeaderAction("sync", "Sync", func(ctx context.Context) (string, error) {
			return "Synced.", nil
		}).Icon("refresh").Color("primary").Soft().Size("sm"),
	},
}
panel.RenderHook("content.start",
	larakit.HookBanner("Maintenance").
		Description("Read-only mode starts at 02:00 UTC.").
		Icon("warning").Color("warning"),
)
```

```rust
let panel = Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some())
    .links([
        Link::new("Docs", "https://larakit.com")
            .icon("book").color("indigo").soft().size("sm")
            .badge("v1").badge_color("success"),
    ])
    .topbar_action(
        Action::new("sync", "Sync", |_: ()| async { Ok("Synced.".to_owned()) })
            .icon("refresh").color("primary").soft().size("sm"),
    )
    .render_hook(
        "content.start",
        HookItem::banner("Maintenance")
            .description("Read-only mode starts at 02:00 UTC.")
            .icon("warning").color("warning"),
    );
```

完整 22 个渲染钩子位置、权限约定和插件钩子请参阅[顶栏与渲染钩子](../../docs/panel/hooks.md)。

## 核心特性

- **按钮与操作体系：** 12 种语义色彩 × 5 种变体（`solid`、`soft`、`outline`、`ghost`、`link`）、4 种尺寸、
  `IconOnly`、`ToggleButtons`、行级/批量/表头/页面/顶栏/钩子[操作](../../docs/resources/actions.md)、`Confirm`
  确认弹窗、`Ask` 表单弹窗、`SlideOver` 抽屉以及可自定义的弹窗宽度与按钮文案。
- **表单与 20+ 字段类型：** 内置 `RichEditor`、`MarkdownEditor`、`CodeEditor`、`TagsInput`、`KeyValue`、
  `Repeater`、`Slider`、`OneTimeCode`、`FileUpload` 以及支持搜索和“新建”的关联选择器，可搭配 `Section`、
  `Tabs`、`Grid`、`Fieldset`、`Callout` 与多步 `Wizard` 布局——全部校验均在服务端执行。详见
  [表单](../../docs/resources/forms.md)与[字段](../../docs/resources/fields.md)。
- **表格与数据界面：** 搜索、排序、带实时 `tabCounts` 的[表格标签页](../../docs/resources/tables.md)、列汇总
  （`sum`、`avg`、`min`、`max`、`count`）、单元格内联编辑、行分组、拖拽排序、CSV 导出与导入、延迟/顶部/弹窗
  过滤器，以及由 Go 切片或 Rust 结构体驱动的无模型[数据界面](../../docs/resources/data-screens.md)。
- **详情视图与关联管理器：** 包含 11 种条目类型的只读详情页（[Infolist](../../docs/resources/infolists.md)）以及
  支持完整子记录 CRUD 的嵌套 `HasMany` [关联管理器](../../docs/resources/relation-managers.md)。
- **仪表盘与图表：** 统计卡片、列表小部件、条形图、折线图、柱状图、环形图、饼图与面积图（单系列及多系列）、全局
  日期筛选器以及支持 `DeferFilters` 的小部件筛选器。详见[仪表盘](../../docs/dashboards.md)。
- **多租户与 RBAC：** 基于请求的多租户工作区切换与 会话保存的租户隔离（[多租户](../../docs/panel/tenancy.md)）、
  服务端 `Can` 回调或数据库驱动的 `Roles`，以及可选内置的[角色管理界面](../../docs/permissions.md#built-in-roles-screen)（`#/roles`）。
- **渐进式定制能力：**
  - **22 个渲染钩子：** 零 JS 服务端 `RenderHook`（`HookButton`、`HookAction`、`HookBadge`、`HookBanner`、
    `HookText`），或通过 `npx larakit hooks publish` 生成客户端 `api.hook(...)` 插件。
  - **22 个 UI 插槽覆盖：** 通过 `npx larakit ui publish` 生成本地 React 包装组件，无需分叉源码。
  - **33 个 shadcn 风格 CSS Token 与 8 套预设：** 深色模式（`system`/`light`/`dark`）与 `npx larakit theme publish`
    生成的 `@layer` 样式表。详见[主题与布局](../../docs/panel/themes-and-layout.md)。
  - **内置 64 种语言：** 自动支持 RTL（`ar`、`ckb`、`fa`、`he`、`ur`）及 `npx larakit lang publish` 生成的
    Laravel 风格 JSON 覆盖文件。详见[本地化](../../docs/panel/localization.md)。
- **默认安全：** 内置 CSRF 防护、严格 Content Security Policy、编辑乐观锁，以及未配置 `Access` 规则即拒绝启动的
  安全保护。详见[安全指南](../../docs/security.md)。

## 面向 AI 的技能包（AI-Ready Skills）

Larakit 内置 **10 个智能体技能包（Skills）**，让所有 Go、Rust、CLI 与协议 API 都能被 AI 编程助手直接检索使用：

```bash
# 查看全部内置技能
npx larakit skills list

# 安装到 .agents/skills（Codex / Antigravity，默认）
npx larakit skills install

# 或指定 Claude Code (.claude/skills)、Cursor (.cursor/skills) 或全部目标
npx larakit skills install --target claude
npx larakit skills install --target cursor
npx larakit skills install --target all
```

| 技能包 | 涵盖内容 |
|---|---|
| `larakit` | Go 与 Rust 面板 API 的总览与路由索引 |
| `larakit-buttons` | 12 色 × 5 变体按钮体系、`ToggleButtons`、顶栏与钩子位置 |
| `larakit-hooks-and-overrides` | 22 个渲染钩子、`Link`/`TopbarActions`、CSS Token、语言包与 22 个 UI 插槽覆盖 |
| `larakit-resources-and-tables` | 资源、`DataScreen`、列、标签页、汇总、内联编辑、行分组与 CSV 导入导出 |
| `larakit-forms-and-fields` | 20+ 表单字段、`Callout`、`Wizard`、条件显隐与服务端校验 |
| `larakit-actions-and-modals` | 行/批量/表头/页面/顶栏/钩子操作、`Ask` 表单与 `SlideOver` 抽屉 |
| `larakit-infolists-and-relations` | 独立 `Infolist` 详情页与 `HasMany` 关联管理器 |
| `larakit-dashboards-and-widgets` | 仪表盘、自定义 `Page` / `PageForm` / `RecordPage`、图表与小部件筛选器 |
| `larakit-auth-roles-and-tenancy` | `Access`、`User`/`Visitor`、`Can` 与 `Roles`、`RolesScreen` 及多租户 |
| `larakit-plugins-and-cli` | `npx larakit` CLI、`larakit.json` 规范、插件 JS `api` 与浏览器测试 |

详情请参阅[命令行工具](../../docs/cli.md)与[插件开发](../../docs/plugins.md)。

## 运行要求

| | 版本要求 |
|---|---|
| Go | 1.27.4 或更高版本，搭配 go.laravel.com v0.2 |
| Rust | 1.99 或更高版本，搭配 laravel-rust 0.2 |
| 数据库 | SQLite、PostgreSQL 和 MySQL |
| `larakit` 命令 | Node.js 20.11 或更高版本（仅在本地开发机需要） |

## 参与贡献

Larakit 在本仓库中开发：`go` 与 `rust` 存放各语言后端包，`ui` 为 React 前端界面，`cli` 为 `larakit` 命令行工具，
`skills` 存放内置智能体技能，`protocol` 为 JSON 协议及每种语言必须通过的一致性测试。
[larakit-go](https://github.com/larakitdev/larakit-go) 与 [larakit-rust](https://github.com/larakitdev/larakit-rust)
为只读镜像仓库。欢迎提交 Issue 和 Pull Request；对于较大改动，请先创建 Issue 讨论。

如发现安全漏洞，请按 [SECURITY.md](../../SECURITY.md) 的说明私下报告。

## 许可证

MIT。详见 [LICENSE](../../LICENSE)。Laravel 是 Laravel Holdings Inc. 的注册商标。Larakit 为独立开源项目，非 Laravel
官方制作，亦无从属关系。
