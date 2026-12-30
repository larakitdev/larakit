package larakit

import (
	"context"
	"fmt"
	"log/slog"
	"regexp"
	"slices"
	"sync"
	"time"

	"go.laravel.com/web"
)

// Icons are the built-in icons. They are part of the protocol. [Panel.Icons] adds more.
var Icons = []string{
	"archive", "arrow-left", "arrow-right", "bell", "book", "briefcase", "calendar", "cart", "chart", "check", "clock", "code", "copy", "credit-card",
	"database", "download", "edit", "eye", "file", "filter", "flag", "folder", "gear", "globe", "heart", "help", "home", "image", "inbox", "key", "link",
	"list", "lock", "logout", "mail", "map-pin", "message", "moon", "package", "phone", "plus", "refresh", "search", "send", "shield", "star", "sun",
	"tag", "trash", "truck", "upload", "user", "users", "warning", "x",
}

var (
	goodHref = regexp.MustCompile(`^(#/|/($|[^/\\])|https://)[^\s\\]*$`)
	goodIcon = regexp.MustCompile(`^[A-Za-z0-9 ,.\-]+$`)
)

// Visitor is the person who uses the panel.
type Visitor struct {
	Name string `json:"name"`
	// Detail is shown below the name, such as an email address.
	Detail string `json:"detail"`
	// Avatar is a picture's address. Without one, the initials are shown.
	Avatar string `json:"avatar"`
}

// Link is a button in the topbar or a line in the user menu.
type Link struct {
	Label string `json:"label"`
	// Href is a path on this site, such as "/admin/posts", or starts with https://. An address of the 0.4 panel such
	// as "#/posts" still works: the panel sends it on to its page.
	Href string `json:"href"`
	Icon string `json:"icon"`
	// Post sends a POST request, such as for logging out. Href must then be a path on this site.
	Post bool `json:"post"`
	// Color is the button color: gray, primary, info, success, warning, danger, indigo, purple, rose, orange, teal or cyan.
	Color string `json:"color,omitempty"`
	// Variant is the button style: solid, soft, outline, ghost or link.
	Variant string `json:"variant,omitempty"`
	// Size is the button size: xs, sm, md or lg.
	Size string `json:"size,omitempty"`
	// Badge shows a small badge on the link button.
	Badge string `json:"badge,omitempty"`
	// BadgeColor sets the badge tone.
	BadgeColor string `json:"badgeColor,omitempty"`
	// IconOnly shows only the icon, with the label as its tooltip.
	IconOnly bool `json:"iconOnly,omitzero"`
	// Allow decides who sees the link. The default is everyone in the panel.
	Allow func(ctx context.Context) bool `json:"-"`
}

func checkLinkSpec(kind, label, href string, post bool, color, variant, size, badgeColor, icon string, icons map[string]bool) error {
	if label == "" || !goodHref.MatchString(href) {
		return fmt.Errorf("larakit: the %s %q needs a label, and an address that starts with / or https://", kind, label)
	}
	if post && href[0] != '/' {
		return fmt.Errorf("larakit: the %s %q can only post to a path on this site", kind, label)
	}
	subject := fmt.Sprintf("the %s %q", kind, label)
	if err := checkButtonStyle(subject, color, variant, size); err != nil {
		return err
	}
	if err := checkTone(subject, "badge color", badgeColor); err != nil {
		return err
	}
	return checkIcon(icons, icon)
}

func (l Link) check(icons map[string]bool) error {
	return checkLinkSpec("link", l.Label, l.Href, l.Post, l.Color, l.Variant, l.Size, l.BadgeColor, l.Icon, icons)
}

func defineLinks(ctx context.Context, links []Link) []map[string]any {
	list := []map[string]any{}
	for _, l := range links {
		if l.Allow == nil || l.Allow(ctx) {
			item := map[string]any{"label": l.Label, "href": l.Href, "icon": l.Icon, "post": l.Post}
			if l.Color != "" {
				item["color"] = l.Color
			}
			if l.Variant != "" {
				item["variant"] = l.Variant
			}
			if l.Size != "" {
				item["size"] = l.Size
			}
			if l.Badge != "" {
				item["badge"] = l.Badge
			}
			if l.BadgeColor != "" {
				item["badgeColor"] = l.BadgeColor
			}
			if l.IconOnly {
				item["iconOnly"] = true
			}
			list = append(list, item)
		}
	}
	return list
}

