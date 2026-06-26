# Implementation Plan: Expense & Budget Visualizer

## Overview

Build a fully client-side single-page application (SPA) using plain HTML, CSS, and Vanilla JavaScript. The app tracks personal expenses, visualizes spending by category with Chart.js, supports custom categories, spending limit highlights, monthly summaries, sort controls, and a dark/light theme — all persisted in `localStorage`. Implementation follows the MVC-inspired `App` namespace pattern defined in the design document.

## Tasks

- [x] 1. Set up project structure and static HTML scaffold
  - Create `index.html`, `css/styles.css`, and `js/app.js` files in their respective directories
  - Add the full HTML skeleton: `<header>`, input form (`#add-transaction-form`), custom category section, spending limit section, sort controls (`#sort-order`), transaction list (`#transaction-list`), pie chart canvas (`#pie-chart` + `#no-chart-message`), monthly summary (`#monthly-summary`), and global error banner (`#global-error`)
  - Include the Chart.js CDN `<script src="https://cdn.jsdelivr.net/npm/chart.js@4">` before `app.js`
  - Add fallback message in chart container for offline/CDN-failure scenario
  - Add all `aria-label`, `aria-describedby`, and `<span class="field-error">` elements for accessibility
  - _Requirements: 1.1, 2.1, 2.3, 4.4, 4.5, 10.1, 10.2, 10.5, 10.6, 10.8_

- [x] 2. Implement `App.State` and `App.Storage` modules
  - [x] 2.1 Implement `App.State` in-memory state object
    - Define `App.State` with `transactions`, `categories` (defaults + custom), `spendingLimit`, `sortOrder`, `theme`, and `currentMonth`
    - Hardcode default categories: `Food`, `Transport`, `Fun`
    - _Requirements: 1.1, 5.1, 9.5_

  - [x] 2.2 Implement `App.Storage.save` and `App.Storage.load`
    - Wrap all `localStorage.setItem` / `getItem` calls in `try/catch`
    - Return `{ ok: true }` on success, `{ ok: false, error }` on failure
    - `load(key, fallback)` returns `fallback` when key is absent or JSON is corrupted
    - _Requirements: 1.6, 1.7, 5.6, 5.7, 8.2, 9.3_

- [x] 3. Implement `App.Validator` module
  - [x] 3.1 Implement `App.Validator.validateTransaction`
    - Validate name (non-empty, ≤ 100 chars), amount (> 0, ≤ 999999999.99, ≤ 2 decimal places), category (non-empty selection)
    - Return `{ valid: false, errors: { name?, amount?, category? } }` for invalid inputs
    - Return `{ valid: true }` when all fields pass
    - _Requirements: 1.2, 1.3, 1.4, 1.5_

  - [x] 3.3 Implement `App.Validator.validateCategory`
    - Trim input, reject if empty
    - Reject if trimmed name matches any existing category case-insensitively
    - Return `{ valid, message }`
    - _Requirements: 5.3, 5.4_

  - [x] 3.5 Implement `App.Validator.validateSpendingLimit`
    - Accept numeric values in (0.01, 999999999.99], at most 2 decimal places
    - Return `{ valid, message }`
    - _Requirements: 8.1_

- [ ] 4. Implement `App.Utils` and core computed functions
  - [x] 4.1 Implement `App.Utils.sortTransactions(transactions, sortOrder)`
    - Support sort keys: `""` (insertion order), `"amount-asc"`, `"amount-desc"`, `"category-asc"`, `"category-desc"`
    - Must not mutate the source array; return a new array
    - Tie-break by insertion order (`timestamp`) for equal amounts
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.7_

  - [x] 4.3 Implement `App.Renderer.computeBalance(transactions)`
    - Sum all `amount` fields; format to exactly 2 decimal places
    - Return `"0.00"` for empty array
    - _Requirements: 3.2, 3.3, 3.4_

  - [ ] 4.5 Implement `App.Chart.buildChartData(transactions)`
    - Build `categoryTotals` object `{ [categoryName]: totalAmount }`
    - Compute per-category percentage rounded to 1 decimal place
    - Return labels array (`"CategoryName (XX%)"`) and data array
    - _Requirements: 4.1_

  - [ ] 4.7 Implement `App.Renderer.computeMonthlySummary(transactions, month, year)`
    - Filter transactions by calendar month/year using `timestamp`
    - Return `{ total: string (2 dp), count: number }`
    - Return `{ total: "0.00", count: 0 }` when no transactions match
    - _Requirements: 6.2, 6.3, 6.7, 6.8_

