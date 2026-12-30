use std::collections::BTreeMap;
use std::future::Future;
use std::sync::{Arc, Once};
use std::time::Duration;

use laravel::http::Request;
use laravel::time::Timestamp;
use laravel::validation::Validate;
use serde::{Deserialize, Serialize};
use serde_json::{Value, json};

use crate::action::BoxFuture;
use crate::column::TONES;
use crate::permission::{Gate, allows, twice};
use crate::plugin::segment;
use crate::resource::looks;

/// The built-in icons. Part of the protocol. [`Panel::icon`](crate::Panel::icon) adds more.
pub const ICONS: &[&str] = &[
    "archive",
    "arrow-left",
    "arrow-right",
    "bell",
    "book",
    "briefcase",
    "calendar",
    "cart",
    "chart",
    "check",
    "clock",
    "code",
    "copy",
    "credit-card",
    "database",
    "download",
    "edit",
    "eye",
    "file",
    "filter",
    "flag",
    "folder",
    "gear",
    "globe",
    "heart",
    "help",
    "home",
    "image",
    "inbox",
    "key",
    "link",
    "list",
    "lock",
    "logout",
    "mail",
    "map-pin",
    "message",
    "moon",
    "package",
    "phone",
    "plus",
    "refresh",
    "search",
    "send",
    "shield",
    "star",
    "sun",
    "tag",
    "trash",
    "truck",
    "upload",
    "user",
    "users",
    "warning",
    "x",
];
const SHOWN: usize = 100;

/// The person who uses the panel.
#[derive(Clone, Debug, Default, Serialize)]
pub struct Visitor {
    pub name: String,
    /// Shown below the name, such as an email address.
    pub detail: String,
    /// A picture's address. Without one, the initials are shown.
    pub avatar: String,
}

pub(crate) type SignOut = Arc<dyn Fn(Request) -> BoxFuture<laravel::Result<()>> + Send + Sync>;

pub(crate) type FindVisitor =
    Arc<dyn Fn(Request) -> BoxFuture<laravel::Result<Option<Visitor>>> + Send + Sync>;

/// Shared styling and POST behavior for topbar links and hook buttons.
#[derive(Clone, Default)]
pub(crate) struct ButtonStyle {
    pub icon: &'static str,
    pub color: &'static str,
    pub variant: &'static str,
    pub size: &'static str,
    pub badge: &'static str,
    pub badge_color: &'static str,
    pub icon_only: bool,
    pub post: bool,
}

impl ButtonStyle {
    pub(crate) fn check(
        &self,
        kind: &str,
        name: &str,
        href: &str,
        icons: &Icons,
    ) -> Result<(), String> {
        if self.post && !href.starts_with('/') {
            return Err(format!(
                "larakit: the {kind} {name:?} can only post to a path on this site"
            ));
        }
        check_icon(icons, self.icon)?;
        looks(
            kind,
            name,
            self.color,
            self.variant,
            self.size,
            self.icon_only,
            self.icon,
        )?;
        check_tone(kind, name, "badge color", self.badge_color)
    }

    pub(crate) fn write_optional(&self, obj: &mut Value, include_icon_and_post: bool) {
        if include_icon_and_post && !self.icon.is_empty() {
            obj["icon"] = self.icon.into();
        }
        if !self.color.is_empty() {
            obj["color"] = self.color.into();
        }
        if !self.variant.is_empty() {
            obj["variant"] = self.variant.into();
        }
        if !self.size.is_empty() {
            obj["size"] = self.size.into();
        }
        if !self.badge.is_empty() {
            obj["badge"] = self.badge.into();
        }
        if !self.badge_color.is_empty() {
            obj["badgeColor"] = self.badge_color.into();
        }
        if self.icon_only {
            obj["iconOnly"] = true.into();
        }
        if include_icon_and_post && self.post {
            obj["post"] = true.into();
        }
    }
}

/// Validates an optional semantic color tone against the protocol palette.
pub(crate) fn check_tone(kind: &str, name: &str, role: &str, tone: &str) -> Result<(), String> {
    if !tone.is_empty() && !TONES.contains(&tone) {
        return Err(format!("larakit: {kind} {name:?} has no {role} {tone:?}"));
    }
    Ok(())
}

