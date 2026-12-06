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
  <a href="https://demo.larakit.com"><img alt="Probar la demo en vivo" src="../../docs/images/demo-button.svg" height="52"></a>
  &nbsp;
  <a href="../../docs/README.md"><img alt="Leer la documentación" src="../../docs/images/docs-button.svg" height="52"></a>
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

Describe tus pantallas en el lenguaje de tu proyecto: tablas, formularios, acciones, infolists y paneles de control.
Larakit los sirve con una interfaz React pulida e integrada en el paquete, por lo que tu proyecto no necesita Node ni
pasos de compilación. Cada lenguaje habla un único protocolo JSON, así que todos obtienen la misma interfaz, los mismos
temas y los mismos plugins. Hoy son compatibles [Laravel Go](https://laravel.com/go) y
[Laravel Rust](https://laravel.com/rust).

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="../../docs/images/dashboard-dark.png">
  <img alt="Un panel de Larakit con estadísticas, gráfico de líneas, barras, columnas y un gráfico de anillo" src="../../docs/images/dashboard.png">
</picture>

Larakit está antes de la versión 1.0, por lo que una versión menor aún puede cambiar la API. El
[registro de cambios](../../CHANGELOG.md) detalla qué cambió.

## Inicio rápido

### 1. Instala Larakit

En un proyecto de Laravel Go o Laravel Rust:

```bash
npx larakit install
```

Detecta el lenguaje de tu proyecto, configura el panel en `/admin`, añade opcionalmente roles en base de datos y menú
de usuario, muestra cada archivo que va a modificar y pide confirmación antes de escribir. Consulta la
[guía de instalación](../../docs/getting-started/installation.md).

### 2. Genera recursos, páginas y widgets

```bash
npx larakit make resource Post
npx larakit make page Settings
npx larakit make widget Overview
```

Cada comando genera un archivo inicial en `admin/` (Go) o `src/admin/` (Rust) listo para registrar en tu panel.
Sigue [tu primera pantalla](../../docs/getting-started/first-screen.md) para ver un tutorial paso a paso.

### 3. Amplía de forma nativa sin JavaScript

Añade enlaces estilizados en la barra superior (`Link`), `TopbarActions` respaldadas por el servidor y elementos
declarativos `RenderHook` en 22 ubicaciones del panel directamente desde Go o Rust — sin archivos JS y sin
sobrescribir componentes base:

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

Consulta [Barra superior y Render Hooks](../../docs/panel/hooks.md) para ver los 22 puntos de enganche, permisos y
hooks de plugins.

## Qué incluye

- **Sistema de botones y acciones:** 12 colores semánticos × 5 variantes (`solid`, `soft`, `outline`, `ghost`, `link`),
  4 tamaños, `IconOnly`, `ToggleButtons`, [acciones](../../docs/resources/actions.md) de fila, masivas, de cabecera, de
  página, de barra superior y de hook, `Confirm`, formularios `Ask`, cajones `SlideOver`, y anchos y etiquetas de modal
  personalizables.
- **Formularios y más de 20 campos:** `RichEditor`, `MarkdownEditor`, `CodeEditor`, `TagsInput`, `KeyValue`, `Repeater`,
  `Slider`, `OneTimeCode`, `FileUpload` y selectores de relación con búsqueda y opción de «crear nuevo», organizados en
  `Section`, `Tabs`, `Grid`, `Fieldset`, `Callout` y asistentes `Wizard` multipaso — todo validado en el servidor. Ver
  [Formularios](../../docs/resources/forms.md) y [Campos](../../docs/resources/fields.md).
- **Tablas y pantallas de datos:** Búsqueda, ordenación, [pestañas de tabla](../../docs/resources/tables.md) con
  `tabCounts` en vivo, resúmenes de columna (`sum`, `avg`, `min`, `max`, `count`), edición en línea, agrupación de filas,
  reordenación por arrastrar y soltar, exportación e importación CSV, filtros diferidos/superiores/en modal y
  [Pantallas de datos](../../docs/resources/data-screens.md) sin modelo respaldadas por slices de Go o structs de Rust.
- **Infolists y gestores de relaciones:** Vistas de registro de solo lectura
  ([Infolists](../../docs/resources/infolists.md)) con 11 tipos de entrada y
  [Gestores de relaciones](../../docs/resources/relation-managers.md) `HasMany` anidados con CRUD completo.
- **Paneles de control y gráficos:** Estadísticas, widgets de lista, gráficos de barras, líneas, columnas, anillo,
  tarta y área (serie simple y múltiple), filtro de fechas global y filtros por widget con `DeferFilters`. Ver
  [Paneles de control](../../docs/dashboards.md).
- **Multitenancy y RBAC:** [Multitenancy](../../docs/panel/tenancy.md) por petición con selector de espacio de trabajo y
  aislamiento por tenant guardado en la sesión, callbacks `Can` en el servidor o `Roles` en base de datos, y una
  [pantalla de roles](../../docs/permissions.md#built-in-roles-screen) opcional (`#/roles`).
- **Personalización progresiva:**
  - **22 Render Hooks:** Elementos de servidor `RenderHook` sin JS (`HookButton`, `HookAction`, `HookBadge`,
    `HookBanner`, `HookText`) o plugins `api.hook(...)` con `npx larakit hooks publish`.
  - **22 ranuras de interfaz reemplazables:** Genera wrappers locales de React sin hacer fork con `npx larakit ui publish`.
  - **33 tokens CSS estilo shadcn y 8 preajustes:** Modo oscuro (`system`/`light`/`dark`) y CSS editable con `@layer`
    mediante `npx larakit theme publish`. Ver [Temas y diseño](../../docs/panel/themes-and-layout.md).
  - **64 idiomas integrados:** Soporte RTL automático (`ar`, `ckb`, `fa`, `he`, `ur`) y sobrescrituras JSON estilo
    Laravel con `npx larakit lang publish`. Ver [Localización](../../docs/panel/localization.md).
- **Seguro por defecto:** Protección CSRF, Content Security Policy estricta, bloqueo optimista en ediciones y paneles
  que no arrancan sin una regla `Access`. Ver [Seguridad](../../docs/security.md).

## Habilidades listas para IA (AI-Ready Skills)

Larakit mantiene cada API de Go, Rust, CLI y protocolo descubrible por asistentes de IA mediante **10 skills integradas**:

```bash
# Listar todas las skills incluidas
npx larakit skills list

# Instalar en .agents/skills (Codex / Antigravity, por defecto)
npx larakit skills install

# O apuntar a Claude Code (.claude/skills), Cursor (.cursor/skills) o todos a la vez
npx larakit skills install --target claude
npx larakit skills install --target cursor
npx larakit skills install --target all
```

| Skill | Qué cubre |
|---|---|
| `larakit` | Visión general y enrutador maestro entre las APIs de Go y Rust |
| `larakit-buttons` | Sistema de botones de 12 colores × 5 variantes, `ToggleButtons`, barra superior y hooks |
| `larakit-hooks-and-overrides` | 22 render hooks, `Link`/`TopbarActions`, tokens CSS, idiomas y 22 reemplazos de UI |
| `larakit-resources-and-tables` | Recursos, `DataScreen`, columnas, pestañas, resúmenes, edición en línea, agrupación y CSV |
| `larakit-forms-and-fields` | Más de 20 campos, `Callout`, `Wizard`, visibilidad condicional y validación en servidor |
| `larakit-actions-and-modals` | Acciones de fila, masivas, cabecera, página, barra superior y hook, `Ask` y `SlideOver` |
| `larakit-infolists-and-relations` | Vistas independientes `Infolist` y gestores de relaciones `HasMany` |
| `larakit-dashboards-and-widgets` | Paneles, `Page` / `PageForm` / `RecordPage` personalizadas, gráficos y filtros de widgets |
| `larakit-auth-roles-and-tenancy` | `Access`, `User`/`Visitor`, `Can` vs `Roles`, `RolesScreen` y multitenancy |
| `larakit-plugins-and-cli` | CLI `npx larakit`, esquema `larakit.json`, `api` JS de plugins y pruebas en navegador |

Consulta [La línea de comandos](../../docs/cli.md) y [Plugins](../../docs/plugins.md) para más detalles.

## Requisitos

| | Versión |
|---|---|
| Go | 1.27.4 o posterior, con go.laravel.com v0.2 |
| Rust | 1.99 o posterior, con laravel-rust 0.2 |
| Bases de datos | SQLite, PostgreSQL y MySQL |
| El comando `larakit` | Node.js 20.11 o posterior, solo en tu máquina |

## Contribuir

Larakit se desarrolla en este repositorio: `go` y `rust` contienen los paquetes, `ui` la interfaz React, `cli` el
comando `larakit`, `skills` las habilidades integradas para agentes y `protocol` el protocolo JSON con las pruebas que
cada lenguaje debe superar. [larakit-go](https://github.com/larakitdev/larakit-go) y
[larakit-rust](https://github.com/larakitdev/larakit-rust) son copias de solo lectura. Se agradecen issues y pull
requests; para cambios grandes, abre primero un issue.

Reporta vulnerabilidades de seguridad de forma privada, como se explica en [SECURITY.md](../../SECURITY.md).

## Licencia

MIT. Ver [LICENSE](../../LICENSE). Laravel es una marca registrada de Laravel Holdings Inc. Larakit es un proyecto
independiente, no creado ni afiliado con Laravel.