// Notification is one line behind the bell.
type Notification struct {
	ID    string    `json:"id"`
	Title string    `json:"title"`
	Body  string    `json:"body"`
	Icon  string    `json:"icon"`
	Color string    `json:"color"`
	Href  string    `json:"href"`
	At    time.Time `json:"at"`
	Read  bool      `json:"read"`
	// Actions are the buttons under the text, at most 3.
	Actions []NotificationAction `json:"actions"`
}

// NotificationAction is a button on a notification: a link with Href, or something that [Notifications.Act] does
// with Name. It has one of the two.
type NotificationAction struct {
	Label string `json:"label"`
	Icon  string `json:"icon,omitempty"`
	// Color is the button color, as of a [Link].
	Color string `json:"color,omitempty"`
	// Href is an address as of a [Link].
	Href string `json:"href,omitempty"`
	// Name is what [Notifications.Act] gets.
	Name string `json:"name,omitempty"`
	// Confirm is a question to answer before Act runs.
	Confirm string `json:"confirm,omitempty"`
	// KeepUnread leaves the notification unread. Without it, the button marks it as read.
	KeepUnread bool `json:"keepUnread,omitzero"`
}

// Notifications puts a bell in the topbar. The application keeps the notifications.
type Notifications struct {
	// List gives the visitor's notifications, newest first. At most 100 are shown.
	List func(ctx context.Context) ([]Notification, error)
	// Read marks the visitor's notifications as read: these, or all of them when all is true.
	// It must not touch what belongs to other people.
	Read func(ctx context.Context, ids []string, all bool) error
	// Unread marks these of the visitor's notifications as unread again. Without it, the bell can't do that.
	// Like Read, it must not touch what belongs to other people.
	Unread func(ctx context.Context, ids []string) error
	// Delete deletes the visitor's notifications for good: these, or all of them when all is true, also the ones that
	// List left out. Without it, the bell has no buttons for that. It must not touch what belongs to other people.
	Delete func(ctx context.Context, ids []string, all bool) error
	// Act does what a button of a notification says: action is the Name of a [NotificationAction] that List gives this
	// visitor with the notification id. Then the notification is marked as read with Read, unless the button has
	// KeepUnread. Whether the visitor may still do it is for Act to check.
	Act func(ctx context.Context, id, action string) error
	// Poll looks for new ones every so often. 0 looks only when the panel opens.
	Poll time.Duration
	gate gate
}

func (n *Notifications) allowed(ctx context.Context) bool {
	return n != nil && n.gate.allows(ctx, "notifications")
}

func (n *Notifications) define(ctx context.Context) any {
	if !n.allowed(ctx) {
		return nil
	}
	poll := 0
	if n.Poll > 0 {
		poll = max(1, int(n.Poll.Seconds()))
	}
	return map[string]any{"poll": poll, "unread": n.Unread != nil, "delete": n.Delete != nil, "act": n.Act != nil}
}

// shown gives the notifications that the visitor sees, with the buttons that work.
func (n *Notifications) shown(ctx context.Context) ([]Notification, error) {
	list, err := n.List(ctx)
	if err != nil {
		return nil, err
	}
	list = append([]Notification{}, list[:min(len(list), 100)]...)
	for i := range list {
		list[i].Actions = n.buttons(list[i].Actions)
		if list[i].At.IsZero() {
			list[i].At = time.Now()
		}
		if !goodHref.MatchString(list[i].Href) {
			list[i].Href = ""
		}
	}
	return list, nil
}

const maxButtons = 3

// The list is made while the panel runs, so a mistake in it can't stop the panel from starting: it is logged once.
var buttonLeftOut sync.Once

// buttons leaves out the buttons of a notification that can't work.
func (n *Notifications) buttons(all []NotificationAction) []NotificationAction {
	good := []NotificationAction{}
	for _, a := range all {
		link := a.Name == "" && goodHref.MatchString(a.Href)
		act := a.Href == "" && a.Name != "" && n.Act != nil
		if a.Label != "" && (link || act) && len(good) < maxButtons {
			good = append(good, a)
			continue
		}
		buttonLeftOut.Do(func() {
			slog.Warn("larakit: a button of a notification was left out: it needs a Label, and either an Href or a Name with Notifications.Act, and a notification has at most 3", "label", a.Label, "name", a.Name)
		})
	}
	return good
}

