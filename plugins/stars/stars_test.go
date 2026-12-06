package stars

import (
	"context"
	"testing"
)

func TestPlugin(t *testing.T) {
	if err := Plugin(func(context.Context) (float64, error) { return 4, nil }).Check(); err != nil {
		t.Fatal(err)
	}
}
