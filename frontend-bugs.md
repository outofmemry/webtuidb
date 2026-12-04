# Frontend bug audit — webtuidb

**Date:** 2026-11-20
**Target:** `http://127.0.0.1:7788/s/f5b263a90136f3ce` (real running app, shared Firefox tab, viewport 1424×854, DPR 2)
**Scope:** end-to-end UI sweep: shell/top bar, sidebar, connection/database switchers, table toolbar, grid, cell editor, row detail, filter/columns/sort/bulk dialogs, structure / DDL / JSON / Tree views, staging tray, export, query editor, history, saved queries, palette, help, safe mode, connection details, status bar.
**Method:** real clicks via accessibility refs (screenshots taken twice where popovers animate), DOM measurement via `devtools_evaluate`, `devtools_audit`, `devtools_accessibility`, plus read-only source review to separate genuine bugs from intentional behavior. Console/network capture is unavailable in the Firefox extension, so no runtime console errors are reported here.

## Summary

| ID | Severity | Title | Main location |
|---|---|---|---|
| F-01 | High | Schema-less fields are visible in the grid but missing from Columns / Filter / Sort / Bulk / Structure / Import / autocomplete, and are silently dropped on export once any column is hidden | `DataTab.tsx`, Mongo `sample()`/`render()` |
| F-02 | High | Outside click is not consumed: one click both dismisses a popover and activates the control underneath | `shell/Layer.tsx:24` |
| F-03 | Medium | CellEditor footer wraps at its default width; counter squeezed to 22px and buttons split across two differently sized rows | `grid/CellEditor.tsx:115,120` |
| F-04 | Medium | Hex mode: invalid input shows an error but Save stays enabled and silently does nothing | `grid/CellEditor.tsx:48,54,126` |
| F-05 | Medium | CellEditor value textarea has no accessible name | `grid/CellEditor.tsx:107` |
| F-06 | Medium | Key-bindings dialog reserves a 3-column grid but renders only one section: 2/3 of the dialog is empty | `routes/Workspace.tsx:814` |
| F-07 | Medium | Safe Mode option buttons do not expose their selected state | `shell/SafeModeDialog.tsx:28` |
| F-08 | Medium | "Row limit and offset" inputs (and several other visible-label inputs) have no accessible name | `grid/PageDialog.tsx:12-13`, `routes/Connections.tsx:356-359`, `boards/MetricsTab.tsx:220` |
| F-09 | Medium | Query result tabs are keyboard-inaccessible and their label is cut with `slice(0, 28)` (no ellipsis) | `query/QueryTab.tsx:722-725` |
| F-10 | Medium | Tree view renders the whole page un-virtualised and fully expanded: ~15.5k DOM nodes, 52k px tall | `grid/Tree.tsx:5` |
| F-11 | Medium | CellEditor mode toggles use `btn-on` without `aria-pressed` | `grid/CellEditor.tsx:83-89` |
| F-12 | Low | History search input has no accessible name; palette empty state is not announced | `routes/Workspace.tsx:932`, `shell/Palette.tsx` |
| F-13 | Low | Open-anything fuzzy search returns unrelated actions for an exact table name | `shell/Palette.tsx` |
| F-14 | Low | Filter enable checkbox accessible name is only "enabled"; empty result pagination reads "0–0 of 0" | `grid/FilterBar.tsx:62`, `grid/DataTab.tsx` |
| F-15 | Low | Sort dialog with zero columns silently no-ops; prompt input unlabeled; label/name mismatches | `grid/SortDialog.tsx`, `shell/Dialogs.tsx:86` |
| F-16 | Low | Automated health-check warnings: small touch targets, 1,710 DOM nodes, short title, no `<h1>` | global |

---

## Detailed findings

### F-01 (High) — Schema-less fields exist in the grid but are invisible/unusable in every metadata-driven UI

**Reproduce**

1. Open the `users` collection (MongoDB, database `cloudstg`), Data view.
2. The grid shows 13 columns; the rightmost is `role` (sample value: `[{"name":"owner",…}]` in 2 of 300 docs).
3. Open **Columns** → badge reads `12/12`, and there is no `role` entry.
4. Open **Filters**, **Sort by several columns…**, or **Bulk update…** → the column picker contains only the 12 schema fields; `role` cannot be filtered, sorted or bulk-updated.
5. Open **Structure** → Columns table lists 12 fields, no `role`.
6. Right-click the `role` header → **Hide this column** works; the only way to bring it back is **Show all columns** (it is not in the Columns menu).

**Worse:** hiding any column makes the client send the schema-only `visible` list to `/rows`, and the server projects the result down to those names — so `role` is removed from the *data*, not just from the view. The Export dialog similarly switches from "all columns" to the 12 schema names as soon as one column is hidden, so a hidden-column export silently loses `role`.

