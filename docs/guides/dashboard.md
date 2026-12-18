---
title: A dashboard
description: Put the number of posts, a chart of posts per day and the latest posts on the panel's first page.
---

# A dashboard

The dashboard is the panel's first page, at `/admin`. It shows widgets: cards with numbers, charts and short lists.
In this guide you replace the two cards that the installer put there with three widgets about the blog's posts:

- **Posts**: how many posts, drafts and published posts there are. Each number opens the posts.
- **Posts per day**: a column chart of the posts written on each of the last 7 days.
- **Latest posts**: the five newest posts, each one a link.

It starts where [Your first resource](first-resource.md) ends: the `posts` table, the `Post` model and the Posts
screen. Keep `laravel dev` running.

## 1. Make a stats widget

Run:

```bash
npx larakit make widget PostStats --stats
```

<!-- go -->
**You should see:**

```text
┌   LARAKIT   Make  widget PostStats
│
✓  Created admin/widgets/post_stats.go (go widget "post-stats").
✓  Next ─────────────────────────────────────────────────────╮
│  Listed it in admin/discovered.go.                         │
╰────────────────────────────────────────────────────────────╯
```

The command wrote `admin/widgets/post_stats.go`, and listed `widgets.PostStats()` in `admin/discovered.go`. The panel
puts the widgets of `admin/widgets` on the dashboard after the two cards of the installer (see
[larakit discover](../cli/discover.md)).
<!-- /go -->
<!-- rust -->
**You should see:**

```text
┌   LARAKIT   Make  widget PostStats
│
✓  Created src/admin/widgets/post_stats.rs (rust widget "post-stats").
✓  Next ─────────────────────────────────────────────────────╮
│  Listed it in src/admin/discovered.rs.                     │
╰────────────────────────────────────────────────────────────╯
```

The command wrote `src/admin/widgets/post_stats.rs`, and listed `.widget(widgets::post_stats::widget())` in
`src/admin/discovered.rs`. The panel puts the widgets of `src/admin/widgets` on the dashboard after the two cards of
the installer (see [larakit discover](../cli/discover.md)).
<!-- /rust -->

Open `/admin`. **You should see** a third card, "Post Stats", with the number 0 and "Updated just now" under it.

`--stats` makes a widget that Larakit draws: you only give it the numbers. Without `--stats`,
`npx larakit make widget` also writes a React component that draws the card's inside; see
[Your own widget](../widgets/custom.md).

## 2. Count the posts

Replace the widget's file with this one. It counts the drafts and the published posts in the database:

<!-- go -->
```go
// admin/widgets/post_stats.go
package widgets

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// PostStats counts the posts, the drafts and the published posts.
func PostStats() *larakit.Widget {
	return larakit.Stats("post-stats", "Posts", func(ctx context.Context) ([]larakit.Stat, error) {
		count := func(status string) (int, error) {
			return model.Query[models.Post]().WhereEq("status", status).Count(ctx)
		}
		drafts, err := count("draft")
		if err != nil {
			return nil, err
		}
		published, err := count("published")
		if err != nil {
			return nil, err
		}
		return []larakit.Stat{
			{Label: "All posts", Value: drafts + published, Icon: "file", Screen: "posts"},
			{Label: "Drafts", Value: drafts, Icon: "edit", Href: "posts?filter.status=draft"},
			{Label: "Published", Value: published, Icon: "check", Href: "posts?filter.status=published", Color: "success"},
		}, nil
	}).Wide()
}
```

`Stats` takes the widget's name, its title, and a function that answers one `Stat` for each number. `Screen` makes
the number a link to a screen, and `Href` to any address in the panel, here the Posts screen with its filter set.
`Wide()` lets the card take the whole width.
<!-- /go -->
<!-- rust -->
```rust
// src/admin/widgets/post_stats.rs
use larakit::{Stat, Widget, stats};

use crate::models::Post;

/// Counts the posts, the drafts and the published posts.
pub fn widget() -> Widget {
    stats("post-stats", "Posts", || async {
        let drafts = Post::query().filter(Post::status.eq("draft")).count().await?;
        let published = Post::query().filter(Post::status.eq("published")).count().await?;
        Ok(vec![
            Stat::new("All posts", drafts + published).icon("file").screen("posts"),
            Stat::new("Drafts", drafts).icon("edit").href("posts?filter.status=draft"),
            Stat::new("Published", published)
                .icon("check")
                .href("posts?filter.status=published")
                .color("success"),
        ])
    })
    .wide()
}
```

