# Requirements Document

## Introduction

The Expense & Budget Visualizer is a client-side web application that allows users to track personal expenses, visualize spending by category, set budget limits, and review monthly summaries. The application runs entirely in the browser using HTML, CSS, and Vanilla JavaScript with no backend server. All data is persisted via the browser's Local Storage API. The app supports dark/light mode, custom categories, transaction sorting, spending limit highlights, and a pie chart visualization.

## Glossary

- **App**: The Expense & Budget Visualizer web application
- **Transaction**: A single expense entry consisting of an item name, amount, and category
- **Category**: A label assigned to a Transaction (e.g., Food, Transport, Fun, or user-defined)
- **Custom_Category**: A user-defined Category created beyond the default set
- **Balance**: The running total of all Transaction amounts currently stored
- **Pie_Chart**: A visual representation of spending distribution across all Categories
- **Monthly_Summary**: An aggregated view of Transactions grouped by calendar month and year
- **Spending_Limit**: A user-defined monetary threshold used to highlight Transactions that exceed it
- **Local_Storage**: The browser's Local Storage API used to persist all app data client-side
- **Theme**: The visual color scheme of the App, either Light Mode or Dark Mode
- **Sort_Order**: The active ordering applied to the Transaction list
- **Validator**: The input validation component of the App
- **Transaction_List**: The scrollable UI component displaying all stored Transactions

## Requirements

---

### Requirement 1: Input Form

**User Story:** As a user, I want to fill in a form with an item name, amount, and category so that I can add new expense transactions to the tracker.

#### Acceptance Criteria

1. THE App SHALL provide an input form containing fields for Item Name (text, max 100 characters), Amount (numeric), and Category (dropdown).
2. WHEN the user submits the form, THE Validator SHALL verify that the Item Name field is not empty and does not exceed 100 characters.
3. WHEN the user submits the form, THE Validator SHALL verify that the Amount field contains a numeric value greater than 0 and no greater than 999,999,999.99, with at most two decimal places.
4. WHEN the user submits the form, THE Validator SHALL verify that a Category has been selected from the dropdown.
5. IF any required field is empty or invalid when the form is submitted, THEN THE Validator SHALL display an inline error message adjacent to the specific field that is missing or invalid, and SHALL NOT add a Transaction.
6. WHEN all fields are valid and the form is submitted, THE App SHALL add a new Transaction to the Transaction_List and persist it to Local_Storage.
7. IF the Local_Storage write operation fails when adding a Transaction, THEN THE App SHALL display an error message to the user indicating that the data could not be saved, and SHALL leave the form fields populated with the entered values.
8. WHEN a Transaction is successfully added, THE App SHALL clear the Item Name and Amount fields and reset the Category dropdown to its first option (placeholder or default).

---

### Requirement 2: Transaction List

**User Story:** As a user, I want to see a scrollable list of all my transactions so that I can review and manage my expense history.

#### Acceptance Criteria

1. THE Transaction_List SHALL display all stored Transactions, each showing the item name, amount formatted to two decimal places, and category.
2. THE Transaction_List SHALL be scrollable when the number of Transactions exceeds the visible area of its container.
3. THE Transaction_List SHALL render each Transaction with a clearly labeled delete control (e.g., a button or icon).
4. WHEN the user activates the delete control on a Transaction, THE App SHALL remove that Transaction from the Transaction_List and from Local_Storage without reloading the page.
5. WHEN a Transaction is deleted, THE App SHALL update the Balance, Pie_Chart, and Monthly_Summary automatically without reloading the page.
6. WHEN the App is loaded, THE Transaction_List SHALL display all Transactions retrieved from Local_Storage in their stored order.
7. IF Local_Storage contains no Transactions when the App is loaded, THEN THE Transaction_List SHALL display an empty state message indicating that no transactions have been added yet.

---

### Requirement 3: Total Balance

**User Story:** As a user, I want to see my total balance displayed at the top of the page so that I always know my current cumulative spending.

#### Acceptance Criteria

1. THE App SHALL display the Balance at the top of the page at all times, including on initial page load, reading its initial value from Local_Storage.
2. WHEN a Transaction is added, THE App SHALL recalculate and update the Balance without reloading the page.
3. WHEN a Transaction is deleted, THE App SHALL recalculate and update the Balance without reloading the page.
4. THE App SHALL calculate the Balance as the sum of the amounts of all stored Transactions, formatted to two decimal places. IF no Transactions are stored, THE App SHALL display a Balance of 0.00.

---

### Requirement 4: Visual Pie Chart

