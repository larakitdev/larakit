<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../docs/images/logo-dark.svg">
    <img alt="Larakit" src="../../docs/images/logo.svg" width="320">
  </picture>
</h1>

<p align="center">
  <b>Laravel のための管理パネル。</b>
</p>

<p align="center">
  <a href="https://demo.larakit.com"><img alt="ライブデモを試す" src="../../docs/images/demo-button.svg" height="52"></a>
  &nbsp;
  <a href="https://larakit.com/docs"><img alt="ドキュメントを読む" src="../../docs/images/docs-button.svg" height="52"></a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/larakit"><img alt="npm" src="https://img.shields.io/npm/v/larakit?label=npm"></a>
  <a href="https://crates.io/crates/larakit"><img alt="crates.io" src="https://img.shields.io/crates/v/larakit"></a>
  <a href="https://pkg.go.dev/github.com/larakitdev/larakit-go"><img alt="Go Reference" src="https://pkg.go.dev/badge/github.com/larakitdev/larakit-go.svg"></a>
  <a href="../../LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-blue"></a>
</p>

<p align="center">

[English](../../README.md) · [Türkçe](README.tr.md) · [Español](README.es.md) · [Deutsch](README.de.md) · [Français](README.fr.md) · **日本語** · [简体中文](README.zh-CN.md)

</p>

Larakit は [Laravel Go](https://laravel.com/go) または [Laravel Rust](https://laravel.com/rust) のアプリケーションに管理パネルを追加します。テーブル、フォーム、アクション、ダッシュボードをサーバーのコードで記述すると、Larakit がそれを Inertia のページとして送り、アプリケーション自身の React フロントエンドが `@larakit/react` パッケージで描画します（サーバー側レンダリングにも対応）。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../../docs/images/dashboard-dark.png">
  <img alt="統計、折れ線グラフ、棒グラフ、縦棒グラフ、ドーナツグラフを含む Larakit のダッシュボード" src="../../docs/images/dashboard.png">
</picture>

Larakit は 1.0 より前のため、マイナーバージョンでも API が変わることがあります。変更点は[変更履歴](../../CHANGELOG.md)にあります。

## クイックスタート

新しい Laravel Go または Laravel Rust プロジェクトで:

```bash
npx larakit install
```

コマンドは 3 つの質問（パネルのアドレス、ロール、最初の管理者）をしたあと、パネルとそのページをフロントエンドに追加し、アプリケーションをビルドして最初の管理者を作成します。アプリケーションを起動して `/admin` を開いてください。

Larakit 0.4 からの移行ですか？ `npx larakit upgrade` がアプリケーションを 0.5 に移行し、手作業で残る項目を一覧にします。

## さらに詳しく

[ドキュメント](https://larakit.com/docs)（英語）は各ページを Go 用と Rust 用に分けて表示します: インストール、最初の画面、フォーム、アクション、ダッシュボード、ロール、テーマ、レイアウトのパーツ、プラグイン、コマンドライン。

## 動作環境

| | バージョン |
|---|---|
| Go | 1.27.4 以降, go.laravel.com v0.2 |
| Rust | 1.99 以降, laravel-rust 0.2 |
| Node.js | 20.11 以降 (アプリケーションのフロントエンドと `larakit` コマンド用) |
| データベース | SQLite, PostgreSQL, MySQL |

## ライセンス

MIT。[LICENSE](../../LICENSE) を参照してください。Laravel は Laravel Holdings Inc. の商標です。Larakit は独立したプロジェクトであり、Laravel によって作られたものでも、Laravel と提携しているものでもありません。