`stats` takes the widget's name, its title, and a closure that answers one `Stat` for each number. `.screen(...)`
makes the number a link to a screen, and `.href(...)` to any address in the panel, here the Posts screen with its
filter set. `.wide()` lets the card take the whole width.
<!-- /rust -->

**You should see** the card renamed "Posts", across the whole width, with three numbers: All posts, Drafts and
Published. A click on "Drafts" opens the Posts screen with only the drafts. The counting happens in the database, so
the card stays fast however many posts there are.

## 3. A chart

Larakit draws bar, line, column, area, pie and doughnut charts. A chart takes a list of points, each with a label
and a value. Create this file by hand, next to the stats widget; there is no command for charts:

<!-- go -->
```go
// admin/widgets/posts_per_day.go
package widgets

import (
	"context"
	"time"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// PostsPerDay shows how many posts were written on each of the last 7 days.
func PostsPerDay() *larakit.Widget {
	return larakit.ColumnChart("posts-per-day", "Posts per day", func(ctx context.Context) ([]larakit.Point, error) {
		today := time.Now().UTC().Truncate(24 * time.Hour)
		points := make([]larakit.Point, 0, 7)
		for i := 6; i >= 0; i-- {
			day := today.AddDate(0, 0, -i)
			n, err := model.Query[models.Post]().
				Where("created_at", ">=", day).
				Where("created_at", "<", day.AddDate(0, 0, 1)).
				Count(ctx)
			if err != nil {
				return nil, err
			}
			points = append(points, larakit.Point{Label: day.Format("Jan 2"), Value: float64(n)})
		}
		return points, nil
	})
}
```
<!-- /go -->
<!-- rust -->
```rust
// src/admin/widgets/posts_per_day.rs
use larakit::{Point, Widget, column_chart};
use laravel::time::civil::Date;
use laravel::time::tz::TimeZone;
use laravel::time::{Timestamp, ToSpan};

use crate::models::Post;

/// Shows how many posts were written on each of the last 7 days.
pub fn widget() -> Widget {
    column_chart("posts-per-day", "Posts per day", || async {
        let today = laravel::time::today();
        let mut points = Vec::new();
        for days_ago in (0..7).rev() {
            let day = today - days_ago.days();
            let n = Post::query()
                .filter(Post::created_at.ge(midnight(day)))
                .filter(Post::created_at.lt(midnight(day + 1.day())))
                .count()
                .await?;
            points.push(Point::new(day.strftime("%b %-d").to_string(), n));
        }
        Ok(points)
    })
}

/// The start of a day, in UTC.
fn midnight(day: Date) -> Timestamp {
    day.to_zoned_datetime(TimeZone::UTC)
        .expect("UTC has every midnight")
        .timestamp()
}
```
<!-- /rust -->

It counts the posts of each day, from six days ago to today, in UTC. A file written by hand joins the list when you
run:

```bash
npx larakit discover
```

**You should see** a chart card, "Posts per day", on the dashboard.

## 4. The latest posts

A list widget shows a few records of one model, with columns like a table:

<!-- go -->
```go
// admin/widgets/latest_posts.go
package widgets

import (
	"context"

	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/model"

	"app/models"
)

// LatestPosts lists the five newest posts.
func LatestPosts() *larakit.Widget {
	return larakit.List("latest", "Latest posts", 5, func(_ context.Context, q *model.Builder[models.Post]) *model.Builder[models.Post] {
		return q.OrderByDesc("created_at")
	}, larakit.Text("title", "Title"), larakit.Badge("status", "Status")).
		Screen("posts").Link("View all", "posts")
}
```

