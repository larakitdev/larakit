<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../docs/images/logo-dark.svg">
    <img alt="Larakit" src="../../docs/images/logo.svg" width="320">
  </picture>
</h1>

<p align="center">
  <b>Laravel 向けの管理画面（Admin Panel）。</b>
</p>

<p align="center">
  <a href="https://demo.larakit.com"><img alt="ライブデモを試す" src="../../docs/images/demo-button.svg" height="52"></a>
  &nbsp;
  <a href="../../docs/README.md"><img alt="ドキュメントを読む" src="../../docs/images/docs-button.svg" height="52"></a>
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

テーブル、フォーム、アクション、インフォリスト、ダッシュボードなど、画面の定義をすべてプロジェクト自身の言語で記述できます。Larakit はパッケージに内蔵された洗練された React UI でそれらを提供するため、プロジェクト側での Node やビルド工程は不要です。すべての言語が単一の JSON プロトコルで通信するため、どの言語でも同じ UI・同じテーマ・同じプラグインを利用できます。現在は [Laravel Go](https://laravel.com/go) と [Laravel Rust](https://laravel.com/rust) に対応しています。

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../../docs/images/dashboard-dark.png">
  <img alt="統計、折れ線グラフ、棒グラフ、縦棒グラフ、ドーナツグラフを備えた Larakit ダッシュボード" src="../../docs/images/dashboard.png">
</picture>

Larakit は 1.0 未満のため、マイナーバージョンで API が変更される場合があります。変更点は[変更履歴 (CHANGELOG.md)](../../CHANGELOG.md) をご覧ください。

## クイックスタート

### 1. Larakit をインストール

Laravel Go または Laravel Rust プロジェクトのディレクトリで実行します：

```bash
npx larakit install
```

プロジェクトの言語を自動検出し、`/admin` に管理パネルを作成します。必要に応じて DB ベースのロール機能やユーザーメニューも追加でき、変更される全ファイルを事前に表示して確認を取ってから書き込みます。詳しくは[インストールガイド](../../docs/getting-started/installation.md)をご覧ください。

### 2. リソース・ページ・ウィジェットを生成

```bash
npx larakit make resource Post
npx larakit make page Settings
npx larakit make widget Overview
```

各コマンドは `admin/`（Go）または `src/admin/`（Rust）にスターターファイルを生成し、パネルへすぐ登録できる状態にします。手順の詳細は[最初の画面を作る](../../docs/getting-started/first-screen.md)をご参照ください。

### 3. JavaScript ゼロでネイティブ拡張

コアコンポーネントを上書きしたり JS を書いたりせずに、Go や Rust から直接スタイル付きトップバーリンク（`Link`）、サーバー実行型の `TopbarActions`、22 か所のスロットに挿入できる宣言的 `RenderHook` を定義できます：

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

全 22 か所のフック位置、権限、プラグインフックの詳細は[トップバーとレンダーフック](../../docs/panel/hooks.md)をご覧ください。

## 主な機能

- **ボタン & アクションシステム:** 12 種類のセマンティックカラー × 5 バリアント（`solid`、`soft`、`outline`、`ghost`、`link`）、4 サイズ、`IconOnly`、`ToggleButtons`、行・一括・ヘッダー・ページ・トップバー・フックの各[アクション](../../docs/resources/actions.md)、`Confirm`、`Ask` フォーム、`SlideOver` ドロワー、モーダル幅とボタンラベルのカスタマイズに対応。
- **フォーム & 20 種類以上のフィールド:** `RichEditor`、`MarkdownEditor`、`CodeEditor`、`TagsInput`、`KeyValue`、`Repeater`、`Slider`、`OneTimeCode`、`FileUpload`、新規作成付きの検索可能リレーションセレクトを備え、`Section`、`Tabs`、`Grid`、`Fieldset`、`Callout`、多段階 `Wizard` レイアウトで構成可能。すべてサーバー側でバリデーションされます。詳細は[フォーム](../../docs/resources/forms.md)および[フィールド](../../docs/resources/fields.md)へ。
- **テーブル & データスクリーン:** 検索・ソート、リアルタイム `tabCounts` 付き[テーブルタブ](../../docs/resources/tables.md)、列サマリー（`sum` / `avg` / `min` / `max` / `count`）、インラインセル編集、行グルーピング、ドラッグ＆ドロップ並び替え、CSV エクスポート／インポート、遅延／上部／モーダルフィルター、そして Go スライスや Rust 構造体で動くモデル不要の[データスクリーン](../../docs/resources/data-screens.md)。
- **インフォリスト & リレーションマネージャー:** 11 種類のエントリ型を持つ読み取り専用レコード詳細ビュー（[インフォリスト](../../docs/resources/infolists.md)）と、完全な子 CRUD を備えたネスト `HasMany` [リレーションマネージャー](../../docs/resources/relation-managers.md)。
- **ダッシュボード & チャート:** Stats、List ウィジェット、Bar / Line / Column / Doughnut / Pie / Area チャート（単一・複数シリーズ）、グローバル日付フィルター、`DeferFilters` 対応ウィジェット個別フィルター。詳細は[ダッシュボード](../../docs/dashboards.md)へ。
- **マルチテナント & RBAC:** ワークスペース切替と セッションで保持するテナント分離を備えたリクエスト単位の[マルチテナント](../../docs/panel/tenancy.md)、サーバー強制の `Can` コールバックまたは DB ベースの `Roles`、オプトインの[ロール管理画面](../../docs/permissions.md#built-in-roles-screen)（`#/roles`）。
- **段階的なカスタマイズ:**
  - **22 種類のレンダーフック:** JS 不要のサーバー側 `RenderHook`（`HookButton`、`HookAction`、`HookBadge`、`HookBanner`、`HookText`）または `npx larakit hooks publish` による `api.hook(...)` プラグイン。
  - **22 種類の UI スロット差し替え:** `npx larakit ui publish` により Larakit をフォークせずローカルの React ラッパーを生成。
  - **33 個の shadcn スタイル CSS トークン & 8 プリセット:** ダークモード（`system`/`light`/`dark`）および `npx larakit theme publish` による `@layer` CSS カスタマイズ。詳細は[テーマとレイアウト](../../docs/panel/themes-and-layout.md)へ。
  - **64 言語を標準内蔵:** 自動 RTL（`ar`、`ckb`、`fa`、`he`、`ur`）および `npx larakit lang publish` による Laravel 流の JSON 上書き。詳細は[ローカライゼーション](../../docs/panel/localization.md)へ。
- **デフォルトで安全:** CSRF 保護、厳格な Content Security Policy、編集時の楽観的ロック、`Access` ルールなしでは起動を拒否する設計。詳細は[セキュリティ](../../docs/security.md)へ。

## AI エージェント対応スキル（AI-Ready Skills）

Larakit は **10 種類の同梱エージェントスキル** によって、Go・Rust・CLI・プロトコルの全 API を AI ツールから即座に発見・活用できるようにしています：

```bash
# 同梱スキルの一覧を表示
npx larakit skills list

# .agents/skills へインストール（Codex / Antigravity、デフォルト）
npx larakit skills install

# Claude Code (.claude/skills)、Cursor (.cursor/skills)、またはすべてを対象にインストール
npx larakit skills install --target claude
npx larakit skills install --target cursor
npx larakit skills install --target all
```

| スキル | 対象範囲 |
|---|---|
| `larakit` | Go / Rust パネル API 全体の概要とルーター |
| `larakit-buttons` | 12 色 × 5 バリアントのボタン体系、`ToggleButtons`、トップバーとフック配置 |
| `larakit-hooks-and-overrides` | 22 レンダーフック、`Link`/`TopbarActions`、CSS トークン、言語、22 UI スロット差し替え |
| `larakit-resources-and-tables` | リソース、`DataScreen`、列、タブ、サマリー、インライン編集、グルーピング、CSV |
| `larakit-forms-and-fields` | 20 種類以上のフィールド、`Callout`、`Wizard`、条件付き表示、サーバーバリデーション |
| `larakit-actions-and-modals` | 行・一括・ヘッダー・ページ・トップバー・フックアクション、`Ask`、`SlideOver` |
| `larakit-infolists-and-relations` | 独立 `Infolist` ビューと `HasMany` リレーションマネージャー |
| `larakit-dashboards-and-widgets` | ダッシュボード、カスタム `Page` / `PageForm` / `RecordPage`、チャートとフィルター |
| `larakit-auth-roles-and-tenancy` | `Access`、`User`/`Visitor`、`Can` と `Roles`、`RolesScreen`、マルチテナント |
| `larakit-plugins-and-cli` | `npx larakit` CLI、`larakit.json` スキーマ、プラグイン JS `api`、ブラウザテスト |

詳細は[コマンドライン](../../docs/cli.md)と[プラグイン](../../docs/plugins.md)をご覧ください。

## 動作要件

| | バージョン |
|---|---|
| Go | 1.27.4 以降（go.laravel.com v0.2） |
| Rust | 1.99 以降（laravel-rust 0.2） |
| データベース | SQLite、PostgreSQL、MySQL |
| `larakit` コマンド | Node.js 20.11 以降（開発マシン上のみ必要） |

## コントリビュート

Larakit はこのリポジトリで開発されています：`go` と `rust` が各言語パッケージ、`ui` が React UI、`cli` が `larakit` コマンド、`skills` が同梱エージェントスキル、`protocol` が各言語が通過すべきテスト付きの JSON プロトコルを保持しています。[larakit-go](https://github.com/larakitdev/larakit-go) と [larakit-rust](https://github.com/larakitdev/larakit-rust) は読み取り専用ミラーです。Issue や Pull Request を歓迎します（大きな変更は事前に Issue を開いてご相談ください）。

セキュリティ上の問題は [SECURITY.md](../../SECURITY.md) に従い、非公開でご報告ください。

## ライセンス

MIT ライセンスです。[LICENSE](../../LICENSE) を参照してください。Laravel は Laravel Holdings Inc. の商標です。Larakit は独立したプロジェクトであり、Laravel によって作成されたものではなく、提携関係もありません。
