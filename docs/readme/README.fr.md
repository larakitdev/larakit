<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../docs/images/logo-dark.svg">
    <img alt="Larakit" src="../../docs/images/logo.svg" width="320">
  </picture>
</h1>

<p align="center">
  <b>Des panneaux d'administration pour Laravel.</b>
</p>

<p align="center">
  <a href="https://demo.larakit.com"><img alt="Essayer la démo" src="../../docs/images/demo-button.svg" height="52"></a>
  &nbsp;
  <a href="https://larakit.com/docs"><img alt="Lire la documentation" src="../../docs/images/docs-button.svg" height="52"></a>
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

Larakit ajoute un panneau d'administration à une application [Laravel Go](https://laravel.com/go) ou [Laravel Rust](https://laravel.com/rust). Vous décrivez les tableaux, formulaires, actions et tableaux de bord dans le code serveur. Larakit les envoie comme pages Inertia, et le frontend React de votre application les dessine avec le paquet `@larakit/react`, aussi côté serveur.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../../docs/images/dashboard-dark.png">
  <img alt="Un tableau de bord Larakit avec des statistiques, une courbe, des barres, des colonnes et un anneau" src="../../docs/images/dashboard.png">
</picture>

Larakit est avant la 1.0 : une version mineure peut encore changer l'API. Le [journal des modifications](../../CHANGELOG.md) dit ce qui a changé.

## Démarrage rapide

Dans un nouveau projet Laravel Go ou Laravel Rust :

```bash
npx larakit install
```

La commande pose trois questions (l'adresse du panneau, les rôles, le premier administrateur), ajoute le panneau et ses pages au frontend, compile l'application et crée le premier administrateur. Lancez l'application et ouvrez `/admin`.

Vous venez de Larakit 0.4 ? `npx larakit upgrade` passe votre application en 0.5 et liste ce qui reste à faire à la main.

## Pour aller plus loin

La [documentation](https://larakit.com/docs) (en anglais) montre chaque page une fois pour Go et une fois pour Rust : installation, premier écran, formulaires, actions, tableaux de bord, rôles, thèmes, parties de la mise en page, plugins et ligne de commande.

## Prérequis

| | Version |
|---|---|
| Go | 1.27.4 ou plus récent, go.laravel.com v0.2 |
| Rust | 1.99 ou plus récent, laravel-rust 0.2 |
| Node.js | 20.11 ou plus récent (Pour le frontend de l'application et la commande `larakit`) |
| Bases de données | SQLite, PostgreSQL, MySQL |

## Licence

MIT. Voir [LICENSE](../../LICENSE). Laravel est une marque de Laravel Holdings Inc. Larakit est un projet indépendant, ni créé par Laravel ni affilié à Laravel.