- [ ] 5. Checkpoint — Ensure all pure-function tests pass
  - All `App.Validator`, `App.Utils`, `App.Renderer.computeBalance`, `App.Chart.buildChartData`, and `App.Renderer.computeMonthlySummary` implementations must be verified
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 6. Implement `App.Renderer` DOM mutation functions
  - [ ] 6.1 Implement `App.Renderer.updateBalance(total)`
    - Write the formatted balance string to `#balance`
    - _Requirements: 3.1, 3.2, 3.3, 3.4_

  - [ ] 6.2 Implement `App.Renderer.renderTransactionList(transactions, spendingLimit)`
    - Clear and re-render the full `#transaction-list`
    - Each `<li>` shows item name, amount (2 dp), category, and a delete `<button data-id="...">`
    - Apply `highlighted` CSS class to rows where `amount > spendingLimit`
    - Show empty-state message when list is empty
    - Set `aria-label="Delete [item name]"` on delete buttons
    - _Requirements: 2.1, 2.2, 2.3, 2.7, 8.5, 8.6, 8.7_

  - [ ] 6.4 Implement `App.Renderer.addCategoryOption(name)`
    - Append `<option>` to `#category` select with the new category name
    - _Requirements: 5.5_

  - [ ] 6.5 Implement `App.Renderer.updateMonthlySummary(month, year, transactions)`
    - Call `computeMonthlySummary` and update `#month-label`, `#month-total`, `#month-count`, and `#month-empty`
    - _Requirements: 6.1, 6.2, 6.3, 6.8_

  - [ ] 6.6 Implement `App.Renderer.showError(message)` global error banner
    - Display message in `#global-error` and auto-dismiss after 5 seconds
    - _Requirements: 1.7, 5.6, 5.7, 8.2, 9.3_

  - [ ] 6.7 Implement inline field error display and clear logic
    - Show error text in `<span class="field-error">` adjacent to invalid fields
    - Clear errors on next successful submit or on field input event
    - _Requirements: 1.5_

- [ ] 7. Implement `App.Chart` module
  - [ ] 7.1 Implement `App.Chart.init()`
    - Create a Chart.js `"pie"` instance on `#pie-chart` canvas
    - Store instance in `App.Chart._instance`
    - _Requirements: 4.4_

  - [ ] 7.2 Implement `App.Chart.update(categoryTotals)`
    - Update `_instance.data.labels` and `_instance.data.datasets[0].data`
    - Call `_instance.update()`
    - Show `#pie-chart` and hide `#no-chart-message` when data is present; reverse when empty
    - _Requirements: 4.1, 4.2, 4.3, 4.5_

  - [ ] 7.3 Implement Chart.js CDN failure fallback
    - Detect if `Chart` global is undefined after script load
    - Show static fallback message "Chart unavailable — please check your internet connection."
    - _Requirements: 4.4_

- [ ] 8. Implement `App.Controller` event handlers and app initialization
  - [ ] 8.1 Implement `App.Controller.handleAddTransaction(event)`
    - Prevent default form submission
    - Validate with `App.Validator.validateTransaction`; show inline errors and abort if invalid
    - Build transaction object with unique ID (`"txn_" + Date.now() + random hex`) and `timestamp`
    - Save via `App.Storage.saveTransaction`; show global error and retain form values if save fails
    - On success: push to `App.State.transactions`, re-render list, update balance, update chart, update monthly summary, clear form fields
    - _Requirements: 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 3.2, 4.2, 6.5_

  - [ ] 8.3 Implement `App.Controller.handleDeleteTransaction(id)`
    - Remove transaction from `App.State.transactions` by id
    - Persist updated array via `App.Storage`
    - Re-render list (preserving active sort order), update balance, chart, and monthly summary
    - _Requirements: 2.4, 2.5, 3.3, 4.3, 6.6, 7.6, 8.8_

  - [ ] 8.4 Implement `App.Controller.handleAddCategory()`
    - Validate with `App.Validator.validateCategory`
    - Save via `App.Storage.saveCategories`; show error and do not update dropdown if save fails
    - On success: push to `App.State.categories`, call `App.Renderer.addCategoryOption`
    - _Requirements: 5.3, 5.4, 5.5, 5.6_

  - [ ] 8.5 Implement `App.Controller.handleSetSpendingLimit()`
    - Validate with `App.Validator.validateSpendingLimit`
    - Save via `App.Storage.saveSpendingLimit`; show error if save fails
    - On success: update `App.State.spendingLimit`, re-render transaction list with new highlights
    - _Requirements: 8.1, 8.2, 8.3, 8.5, 8.7_

  - [ ] 8.6 Implement `App.Controller.handleSortChange(event)`
    - Update `App.State.sortOrder` and persist to `App.Storage`
    - Call `App.Utils.sortTransactions` and re-render list
    - _Requirements: 7.1, 7.2, 7.3, 7.4, 7.5, 7.9_

  - [ ] 8.7 Implement `App.Controller.handlePrevMonth()` and `handleNextMonth()`
    - Decrement / increment `App.State.currentMonth` (wrapping year correctly)
    - Call `App.Renderer.updateMonthlySummary`
    - _Requirements: 6.1, 6.4_

  - [ ] 8.8 Implement `App.Controller.toggleTheme()`
    - Toggle `data-theme="dark"` on `<html>`
    - Update `App.State.theme` and persist to `App.Storage`; show error if save fails
    - Update theme toggle button icon/text
    - _Requirements: 9.1, 9.2, 9.3_

  - [ ] 8.9 Implement `App.Controller.init()` — application bootstrap
    - Load all persisted state from `localStorage` (`transactions`, `categories`, `spendingLimit`, `sortOrder`, `theme`)
    - Apply stored theme (or system preference / light default) before rendering
    - Populate `App.State`, populate category dropdown with defaults + custom categories
    - Restore sort order select value
    - Initialize `App.Chart`
    - Render transaction list, balance, chart, and monthly summary for current month
    - Bind all event listeners
    - _Requirements: 1.1, 2.6, 3.1, 5.1, 5.7, 7.8, 7.9, 8.3, 8.4, 9.4, 9.5_