**Also affected:** Import mapping target list, SQL editor autocomplete, header tooltips ("Copy definition" shows only the bare name), sidebar expanded column list.

**Not affected (verified):** grid cells/headers, Row details panel (it *does* include `role` as the last field — confirmed live), Find/Replace, copy rows/cells, keyboard navigation, column resize persistence, quick filter, Set value.

**Root cause**

- `web/src/components/grid/DataTab.tsx:96` fetches schema columns; `:123` derives `colNames` from them; `:125,131` derive/send the `visible` column filter.
- `:534` passes row-derived `res.columns` to the grid, but `:503,527,611,612,606` feed `colNames` to ColumnsMenu, FilterBar, BulkUpdateDialog, SortDialog and ExportDialog.
- `internal/db/mongo/mongo.go:271-319` `sample()` only inspects the first 100 documents; `internal/db/mongo/bsonx.go:249-311` `render()` unions the keys of *every returned document*, so sparse fields appear only in `/rows`. `bsonx.go:313-342` `project()` applies the client's `columns` filter.
- Field metadata tooltip: `DataTab.tsx:124` → `web/src/utils/contextmenu.ts:20-23`.

**Expected:** the set of fields available in menus/dialogs should match the fields actually present in the result set, or sparse fields should be clearly marked as inferred and still be selectable. Hiding a field must not delete it from the underlying query result.

---

### F-02 (High) — The first outside click is not consumed; it closes the popover *and* presses the control underneath

**Reproduce**

1. Click the **connection switcher** (`localhost ▾`) to open its menu.
2. Click the **database switcher** (`cloudstg ▾`) once.
3. Both happen: the connection menu closes *and* the database menu opens.

Same defect in a non-destructive dialog context:

1. Open **Sort by several columns…**; click the **Column 1** dropdown.
2. Click the dialog's **Remove** button once.
3. The dropdown closes *and* the sort column is removed.

This is dangerous for destructive controls: a single click intended only to dismiss a menu can also hit Delete / Disconnect / Send changes underneath.

**Root cause**
`web/src/components/shell/Layer.tsx:22-28` renders a transparent full-viewport backdrop with `onMouseDown={onClose}` and no `stopPropagation`/`preventDefault`. React unmounts the backdrop on mousedown, so `mouseup`/`click` are delivered to the element now under the pointer. The header comment at `Layer.tsx:4-7` claims the backdrop "swallows the outside click … so nothing underneath is pressed by accident", which the implementation does not do. The same pattern exists at `web/src/components/shell/Dialogs.tsx:61` and `web/src/components/boards/DiagramCanvas.tsx:169`.

**Expected:** the first click outside a popover should only dismiss it.

**Note:** viewport clamping/flipping itself works (`Layer.tsx:36-48` clamps horizontally and flips menus near the bottom); focus restore is inconsistent (good in `ItemMenu.tsx:11-15`, `Select.tsx:43`, `DataTab.tsx:632`; missing in `TabMenu.tsx:9` and the two switchers).

---

### F-03 (Medium) — CellEditor footer wraps and produces a squeezed counter and mismatched button heights

**Reproduce**

1. Open `users`, double-click a short value (e.g. `name` = `ZAP`).
2. The dialog is 680px wide; the footer is 638px wide.

**Observed**

- Character counter "3 / characters" is squeezed into a **22px-wide × 37.7px-tall** span and wraps onto two lines.
- Cancel/Save are pushed onto a second row; buttons on the first row are 37.7px tall while those on the second are 28px tall.
- Same with "3 / bytes" in Hex mode.

**Root cause**
`web/src/components/grid/CellEditor.tsx:115` uses `flex … flex-wrap`; `:120` gives the counter `flex-1 min-w-0` so it has no minimum width. The wrapped text sets the flex line height and `align-items: stretch` inflates the buttons on that line.

**Expected:** a single footer row with a non-wrapping counter and equal-height buttons.

---

### F-04 (Medium) — Invalid Hex input: error shown, Save enabled, click is a silent no-op

**Reproduce**

1. Open a cell editor, switch to **Hex**, type `zz`.
2. Error "Hex needs pairs of 0-9 a-f." appears.
3. **Save** remains enabled; clicking it (or Ctrl+Enter) does nothing and the dialog stays open.

**Root cause**
`web/src/components/grid/CellEditor.tsx:48` computes `hexBytes = bytesOf(hex)` → `null`; `:54` `save()` returns when `!hexBytes`; the Save button at `:126` has no `disabled` prop. The same silent failure exists in `saveFile()` at `:73-74`. The error div at `:114` lacks `role="alert"`/`aria-live`, so it is not announced.