/// A button in the topbar or a line in the user menu.
#[derive(Clone)]
pub struct Link {
    label: &'static str,
    href: &'static str,
    style: ButtonStyle,
    allow: Arc<dyn Fn(&Request) -> bool + Send + Sync>,
}

impl Link {
    /// `href` is a path on this site, such as `/admin/posts`, or starts with `https://`. An address of the 0.4 panel
    /// such as `#/posts` still works: the panel sends it on to its page.
    pub fn new(label: &'static str, href: &'static str) -> Self {
        Self {
            label,
            href,
            style: ButtonStyle::default(),
            allow: Arc::new(|_| true),
        }
    }

    /// Sets the icon shown on the link button.
    pub fn icon(mut self, name: &'static str) -> Self {
        self.style.icon = name;
        self
    }

    /// Sets the button color tone (for example `primary`, `success`, or `danger`).
    pub fn color(mut self, tone: &'static str) -> Self {
        self.style.color = tone;
        self
    }

    /// Sets the button style variant: `solid`, `soft`, `outline`, `ghost`, or `link`.
    pub fn variant(mut self, variant: &'static str) -> Self {
        self.style.variant = variant;
        self
    }

    /// Uses the `solid` button variant.
    pub fn solid(self) -> Self {
        self.variant("solid")
    }

    /// Uses the `soft` button variant.
    pub fn soft(self) -> Self {
        self.variant("soft")
    }

    /// Uses the `outline` button variant.
    pub fn outline(self) -> Self {
        self.variant("outline")
    }

    /// Uses the `ghost` button variant.
    pub fn ghost(self) -> Self {
        self.variant("ghost")
    }

    /// Uses the `link` button variant.
    pub fn link(self) -> Self {
        self.variant("link")
    }

    /// Sets the button size: `xs`, `sm`, `md`, or `lg`.
    pub fn size(mut self, size: &'static str) -> Self {
        self.style.size = size;
        self
    }

    /// Displays a small badge next to the link label.
    pub fn badge(mut self, text: &'static str) -> Self {
        self.style.badge = text;
        self
    }

    /// Sets the badge color tone.
    pub fn badge_color(mut self, tone: &'static str) -> Self {
        self.style.badge_color = tone;
        self
    }

    /// Shows only the icon, using the label as its accessible tooltip.
    pub fn icon_only(mut self) -> Self {
        self.style.icon_only = true;
        self
    }

    /// Sends a POST request, such as for logging out. The address must be a path on this site.
    pub fn post(mut self) -> Self {
        self.style.post = true;
        self
    }

    /// Decides who sees the link. The default is everyone in the panel.
    pub fn allow(mut self, check: impl Fn(&Request) -> bool + Send + Sync + 'static) -> Self {
        self.allow = Arc::new(check);
        self
    }

    pub(crate) fn check(&self, icons: &Icons) -> Result<(), String> {
        if self.label.is_empty() || !good_href(self.href) {
            return Err(format!(
                "larakit: the link {:?} needs a label, and an address that starts with / or https://",
                self.label
            ));
        }
        self.style.check("link", self.label, self.href, icons)
    }

    pub(crate) fn define(links: &[Self], request: &Request) -> Vec<Value> {
        links
            .iter()
            .filter(|l| (l.allow)(request))
            .map(|l| {
                let mut v = json!({
                    "label": l.label,
                    "href": l.href,
                    "icon": l.style.icon,
                    "post": l.style.post,
                });
                l.style.write_optional(&mut v, false);
                v
            })
            .collect()
    }
}

/// One line behind the bell.
#[derive(Clone, Debug, Default, Serialize)]
pub struct Notification {
    pub id: String,
    pub title: String,
    pub body: String,
    pub icon: String,
    pub color: String,
    pub href: String,
    pub at: Timestamp,
    pub read: bool,
}