- [ ] 9. Implement CSS styles
  - [ ] 9.1 Implement base layout and typography in `css/styles.css`
    - Set `font-size` ≥ 14px for body text
    - Layout the header, form, list, chart, and summary sections
    - Style the transaction list as a scrollable container
    - _Requirements: 2.2, 10.7, 10.8_

  - [ ] 9.2 Implement light/dark theme using CSS custom properties
    - Define color tokens on `:root` for light theme
    - Override tokens on `[data-theme="dark"]`
    - Ensure ≥ 4.5:1 contrast ratio for normal text in both themes
    - Apply theme to all UI elements: forms, buttons, list, cards, chart container
    - _Requirements: 9.1, 9.2, 9.4, 9.5, 10.8_

  - [ ] 9.3 Implement `.highlighted` row style and spending limit visual indicator
    - Define a visually distinct `background` or `border` for `.highlighted` class
    - Ensure highlight is visible in both light and dark themes
    - _Requirements: 8.5_

  - [ ] 9.4 Implement focus indicators and accessible interactive element styles
    - Add visible `:focus-visible` outlines to all interactive elements (buttons, inputs, selects)
    - Ensure consistent spacing throughout the interface
    - _Requirements: 10.8_

- [ ] 10. Checkpoint — Full integration pass
  - Wire `App.Controller.init()` call at the bottom of `app.js` (after all definitions)
  - Verify add → list update → balance update → chart update → monthly summary update flow
  - Verify delete → all reactive updates flow
  - Verify sort, custom category, spending limit, theme toggle all work end-to-end
  - Ensure all tests pass, ask the user if questions arise.

- [ ] 11. Final validation tasks

## Notes

- Tasks marked with `*` are optional and can be skipped for a faster MVP build
- The design specifies **fast-check** for property-based tests; each property test runs a minimum of 100 iterations
- Property test files should live alongside `app.js` (e.g., `js/app.test.js`) and import pure functions directly
- All components share a single `App` global namespace — no ES modules or bundler required
- Each task references specific requirements for full traceability
- Checkpoints at tasks 5 and 10 provide incremental validation gates

## Task Dependency Graph

```json
{
  "waves": [
    { "id": 0, "tasks": ["2.1", "2.2"] },
    { "id": 1, "tasks": ["2.3", "3.1", "3.3", "3.5"] },
    { "id": 2, "tasks": ["3.2", "3.4", "4.1", "4.3", "4.5", "4.7"] },
    { "id": 3, "tasks": ["4.2", "4.4", "4.6", "4.8", "6.1", "6.4", "6.6", "6.7", "7.1"] },
    { "id": 4, "tasks": ["6.2", "6.5", "7.2", "7.3"] },
    { "id": 5, "tasks": ["6.3", "8.1", "8.3", "8.4", "8.5", "8.6", "8.7", "8.8"] },
    { "id": 6, "tasks": ["8.2", "8.9", "9.1"] },
    { "id": 7, "tasks": ["9.2", "9.3", "9.4"] },
    { "id": 8, "tasks": ["11.1", "11.2"] }
  ]
}
```
