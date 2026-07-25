# Tasks — Expense & Budget Visualizer

## Implementation Plan

Tasks are ordered so each one builds on the previous. Complete them top-to-bottom.
All work stays inside three files: `index.html`, `css/style.css`, `js/script.js`.

---

## Task 1 — Project Scaffold

**Goal:** Create the working file structure and load all dependencies.

Steps:
- Create `index.html` at the project root
- Create `css/style.css` (empty placeholder)
- Create `js/script.js` (empty placeholder)
- In `index.html`:
  - Add `<!DOCTYPE html>`, `<html lang="en" data-theme="light">`, `<head>`, `<body>`
  - Set `<meta charset="UTF-8">` and `<meta name="viewport">`
  - Load Chart.js from CDN: `https://cdn.jsdelivr.net/npm/chart.js`
  - Link `css/style.css` via `<link>`
  - Load `js/script.js` via `<script>` at the bottom of `<body>`
- Verify the page opens in a browser without console errors

Acceptance criteria:
- [ ] Browser console shows no errors on load
- [ ] All three files exist at the correct paths

---

## Task 2 — HTML Structure

**Goal:** Add all semantic markup that the CSS and JS will target.

Sections to create inside `<body>`:

1. **`<header class="app-header">`**
   - Logo emoji + `<h1>` app title (left side)
   - `<button id="theme-toggle">` with an icon span (right side)

2. **`<main class="app-main">`**
   - `<section class="balance-section">` containing:
     - `.balance-card` with `<p id="total-spending">`
     - `.budget-card` with `<input id="budget-input">` and `<p id="budget-status">`
   - `<div class="content-grid">` containing:
     - `.left-col` with:
       - `<section>` holding `<form id="transaction-form">` with three fields:
         `#item-name`, `#item-amount`, `#item-category` (select), submit button,
         and inline `<span class="error-msg">` per field
       - `<section>` holding `<button id="sort-btn">` and `<ul id="transaction-list">`
         plus `<p id="empty-state">`
     - `.right-col` with:
       - `<section>` holding `<canvas id="pie-chart">`, `<ul id="chart-legend">`,
         and `<p id="chart-empty">`

3. **`<footer class="app-footer">`** — data-storage disclaimer text

Acceptance criteria:
- [ ] All IDs referenced by JS are present in the HTML
- [ ] All `<input>` elements have a matching `<label>`
- [ ] Page structure is valid HTML5 (no nesting errors)

---

## Task 3 — CSS: Base Styles and Theming

**Goal:** Establish visual foundation, typography, and the two-theme system.

Steps:
- Define all CSS custom properties on `:root` (light theme):
  background, surface, border, text, accent, danger, warning, success,
  category colours (food/transport/fun), shadows, radii, font sizes, spacing
- Override colour tokens under `[data-theme="dark"]`
- Apply CSS reset (`box-sizing: border-box`, remove default margin/padding)
- Set `body` font-family, colour, background, line-height, min-height
- Add `transition` for background-color and color on `body` and surface elements
  so the theme switch is animated

Acceptance criteria:
- [ ] Switching `data-theme` on `<html>` visually changes the page colours
- [ ] No layout shift occurs when the theme changes

---

## Task 4 — CSS: Layout

**Goal:** Implement the full page layout using CSS Grid and Flexbox.

Steps:
- **Header** — `display: flex; justify-content: space-between`, `position: sticky; top: 0`
- **Balance section** — `display: grid; grid-template-columns: 1fr 1fr; gap`
- **Content grid** — `display: grid; grid-template-columns: 1fr 380px; gap`
- **Left / right columns** — `display: flex; flex-direction: column; gap`
- **Card** — shared `.card` class with background, border, border-radius, padding, box-shadow
- **Transaction list** — `max-height: 380px; overflow-y: auto` with thin custom scrollbar
- **Responsive breakpoints**:
  - ≤ 900 px: content grid → single column, right-col moves above left-col
  - ≤ 600 px: balance section → single column, header padding reduced

