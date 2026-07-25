# Design — Expense & Budget Visualizer

## Technology Stack

| Layer | Choice | Reason |
|---|---|---|
| Structure | HTML5 (semantic) | Required by TC-1 |
| Styling | CSS3 with custom properties | Required by TC-1; custom properties enable theming without JS class toggling |
| Logic | Vanilla JavaScript (ES2020, `'use strict'`) | Required by TC-1/TC-2 |
| Charting | **Chart.js v4** (loaded from CDN) | Only permitted external library |
| Storage | Browser LocalStorage API | Required by TC-4 |
| Build | None — single HTML file opened directly | Required by TC-7 |

---

## File Structure

```
project-root/
├── index.html          ← single entry point
├── css/
│   └── style.css       ← all styles (one file, TC-6)
└── js/
    └── script.js       ← all application logic (one file, TC-6)
```

Chart.js is loaded via `<script>` tag from a CDN before `script.js`.

---

## HTML Structure

```
<html data-theme="light">
  <head>
    Chart.js CDN script
    <link> → css/style.css
  </head>
  <body>
    <header>          logo · app title · theme toggle button
    <main>
      <section>       balance card · budget limit card       (balance-section)
      <div>                                                  (content-grid)
        <div>                                                (left-col)
          <section>   add-transaction form                   (form-section)
          <section>   sort button · transaction <ul>         (list-section)
        <div>                                                (right-col)
          <section>   Chart.js canvas · legend               (chart-section)
    <footer>          data-storage disclaimer
    <script> → js/script.js
  </body>
</html>
```

All interactive regions have `aria-label` attributes. The transaction list uses
`aria-live="polite"` so screen readers announce additions and removals.

---

## CSS Architecture

### Theming with CSS Custom Properties

All colour, shadow, and surface values are defined as CSS variables on `:root`
(light theme). The dark theme overrides only those tokens under
`[data-theme="dark"]` on the `<html>` element.

```css
:root {
  --color-bg:           #f0f2f5;
  --color-surface:      #ffffff;
  --color-accent:       #4f6ef7;
  --color-text-primary: #1a1d23;
  /* ... */
}

[data-theme="dark"] {
  --color-bg:           #0f1117;
  --color-surface:      #1a1d27;
  --color-accent:       #6b82f8;
  --color-text-primary: #e8eaf0;
  /* ... */
}
```

`body` and key surfaces use `transition: background-color 250ms ease` so the
theme switch is animated rather than a hard cut.

### Layout

- **Header** — `position: sticky; top: 0` so the title and theme toggle remain
  visible while scrolling.
- **Balance section** — two-column CSS Grid (`1fr 1fr`), collapses to single
  column below 600 px.
- **Content grid** — two-column CSS Grid (`1fr 380px`); right column (chart)
  moves above left column below 900 px for better mobile flow.
- **Transaction list** — `max-height: 380px; overflow-y: auto` makes it
  scrollable with a thin custom scrollbar.

### Category Colours

Defined as top-level variables for consistency across CSS and JS:

| Category  | Colour token           | Hex       |
|-----------|------------------------|-----------|
| Food      | `--color-food`         | `#f97316` |
| Transport | `--color-transport`    | `#3b82f6` |
| Fun       | `--color-fun`          | `#a855f7` |

### State Classes (applied by JS)

| Class | Element | Meaning |
|---|---|---|
| `.over-budget` | `.balance-card` | Total spending exceeds budget limit |
| `.over-limit` | `.transaction-item` | Single item amount exceeds budget limit |
| `.invalid` | `.form-input` | Field failed validation |
| `[data-theme="dark"]` | `<html>` | Dark mode active |

---

## JavaScript Architecture

`script.js` is a single module-like IIFE-free file using `'use strict'` at the
top. All state is held in plain variables; there is no class hierarchy or
framework abstraction.

### State Variables

```js
let transactions = [];    // Array of transaction objects (source of truth)
let sortOrder    = null;  // null | 'asc' | 'desc'
let budgetLimit  = null;  // number | null
```

### Data Shape — Transaction Object