/// A button on a notification: a link, or something that [`Notifications::act`] does.
#[derive(Clone, Debug, Default, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct NotificationAction {
    label: String,
    #[serde(skip_serializing_if = "String::is_empty")]
    icon: String,
    #[serde(skip_serializing_if = "String::is_empty")]
    color: String,
    #[serde(skip_serializing_if = "String::is_empty")]
    href: String,
    #[serde(skip_serializing_if = "String::is_empty")]
    name: String,
    #[serde(skip_serializing_if = "String::is_empty")]
    confirm: String,
    #[serde(skip_serializing_if = "std::ops::Not::not")]
    keep_unread: bool,
}

impl NotificationAction {
    /// A button that opens an address, as of a [`Link`].
    pub fn link(label: impl Into<String>, href: impl Into<String>) -> Self {
        Self {
            label: label.into(),
            href: href.into(),
            ..Self::default()
        }
    }

    /// A button that [`Notifications::act`] answers. It gets `name`.
    pub fn new(name: impl Into<String>, label: impl Into<String>) -> Self {
        Self {
            name: name.into(),
            label: label.into(),
            ..Self::default()
        }
    }

    /// Shows an icon before the label.
    pub fn icon(mut self, name: impl Into<String>) -> Self {
        self.icon = name.into();
        self
    }

    /// Sets the button color, as of a [`Link`].
    pub fn color(mut self, tone: impl Into<String>) -> Self {
        self.color = tone.into();
        self
    }

    /// A question to answer before `act` runs.
    pub fn confirm(mut self, question: impl Into<String>) -> Self {
        self.confirm = question.into();
        self
    }

    /// Leaves the notification unread. Without it, the button marks it as read.
    pub fn keep_unread(mut self) -> Self {
        self.keep_unread = true;
        self
    }
}

/// A notification with its buttons, as the browser gets it.
#[derive(Serialize)]
struct Line {
    #[serde(flatten)]
    notification: Notification,
    actions: Vec<NotificationAction>,
}

const BUTTONS: usize = 3;

type Lines = Vec<(Notification, Vec<NotificationAction>)>;
type List = Arc<dyn Fn(Request) -> BoxFuture<laravel::Result<Lines>> + Send + Sync>;
type Act = Arc<dyn Fn(Request, String, String) -> BoxFuture<laravel::Result<()>> + Send + Sync>;
type Change =
    Arc<dyn Fn(Request, Vec<String>, bool) -> BoxFuture<laravel::Result<()>> + Send + Sync>;

#[derive(Deserialize, Validate)]
struct Chosen {
    ids: Option<Vec<String>>,
    all: Option<bool>,
}

#[derive(Deserialize, Validate)]
struct Pressed {
    id: Option<String>,
    action: Option<String>,
}

/// Puts a bell in the topbar. The application keeps the notifications.
#[derive(Clone)]
pub struct Notifications {
    list: List,
    read: Change,
    unread: Option<Change>,
    delete: Option<Change>,
    act: Option<Act>,
    poll: u64,
    pub(crate) gate: Gate,
}

impl Notifications {
    /// `list` gives the visitor's notifications, newest first. At most 100 are shown.
    /// `read` marks the visitor's notifications as read: these, or all of them when the third
    /// argument is true. It must not touch what belongs to other people.
    pub fn new<L, R>(
        list: impl Fn(Request) -> L + Send + Sync + 'static,
        read: impl Fn(Request, Vec<String>, bool) -> R + Send + Sync + 'static,
    ) -> Self
    where
        L: Future<Output = laravel::Result<Vec<Notification>>> + Send + 'static,
        R: Future<Output = laravel::Result<()>> + Send + 'static,
    {
        Self::with_actions(
            move |request| {
                let list = list(request);
                async move { Ok(list.await?.into_iter().map(|n| (n, Vec::new())).collect()) }
            },
            read,
        )
    }

    /// As [`new`](Self::new), for notifications with buttons under their text: `list` gives each notification with
    /// its buttons, at most 3.
    pub fn with_actions<L, R>(
        list: impl Fn(Request) -> L + Send + Sync + 'static,
        read: impl Fn(Request, Vec<String>, bool) -> R + Send + Sync + 'static,
    ) -> Self
    where
        L: Future<Output = laravel::Result<Vec<(Notification, Vec<NotificationAction>)>>>
            + Send
            + 'static,
        R: Future<Output = laravel::Result<()>> + Send + 'static,
    {
        Self {
            list: Arc::new(move |request| Box::pin(list(request))),
            read: Arc::new(move |request, ids, all| Box::pin(read(request, ids, all))),
            unread: None,
            delete: None,
            act: None,
            poll: 0,
            gate: None,
        }
    }

