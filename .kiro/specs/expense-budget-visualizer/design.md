# Design Document

## Expense & Budget Visualizer

---

## Overview

The Expense & Budget Visualizer is a fully client-side single-page application (SPA) built with plain HTML, CSS, and Vanilla JavaScript — no frameworks, no backend. The entire application lives in a single HTML file (`index.html`) supported by one CSS file (`css/styles.css`) and one JavaScript file (`js/app.js`). Chart.js is loaded via CDN for pie chart rendering.

All persistent state — transactions, custom categories, spending limit, sort order, and theme preference — is stored exclusively in the browser's `localStorage`. The application must work correctly when opened directly from the filesystem (i.e., via `file://` protocol) in the latest stable versions of Chrome, Firefox, Edge, and Safari.

The UI is divided into the following functional areas:

- **Header** — app title, theme toggle, running balance display
- **Input Form** — add a new transaction (name, amount, category)
- **Custom Category Creator** — add user-defined categories
- **Spending Limit Input** — set a threshold for visual highlighting
- **Sort Controls** — reorder the transaction list
- **Transaction List** — scrollable list of all stored transactions
- **Pie Chart** — spending distribution by category
- **Monthly Summary** — per-month spending total and count with navigation

---

## Architecture

The application follows a **Model–View–Controller (MVC)-inspired** architecture within a single JS file. There is no module bundler or ES-module system; all code shares the same global scope, with namespacing via a single `App` object to avoid pollution.

```
index.html
├── css/
│   └── styles.css          (single stylesheet)
└── js/
    └── app.js              (single JS file — all logic)
```

### Data Flow

```
User Action
    │
    ▼
Controller (event listeners in app.js)
    │
    ├── Validator → validate inputs
    ├── Storage   → read / write localStorage
    └── Renderer  → update DOM + Chart.js instance
```

1. User triggers an event (form submit, button click, sort select, toggle).
2. The controller validates input via `Validator` helpers.
3. The controller writes/reads state via `Storage` helpers.
4. The controller calls `Renderer` helpers to update all affected DOM regions and the Chart.js pie chart.

No full page reloads occur; every state change is handled in-memory and reflected in the DOM immediately.

### Module Boundaries (within `app.js`)

| Namespace | Responsibility |
|---|---|
| `App.Storage` | All `localStorage` reads and writes, with try/catch wrapping |
| `App.Validator` | Pure validation functions; return `{ valid, message }` |
| `App.Renderer` | DOM mutation functions; receive data, update elements |
| `App.Chart` | Chart.js instance lifecycle (create, update, destroy) |
| `App.State` | In-memory working state (transactions array, categories, limit, sort, theme) |
| `App.Controller` | Event binding and orchestration — calls all other modules |

---

## Components and Interfaces

### 1. Header Component

**Elements:** `<h1>` app name, balance `<div id="balance">`, theme toggle `<button id="theme-toggle">`.

**Behaviour:** Balance is updated by `App.Renderer.updateBalance(total)`. Theme toggle calls `App.Controller.toggleTheme()`.

### 2. Input Form Component

**Elements:** `<form id="add-transaction-form">` containing:
- `<input id="item-name" type="text" maxlength="100">`
- `<input id="amount" type="number" step="0.01" min="0.01" max="999999999.99">`
- `<select id="category">` (populated from state)
- `<button type="submit">Add Transaction</button>`
- Inline error `<span>` elements adjacent to each field

**Interface:**
```js
App.Controller.handleAddTransaction(event) // form submit handler
App.Validator.validateTransaction({ name, amount, category }) // → { valid, errors }
App.Storage.saveTransaction(transaction) // → { ok, error? }
App.Renderer.addTransactionRow(transaction) // appends to list
App.Renderer.updateBalance(total)
App.Renderer.updateChart(categoryTotals)
App.Renderer.updateMonthlySummary(month, year)
```

### 3. Transaction List Component

**Elements:** `<ul id="transaction-list">` where each `<li>` contains:
- Item name `<span>`
- Amount `<span>` (formatted to 2 decimal places)
- Category `<span>`
- Delete `<button data-id="...">` with accessible label
- Visual highlight class `highlighted` applied when amount > spending limit

