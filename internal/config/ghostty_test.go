package config

import (
	"os"
	"path/filepath"
	"strings"
	"testing"
)

func TestGhosttyThemes(t *testing.T) {
	if n := len(GhosttyThemes()); n < 1000 {
		t.Fatalf("%d Ghostty themes, want all of them (1000+)", n)
	}
	p, dark, ok := GhosttyPalette("Catppuccin Mocha")
	if !ok || !dark || p["window_bg"] != "#1e1e2e" || p["fg"] != "#cdd6f4" || p["accent"] == "" {
		t.Fatalf("Catppuccin Mocha: ok=%v dark=%v %v", ok, dark, p)
	}
	if _, dark, ok := GhosttyPalette("Catppuccin Latte"); !ok || dark {
		t.Fatalf("Catppuccin Latte: ok=%v dark=%v, want a light theme", ok, dark)
	}
	if _, _, ok := GhosttyPalette("catppuccin mocha"); ok {
		t.Fatal("names match as Ghostty spells them")
	}
	dir := t.TempDir()
	for name, bad := range map[string]bool{"Catppuccin Mocha": false, "No Such Theme": true} {
		f := filepath.Join(dir, "config.toml")
		os.WriteFile(f, []byte("[theme]\nname = \""+name+"\"\n"), 0o600)
		_, err := Load(f)
		if (err != nil) != bad || (bad && !strings.Contains(err.Error(), "Ghostty")) {
			t.Errorf("theme.name = %q: err = %v", name, err)
		}
	}
}

// A connection stored with a preset colour is drawn in the theme's colour of that name; its own colour stays.
func TestThemedColor(t *testing.T) {
	g, _, _ := GhosttyPalette("Gruvbox Dark")
	if got := ThemedColor(g, "#BB9AF7"); got != g["color.purple"] || got == "#bb9af7" {
		t.Fatalf("purple preset = %s, want Gruvbox's %s", got, g["color.purple"])
	}
	if got := ThemedColor(g, "teal"); got != g["color.teal"] {
		t.Fatalf("teal = %s", got)
	}
	if got := ThemedColor(g, "#123456"); got != "#123456" {
		t.Fatalf("a colour of the user's own changed to %s", got)
	}
}