    /// Looks for new ones every so often. Without it, only when the panel opens.
    pub fn poll(mut self, every: Duration) -> Self {
        self.poll = every.as_secs().max(1);
        self
    }

    /// Lets visitors mark notifications as unread again. `unread` marks these of the visitor's notifications. Like
    /// `read`, it must not touch what belongs to other people.
    pub fn unread<U>(
        mut self,
        unread: impl Fn(Request, Vec<String>) -> U + Send + Sync + 'static,
    ) -> Self
    where
        U: Future<Output = laravel::Result<()>> + Send + 'static,
    {
        let unread = Arc::new(unread);
        self.unread = Some(Arc::new(move |request, ids, all| {
            let unread = unread.clone();
            Box::pin(async move {
                if all {
                    return Err(laravel::abort(422));
                }
                unread(request, ids).await
            })
        }));
        self
    }

    /// Lets visitors delete notifications. `delete` deletes the visitor's notifications for good: these, or all of
    /// them when the third argument is true, also the ones that `list` left out. It must not touch what belongs to
    /// other people.
    pub fn delete<D>(
        mut self,
        delete: impl Fn(Request, Vec<String>, bool) -> D + Send + Sync + 'static,
    ) -> Self
    where
        D: Future<Output = laravel::Result<()>> + Send + 'static,
    {
        self.delete = Some(Arc::new(move |request, ids, all| {
            Box::pin(delete(request, ids, all))
        }));
        self
    }

    /// Does what a button of a notification says. `act` gets the id of the notification and the name of a
    /// [`NotificationAction`] that `list` gives this visitor with it. Then the notification is marked as read with
    /// `read`, unless the button has [`keep_unread`](NotificationAction::keep_unread). Whether the visitor may still
    /// do it is for `act` to check.
    pub fn act<A>(
        mut self,
        act: impl Fn(Request, String, String) -> A + Send + Sync + 'static,
    ) -> Self
    where
        A: Future<Output = laravel::Result<()>> + Send + 'static,
    {
        self.act = Some(Arc::new(move |request, id, action| {
            Box::pin(act(request, id, action))
        }));
        self
    }

    pub(crate) fn allowed(&self, request: &Request) -> bool {
        allows(&self.gate, request, "notifications")
    }

    pub(crate) fn define(&self) -> Value {
        json!({
            "poll": self.poll,
            "unread": self.unread.is_some(),
            "delete": self.delete.is_some(),
            "act": self.acts(),
        })
    }

    pub(crate) fn acts(&self) -> bool {
        self.act.is_some()
    }

    /// The notifications that the visitor sees, with the buttons that work.
    async fn shown(&self, request: Request) -> laravel::Result<Vec<Line>> {
        let mut list = (self.list)(request).await?;
        list.truncate(SHOWN);
        let line = |(mut notification, actions): (Notification, _)| {
            if !good_href(&notification.href) {
                notification.href.clear();
            }
            Line {
                notification,
                actions: self.buttons(actions),
            }
        };
        Ok(list.into_iter().map(line).collect())
    }

    /// Leaves out the buttons of a notification that can't work. The list is made while the panel runs, so a mistake
    /// in it can't stop the panel from starting: it is logged once.
    fn buttons(&self, all: Vec<NotificationAction>) -> Vec<NotificationAction> {
        static LEFT_OUT: Once = Once::new();
        let mut good = Vec::new();
        for a in all {
            let link = a.name.is_empty() && good_href(&a.href);
            let act = a.href.is_empty() && !a.name.is_empty() && self.acts();
            if !a.label.is_empty() && (link || act) && good.len() < BUTTONS {
                good.push(a);
                continue;
            }
            LEFT_OUT.call_once(|| {
                tracing::warn!(
                    label = %a.label,
                    name = %a.name,
                    "larakit: a button of a notification was left out: it needs a label, and either an address or a name with Notifications::act, and a notification has at most 3"
                );
            });
        }
        good
    }

