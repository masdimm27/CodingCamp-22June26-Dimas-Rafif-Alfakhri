/**
 * Expense & Budget Visualizer — app.js
 *
 * All application logic lives in the single `App` namespace object.
 * Modules: App.State, App.Storage, App.Validator, App.Utils,
 *          App.Renderer, App.Chart, App.Controller
 *
 * This file is a stub scaffold; full implementations are added in
 * subsequent tasks (Tasks 2–10).
 */

/* global Chart */

'use strict';

// ---------------------------------------------------------------------------
// App namespace — top-level object that holds all modules
// ---------------------------------------------------------------------------
var App = App || {};

// ---------------------------------------------------------------------------
// App.State — in-memory working state
// ---------------------------------------------------------------------------
App.State = {
  transactions:  [],          // Transaction[]
  categories:    ['Food', 'Transport', 'Fun'],  // defaults + custom
  spendingLimit: null,        // number | null
  sortOrder:     '',          // '' | 'amount-asc' | 'amount-desc' | 'category-asc' | 'category-desc'
  theme:         'light',     // 'light' | 'dark'
  currentMonth:  {            // currently displayed month for Monthly Summary
    month: new Date().getMonth(),   // 0-indexed
    year:  new Date().getFullYear()
  }
};

// ---------------------------------------------------------------------------
// App.Storage — localStorage helpers
// ---------------------------------------------------------------------------
App.Storage = {};

/**
 * Persist any value under the given key.
 * @param {string} key
 * @param {*} value — will be JSON-serialized
 * @returns {{ ok: true } | { ok: false, error: string }}
 */
App.Storage.save = function (key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return { ok: true };
  } catch (e) {
    return { ok: false, error: e.message };
  }
};

/**
 * Retrieve and deserialize a value from localStorage.
 * Returns `fallback` when the key is absent or the stored JSON is corrupted.
 * @param {string} key
 * @param {*} [fallback=null]
 * @returns {*}
 */
