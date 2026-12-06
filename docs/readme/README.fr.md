<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../docs/images/logo-dark.svg">
    <img alt="Larakit" src="../../docs/images/logo.svg" width="320">
  </picture>
</h1>

<p align="center">
  <b>Panneaux d'administration pour Laravel.</b>
</p>

<p align="center">
  <a href="https://demo.larakit.com"><img alt="Essayer la démo en ligne" src="../../docs/images/demo-button.svg" height="52"></a>
  &nbsp;
  <a href="../../docs/README.md"><img alt="Lire la documentation" src="../../docs/images/docs-button.svg" height="52"></a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/larakit"><img alt="npm" src="https://img.shields.io/npm/v/larakit?label=npm"></a>
  <a href="https://crates.io/crates/larakit"><img alt="crates.io" src="https://img.shields.io/crates/v/larakit"></a>
  <a href="https://pkg.go.dev/github.com/larakitdev/larakit-go"><img alt="Go Reference" src="https://pkg.go.dev/badge/github.com/larakitdev/larakit-go.svg"></a>
  <a href="../../LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-blue"></a>
</p>

<p align="center">

[English](../../README.md) · [Türkçe](README.tr.md) · [Español](README.es.md) · [Deutsch](README.de.md) · **Français** · [日本語](README.ja.md) · [简体中文](README.zh-CN.md)

</p>

Décrivez vos écrans dans le langage de votre projet : tableaux, formulaires, actions, infolists et tableaux de bord.
Larakit les sert avec une interface React soignée et embarquée dans le paquet, sans Node ni étape de build dans votre
projet. Chaque langage parle un même protocole JSON : tous bénéficient ainsi de la même interface, des mêmes thèmes et
des mêmes plugins. Aujourd'hui, [Laravel Go](https://laravel.com/go) et [Laravel Rust](https://laravel.com/rust) sont
pris en charge.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../../docs/images/dashboard-dark.png">
  <img alt="Un tableau de bord Larakit avec statistiques, courbe, barres, colonnes et graphique en anneau" src="../../docs/images/dashboard.png">
</picture>

Larakit est encore avant la version 1.0 : une version mineure peut donc faire évoluer l'API. Le
[journal des modifications](../../CHANGELOG.md) indique ce qui a changé.

## Démarrage rapide

### 1. Installer Larakit

Dans un projet Laravel Go ou Laravel Rust :

```bash
npx larakit install
```

La commande détecte le langage du projet, configure le panneau sur `/admin`, ajoute en option les rôles en base de
données et le menu utilisateur, affiche chaque fichier concerné et demande confirmation avant d'écrire. Voir le
[guide d'installation](../../docs/getting-started/installation.md).

### 2. Générer des ressources, pages et widgets

```bash
npx larakit make resource Post
npx larakit make page Settings
npx larakit make widget Overview
```

Chaque commande génère un fichier de départ dans `admin/` (Go) ou `src/admin/` (Rust), prêt à être enregistré dans
votre panneau. Suivez [votre premier écran](../../docs/getting-started/first-screen.md) pour un guide pas à pas.

### 3. Étendre nativement sans JavaScript

Ajoutez des liens stylisés dans la barre supérieure (`Link`), des `TopbarActions` exécutées côté serveur et des
éléments déclaratifs `RenderHook` dans 22 emplacements du panneau directement depuis Go ou Rust — sans fichier JS et
sans remplacer de composant central :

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

Consultez [Barre supérieure et Render Hooks](../../docs/panel/hooks.md) pour les 22 emplacements de hooks, les
permissions et les hooks de plugins.

## Ce qui est inclus

- **Système de boutons et d'actions :** 12 couleurs sémantiques × 5 variantes (`solid`, `soft`, `outline`, `ghost`,
  `link`), 4 tailles, `IconOnly`, `ToggleButtons`, [actions](../../docs/resources/actions.md) de ligne, groupées,
  d'en-tête, de page, de barre supérieure et de hook, `Confirm`, formulaires `Ask`, tiroirs `SlideOver`, et largeurs et
  libellés de modales personnalisables.
- **Formulaires et plus de 20 champs :** `RichEditor`, `MarkdownEditor`, `CodeEditor`, `TagsInput`, `KeyValue`,
  `Repeater`, `Slider`, `OneTimeCode`, `FileUpload` et sélecteurs de relations avec recherche et création à la volée,
  organisés en `Section`, `Tabs`, `Grid`, `Fieldset`, `Callout` et assistants `Wizard` multi-étapes — le tout validé
  côté serveur. Voir [Formulaires](../../docs/resources/forms.md) et [Champs](../../docs/resources/fields.md).
- **Tableaux et écrans de données :** Recherche, tri, [onglets de tableau](../../docs/resources/tables.md) avec
  `tabCounts` en direct, résumés de colonnes (`sum`, `avg`, `min`, `max`, `count`), édition en ligne, groupement de
  lignes, réorganisation par glisser-déposer, export et import CSV, filtres différés/en haut/en modale et
  [Écrans de données](../../docs/resources/data-screens.md) sans modèle alimentés par des slices Go ou structs Rust.
- **Infolists et gestionnaires de relations :** Vues d'enregistrement en lecture seule
  ([Infolists](../../docs/resources/infolists.md)) avec 11 types d'entrées et
  [Gestionnaires de relations](../../docs/resources/relation-managers.md) `HasMany` imbriqués avec CRUD complet.