Acceptance criteria:
- [ ] Two-column layout visible on desktop (≥ 900 px)
- [ ] Single-column layout on mobile (≤ 600 px)
- [ ] Transaction list scrolls independently when overflowing

---

## Task 5 — CSS: Components

**Goal:** Style all interactive components and state variants.

Components to style:

- **Form inputs and select** — border, focus ring (accent colour), `.invalid` state (red border)
- **Error messages** — small, red, `min-height` to prevent layout shift
- **Primary button** — accent background, hover lift, active press
- **Secondary button** (sort) — ghost style, accent highlight on hover
- **Icon button** (theme toggle) — rounded, hover scale
- **Balance card** — gradient background, large white amount text; `.over-budget` variant (red gradient)
- **Budget card** — surface background, budget input row with focus state
- **Budget status** — three colour variants: `.ok` (green), `.warn` (amber), `.danger` (red)
- **Transaction item** — flex row with colour dot, name, category sub-text, amount, delete button;
  `.over-limit` variant (yellow border/background); slide-in entry animation
- **Delete button** — hidden background until hover, turns red on hover
- **Category dot** — 10 px circle, `.Food` / `.Transport` / `.Fun` fill colours
- **Chart legend** — flex column, swatch + label + dollar + percentage per row
- **Empty state** — centred muted text, hidden by default (`display: none`)
- **Footer** — centred muted text, top border

Acceptance criteria:
- [ ] All interactive elements show a visible focus ring
- [ ] `.invalid` class visually distinguishes an errored field
- [ ] `.over-limit` class visually distinguishes a highlighted transaction
- [ ] `.over-budget` class visually changes the balance card

---

## Task 6 — JS: Data Layer

**Goal:** All LocalStorage I/O and in-memory state in one place.

Steps:
- Define three storage key constants (`ebv_transactions`, `ebv_budget`, `ebv_theme`)
- Define the `CATEGORIES` constant (name → emoji + hex colour)
- Implement:
  - `loadTransactions()` — `JSON.parse` with try/catch fallback to `[]`
  - `saveTransactions(arr)` — `JSON.stringify` and `setItem`
  - `loadBudget()` — `parseFloat` with `null` fallback
  - `saveBudget(value)` — `setItem` or `removeItem`
  - `generateId()` — `Date.now().toString(36) + random suffix`
- Initialise module-level state:
  ```js
  let transactions = loadTransactions();
  let sortOrder    = null;
  let budgetLimit  = loadBudget();
  ```

Acceptance criteria:
- [ ] Adding a dummy item and refreshing the page restores that item
- [ ] `loadTransactions()` returns `[]` when LocalStorage is empty or corrupted

---

## Task 7 — JS: Input Form Validation and Add Transaction

**Goal:** Validate all fields and add valid transactions to state.

Steps:
- Cache DOM references: `#transaction-form`, `#item-name`, `#item-amount`,
  `#item-category`, and the three error span elements
- Implement `setFieldError(field, errEl, msg)`:
  - Non-empty `msg` → add `.invalid` class + `aria-invalid="true"`, set error text
  - Empty `msg` → remove `.invalid`, remove `aria-invalid`, clear error text
- Implement `validateForm()`:
  - Name: required, max 60 chars
  - Amount: required, > 0, ≤ 1,000,000
  - Category: required (non-empty value)
  - Returns `true` only when all three pass
- Add `input` / `change` listeners on each field to clear its error immediately
- Attach `submit` listener on the form:
  - `e.preventDefault()`
  - Call `validateForm()`; return early if invalid
  - Build transaction object with `generateId()`
  - Push to `transactions`, call `saveTransactions()`, call `form.reset()`,
    clear all errors, call `render()`