**Interface:**
```js
App.Renderer.renderTransactionList(transactions, spendingLimit)
App.Controller.handleDeleteTransaction(id) // click handler on list
```

The list is re-rendered in full whenever the sort order changes or the list is mutated, rather than manipulating individual rows, to keep rendering logic simple and correct.

### 4. Pie Chart Component

**Elements:** `<canvas id="pie-chart">` inside a container `<div id="chart-container">`. A `<p id="no-chart-message">` is shown (and the canvas hidden) when there are no transactions.

**Interface:**
```js
App.Chart.init()           // create Chart.js instance on first load
App.Chart.update(categoryTotals)  // update data arrays + call chart.update()
App.Chart.destroy()        // called before re-init if needed
```

`categoryTotals` is a plain object `{ [categoryName]: totalAmount }`.

The Chart.js instance is stored in `App.Chart._instance`. Labels show `"CategoryName (XX%)"` computed at render time. The pie chart uses Chart.js loaded via CDN:
```html
<script src="https://cdn.jsdelivr.net/npm/chart.js@4"></script>
```

### 5. Custom Category Component

**Elements:** `<input id="new-category" type="text" maxlength="50">`, `<button id="add-category-btn">`, inline error `<span id="category-error">`.

**Interface:**
```js
App.Validator.validateCategory(name, existingCategories) // → { valid, message }
App.Storage.saveCategories(categories)
App.Renderer.addCategoryOption(name) // appends <option> to #category select
```

### 6. Monthly Summary Component

**Elements:** `<div id="monthly-summary">` containing:
- `<button id="prev-month">`
- `<span id="month-label">` (e.g., "June 2025")
- `<button id="next-month">`
- `<p id="month-total">` (formatted, e.g., "Total: $120.50")
- `<p id="month-count">` (e.g., "Transactions: 5")
- `<p id="month-empty">` (shown when count = 0)

**Interface:**
```js
App.State.currentMonth   // { month: 0-11, year: number }
App.Controller.handlePrevMonth()
App.Controller.handleNextMonth()
App.Renderer.updateMonthlySummary(month, year, transactions)
```

`App.Renderer.updateMonthlySummary` filters `App.State.transactions` by the given month/year and computes total and count.

### 7. Sort Controls Component

**Elements:** `<select id="sort-order">` with options:
- `""` — Default (insertion order)
- `"amount-asc"` — Amount: Low to High
- `"amount-desc"` — Amount: High to Low
- `"category-asc"` — Category: A–Z
- `"category-desc"` — Category: Z–A

**Interface:**
```js
App.Controller.handleSortChange(event)
App.Renderer.renderTransactionList(sortedTransactions, spendingLimit)
```

Sorting is purely a display-time computation — `App.State.transactions` preserves insertion order. A `App.Utils.sortTransactions(transactions, sortOrder)` helper returns a new sorted array without mutating the source.

### 8. Spending Limit Component

**Elements:** `<input id="spending-limit" type="number" step="0.01" min="0.01" max="999999999.99">`, `<button id="set-limit-btn">`, `<span id="limit-error">`.

**Interface:**
```js
App.Validator.validateSpendingLimit(value) // → { valid, message }
App.Storage.saveSpendingLimit(limit)
App.Renderer.renderTransactionList(transactions, spendingLimit) // re-applies highlights
```

### 9. Theme Toggle

**Elements:** `<button id="theme-toggle">` (text or icon toggles between ☀️ / 🌙).

**Behaviour:** Adds/removes a `data-theme="dark"` attribute on `<html>`. CSS variables are scoped to `:root` and `[data-theme="dark"]`. Theme is persisted to `localStorage` key `"theme"`.

---

## Data Models

All data is stored in `localStorage` under the following keys:

### `"transactions"` — Array of Transaction objects

```js
[
  {
    id: "txn_1719820800000_4f2a",  // unique: "txn_" + Date.now() + random hex
    name: "Lunch",                  // string, 1–100 chars
    amount: 12.50,                  // number, 0.01–999999999.99, 2 dp
    category: "Food",               // string, matches a category name
    timestamp: 1719820800000        // Unix ms — used for insertion-order sort
  }
]
```

