<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../docs/images/logo-dark.svg">
    <img alt="Larakit" src="../../docs/images/logo.svg" width="320">
  </picture>
</h1>

<p align="center">
  <b>Laravel 的管理面板。</b>
</p>

<p align="center">
  <a href="https://demo.larakit.com"><img alt="试用在线演示" src="../../docs/images/demo-button.svg" height="52"></a>
  &nbsp;
  <a href="https://larakit.com/docs"><img alt="阅读文档" src="../../docs/images/docs-button.svg" height="52"></a>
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

Larakit 为 [Laravel Go](https://laravel.com/go) 或 [Laravel Rust](https://laravel.com/rust) 应用添加管理面板。你在服务端代码中描述表格、表单、操作和仪表盘，Larakit 将它们作为 Inertia 页面发送，由应用自己的 React 前端通过 `@larakit/react` 包绘制（也支持服务端渲染）。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../../docs/images/dashboard-dark.png">
  <img alt="一个 Larakit 仪表盘，包含统计、折线图、条形图、柱状图和环形图" src="../../docs/images/dashboard.png">
</picture>

Larakit 尚未到 1.0，因此小版本也可能改变 API。改动见[更新日志](../../CHANGELOG.md)。

## 快速开始

在一个新的 Laravel Go 或 Laravel Rust 项目中：

```bash
npx larakit install
```

该命令会问三个问题（面板地址、角色、第一个管理员），把面板及其页面加入前端，构建应用并创建第一个管理员。启动应用后打开 `/admin`。

从 Larakit 0.4 升级？`npx larakit upgrade` 会把应用迁移到 0.5，并列出需要手动完成的事项。

## 更多

[文档](https://larakit.com/docs)（英文）为每一页分别提供 Go 版和 Rust 版：安装、第一个页面、表单、操作、仪表盘、角色、主题、布局部件、插件和命令行。

## 环境要求

| | 版本 |
|---|---|
| Go | 1.27.4 或更高, go.laravel.com v0.2 |
| Rust | 1.99 或更高, laravel-rust 0.2 |
| Node.js | 20.11 或更高 (用于应用前端和 `larakit` 命令) |
| 数据库 | SQLite, PostgreSQL, MySQL |

## 许可证

MIT。见 [LICENSE](../../LICENSE)。Laravel 是 Laravel Holdings Inc. 的商标。Larakit 是独立项目，并非由 Laravel 制作，也与 Laravel 无关联。