App.Storage.load = function (key, fallback) {
  if (fallback === undefined) { fallback = null; }
  try {
    var raw = localStorage.getItem(key);
    return raw !== null ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
};

// ---------------------------------------------------------------------------
// App.Storage — convenience helpers for each persisted key
// ---------------------------------------------------------------------------

/**
 * Append a single transaction to the stored transactions array.
 * Loads the existing array, pushes the new item, then saves back.
 * @param {Object} transaction
 * @returns {{ ok: true } | { ok: false, error: string }}
 */
App.Storage.saveTransaction = function (transaction) {
  var existing = App.Storage.load('transactions', []);
  if (!Array.isArray(existing)) { existing = []; }
  existing.push(transaction);
  return App.Storage.save('transactions', existing);
};

/**
 * Overwrite the entire transactions array in localStorage.
 * @param {Array} transactions
 * @returns {{ ok: true } | { ok: false, error: string }}
 */
App.Storage.saveTransactions = function (transactions) {
  return App.Storage.save('transactions', transactions);
};

/**
 * Overwrite the custom categories array in localStorage.
 * @param {string[]} categories
 * @returns {{ ok: true } | { ok: false, error: string }}
 */
App.Storage.saveCategories = function (categories) {
  return App.Storage.save('categories', categories);
};

/**
 * Persist the spending limit value (number or null) to localStorage.
 * @param {number|null} limit
 * @returns {{ ok: true } | { ok: false, error: string }}
 */
App.Storage.saveSpendingLimit = function (limit) {
  return App.Storage.save('spendingLimit', limit);
};

/**
 * Persist the active sort order string to localStorage.
 * @param {string} sortOrder
 * @returns {{ ok: true } | { ok: false, error: string }}
 */
App.Storage.saveSortOrder = function (sortOrder) {
  return App.Storage.save('sortOrder', sortOrder);
};

/**
 * Persist the active theme name to localStorage.
 * @param {string} theme — 'light' | 'dark'
 * @returns {{ ok: true } | { ok: false, error: string }}
 */
App.Storage.saveTheme = function (theme) {
  return App.Storage.save('theme', theme);
};

// ---------------------------------------------------------------------------
// App.Validator — pure validation functions (implemented in Task 3)
// ---------------------------------------------------------------------------
App.Validator = {};

/**
 * Validate a transaction input object.
 *
 * Rules:
 *   name     — non-empty after trim, ≤ 100 characters
 *   amount   — numeric, > 0, ≤ 999,999,999.99, at most 2 decimal places
 *   category — non-empty string (a category must be selected)
 *
 * @param {{ name: string, amount: string|number, category: string }} input
 * @returns {{ valid: true } | { valid: false, errors: { name?: string, amount?: string, category?: string } }}
 */
App.Validator.validateTransaction = function (input) {
  var errors = {};

  // --- name validation ---
  var name = (input.name !== undefined && input.name !== null) ? String(input.name) : '';
  var trimmedName = name.trim();
  if (trimmedName.length === 0) {
    errors.name = 'Item name is required.';
  } else if (trimmedName.length > 100) {
    errors.name = 'Item name must not exceed 100 characters.';
  }

  // --- amount validation ---
  var rawAmount = input.amount;
  var amountNum = Number(rawAmount);

  if (rawAmount === '' || rawAmount === null || rawAmount === undefined || isNaN(amountNum)) {
    errors.amount = 'Amount must be a valid number.';
  } else if (amountNum <= 0) {
    errors.amount = 'Amount must be greater than 0.';
  } else if (amountNum > 999999999.99) {
    errors.amount = 'Amount must not exceed 999,999,999.99.';
  } else {
    // Check at most 2 decimal places by inspecting the string representation
    var amountStr = String(rawAmount);
    var dotIndex = amountStr.indexOf('.');
    if (dotIndex !== -1 && amountStr.length - dotIndex - 1 > 2) {
      errors.amount = 'Amount must have at most two decimal places.';
    }
  }

  // --- category validation ---
  var category = (input.category !== undefined && input.category !== null) ? String(input.category) : '';
  if (category.trim().length === 0) {
    errors.category = 'Please select a category.';
  }

  // --- result ---
  if (Object.keys(errors).length === 0) {
    return { valid: true };
  }
  return { valid: false, errors: errors };
};

/**
 * Validate a new custom category name against the existing category list.
 *
 * Rules:
 *   - Trim leading/trailing whitespace before validation
 *   - Reject if trimmed name is empty
 *   - Reject if trimmed name matches any existing category name (case-insensitive)
 *
 * @param {string} name — the raw input value from the category name field
 * @param {string[]} existingCategories — current list of category names (defaults + custom)
 * @returns {{ valid: true, message: string } | { valid: false, message: string }}
 */
App.Validator.validateCategory = function (name, existingCategories) {
  var trimmed = (name !== undefined && name !== null) ? String(name).trim() : '';

  if (trimmed.length === 0) {
    return { valid: false, message: 'Category name cannot be blank.' };
  }

  var lowerTrimmed = trimmed.toLowerCase();
  var categories = Array.isArray(existingCategories) ? existingCategories : [];
  for (var i = 0; i < categories.length; i++) {
    if (String(categories[i]).toLowerCase() === lowerTrimmed) {
      return { valid: false, message: 'Category "' + trimmed + '" already exists.' };
    }
  }

  return { valid: true, message: '' };
};

/**
 * Validate a spending limit input value.
 *
 * Rules:
 *   - Must be a numeric value (not empty, not NaN, not a non-numeric string)
 *   - Must be >= 0.01 (strictly greater than 0)
 *   - Must be <= 999,999,999.99
 *   - Must have at most 2 decimal places
 *
 * @param {string|number} value — the raw input value from the spending limit field
 * @returns {{ valid: true, message: string } | { valid: false, message: string }}
 */
App.Validator.validateSpendingLimit = function (value) {
  // Reject empty, null, or undefined
  if (value === '' || value === null || value === undefined) {
    return { valid: false, message: 'Spending limit is required.' };
  }

  var num = Number(value);

  // Reject non-numeric strings (NaN)
  if (isNaN(num)) {
    return { valid: false, message: 'Spending limit must be a valid number.' };
  }

  // Reject values below the minimum (must be >= 0.01)
  if (num < 0.01) {
    return { valid: false, message: 'Spending limit must be at least 0.01.' };
  }

  // Reject values above the maximum
  if (num > 999999999.99) {
    return { valid: false, message: 'Spending limit must not exceed 999,999,999.99.' };
  }

  // Reject more than 2 decimal places by inspecting the string representation
  var str = String(value);
  var dotIndex = str.indexOf('.');
  if (dotIndex !== -1 && str.length - dotIndex - 1 > 2) {
    return { valid: false, message: 'Spending limit must have at most two decimal places.' };
  }

  return { valid: true, message: '' };
};

// ---------------------------------------------------------------------------
// App.Utils — pure utility functions (implemented in Task 4)
// ---------------------------------------------------------------------------
App.Utils = {};

/**
 * Return a new array of transactions sorted according to `sortOrder`.
 * The source array is never mutated; sorting is display-only.
 *
 * Supported sort orders:
 *   ""               — insertion order (by timestamp ascending)
 *   "amount-asc"     — amount low→high; tie-break: timestamp ascending
 *   "amount-desc"    — amount high→low; tie-break: timestamp ascending
 *   "category-asc"   — category A–Z (case-insensitive); tie-break: timestamp ascending
 *   "category-desc"  — category Z–A (case-insensitive); tie-break: timestamp ascending
 *
 * @param {Array<{id: string, name: string, amount: number, category: string, timestamp: number}>} transactions
 * @param {string} sortOrder
 * @returns {Array}
 */
App.Utils.sortTransactions = function (transactions, sortOrder) {
  // Return a shallow copy so we never mutate the source array
  var copy = transactions.slice();

  switch (sortOrder) {
    case 'amount-asc':
      copy.sort(function (a, b) {
        if (a.amount !== b.amount) {
          return a.amount - b.amount;
        }
        return a.timestamp - b.timestamp;
      });
      break;

    case 'amount-desc':
      copy.sort(function (a, b) {
        if (a.amount !== b.amount) {
          return b.amount - a.amount;
        }
        return a.timestamp - b.timestamp;
      });
      break;

    case 'category-asc':
      copy.sort(function (a, b) {
        var catA = a.category.toLowerCase();
        var catB = b.category.toLowerCase();
        if (catA < catB) { return -1; }
        if (catA > catB) { return  1; }
        return a.timestamp - b.timestamp;
      });
      break;

    case 'category-desc':
      copy.sort(function (a, b) {
        var catA = a.category.toLowerCase();
        var catB = b.category.toLowerCase();
        if (catA > catB) { return -1; }
        if (catA < catB) { return  1; }
        return a.timestamp - b.timestamp;
      });
      break;

    default:
      // "" or any unrecognised value → insertion order (timestamp ascending)
      copy.sort(function (a, b) {
        return a.timestamp - b.timestamp;
      });
      break;
  }

  return copy;
};

// ---------------------------------------------------------------------------
// App.Renderer — DOM mutation helpers (implemented in Tasks 4 & 6)
// ---------------------------------------------------------------------------
App.Renderer = {};

/**
 * Compute the running balance from an array of transactions.
 *
 * Sums all `amount` fields and returns the result as a string formatted to
 * exactly two decimal places. Returns "0.00" for an empty array.
 *
 * To avoid compounding floating-point rounding errors, amounts are summed
 * in integer cents (multiply each amount by 100, sum as integers, divide
 * back by 100) before formatting.
 *
 * @param {Array<{amount: number}>} transactions
 * @returns {string} — e.g. "123.45" or "0.00"
 *
 * Validates: Requirements 3.2, 3.3, 3.4
 */
App.Renderer.computeBalance = function (transactions) {
  if (!Array.isArray(transactions) || transactions.length === 0) {
    return '0.00';
  }

  // Sum in integer cents to avoid floating-point drift
  var totalCents = 0;
  for (var i = 0; i < transactions.length; i++) {
    // Math.round handles any residual sub-cent float imprecision in the input
    totalCents += Math.round(transactions[i].amount * 100);
  }

  return (totalCents / 100).toFixed(2);
};

// ---------------------------------------------------------------------------
// App.Chart — Chart.js lifecycle (implemented in Task 7)
// ---------------------------------------------------------------------------
App.Chart = {
  _instance: null
};

/**
 * Build the data arrays needed by Chart.js to render the pie chart.
 *
 * Steps:
 *   1. Accumulate amounts per category into a `categoryTotals` object.
 *   2. Sum all category totals to get the overall spending total.
 *   3. For each category compute percentage = (categoryTotal / total * 100)
 *      rounded to 1 decimal place.
 *   4. Build label strings as "CategoryName (XX%)".
 *   5. Return { labels, data } where `data` holds the raw category totals
 *      (not percentages) — Chart.js uses the raw values for slice sizing.
 *
 * Returns { labels: [], data: [] } for null / empty input.
 *
 * @param {Array<{category: string, amount: number}>} transactions
 * @returns {{ labels: string[], data: number[] }}
 *
 * Validates: Requirements 4.1
 */
App.Chart.buildChartData = function (transactions) {
  // Guard: return empty structure for null / empty / non-array input
  if (!Array.isArray(transactions) || transactions.length === 0) {
    return { labels: [], data: [] };
  }

  // Step 1 — accumulate amounts per category
  var categoryTotals = {};
  for (var i = 0; i < transactions.length; i++) {
    var txn = transactions[i];
    var cat = txn.category;
    if (categoryTotals[cat] === undefined) {
      categoryTotals[cat] = 0;
    }
    // Sum in integer cents to avoid floating-point drift, same approach as computeBalance
    categoryTotals[cat] += Math.round(txn.amount * 100);
  }

  // Step 2 — compute overall total (in cents)
  var totalCents = 0;
  var catNames = Object.keys(categoryTotals);
  for (var j = 0; j < catNames.length; j++) {
    totalCents += categoryTotals[catNames[j]];
  }

  // Step 3 & 4 — build labels and data arrays
  var labels = [];
  var data = [];
  for (var k = 0; k < catNames.length; k++) {
    var name = catNames[k];
    var catCents = categoryTotals[name];

    // Convert back to decimal currency amount for the data array
    var catAmount = catCents / 100;

    // Percentage rounded to 1 decimal place
    var pct = Math.round((catCents / totalCents) * 1000) / 10;

    labels.push(name + ' (' + pct + '%)');
    data.push(catAmount);
  }

  return { labels: labels, data: data };
};

// ---------------------------------------------------------------------------
// App.Controller — event handlers & bootstrap (implemented in Task 8)
// ---------------------------------------------------------------------------
App.Controller = {};

/**
 * App.Controller.init — application bootstrap.
 * Loads persisted state, applies theme, renders all UI sections,
 * and binds all event listeners.
 * Full implementation added in Task 8.9.
 */
App.Controller.init = function () {
  // Placeholder: full implementation in Task 8
  console.log('App.Controller.init() — stub (Task 8)');
};

// ---------------------------------------------------------------------------
// Bootstrap — run after DOM is ready
// ---------------------------------------------------------------------------
document.addEventListener('DOMContentLoaded', function () {
  App.Controller.init();
});
