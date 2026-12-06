package stars

import (
	"bytes"
	"context"
	"errors"
	"io/fs"
	"os"
	"testing"
)

func TestPlugin(t *testing.T) {
	if err := Plugin(func(context.Context) (float64, error) { return 4, nil }).Check(); err != nil {
		t.Fatal(err)
	}
}

// larakit.json here is a copy of ../larakit.json, which the Rust crate copies too.
func TestManifestIsTheRepositorysOwn(t *testing.T) {
	shared, err := os.ReadFile("../larakit.json")
	if errors.Is(err, fs.ErrNotExist) {
		t.Skip("the shared larakit.json is in the Larakit repository")
	}
	if err != nil {
		t.Fatal(err)
	}
	if !bytes.Equal(shared, manifest) {
		t.Error("larakit.json differs from ../larakit.json: copy it again")
	}
}