    /// Runs a button of a notification. The browser only names the two, so both are looked up in the visitor's list.
    pub(crate) async fn press(&self, request: Request) -> laravel::Result<Value> {
        if !self.allowed(&request) {
            return Err(laravel::abort(403));
        }
        let Ok(Pressed {
            id: Some(id),
            action: Some(action),
        }) = request.json::<Pressed>()
        else {
            return Err(laravel::abort(422));
        };
        if id.is_empty() || action.is_empty() {
            return Err(laravel::abort(422));
        }
        let (request, asked) = twice(request);
        let list = self.shown(asked).await?;
        let line = list.iter().find(|l| l.notification.id == id);
        let button = line.and_then(|l| l.actions.iter().find(|a| a.name == action));
        let (Some(line), Some(button), Some(act)) = (line, button, &self.act) else {
            return Err(laravel::abort(404));
        };
        let (request, again) = twice(request);
        act(request, id.clone(), action).await?;
        let (marking, again) = twice(again);
        if !line.notification.read && !button.keep_unread {
            (self.read)(marking, vec![id], false).await?;
        }
        self.index(again).await
    }

    pub(crate) async fn index(&self, request: Request) -> laravel::Result<Value> {
        if !self.allowed(&request) {
            return Err(laravel::abort(403));
        }
        let list = self.shown(request).await?;
        let unread = list.iter().filter(|l| !l.notification.read).count();
        Ok(json!({ "data": list, "unread": unread }))
    }

    /// What the bell can do, by the last part of its address.
    pub(crate) fn changes(&self) -> Vec<(&'static str, Change)> {
        [
            ("read", Some(&self.read)),
            ("unread", self.unread.as_ref()),
            ("delete", self.delete.as_ref()),
        ]
        .into_iter()
        .filter_map(|(name, change)| Some((name, change?.clone())))
        .collect()
    }

    /// Does something with the notifications that the request names, and answers with the new list.
    pub(crate) async fn change(&self, change: &Change, request: Request) -> laravel::Result<Value> {
        if !self.allowed(&request) {
            return Err(laravel::abort(403));
        }
        let chosen = request.json::<Chosen>();
        let Ok(chosen) = chosen else {
            return Err(laravel::abort(422));
        };
        let ids = chosen.ids.unwrap_or_default();
        let all = chosen.all.unwrap_or_default();
        if all != ids.is_empty() || ids.len() > SHOWN {
            return Err(laravel::abort(422));
        }
        // The list is read again afterwards, so it gets a request of its own.
        let (request, again) = twice(request);
        change(request, ids, all).await?;
        self.index(again).await
    }
}

pub(crate) type Icons = BTreeMap<&'static str, &'static str>;

pub(crate) fn check_icons(icons: &Icons) -> Result<(), String> {
    for (name, path) in icons {
        let good = |c: char| c.is_ascii_alphanumeric() || " ,.-".contains(c);
        if !segment(name) || path.is_empty() || !path.chars().all(good) {
            return Err(format!(
                "larakit: icon {name:?} needs a name of lowercase letters, digits and dashes, and an SVG path for a 24 by 24 drawing"
            ));
        }
    }
    Ok(())
}

pub(crate) fn check_icon(icons: &Icons, name: &str) -> Result<(), String> {
    if name.is_empty() || icons.contains_key(name) || ICONS.contains(&name) {
        return Ok(());
    }
    Err(format!(
        "larakit: unknown icon {name:?}: use a built-in one, or add it with Panel::icon"
    ))
}

/// A path on this site, not one of another host.
pub(crate) fn good_path(path: &str) -> bool {
    path.strip_prefix('/')
        .is_some_and(|rest| !rest.is_empty() && !rest.starts_with(['/', '\\']))
}

pub(crate) fn good_href(href: &str) -> bool {
    (href == "/" || good_path(href) || href.starts_with("#/") || href.starts_with("https://"))
        && !href.contains(|c: char| c.is_whitespace() || c == '\\')
}
