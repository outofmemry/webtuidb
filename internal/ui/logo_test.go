package ui

import (
	"testing"
	"unicode/utf8"
)

// The banner draws Mark beside Logo line by line, so they must be the same height and every Mark row exactly markW cells.
func TestMarkMatchesBanner(t *testing.T) {
	if len(Mark) != len(Logo) {
		t.Fatalf("Mark has %d rows, Logo %d", len(Mark), len(Logo))
	}
	for i, r := range Mark {
		if n := utf8.RuneCountInString(r); n != markW {
			t.Errorf("Mark row %d is %d cells, want %d", i, n, markW)
		}
	}
}