`Screen("posts")` makes each row open its post on the Posts screen, and `Link` adds "View all" in the card's corner.
<!-- /go -->
<!-- rust -->
```rust
// src/admin/widgets/latest_posts.rs
use larakit::{Widget, badge, list, text};

use crate::models::Post;

/// Lists the five newest posts.
pub fn widget() -> Widget {
    let newest = || Post::query().order_by(Post::created_at.desc());
    let columns = [
        text("title", "Title", |p: &Post| p.title.clone()),
        badge("status", "Status", |p: &Post| p.status.clone()),
    ];
    list("latest", "Latest posts", 5, newest, columns)
        .screen("posts")
        .link("View all", "posts")
}
```

`.screen("posts")` makes each row open its post on the Posts screen, and `.link(...)` adds "View all" in the card's
corner.
<!-- /rust -->

## 5. Put them on the dashboard

The new card isn't on the dashboard yet: run `npx larakit discover` once more, as after the chart. The panel shows
the widgets of the folder in the order of their names, after the installer's two cards. Last, put the three widgets
on the dashboard in an order of your own, in place of the installer's two cards.

<!-- go -->
In `admin/admin.go`, change the `Dashboard` line to a list of your own. Without `discoveredWidgets()` in it, the
list's widgets don't come a second time. The installer's cards were the only thing in the file that used `context`,
so its import makes way for the `widgets` package, or the application won't build ("context" imported and not used).
This is the whole file now:

```go fragment
// admin/admin.go
package admin

import (
	larakit "github.com/larakitdev/larakit-go"
	"go.laravel.com/auth"
	"go.laravel.com/web"

	"app/admin/widgets"
	"app/models"
)

func Panel() *larakit.Panel {
	return &larakit.Panel{
		Name: "Admin",
		Path: "/admin",
		// Only people who are logged in may enter.
		Access:    func(r *web.Request) bool { return auth.Check(r) },
		Screens:   append([]larakit.Screen{Posts()}, discoveredScreens()...),
		Pages:     discoveredPages(),
		Dashboard: []*larakit.Widget{widgets.PostStats(), widgets.PostsPerDay(), widgets.LatestPosts()},
		// Guests sign in at /admin/login. The user menu has "Profile" and "Log out".
		Auth: larakit.Auth[models.User](),
		// larakit:roles
		// larakit:roles end
	}
}
```

A widget you add to `admin/widgets` later goes into this list too.
<!-- /go -->
<!-- rust -->
In `src/admin.rs`, take the installer's cards out, and set the dashboard after `.discovered()`: a `.dashboard(...)`
sets the whole dashboard, so its widgets don't come a second time. The installer's cards were the only thing in the
file that used `Stat` and `stats`, so the `use` line keeps only `Panel`. This is the whole file now:

```rust fragment
// src/admin.rs
mod discovered;
mod pages;
mod posts;
mod resources;
mod widgets;

use larakit::Panel;

use crate::models::User;
use discovered::Discovered;

pub fn panel() -> Panel {
    // Only people who are logged in may enter.
    Panel::new("Admin", "/admin", |request| larakit::user_id(request).is_some())
        .discovered()
        .dashboard([
            widgets::post_stats::widget(),
            widgets::posts_per_day::widget(),
            widgets::latest_posts::widget(),
        ])
        // Guests sign in at /admin/login. The user menu has "Profile" and "Log out".
        .auth(larakit::auth::<User>())
        .screen(posts::resource())
        // larakit:roles
        // larakit:roles end
}
```

A widget you add to `src/admin/widgets` later goes into this list too.
<!-- /rust -->

The order in the list is the order on the page. **You should see**, at `/admin`, the Posts card across the top. Under
it, side by side, "Posts per day" with seven columns, the last one today's, and "Latest posts" with your newest posts
and their status. "Show as table" under the chart lists each day and its number. Write a post and reload: the count,
today's column and the list all change.

## Next

- [Roles](roles.md): decide who sees which widget.
- [Widgets](../widgets/overview.md) has every kind of widget and its options: [Stats](../widgets/stats.md) with a
  small chart under the number, [Charts](../widgets/charts.md) with several values for each label,
  [Lists](../widgets/lists.md), and [the date filter](../widgets/filters.md) that changes every widget at once.
