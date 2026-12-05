// Command ghosttygen turns Ghostty's theme folder (the ghostty-themes.tgz of iTerm2-Color-Schemes, MIT) into
// ghostty-themes.tsv, one theme per line: name, background, foreground, palette 0-15. Run by `make ghostty-themes`.
package main

import (
	"bufio"
	"fmt"
	"os"
	"path/filepath"
	"regexp"
	"sort"
	"strconv"
	"strings"
)

var hex = regexp.MustCompile(`^#[0-9a-fA-F]{6}$`)

func main() {
	if len(os.Args) != 2 {
		fmt.Fprintln(os.Stderr, "usage: ghosttygen <ghostty themes folder>")
		os.Exit(2)
	}
	ents, err := os.ReadDir(os.Args[1])
	if err != nil {
		fmt.Fprintln(os.Stderr, err)
		os.Exit(1)
	}
	var lines []string
	for _, e := range ents {
		if e.IsDir() || strings.HasPrefix(e.Name(), ".") || strings.ContainsAny(e.Name(), "\t\n") {
			continue
		}
		f, err := os.Open(filepath.Join(os.Args[1], e.Name()))
		if err != nil {
			fmt.Fprintln(os.Stderr, err)
			os.Exit(1)
		}
		var bg, fg string
		pal := make([]string, 16)
		sc := bufio.NewScanner(f)
		for sc.Scan() {
			k, v, ok := strings.Cut(sc.Text(), "=")
			k, v = strings.TrimSpace(k), strings.ToLower(strings.TrimSpace(v))
			switch {
			case !ok:
			case k == "background":
				bg = v
			case k == "foreground":
				fg = v
			case k == "palette":
				i, c, _ := strings.Cut(v, "=")
				if n, err := strconv.Atoi(strings.TrimSpace(i)); err == nil && n >= 0 && n < 16 {
					pal[n] = strings.TrimSpace(c)
				}
			}
		}
		f.Close()
		if bg == "" { // a theme without background/foreground uses its own black and white, as a terminal would
			bg = pal[0]
		}
		if fg == "" {
			fg = pal[15]
		}
		row := append([]string{bg, fg}, pal...)
		if !all(row) {
			fmt.Fprintf(os.Stderr, "ghosttygen: skipping %q: missing or odd colours\n", e.Name())
			continue
		}
		lines = append(lines, e.Name()+"\t"+strings.Join(row, "\t"))
	}
	sort.Slice(lines, func(i, j int) bool { return strings.ToLower(lines[i]) < strings.ToLower(lines[j]) })
	fmt.Print(strings.Join(lines, "\n") + "\n")
}

func all(cs []string) bool {
	for _, c := range cs {
		if !hex.MatchString(c) {
			return false
		}
	}
	return true
}