**User Story:** As a user, I want to see a pie chart of my spending by category so that I can quickly understand where my money is going.

#### Acceptance Criteria

1. THE Pie_Chart SHALL display each Category that has at least one Transaction as a labeled slice, where the label shows the Category name and its percentage of total spending, and the slice area is proportional to the Category's total Transaction amount relative to the overall Balance.
2. WHEN a Transaction is added, THE App SHALL update the Pie_Chart automatically without reloading the page.
3. WHEN a Transaction is deleted, THE App SHALL update the Pie_Chart automatically without reloading the page. IF the deleted Transaction was the last one in its Category, THEN the Pie_Chart SHALL remove that Category's slice entirely.
4. THE App SHALL render the Pie_Chart using Chart.js or an equivalent client-side charting library loaded via CDN.
5. IF no Transactions are stored, THE App SHALL display the Pie_Chart canvas area with a placeholder message (e.g., "No data to display") instead of an empty chart.

---

### Requirement 5: Custom Categories

**User Story:** As a user, I want to create my own expense categories in addition to the defaults so that I can tailor the tracker to my personal spending habits.

#### Acceptance Criteria

1. THE App SHALL provide the default Categories: Food, Transport, and Fun, which SHALL always appear in the Category dropdown and cannot be removed.
2. THE App SHALL provide an input field that allows the user to create a new Custom_Category by entering a name of up to 50 characters.
3. WHEN the user submits a new Custom_Category name, THE Validator SHALL trim leading and trailing whitespace from the input before validation. IF the trimmed name is empty, THE Validator SHALL reject the submission and display an error message indicating that the category name cannot be blank.
4. IF the trimmed submitted Custom_Category name matches any existing Category name (case-insensitive, including defaults), THEN THE Validator SHALL reject the submission, display an error message indicating the duplicate, and retain the entered text in the input field.
5. WHEN a valid Custom_Category is created, THE App SHALL add the Custom_Category to the Category dropdown in the input form within 300 milliseconds.
6. WHEN a valid Custom_Category is created, THE App SHALL persist the Custom_Category to Local_Storage. IF the Local_Storage write operation fails, THE App SHALL display an error message and SHALL NOT add the Custom_Category to the dropdown.
7. WHEN the App is loaded, THE App SHALL retrieve all stored Custom_Categories from Local_Storage and populate the Category dropdown with them alongside the default Categories. IF the Local_Storage read operation fails, THE App SHALL fall back to displaying only the default Categories and display an error message to the user.

---

### Requirement 6: Monthly Summary View

**User Story:** As a user, I want to view a summary of my spending grouped by month so that I can track how my expenses change over time.

#### Acceptance Criteria

1. THE App SHALL group all stored Transactions by calendar month and year. On initial load, THE App SHALL display the Monthly_Summary for the current calendar month. THE App SHALL display a Monthly_Summary for every calendar month in which a Transaction has ever been recorded, as well as any month explicitly navigated to by the user.
2. THE Monthly_Summary for each month SHALL display the total spending amount for that month formatted to two decimal places (e.g., "120.50").
3. THE Monthly_Summary for each month SHALL display the count of Transactions for that month as a whole number.
4. THE App SHALL provide previous and next navigation controls that allow the user to move the displayed Monthly_Summary backward or forward one calendar month at a time.
5. WHEN a Transaction is added, THE App SHALL update the Monthly_Summary for the affected month automatically without reloading the page.
6. WHEN a Transaction is deleted, THE App SHALL update the Monthly_Summary for the affected month automatically without reloading the page.
7. THE App SHALL derive all Monthly_Summary data from Transactions stored in Local_Storage.
8. IF the currently displayed month has no Transactions, THE App SHALL display a total of 0.00 and a transaction count of 0, along with a message indicating no transactions were recorded for that month.

---

### Requirement 7: Sort Transactions

**User Story:** As a user, I want to sort my transaction list by amount or category so that I can find and review expenses more easily.

#### Acceptance Criteria