### `"categories"` — Array of custom category name strings

```js
["Travel", "Healthcare"]
```

Default categories (`Food`, `Transport`, `Fun`) are hardcoded in JS and not stored in `localStorage`. At runtime, `App.State.categories` is the union of defaults and stored custom categories.

### `"spendingLimit"` — Number or null

```js
250.00   // or absent / null when no limit is set
```

### `"sortOrder"` — String

```js
"amount-desc"   // one of: "", "amount-asc", "amount-desc", "category-asc", "category-desc"
```

### `"theme"` — String

```js
"dark"   // or "light"
```

### In-Memory State (`App.State`)

```js
App.State = {
  transactions: [],          // Transaction[]
  categories: [],            // string[] (defaults + custom)
  spendingLimit: null,       // number | null
  sortOrder: "",             // string
  theme: "light",            // "light" | "dark"
  currentMonth: { month: 0, year: 2025 }  // currently displayed month
};
```

### Computed Structures (not persisted)

```js
// Category totals for pie chart
categoryTotals: { [categoryName: string]: number }

// Monthly group
monthlyGroup: { [key: "YYYY-MM"]: Transaction[] }
```

---

## Correctness Properties

*A property is a characteristic or behavior that should hold true across all valid executions of a system — essentially, a formal statement about what the system should do. Properties serve as the bridge between human-readable specifications and machine-verifiable correctness guarantees.*

### Property 1: Valid transactions are always persisted and retrievable

*For any* valid transaction (non-empty name ≤ 100 chars, amount in (0, 999999999.99], valid category), after it is added, serializing `App.State.transactions` to JSON and deserializing it should produce an array that contains an equivalent transaction object.

**Validates: Requirements 1.6, 2.6**

---

### Property 2: Input validation rejects invalid transactions

*For any* transaction input where at least one field is invalid (empty name, whitespace-only name, amount ≤ 0, amount > 999999999.99, more than 2 decimal places, or no category selected), `App.Validator.validateTransaction` shall return `{ valid: false }` and the transaction count shall remain unchanged.

**Validates: Requirements 1.2, 1.3, 1.4, 1.5**

---

### Property 3: Balance equals sum of all transaction amounts

*For any* non-empty set of transactions, `App.Renderer.computeBalance(transactions)` shall equal the arithmetic sum of all `amount` fields, formatted to exactly two decimal places — and when the transaction set is empty the result shall be `"0.00"`.

**Validates: Requirements 3.2, 3.3, 3.4**

---

### Property 4: Pie chart slices are proportional to category totals

*For any* non-empty set of transactions, the data values passed to the Chart.js instance shall satisfy: every category's value equals the sum of amounts for transactions in that category, the sum of all data values equals the overall balance, and every slice percentage displayed in the label equals `(categoryTotal / balance * 100)` rounded to one decimal place.

**Validates: Requirements 4.1, 4.2, 4.3**

---

### Property 5: Custom category name uniqueness (case-insensitive)

*For any* existing set of category names (defaults + custom) and any new candidate name, `App.Validator.validateCategory` shall return `{ valid: false }` if and only if the trimmed candidate name, compared case-insensitively, matches any existing category name.

**Validates: Requirements 5.3, 5.4**

---

### Property 6: Monthly summary totals are consistent with transactions

*For any* month M and year Y, the total displayed in the Monthly_Summary shall equal the sum of amounts of all transactions whose `timestamp` falls within calendar month M of year Y, and the count shall equal the number of such transactions.

**Validates: Requirements 6.2, 6.3, 6.7, 6.8**

---

### Property 7: Sort order preserves all transactions and is a permutation

*For any* list of transactions and any sort order, `App.Utils.sortTransactions(transactions, sortOrder)` shall return an array of the same length containing exactly the same transaction objects (by identity), just reordered — the original array shall remain unmutated.

**Validates: Requirements 7.5, 7.6, 7.7**

---

### Property 8: Spending limit highlight is applied consistently

*For any* set of transactions and any spending limit L > 0, every transaction in the rendered list whose `amount` strictly exceeds L shall have the `highlighted` CSS class applied, and every transaction whose `amount` is ≤ L shall not have that class.