**Expected:** disable Save (and the keyboard shortcuts) while the value is invalid, or announce the failure and keep focus in the editor.

---

### F-05 (Medium) — CellEditor value textarea has no accessible name

`web/src/components/grid/CellEditor.tsx:107`: the `<textarea>` has no `id`, `<label>`, `aria-label`, or placeholder. `devtools_audit` reported `form-label` on this control when the editor was open. Compare `web/src/components/grid/RowDetail.tsx:52`, which uses `aria-label={\`Value of ${c.name}\`}`.

---

### F-06 (Medium) — Key bindings dialog: 3-column grid, only one column used

**Reproduce:** click **?** (or `C-d ?`).

**Observed:** dialog is 948px wide; the auto-fill grid creates three ~288px columns (`grid-cols-[repeat(auto-fill,minmax(280px,1fr))]`, `gap-x-7`) but only one `<section>` ("Global") is rendered — 284px wide × 1,980px tall. Two thirds of the dialog is empty; content is 2,187px tall inside a 750px viewport.

**Root cause:** `web/src/routes/Workspace.tsx:814-827` builds sections from `web/src/utils/keys.ts:115-121`, which returns only `['global']` (or `[ctx,'global']`) — at most two sections. The grid template assumes more.

---

### F-07 (Medium) — Safe Mode options do not expose selected state

`web/src/components/shell/SafeModeDialog.tsx:28-29`: option `<button>`s use the `btn-on` class and a `•` glyph for the current level, but there is no `aria-pressed`, `aria-checked` or `role="radio"`/`radiogroup`. Screen-reader users cannot tell which mode is active. The rest of the app does this correctly (e.g. `Workspace.tsx:639`, `QueryTab.tsx:729`). The error div at `SafeModeDialog.tsx:40` also lacks `role="alert"`.

---

### F-08 (Medium) — Visible labels not associated with their inputs

Confirmed live in **⋯ → Row limit and offset…**: the "Limit" and "Offset" number inputs expose no accessible name (snapshot shows bare `textbox value="300"` / `value="0"`).

Source-confirmed instances (bare `<label>` sibling, no `htmlFor`/`id`/wrapping/`aria-label`):

| Location | Control |
|---|---|
| `web/src/components/grid/PageDialog.tsx:12-13` | Limit, Offset (row limit dialog) |
| `web/src/routes/Connections.tsx:356-359` | SSH user, SSH port, SSH key file, **SSH password** |
| `web/src/components/boards/MetricsTab.tsx:220` | Refresh (seconds) — all sibling fields in the same form *do* use `aria-label` |

Related, lower priority: orphan leading labels at `Connections.tsx:340,348,350` and `ColumnDialogs.tsx:58` (the control itself is named by a wrapping label). Label/visible-text mismatches (WCAG 2.5.3) at `Connections.tsx:401`, `SetValueDialog.tsx:46,48`, `VariablesDialog.tsx:20`, `MetricsTab.tsx:225,230`, `FakeDataDialog.tsx:22`, `ColumnDialogs.tsx:25`, `DataDiffDialog.tsx:28-29`, `SchemaDiffDialog.tsx:27-28`.

---

### F-09 (Medium) — Query result tabs: keyboard-inaccessible and truncated without ellipsis

`web/src/components/query/QueryTab.tsx:722-725`: the result tabs carry `role="tablist"`/`role="tab"` but no `tabIndex`, `id`, `aria-controls`, or arrow-key handling — they are click-only. The label is cut in JS with `slice(0, 28)`, producing `db.analytics.find({ service_` with **no ellipsis**. `whitespace-nowrap` is set, but `text-overflow: ellipsis` is not; the full statement is in `title`, so hover works, but sighted keyboard users and screen readers get a truncated name.

Also observed: a zero-width measuring tab is exposed with `aria-selected="true"`, so two elements in the tab UI report themselves selected.

---

### F-10 (Medium) — Tree view is un-virtualised and fully expanded

Switch `users` → **View → Tree**.

**Observed:** 300 documents, every field expanded; **15,567 DOM nodes** (vs 1,710 in Data view), scroll height **52,485px**, scroll width **15,673px**. The JSON view (`max-w-[100ch]`, `white-space: pre`) similarly renders 129KB / 6,333 lines for the current page.

**Root cause:** `web/src/components/grid/Tree.tsx:5` maps every doc and renders `<Node … open />`, i.e. all nodes start expanded, with no windowing.

**Expected:** collapse by default and/or virtualise long document lists.

---

### F-11 (Medium) — CellEditor mode toggles lack pressed state