1. THE App SHALL provide sort controls that allow the user to sort the Transaction_List by Amount in ascending order (lowest to highest).
2. THE App SHALL provide sort controls that allow the user to sort the Transaction_List by Amount in descending order (highest to lowest).
3. THE App SHALL provide sort controls that allow the user to sort the Transaction_List by Category in A–Z order using case-insensitive lexicographic comparison.
4. THE App SHALL provide sort controls that allow the user to sort the Transaction_List by Category in Z–A order using case-insensitive lexicographic comparison.
5. WHEN a Sort_Order is selected, THE App SHALL reorder the Transaction_List immediately without reloading the page. IF two Transactions have equal Amount values when sorting by Amount, THE App SHALL use insertion order (original add order) as the tie-breaker.
6. WHEN a Transaction is deleted while a Sort_Order is active, THE App SHALL preserve the active Sort_Order and redisplay the remaining Transactions in that order.
7. THE App SHALL not modify the underlying stored Transaction data when applying a Sort_Order; sorting is a display-only operation.
8. WHEN the App is loaded, THE Transaction_List SHALL display Transactions in their original insertion order (no Sort_Order applied by default).
9. THE App SHALL persist the active Sort_Order to Local_Storage so that the same Sort_Order is restored when the page is reloaded.

---

### Requirement 8: Spending Limit Highlight

**User Story:** As a user, I want to define a spending limit so that transactions exceeding that limit are visually highlighted and easy to identify.

#### Acceptance Criteria

1. THE App SHALL provide an input field that allows the user to set a Spending_Limit as a numeric value between 0.01 and 999,999,999.99 inclusive, with at most two decimal places.
2. WHEN the Spending_Limit is set, THE App SHALL persist it to Local_Storage. IF the Local_Storage write operation fails, THE App SHALL display an error message indicating that the limit could not be saved.
3. WHEN the App is loaded, THE App SHALL retrieve the stored Spending_Limit from Local_Storage and apply it immediately to all existing Transactions.
4. IF no Spending_Limit is stored in Local_Storage when the App is loaded, THEN THE App SHALL display the Spending_Limit input field as empty and SHALL NOT apply any visual indicators to any Transactions.
5. WHILE a valid Spending_Limit has been set and persisted, THE App SHALL apply a visually distinct background or border highlight on the Transaction row for every Transaction whose amount strictly exceeds the Spending_Limit.
6. WHEN a Transaction is added and a Spending_Limit is active, THE App SHALL evaluate the new Transaction against the Spending_Limit and apply the visual indicator if the Transaction amount strictly exceeds the Spending_Limit.
7. WHEN the Spending_Limit is changed, THE App SHALL re-evaluate all Transactions and update the visual indicators immediately without reloading the page.
8. WHEN a Transaction is deleted, THE App SHALL update the visual indicators for the remaining Transactions immediately without reloading the page.

---

### Requirement 9: Dark / Light Mode

**User Story:** As a user, I want to toggle between dark and light mode so that I can use the app comfortably in different lighting conditions.

#### Acceptance Criteria

1. THE App SHALL provide a toggle control that switches the Theme between Light Mode and Dark Mode.
2. WHEN the Theme is changed, THE App SHALL apply the new Theme to all UI elements (including forms, buttons, transaction list, cards, and charts) within 300 milliseconds without reloading the page.
3. WHEN the Theme is changed, THE App SHALL persist the selected Theme to Local_Storage. IF the Local_Storage write operation fails, THE App SHALL display an error message indicating that the theme preference could not be saved.
4. WHEN the App is loaded, THE App SHALL retrieve the stored Theme from Local_Storage and apply it before rendering any UI elements.
5. IF no Theme is stored in Local_Storage when the App is loaded, THEN THE App SHALL apply Light Mode as the default Theme. If the system `prefers-color-scheme` media query is available and set to `dark`, THE App SHALL apply Dark Mode as the default when no stored Theme exists.

---

### Requirement 10: Technical Constraints

**User Story:** As a developer, I want the application to adhere to defined technical and structural constraints so that the codebase remains clean, maintainable, and portable.

#### Acceptance Criteria

1. THE App SHALL be implemented using only HTML, CSS, and Vanilla JavaScript with no frontend frameworks (e.g., no React, Vue, Angular, or similar libraries).
2. THE App SHALL require no backend server and SHALL function as a fully static client-side application that can be opened directly in a browser from the local filesystem.
3. THE App SHALL store all persistent data exclusively in Local_Storage with no external API calls for data storage or retrieval.
4. THE App SHALL operate correctly in the current stable versions of Chrome, Firefox, Edge, and Safari without polyfills or browser-specific workarounds.
5. THE App SHALL contain exactly one CSS file located inside the `css/` directory.
6. THE App SHALL contain exactly one JavaScript file located inside the `js/` directory.
7. WHEN the App is loaded, THE App SHALL complete initial rendering within 1000 milliseconds on a standard modern desktop machine.
8. THE App SHALL apply a visual design where body text uses a font size of at least 14px, text-to-background contrast ratios meet a minimum of 4.5:1 for normal text, and interactive elements use consistent spacing throughout the interface.