**Validates: Requirements 8.5, 8.6, 8.7**

---

### Property 9: LocalStorage serialization round-trip preserves all state fields

*For any* application state object (transactions array, custom categories array, spending limit, sort order, theme), serializing each field to `localStorage` with `JSON.stringify` and deserializing with `JSON.parse` shall produce structurally equivalent values — no data loss, no type coercion, no truncation.

**Validates: Requirements 1.6, 5.6, 8.2, 9.3**

---

## Error Handling

### LocalStorage Errors

All `localStorage` operations are wrapped in `try/catch`:

```js
App.Storage.save = function(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e.message };
  }
};

App.Storage.load = function(key, fallback = null) {
  try {
    const raw = localStorage.getItem(key);
    return raw !== null ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
};
```

Error messages are displayed via a shared `App.Renderer.showError(message)` function that renders into a `<div id="global-error">` banner auto-dismissed after 5 seconds.

### Validation Errors

Inline error messages appear adjacent to the offending field. Each field has a paired `<span class="field-error">`. Errors are cleared on the next successful submission or when the field is modified.

### Chart.js Errors

If Chart.js fails to load (offline, CDN unreachable), the canvas area shows a static fallback message: "Chart unavailable — please check your internet connection." The rest of the app remains functional without the chart.

### Corrupted LocalStorage

If `JSON.parse` throws on stored data, `App.Storage.load` returns the provided `fallback` value (empty array, null, default string, etc.), and the app starts fresh for that data field. The user is notified via the global error banner.

---

## Testing Strategy

### Applicable Testing Approaches

This is a Vanilla JS application with pure utility functions — data validation, sorting, balance computation, category deduplication, monthly grouping, and localStorage serialization. These are all well-suited for **property-based testing** using a library such as [fast-check](https://fast-check.dev/).

UI rendering (DOM mutation, Chart.js canvas updates) is handled via example-based tests or manual inspection; it is not suitable for property-based testing.

### Property-Based Testing

Use **fast-check** for property tests on the following pure functions:

| Property | Function Under Test |
|---|---|
| Property 1: Transaction round-trip | `JSON.stringify` / `JSON.parse` on `App.State.transactions` |
| Property 2: Validation rejects invalid inputs | `App.Validator.validateTransaction` |
| Property 3: Balance computation | `App.Renderer.computeBalance` |
| Property 4: Pie chart proportions | `App.Chart.buildChartData` |
| Property 5: Category uniqueness | `App.Validator.validateCategory` |
| Property 6: Monthly summary | `App.Renderer.computeMonthlySummary` |
| Property 7: Sort is a permutation | `App.Utils.sortTransactions` |
| Property 8: Highlight classification | `App.Renderer.applyHighlights` |
| Property 9: LocalStorage round-trip | `App.Storage.save` + `App.Storage.load` |

Each property test runs a **minimum of 100 iterations** and is tagged:

```js
// Feature: expense-budget-visualizer, Property 3: Balance equals sum of all transaction amounts
fc.assert(fc.property(fc.array(transactionArb), (txns) => { ... }), { numRuns: 100 });
```

### Unit / Example-Based Tests

- Specific validation edge cases: amount = 0, amount = 999999999.99, amount = 999999999.999 (3 dp)
- Empty transaction list → balance = "0.00"
- Pie chart placeholder shown when transaction list is empty
- Theme persisted and restored on reload
- Sort order persisted and restored on reload
- Spending limit cleared when input is emptied
- Delete removes the correct transaction from the list
- Custom category appears in the dropdown after creation

### Integration / Smoke Tests

Manual browser tests (Chrome, Firefox, Edge, Safari):
- App opens from `file://` with no server
- All localStorage keys written after each operation
- Chart.js pie chart renders, updates on add/delete
- Dark/light theme applies to all elements including chart background
- App works with localStorage disabled (expect graceful error messages)

### Accessibility Checks

- All interactive elements have visible focus indicators
- Delete buttons have accessible `aria-label="Delete [item name]"` attributes
- Error messages are associated with their fields via `aria-describedby`
- Colour contrast ≥ 4.5:1 for normal text in both light and dark themes
- Base font size ≥ 14px