```js
{
  id:        string,   // generated via Date.now().toString(36) + random suffix
  name:      string,   // user-supplied, HTML-escaped on render
  amount:    number,   // positive float, 2 decimal places
  category:  string,   // 'Food' | 'Transport' | 'Fun'
  createdAt: number,   // Unix timestamp (ms) for stable insertion order
}
```

### LocalStorage Keys

| Key | Contents |
|---|---|
| `ebv_transactions` | JSON array of transaction objects |
| `ebv_budget` | Budget limit as a numeric string |
| `ebv_theme` | `'light'` or `'dark'` |

### Function Catalogue

#### Data helpers
| Function | Description |
|---|---|
| `loadTransactions()` | Parse and return transactions from LocalStorage; returns `[]` on error |
| `saveTransactions(arr)` | Serialise and write transactions array to LocalStorage |
| `loadBudget()` | Return budget limit number or `null` |
| `saveBudget(value)` | Write or remove budget entry from LocalStorage |
| `generateId()` | Return a short unique string ID |

#### Form & validation
| Function | Description |
|---|---|
| `validateForm()` | Check all three fields; call `setFieldError` for each; return boolean |
| `setFieldError(field, errEl, msg)` | Apply/clear `.invalid` class and error text |

#### Rendering
| Function | Description |
|---|---|
| `render()` | Master re-render — calls the four functions below in order |
| `renderBalance()` | Update total spending display and balance card tint |
| `renderBudgetStatus()` | Compute remaining budget and update status message |
| `renderList()` | Build transaction list HTML, attach delete listeners |
| `renderChart()` | Destroy previous Chart.js instance and create a fresh one |
| `getSortedTransactions()` | Return display-order copy of `transactions` |
| `escapeHtml(str)` | Sanitise user text before DOM insertion |

#### Feature handlers
| Function | Description |
|---|---|
| `deleteTransaction(id)` | Remove by id, persist, call `render()` |
| `applyTheme(theme)` | Set `data-theme`, update icon, persist, call `renderChart()` |
| `initTheme()` | Load persisted theme or detect `prefers-color-scheme` |

### Chart.js Integration

Chart.js is instantiated as a **doughnut** chart.

```js
new Chart(canvas, {
  type: 'doughnut',
  data: {
    labels: ['Food', 'Transport', 'Fun'],
    datasets: [{
      data:            [foodTotal, transportTotal, funTotal],
      backgroundColor: ['#f97316', '#3b82f6', '#a855f7'],
      borderWidth:     2,
      borderColor:     surfaceColor,   // read from CSS var at render time
    }]
  },
  options: {
    cutout: '52%',
    plugins: {
      legend: { display: false },      // custom HTML legend used instead
      tooltip: { /* custom formatter */ }
    },
    animation: { duration: 400 }
  }
});
```

The previous Chart.js instance is stored in a module-level variable and
destroyed with `.destroy()` before a new one is created to prevent canvas
memory leaks.

### Render Cycle

Every state mutation follows the same pattern:

```
user action → mutate state → saveTransactions() / saveBudget() → render()
```

`render()` is the single synchronous entry point that updates all four UI
regions (balance, budget status, list, chart) in one pass. This guarantees
consistency — no region can be stale relative to another.

---

## Security Considerations

- All user-supplied strings are passed through `escapeHtml()` before being
  written into `innerHTML`. This prevents stored XSS via crafted item names.
- No data is sent to any external server.
- No `eval()` or dynamic script creation is used anywhere.

---

## Accessibility Considerations

- Semantic HTML elements (`<header>`, `<main>`, `<section>`, `<footer>`, `<ul>`, `<li>`).
- All form inputs have associated `<label>` elements.
- Error messages use `role="alert"` so screen readers announce them.
- The transaction list uses `aria-live="polite"`.
- Delete buttons include an `aria-label` with the item name.
- All interactive controls are reachable and operable via keyboard.
- Focus indicators are preserved and styled for both themes.

---

## Responsive Breakpoints

| Breakpoint | Layout change |
|---|---|
| ≤ 900 px | Content grid switches to single column; chart moves above form |
| ≤ 600 px | Balance section stacks vertically; header text and padding reduced |
