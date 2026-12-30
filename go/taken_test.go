package larakit_test

import (
	"context"
	"testing"

	larakit "github.com/larakitdev/larakit-go"
	laravel "go.laravel.com"
	"go.laravel.com/db"
	"go.laravel.com/model"
	"go.laravel.com/schema"
	"go.laravel.com/validation"
	"go.laravel.com/validation/rule"
	"go.laravel.com/web"
)

// memberInput has no rule that the email is free, so only the database's unique index can tell.
type memberInput struct {
	Name  string `json:"name"`
	Email string `json:"email"`
}

func (memberInput) Rules() validation.Rules { return validation.Rules{} }

// Club has members, whose emails are unique, as the options of its fields. Its own name is unique too.
type Club struct {
	ID       int64
	Name     string
	MemberID *int64
	LeaderID *int64
	DeputyID *int64
	GuestID  *int64
	Seats    *db.JSON[[]Seat]
	Members  []Member `model:"belongs_to_many"`
}

type Seat struct {
	MemberID *int64 `json:"member_id"`
}

func createClubs(ctx context.Context) error {
	if err := schema.Create(ctx, "clubs", func(t *schema.Blueprint) {
		t.ID()
		t.String("name").Unique()
		for _, key := range []string{"member_id", "leader_id", "deputy_id", "guest_id"} {
			t.ForeignID(key).Nullable()
		}
		t.JSON("seats").Nullable()
	}); err != nil {
		return err
	}
	return schema.Create(ctx, "club_member", func(t *schema.Blueprint) {
		t.ForeignID("club_id")
		t.ForeignID("member_id")
	})
}

type clubInput struct {
	Name     string  `json:"name"`
	LeaderID *int64  `json:"leader_id"`
	DeputyID *int64  `json:"deputy_id"`
	GuestID  *int64  `json:"guest_id"`
	Members  []int64 `json:"members"`
	Seats    []Seat  `json:"seats"`
}

func (clubInput) Rules() validation.Rules { return validation.Rules{} }

type newMemberInput struct {
	Name  string `json:"name"`
	Email string `json:"email"`
}

func (in *newMemberInput) Rules() validation.Rules {
	return validation.For(in, rule.Field(&in.Name, rule.Required))
}

// addMember saves the new option. A member named "clash" also breaks the unique index of another table. The writes
// are in a transaction of their own, since PostgreSQL ends the one around the test after an error.
func addMember(ctx context.Context, in newMemberInput) (larakit.Choice, error) {
	if in.Email == "" {
		in.Email = "ada@example.com"
	}
	return db.TransactionValue(ctx, func(ctx context.Context) (larakit.Choice, error) {
		m := Member{Name: in.Name, Email: in.Email}
		if err := model.Create(ctx, &m); err != nil {
			return larakit.Choice{}, err
		}
		for range 2 {
			if in.Name != "clash" {
				break
			}
			if err := model.Create(ctx, &Club{Name: "Chess"}); err != nil {
				return larakit.Choice{}, err
			}
		}
		return larakit.Choice{Value: m.ID, Label: m.Name}, nil
	})
}

// clubs is a screen with every kind of select that adds a member.
func clubs() *larakit.Resource[Club] {
	name, email := larakit.TextInput("name"), larakit.TextInput("email")
	return larakit.For[Club]("clubs", "Clubs").Columns(larakit.TextColumn("name")).
		Form(func(in clubInput, c *Club) { c.Name = in.Name },
			name,
			larakit.SelectFrom[Member]("leader_id", "", "name", nil).Creating(addMember, name, email),
			larakit.SelectFrom[Member]("deputy_id", "", "name", nil).Creating(addMember, name),
			larakit.SelectSearch("guest_id", "", func(context.Context, string) ([]larakit.Choice, error) { return nil, nil },
				func(context.Context, []string) ([]larakit.Choice, error) { return nil, nil }).Creating(addMember, name, email),
			larakit.SelectMany[Member]("members", "", "name", nil).Creating(addMember, name, email),
			larakit.Repeater("seats", "", larakit.SelectFrom[Member]("member_id", "", "name", nil).Creating(addMember, name, email)))
}

// TestTakenConformance: a value that a unique index has already is an error of its field, and a NUL never reaches the
// database. X-Blind hides the email field.
func TestTakenConformance(t *testing.T) {
	c := client(t, func(o *laravel.Options) {
		withInertia(o)
		p := o.Packages[0].(*larakit.Panel)
		p.Screens = append(p.Screens, larakit.For[Member]("members", "Members").
			Columns(larakit.TextColumn("name").Searchable(), larakit.TextColumn("email").EditableText()).
			Form(func(in memberInput, m *Member) {
				m.Name = in.Name
				if in.Email != "" {
					m.Email = in.Email
				} else if m.Email == "" {
					m.Email = "ada@example.com"
				}
			}, larakit.TextInput("name"), larakit.TextInput("email").
				AllowSee(func(ctx context.Context) bool {
					r, ok := ctx.(*web.Request)
					return !ok || r.Header.Get("X-Blind") == ""
				})).
			Importable([]larakit.ImportColumn{{Key: "email", Label: "Email"}}, func(ctx context.Context, row map[string]string) error {
				return model.Create(ctx, &Member{Name: "New", Email: row["email"]})
			}).
			Relations(larakit.HasMany[Member, Club]("clubs", "Clubs", "member_id", clubs())), clubs())
	})
	seedMembers(t, c.Context())
	runCases(t, "../protocol/conformance/taken.json", c)
}

// An error that the application's function words itself keeps its status and its message.
func TestNewOptionKeepsTheApplicationsError(t *testing.T) {
	c := client(t, func(o *laravel.Options) {
		p := o.Packages[0].(*larakit.Panel)
		p.Screens = append(p.Screens, larakit.For[Club]("clubs", "Clubs").Columns(larakit.TextColumn("name")).
			Form(func(in clubInput, c *Club) { c.Name = in.Name },
				larakit.SelectFrom[Member]("leader_id", "", "name", nil).Creating(func(ctx context.Context, in newMemberInput) (larakit.Choice, error) {
					option, err := addMember(ctx, in)
					if db.IsUniqueViolation(err) {
						err = &web.Error{Status: 409, Message: "Ask Ada first.", Err: err}
					}
					return option, err
				}, larakit.TextInput("name"), larakit.TextInput("email"))))
	})
	seedMembers(t, c.Context())
	got := c.PostJSON("/admin/api/clubs/options/leader_id", map[string]any{"name": "Eve", "email": "ada@example.com"}).AssertStatus(409).JSON[any]()
	if dig(got, "message") != "Ask Ada first." {
		t.Errorf("got %v", got)
	}
}
