# Requirements — Expense & Budget Visualizer

## Project Overview

A client-side web application that lets users track personal spending, visualize
category breakdowns with a pie chart, and manage a budget limit — all without any
backend server or account creation.

---

## Technical Constraints

| Constraint | Rule |
|---|---|
| TC-1 Technology Stack | HTML for structure · CSS for styling · Vanilla JavaScript only |
| TC-2 Frameworks | No React, Vue, Angular, or any other component framework |
| TC-3 Charting Library | Chart.js (CDN) — the only permitted external library |
| TC-4 Data Storage | Browser LocalStorage API — all data is client-side only |
| TC-5 Browser Support | Chrome, Firefox, Edge, Safari (latest two major versions) |
| TC-6 File Structure | One CSS file in `css/` · one JS file in `js/` · one HTML file at root |
| TC-7 Deployment | Must run as a standalone HTML file — no build step or server required |

---

## Functional Requirements

### FR-1 Input Form

**FR-1.1** The form must contain three fields:
- **Item Name** — free-text string
- **Amount** — positive numeric value in USD
- **Category** — a dropdown limited to: `Food`, `Transport`, `Fun`

**FR-1.2** All three fields are required. The form must not submit while any field is empty or invalid.

**FR-1.3** Field-level validation rules:
- Item Name: required, max 60 characters
- Amount: required, must be a number greater than 0, max $1,000,000
- Category: required, must be one of the three defined options

**FR-1.4** Validation errors must be displayed inline next to the relevant field,
not as browser-native alerts.

**FR-1.5** Error messages must clear as soon as the user corrects the field.

**FR-1.6** On successful submission the form resets to its default empty state.

---

### FR-2 Transaction List

**FR-2.1** Every saved transaction must appear in the list with:
- Item name
- Amount (formatted as `$0.00`)
- Category name and a matching colour indicator

**FR-2.2** Each transaction row must include a delete button that removes that
single transaction permanently.

**FR-2.3** The list area must be scrollable when the number of items overflows
its container height.

**FR-2.4** When no transactions exist an empty-state message must be displayed
in place of the list.

**FR-2.5** New items must appear without requiring a page reload.

---

### FR-3 Total Balance

**FR-3.1** A prominent balance card at the top of the page must display the
running total of all transaction amounts.

**FR-3.2** The total must update automatically whenever a transaction is added
or deleted — no manual refresh required.

**FR-3.3** The amount must be formatted as `$0.00`.

---

### FR-4 Visual Chart

**FR-4.1** A pie (or doughnut) chart must display the spending breakdown by
category using Chart.js.

**FR-4.2** Each category slice must use a distinct, consistent colour:
- Food — orange (`#f97316`)
- Transport — blue (`#3b82f6`)
- Fun — purple (`#a855f7`)

**FR-4.3** The chart must update automatically on every add or delete action.

**FR-4.4** A legend below the chart must list each category with its dollar
total and percentage share.

**FR-4.5** When no transactions exist the chart must be hidden and replaced by
an empty-state message.

---

### FR-5 Data Persistence

**FR-5.1** All transactions must be saved to LocalStorage under a consistent key.

**FR-5.2** On page load, previously saved transactions must be restored
automatically so no data is lost on refresh.

**FR-5.3** Deleting a transaction must also remove it from LocalStorage
immediately.

**FR-5.4** No data must ever leave the browser — no network requests for
user data.

---

## Optional Feature Requirements

### OFR-1 Sort Transactions by Amount

**OFR-1.1** A sort button must be visible in the transaction list header.

**OFR-1.2** Clicking the button must cycle through three states:
1. Default insertion order
2. Ascending amount (lowest first) — button label shows `↑`
3. Descending amount (highest first) — button label shows `↓`

**OFR-1.3** Sorting is a display-only operation; the underlying stored order
must not change.

---

### OFR-2 Highlight Spending Over a Budget Limit

**OFR-2.1** A budget limit input must be provided, separate from the add-transaction form.

**OFR-2.2** When the total spending exceeds the budget limit:
- The balance card background must change to a warning/danger colour
- A status message must state the over-budget amount

**OFR-2.3** When total spending is within 15 % of the limit a caution message
must appear indicating how much budget remains.

**OFR-2.4** When total spending is comfortably within budget a confirmation
message must show the remaining amount in green.

**OFR-2.5** Individual transaction items whose amount exceeds the budget limit
must receive a visual highlight (e.g. yellow border/background).

**OFR-2.6** The budget limit value must be persisted in LocalStorage and
restored on page load.

---

### OFR-3 Dark / Light Mode Toggle

**OFR-3.1** A toggle button in the page header must switch between dark and
light themes.

**OFR-3.2** The active theme must be persisted in LocalStorage.

**OFR-3.3** On first visit, if no preference is stored, the app must respect
the OS-level `prefers-color-scheme` setting.

**OFR-3.4** The chart must redraw when the theme changes so that its background
colours match the new theme.

**OFR-3.5** All interactive elements must remain accessible (sufficient colour
contrast) in both themes.

---

## Non-Functional Requirements

| ID | Requirement |
|---|---|
| NFR-1 | Interface must be clean, minimal, and require no setup or tutorial |
| NFR-2 | Page must load and become interactive in under 2 seconds on a standard connection |
| NFR-3 | All UI interactions (add, delete, sort, theme switch) must feel instantaneous with no perceivable lag |
| NFR-4 | Typography, spacing, and colour hierarchy must produce a readable, professional visual design |
| NFR-5 | Layout must be responsive and usable on screen widths from 320 px upward |
| NFR-6 | All form controls and interactive elements must be keyboard-navigable |
| NFR-7 | User-supplied text must be HTML-escaped before insertion into the DOM to prevent XSS |