- **Tableaux de bord et graphiques :** Statistiques, widgets de liste, graphiques en barres, courbes, colonnes,
  anneau, camembert et aires (série simple et multi-séries), filtre de dates global et filtres par widget avec
  `DeferFilters`. Voir [Tableaux de bord](../../docs/dashboards.md).
- **Multi-tenancy et RBAC :** [Multi-tenancy](../../docs/panel/tenancy.md) par requête avec sélecteur d'espace de
  travail et isolation par tenant gardé en session, callbacks `Can` côté serveur ou `Roles` en base de données, et un
  [écran de rôles](../../docs/permissions.md#built-in-roles-screen) optionnel (`#/roles`).
- **Personnalisation progressive :**
  - **22 Render Hooks :** Éléments serveur `RenderHook` sans JS (`HookButton`, `HookAction`, `HookBadge`,
    `HookBanner`, `HookText`) ou plugins clients `api.hook(...)` via `npx larakit hooks publish`.
  - **22 emplacements UI remplaçables :** Générez des wrappers React locaux sans forker Larakit avec `npx larakit ui publish`.
  - **33 jetons CSS style shadcn et 8 thèmes :** Mode sombre (`system`/`light`/`dark`) et CSS `@layer` éditable via
    `npx larakit theme publish`. Voir [Thèmes et mise en page](../../docs/panel/themes-and-layout.md).
  - **64 langues intégrées :** Prise en charge RTL automatique (`ar`, `ckb`, `fa`, `he`, `ur`) et surcharges JSON façon
    Laravel via `npx larakit lang publish`. Voir [Localisation](../../docs/panel/localization.md).
- **Sécurisé par défaut :** Protection CSRF, Content Security Policy stricte, verrouillage optimiste lors des éditions
  et panneaux qui refusent de démarrer sans règle `Access`. Voir [Sécurité](../../docs/security.md).

## Compétences prêtes pour l'IA (AI-Ready Skills)

Larakit rend chaque API Go, Rust, CLI et protocole immédiatement découvrable par les assistants IA grâce à **10 skills
intégrées** :

```bash
# Lister toutes les skills incluses
npx larakit skills list

# Installer dans .agents/skills (Codex / Antigravity, par défaut)
npx larakit skills install

# Ou cibler Claude Code (.claude/skills), Cursor (.cursor/skills) ou les trois
npx larakit skills install --target claude
npx larakit skills install --target cursor
npx larakit skills install --target all
```

| Skill | Ce qu'elle couvre |
|---|---|
| `larakit` | Vue d'ensemble et routeur principal entre les APIs Go et Rust |
| `larakit-buttons` | Système de boutons 12 couleurs × 5 variantes, `ToggleButtons`, barre supérieure et hooks |
| `larakit-hooks-and-overrides` | 22 render hooks, `Link`/`TopbarActions`, jetons CSS, langues et 22 surcharges UI |
| `larakit-resources-and-tables` | Ressources, `DataScreen`, colonnes, onglets, résumés, édition en ligne, groupement et CSV |
| `larakit-forms-and-fields` | Plus de 20 champs, `Callout`, `Wizard`, visibilité conditionnelle et validation serveur |
| `larakit-actions-and-modals` | Actions de ligne, groupées, d'en-tête, de page, de barre supérieure et de hook, `Ask` et `SlideOver` |
| `larakit-infolists-and-relations` | Vues autonomes `Infolist` et gestionnaires de relations `HasMany` |
| `larakit-dashboards-and-widgets` | Tableaux de bord, `Page` / `PageForm` / `RecordPage` personnalisées, graphiques et filtres |
| `larakit-auth-roles-and-tenancy` | `Access`, `User`/`Visitor`, `Can` vs `Roles`, `RolesScreen` et multi-tenancy |
| `larakit-plugins-and-cli` | CLI `npx larakit`, schéma `larakit.json`, `api` JS des plugins et tests navigateur |

Voir [La ligne de commande](../../docs/cli.md) et [Plugins](../../docs/plugins.md) pour plus de détails.

## Prérequis

| | Version |
|---|---|
| Go | 1.27.4 ou ultérieur, avec go.laravel.com v0.2 |
| Rust | 1.99 ou ultérieur, avec laravel-rust 0.2 |
| Bases de données | SQLite, PostgreSQL et MySQL |
| La commande `larakit` | Node.js 20.11 ou ultérieur, uniquement sur votre poste |

## Contribuer

Larakit est développé dans ce dépôt : `go` et `rust` contiennent les paquets, `ui` l'interface React, `cli` la
commande `larakit`, `skills` les compétences agents intégrées et `protocol` le protocole JSON avec les tests que chaque
langage doit passer. [larakit-go](https://github.com/larakitdev/larakit-go) et
[larakit-rust](https://github.com/larakitdev/larakit-rust) sont des copies en lecture seule. Les issues et pull
requests sont les bienvenues ; pour un changement important, merci d'ouvrir d'abord une issue.

Veuillez signaler tout problème de sécurité en privé, comme expliqué dans [SECURITY.md](../../SECURITY.md).

## Licence

MIT. Voir [LICENSE](../../LICENSE). Laravel est une marque déposée de Laravel Holdings Inc. Larakit est un projet
indépendant, qui n'est ni réalisé par ni affilié à Laravel.