`web/src/components/grid/CellEditor.tsx:82-89`: the Text/Hex/Tree/Base64/… toggles use `btn-on` for the active mode with no `aria-pressed`. The group has `role="group" aria-label="View"`, which names the group but not the state of each option.

---

### F-12 (Low) — History search and palette empty states

- `web/src/routes/Workspace.tsx:932`: `<input placeholder="Search history">` has no `aria-label`, unlike every other search box in the app (e.g. `Workspace.tsx:812`, `GridFind.tsx:20`, `RowDetail.tsx:37`).
- Open anything palette with no matches shows "Nothing matches." but no `role="status"`/`aria-live`, so the result is not announced.

---

### F-13 (Low) — Open anything fuzzy search is noisy

Typing the exact collection name `users` yields, in order: `users`, `user_memory_settings`, `langfuse_trace_links`, `user_agent_digest`, **action "duplicate rows (editable result)"**, **action "background jobs (import, export, backup, restore, search)"**. The two actions have nothing to do with `users`. Prefix syntax works (`^users$` → only `users`), but it is not discoverable except for a tiny hint at the bottom of the palette.

---

### F-14 (Low) — Filter bar and pagination naming/copy

- `web/src/components/grid/FilterBar.tsx:62`: the enable checkbox is named only by `title="enabled"`, giving an unhelpful accessible name ("enabled") with no field context.
- With a filter matching no rows (e.g. `name = John`), the grid footer reads **"0–0 of 0"** — awkward and inconsistent with "1–300 of ≈1,041".

---

### F-15 (Low) — Miscellaneous functional/a11y nits

- **Sort with zero columns:** in "Sort by several columns…", click **Remove** on the only column, then **Sort** — the dialog closes, nothing is sorted, and no feedback is given.
- `web/src/components/shell/Dialogs.tsx:86`: the generic prompt `<input>` has no accessible name (placeholder only); `GateFields` at `:101` does use `aria-label`.
- `web/src/components/shell/SafeModeDialog.tsx:40` and `CellEditor.tsx:114`: error text lacks `role="alert"`/`aria-live`.

---

### F-16 (Low) — Automated health-check warnings

`devtools_audit` final run: **score 76 / C**, 0 errors, 8 warnings (1,710 DOM nodes):

- `small-touch-target`: Silent Mode chip 94×20, tab menu ▾ 17×24, close-tab ✕ 20×24, ⋯ 26×23, status-bar reconnect 92×22. Row-detail ⤢ buttons are also 17×24.
- `excessive-dom-size`: 1,710 elements (recommended < 1,400).
- `short-title`: document title is `webtuidb` (< 10 chars).
- `missing-h1`: page has no `<h1>`; section headings start at `<h2>`/`<h4>`.

`devtools_accessibility check` reports only `single-h1`; color contrast was not evaluated by the tool.

---

## Areas checked and found working (no bug filed)

- Connection and database switchers, Safe mode dialog (visually), query execution (`db.analytics.find({ service_type: 'chat' }).limit(5)`), result tabs.
- Filters bar end-to-end: add filter → empty state → badge "Filters 1" → Clear the filters resets.
- Columns popover: Hide all / Show all / Escape-to-close; toolbar reflows when the count suffix appears.
- Structure view for `users`: Overview (12 columns, PK `_id`, 1 index, ~1,041 rows), Columns table, Indexes table.
- DDL view shows only `// collection users, options: {}` — consistent with MongoDB having no DDL; information, not filed as a bug.
- Row details panel (space): fields, types, search, `⤢` expand, and the extra `role` field are all present.
- Set Value dialog (EMPTY/NULL/DEFAULT/NOW(), Date, File, SQL expression) — special-value only by design (arbitrary text is edited in the cell editor).
- Export dialog: CSV/JSON/SQL INSERTs/xlsx, Whole table (filters applied)/Current page only, header row, NULL-as, line breaks, gzip, filename tokens.
- Cell right-click menu (21 actions), ⋯ menu (6 actions), Add row → staged changes tray → Preview SQL → Discard all (no changes sent).
- New query empty state and its keyboard hints; History drawer and Saved queries drawer; Connection details dialog.
- Palette keyboard hints (`^ starts with`, `$ ends with`) and exact-match syntax.

## Limitations

- Firefox extension mode does not support console/network capture, CPU/network throttling, or viewport/device emulation (`devtools_emulation action:viewport is unsupported`). Responsive breakpoints below the 1424×854 viewport were therefore tested only incidentally (a 340px side drawer and the saved-queries drawer caused the table toolbar and footer to wrap onto two rows) and are not fully verified.
- All edits during the audit were staged and discarded; no database changes were sent.