Acceptance criteria:
- [ ] Submitting an empty form shows three inline error messages
- [ ] Entering a negative amount shows the amount error
- [ ] A valid submission appears in the list and clears the form
- [ ] Editing a field after an error immediately removes that field's error

---

## Task 8 — JS: Transaction List Rendering and Delete

**Goal:** Render the transaction list and handle deletion.

Steps:
- Implement `escapeHtml(str)` — replace `&`, `<`, `>`, `"`, `'`
- Implement `getSortedTransactions()` — return a copy of `transactions` sorted
  by `amount` (asc or desc) when `sortOrder` is set, otherwise original order
- Implement `renderList()`:
  - If empty: show `#empty-state`, clear `#transaction-list`
  - Otherwise: hide `#empty-state`, build HTML for each item via `getSortedTransactions()`
  - Each `<li>` includes: category dot, item name (escaped), category emoji + label,
    amount (`$X.XX`), delete button with `data-id` and descriptive `aria-label`
  - Apply `.over-limit` class when `budgetLimit !== null && item.amount > budgetLimit`
  - After `innerHTML` assignment attach `click` listeners on all `.btn-delete` elements
- Implement `deleteTransaction(id)`:
  - Filter `transactions` array, call `saveTransactions()`, call `render()`

Acceptance criteria:
- [ ] Adding a transaction shows it in the list immediately
- [ ] Deleting a transaction removes it from the list and updates totals
- [ ] Empty state message shows when list is empty
- [ ] User-supplied `<script>` tags in item names are not executed

---

## Task 9 — JS: Total Balance Display

**Goal:** Show and auto-update the running spending total.

Steps:
- Implement `renderBalance()`:
  - Sum all `transaction.amount` values with `reduce`
  - Write `$X.XX` to `#total-spending`
  - Add `.over-budget` to `.balance-card` when `budgetLimit !== null && total > budgetLimit`;
    remove otherwise
- Call `renderBalance()` inside `render()`

Acceptance criteria:
- [ ] Balance starts at `$0.00` with no transactions
- [ ] Balance updates correctly after every add and delete
- [ ] Balance card turns red when total exceeds the budget limit

---

## Task 10 — JS: Pie Chart with Chart.js

**Goal:** Render a live doughnut chart using Chart.js.

Steps:
- Declare a module-level variable `let chartInstance = null`
- Implement `renderChart()`:
  - If `transactions` is empty: hide canvas and legend, show `#chart-empty`; return
  - Show canvas and legend, hide `#chart-empty`
  - Aggregate totals per category (`Food`, `Transport`, `Fun`)
  - If `chartInstance` is not null, call `chartInstance.destroy()`
  - Create new `Chart(canvas, { type: 'doughnut', ... })` and assign to `chartInstance`
  - Config:
    - `data.labels` = category names
    - `data.datasets[0].data` = aggregated totals
    - `data.datasets[0].backgroundColor` = category hex colours
    - `data.datasets[0].borderColor` = CSS var `--color-surface` (read via `getComputedStyle`)
    - `options.cutout = '52%'`
    - `options.plugins.legend.display = false` (custom HTML legend used)
    - `options.plugins.tooltip` custom callback showing `$X.XX (XX%)`
    - `options.animation.duration = 400`
  - Build HTML legend in `#chart-legend`: swatch + category name + `$X.XX` + `XX%`
- Call `renderChart()` inside `render()`

Acceptance criteria:
- [ ] Chart appears with correct colours when transactions exist
- [ ] Chart disappears and empty state shows when all transactions are deleted
- [ ] Legend percentages and totals match the chart slices
- [ ] No canvas memory leak errors in the browser console after many updates

---

## Task 11 — JS: Sort by Amount

**Goal:** Toggle list order between insertion, ascending, and descending.

Steps:
- Cache `#sort-btn`
- Attach `click` listener:
  - `null` or `'desc'` → set `sortOrder = 'asc'`, update button label to `Sort by Amount ↑`
  - `'asc'` → set `sortOrder = 'desc'`, update button label to `Sort by Amount ↓`