func (n *Notifications) index(r *web.Request) *web.Response {
	if !n.allowed(r) {
		return web.Abort(403)
	}
	list, err := n.shown(r)
	if err != nil {
		return web.Fail(err)
	}
	unread := 0
	for _, line := range list {
		if !line.Read {
			unread++
		}
	}
	return web.JSON(map[string]any{"data": list, "unread": unread})
}

type chosenLines struct {
	IDs []string `json:"ids"`
	All bool     `json:"all"`
}

func (n *Notifications) read(r *web.Request) *web.Response { return n.change(r, true, n.Read) }

func (n *Notifications) unread(r *web.Request) *web.Response {
	return n.change(r, false, func(ctx context.Context, ids []string, _ bool) error { return n.Unread(ctx, ids) })
}

func (n *Notifications) delete(r *web.Request) *web.Response { return n.change(r, true, n.Delete) }

// change does something with the notifications that the request names, and answers with the new list. Without all, the
// request can't ask for every notification.
func (n *Notifications) change(r *web.Request, all bool, do func(ctx context.Context, ids []string, all bool) error) *web.Response {
	in, err := r.JSON[chosenLines]()
	if !n.allowed(r) {
		return web.Abort(403)
	}
	if err != nil || in.All == (len(in.IDs) > 0) || in.All && !all || len(in.IDs) > 100 {
		return web.Abort(422)
	}
	if err := do(r, in.IDs, in.All); err != nil {
		return web.Fail(err)
	}
	return n.index(r)
}

type pressed struct {
	ID     string `json:"id"`
	Action string `json:"action"`
}

// act runs a button of a notification. The browser only names the two, so both are looked up in the visitor's list.
func (n *Notifications) act(r *web.Request) *web.Response {
	in, err := r.JSON[pressed]()
	if !n.allowed(r) {
		return web.Abort(403)
	}
	if err != nil || in.ID == "" || in.Action == "" {
		return web.Abort(422)
	}
	list, err := n.shown(r)
	if err != nil {
		return web.Fail(err)
	}
	i := slices.IndexFunc(list, func(line Notification) bool { return line.ID == in.ID })
	if i < 0 {
		return web.Abort(404)
	}
	k := slices.IndexFunc(list[i].Actions, func(a NotificationAction) bool { return a.Name == in.Action })
	if k < 0 {
		return web.Abort(404)
	}
	if err := n.Act(r, in.ID, in.Action); err != nil {
		return web.Fail(err)
	}
	if !list[i].Read && !list[i].Actions[k].KeepUnread {
		if err := n.Read(r, []string{in.ID}, false); err != nil {
			return web.Fail(err)
		}
	}
	return n.index(r)
}

func checkIcon(icons map[string]bool, name string) error {
	if name != "" && !icons[name] && !slices.Contains(Icons, name) {
		return fmt.Errorf("larakit: unknown icon %q: use a built-in one, or add it to Panel.Icons", name)
	}
	return nil
}

// checkBar checks what the topbar and the menu show.
func (p *Panel) checkBar(types map[string]bool) error {
	icons := map[string]bool{}
	for name, path := range p.Icons {
		if !validName.MatchString(name) || !goodIcon.MatchString(path) {
			return fmt.Errorf("larakit: icon %q needs a name of lowercase letters, digits and dashes, and an SVG path for a 24 by 24 drawing", name)
		}
		icons[name] = true
	}
	for _, l := range slices.Concat(p.Links, p.UserMenu) {
		if err := l.check(icons); err != nil {
			return err
		}
	}
	if err := p.checkTopbarActions(types, icons); err != nil {
		return err
	}
	if err := p.checkHooks(types, icons); err != nil {
		return err
	}
	if n := p.Notifications; n != nil && (n.List == nil || n.Read == nil || n.Poll < 0) {
		return fmt.Errorf("larakit: Notifications needs List and Read")
	}
	for _, path := range []string{p.Logo, p.LogoDark} {
		if path != "" && !sitePath.MatchString(path) {
			return fmt.Errorf("larakit: %q must be a path on this site, such as /img/logo.svg", path)
		}
	}
	for _, s := range p.screens {
		for _, name := range s.icons() {
			if err := checkIcon(icons, name); err != nil {
				return err
			}
		}
	}
	for _, page := range p.Pages {
		for _, name := range page.icons() {
			if err := checkIcon(icons, name); err != nil {
				return err
			}
		}
	}
	for _, plugin := range p.Plugins {
		for _, page := range plugin.Pages {
			for _, name := range page.icons() {
				if err := checkIcon(icons, name); err != nil {
					return err
				}
			}
		}
	}
	return nil
}
