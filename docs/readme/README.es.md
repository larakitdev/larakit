<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="../../docs/images/logo-dark.svg">
    <img alt="Larakit" src="../../docs/images/logo.svg" width="320">
  </picture>
</h1>

<p align="center">
  <b>Paneles de administración para Laravel.</b>
</p>

<p align="center">
  <a href="https://demo.larakit.com"><img alt="Prueba la demo en vivo" src="../../docs/images/demo-button.svg" height="52"></a>
  &nbsp;
  <a href="https://larakit.com/docs"><img alt="Lee la documentación" src="../../docs/images/docs-button.svg" height="52"></a>
</p>

<p align="center">
  <a href="https://www.npmjs.com/package/larakit"><img alt="npm" src="https://img.shields.io/npm/v/larakit?label=npm"></a>
  <a href="https://crates.io/crates/larakit"><img alt="crates.io" src="https://img.shields.io/crates/v/larakit"></a>
  <a href="https://pkg.go.dev/github.com/larakitdev/larakit-go"><img alt="Go Reference" src="https://pkg.go.dev/badge/github.com/larakitdev/larakit-go.svg"></a>
  <a href="../../LICENSE"><img alt="MIT license" src="https://img.shields.io/badge/license-MIT-blue"></a>
</p>

<p align="center">

[English](../../README.md) · [Türkçe](README.tr.md) · **Español** · [Deutsch](README.de.md) · [Français](README.fr.md) · [日本語](README.ja.md) · [简体中文](README.zh-CN.md)

</p>

Larakit añade un panel de administración a una aplicación de [Laravel Go](https://laravel.com/go) o [Laravel Rust](https://laravel.com/rust). Describes tablas, formularios, acciones y paneles en el código del servidor. Larakit los envía como páginas de Inertia, y el frontend de React de tu aplicación los dibuja con el paquete `@larakit/react`, también en el servidor.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../../docs/images/dashboard-dark.png">
  <img alt="Un panel de Larakit con estadísticas, un gráfico de líneas, barras, columnas y un gráfico de anillo" src="../../docs/images/dashboard.png">
</picture>

Larakit está antes de la 1.0, así que una versión menor aún puede cambiar la API. El [registro de cambios](../../CHANGELOG.md) dice qué cambió.

## Inicio rápido

En un proyecto nuevo de Laravel Go o Laravel Rust:

```bash
npx larakit install
```

El comando hace tres preguntas (la dirección del panel, los roles, el primer administrador), añade el panel y sus páginas al frontend, compila la aplicación y crea el primer administrador. Inicia la aplicación y abre `/admin`.

¿Vienes de Larakit 0.4? `npx larakit upgrade` lleva tu aplicación a 0.5 y enumera lo que queda por hacer a mano.

## Más

La [documentación](https://larakit.com/docs) (en inglés) muestra cada página una vez para Go y otra para Rust: instalación, tu primera pantalla, formularios, acciones, paneles, roles, temas, partes del layout, plugins y la línea de comandos.

## Requisitos

| | Versión |
|---|---|
| Go | 1.27.4 o posterior, go.laravel.com v0.2 |
| Rust | 1.99 o posterior, laravel-rust 0.2 |
| Node.js | 20.11 o posterior (Para el frontend de la aplicación y el comando `larakit`) |
| Bases de datos | SQLite, PostgreSQL, MySQL |

## Licencia

MIT. Consulta [LICENSE](../../LICENSE). Laravel es una marca registrada de Laravel Holdings Inc. Larakit es un proyecto independiente, no creado por Laravel ni afiliado a Laravel.