- Call `renderList()` (not full `render()`, since balance and chart are unaffected)
- `getSortedTransactions()` already handles all three states

Acceptance criteria:
- [ ] First click sorts list from lowest to highest amount
- [ ] Second click sorts from highest to lowest
- [ ] Sort does not change LocalStorage order
- [ ] Balance total and chart are unchanged by sorting

---

## Task 12 — JS: Budget Limit Highlight

**Goal:** Compare total spending against a user-set limit and highlight overages.

Steps:
- Cache `#budget-input` and `#budget-status`
- Initialise `budgetInput.value = budgetLimit` if a saved limit exists
- Implement `renderBudgetStatus()`:
  - If `budgetLimit` is null: clear status text and class; return
  - Compute `remaining = budgetLimit - total`
  - `remaining < 0` → status class `danger`, text `⚠️ Over budget by $X.XX`
  - `remaining / budgetLimit <= 0.15` → status class `warn`, text `Almost at limit — $X.XX left`
  - Otherwise → status class `ok`, text `✓ Within budget — $X.XX remaining`
- Attach `input` listener on `#budget-input`:
  - Parse value, update `budgetLimit`, call `saveBudget()`, call `render()`
- `renderList()` already applies `.over-limit` to items exceeding `budgetLimit`
- `renderBalance()` already applies `.over-budget` to the balance card

Acceptance criteria:
- [ ] Status turns green/amber/red as spending crosses thresholds
- [ ] Clearing the budget input removes all highlights and status text
- [ ] Budget value is restored on page reload
- [ ] Individual items over the limit are visually highlighted in the list

---

## Task 13 — JS: Dark / Light Mode Toggle

**Goal:** Toggle and persist the visual theme; synchronise the chart.

Steps:
- Implement `applyTheme(theme)`:
  - Set `document.documentElement.setAttribute('data-theme', theme)`
  - Update `#theme-icon` emoji: `'dark'` → `☀️`, `'light'` → `🌙`
  - Update `aria-label` on `#theme-toggle`
  - Call `localStorage.setItem(STORAGE_KEY_THEME, theme)`
  - Call `renderChart()` so the chart border colour updates to the new surface colour
- Implement `initTheme()`:
  - Read saved theme from LocalStorage
  - If `'dark'` or `'light'`, call `applyTheme(saved)`
  - Otherwise detect `window.matchMedia('(prefers-color-scheme: dark)').matches`
    and call `applyTheme('dark')` or `applyTheme('light')`
- Attach `click` listener on `#theme-toggle`:
  - Read current `data-theme` and pass the opposite value to `applyTheme()`
- Call `initTheme()` before the first `render()` call

Acceptance criteria:
- [ ] Clicking toggle switches between light and dark visuals
- [ ] Preference survives a page reload
- [ ] First visit without a saved preference matches the OS setting
- [ ] Chart colours update correctly after a theme switch

---

## Task 14 — Integration and Final Verification

**Goal:** Confirm all features work together end-to-end.

Checklist:
- [ ] Add 5+ transactions across all three categories
- [ ] Verify balance total is mathematically correct
- [ ] Verify pie chart slices and legend percentages are correct
- [ ] Delete a transaction and confirm balance, chart, and list all update
- [ ] Submit the form with each field blank and confirm the correct error appears
- [ ] Set a budget limit below the current total and confirm:
  - Balance card turns red
  - Status message shows over-budget amount
  - Individual over-limit items are highlighted
- [ ] Click sort twice and confirm ascending then descending order
- [ ] Toggle theme twice and confirm light → dark → light
- [ ] Reload the page and confirm all transactions, budget, and theme are restored
- [ ] Resize browser to 600 px width and confirm single-column layout
- [ ] Tab through all interactive elements and confirm keyboard navigation works
- [ ] Check browser console for zero errors
