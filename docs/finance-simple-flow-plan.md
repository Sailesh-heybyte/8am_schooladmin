# Finance Module — Simple Fee Structure & Collection Flow Plan

## 1. Goal & Principles

Keep **Finance** simple, fast, and practical for daily school operations (Super Admin / Admin at academic-year start, and Accountant / PRO Officer at the fee counter):

1. **No unnecessary sub-menus or dead tabs**: Replace the current 7 tabs (`Overview`, `Student Fees`, `Collections`, `Dues`, `Fee Plans`, `Approvals`, `Reports`) with **4 clear tabs**:
   - **Overview** — High-level collection health & recent activity
   - **Collect Fees** — Direct fee lookup (by Admission Number or Class & Section) + component breakdown + lump-sum payment deduction
   - **Transactions** — Complete payment ledger & receipts
   - **Fee Structure** — Admin / Super Admin setup to create fee components, fix prices, and assign to Class & Section
2. **Lump-sum deduction model**:
   - A student's total fee comes from the **Fee Structure** (sum of fixed-price components) assigned to their **Academic Year + Class + Section**.
   - When the accountant enters an amount the parent/student pays, it is **deducted directly from that student's remaining lump-sum balance** and recorded as a **Transaction**.
3. **UI Inspiration (Framespik)**:
   - **Overview** → `OverviewV5` (`framespik/.../Crm/Dashboard/v5/OverviewV5.jsx`): clean white canvas, hairline KPI strip, zero inner scrolling inside grids.
   - **Collect Fees** → `InvoiceEditor` + `PaymentsPanel` (`framespik/.../Crm/Documents/invoices/PaymentsPanel.jsx`): component line-item breakdown on the left + clean payment collection rail on the right.
   - **Transactions** → `TransactionsTable` + `LeadFiltersButton` (`framespik/.../Crm/Money/TransactionsTable.jsx`): minimal ledger with Mode/Date/Class Filters popover, Excel export, and receipt view.
   - **Fee Structure** → `InvoiceEditor` line-item rows (`docItems`): add/edit/remove fee components with fixed prices and assign to Class & Section.

---

## 2. End-to-End Flow

```text
[Academic Year Starts — Admin / Super Admin]
  1. Open Finance → Fee Structure
  2. Pick Academic Year + Class + Section (or apply to all sections of a class)
  3. Create Fee Components & fix prices (e.g., Tuition ₹28,000, Bus ₹6,000, Lab ₹3,000)
  4. Save → Total Lump-Sum Fee (₹37,000) is assigned to that Class & Section

[Daily Collection — Accountant / PRO Officer]
  1. Open Finance → Collect Fees
  2. Find student via EITHER:
     (A) Direct Admission Number input (e.g. ADM-101) / Name / Phone search
     (B) Academic Year → Class → Section picker → select student
  3. Screen loads the student's complete Fee Structure components + Lump-Sum Summary:
     - Total Fee (sum of components)
     - Paid So Far
     - Remaining Balance
  4. Enter Payment Amount (full or partial), Payment Mode (Cash / UPI / Card / Bank / Cheque), Date & Reference/Note
  5. Live preview shows: Remaining Balance − Paying Now = New Balance
  6. Submit "Collect Fee":
     - Deducts amount from student's lump-sum balance
     - Updates student status (Pending → Partial → Paid)
     - Appends transaction entry to Finance → Transactions & Overview
     - Offers instant Receipt view / print / Excel statement
```

---

## 3. Tab-by-Tab Design

### Tab 1: `Overview`
Modeled on Framespik's `OverviewV5` (classic, minimal, hairline layout — **no scrolling inside grids**):
- **Header**: `Overview`, academic year selector, period switch (`7 days` / `30 days` / `This year`), and quick `"Collect fees →"` primary button (`$primary: #155eef`).
- **4-Column Hairline KPI Strip**:
  1. **Total Expected** (total lump-sum fees across enrolled students)
  2. **Total Collected** (% of expected collected + today's collection)
  3. **Remaining Balance** (outstanding balance + count of students with due)
  4. **Transactions** (total payments recorded in period)
- **Collection Trend**: Full-width smooth SVG curve comparing collections over the selected period.
- **3-Column Breakdown** (hairline separated):
  1. **By Payment Mode** (UPI, Cash, Card, Bank Transfer, Cheque — donut + hairline legend)
  2. **Collection by Class** (top classes with progress bar `% collected`)
  3. **Account Status** (`Paid`, `Partial`, `Pending` student counts)
- **Recent Transactions**: Latest 5 payments (Student, Admission No., Class & Section, Mode, Amount `+₹...`, Date). Clicking any row opens its receipt/account detail, and `"See all"` jumps to the `Transactions` tab.

---

### Tab 2: `Collect Fees` (Primary Counter Workspace)
Designed for speed at the school counter:

1. **Quick Student Lookup Bar (Top)**
   - **Primary input**: Enter **Admission Number** (e.g., `ADM-101`) — pressing Enter or clicking **Load Student** immediately fetches that student's fee structure. Also supports typing student name or parent phone as a quick search dropdown (`TypeAhead` / instant results).
   - **Alternative Class & Section Bar** (right below or collapsible/inline):
     - Academic Year + Class + Section (`ClassSectionPicker`) → shows the section's student list with `Admission No.`, `Student`, `Total Fee`, `Paid`, `Balance`, and `Status` pill (`Paid` / `Partial` / `Pending`), plus a `Collect` button on each row.

2. **Student Fee Workspace (Once Student Is Selected)**
   Two-column layout inspired by Framespik's `InvoiceEditor` + `PaymentsPanel`:
   - **Left Column — Fee Structure Components & Payment History**:
     - **Student Header**: Name, Admission No., Class & Section, Academic Year, Status pill (`Paid` / `Partial` / `Pending`), and `"Change student"` back action.
     - **Fee Structure Components Table** (read-only breakdown from the Class & Section's assigned fee structure):
       | Component | Description / Frequency | Fixed Price |
       |---|---|---:|
       | Tuition Fee | Annual academic tuition | ₹28,000 |
       | Transport Fee | School bus route | ₹6,000 |
       | Lab & Activity Fee | Science & computer labs | ₹3,000 |
       | **Total Lump-Sum Fee** | | **₹37,000** |
     - **Payment History List**: All previous payments made by this student (`Date`, `Receipt #`, `Mode`, `Reference`, `Amount`).
   - **Right Rail — Collect Payment Card**:
     - **Balance Summary**:
       - Total Lump-Sum Fee: `₹37,000`
       - Paid So Far: `− ₹15,000`
       - **Remaining Balance**: **`₹22,000`**
     - **Payment Form**:
       - **Amount (₹)**: Numeric input with quick-fill chips (`Full balance`, `50%`). Validates `amount > 0` and `amount <= remainingBalance`.
       - **Payment Mode**: Custom themed pills or dropdown (`UPI`, `Cash`, `Card`, `Bank Transfer`, `Cheque`).
       - **Date**: Payment date (defaults to today, max today).
       - **Reference / Note** (optional): UTR / Cheque No. / remarks.
       - **After Payment Preview**: `New Balance: ₹12,000` (or `Paid in full` when `0`).
       - **Primary Submit Button**: `Collect ₹10,000` → deducts from lump-sum balance, writes transaction, and shows success banner with Receipt preview/print option.

---

### Tab 3: `Transactions`
Modeled on Framespik's `TransactionsTable` + `LeadFiltersButton`:
- **Toolbar**:
  - Search (by Admission No., Student Name, Receipt #, or Reference)
  - Framespik-style **Filters** popover (`Payment Mode`, `Class`, `Date Range`: All / Today / This week / Custom)
  - **Columns** toggle & **Export Excel** button
- **Table Columns**:
  - `Receipt No.` (`RCP-2026-0042`)
  - `Date & Time`
  - `Student` (Name + `Admission No.`)
  - `Class & Section`
  - `Mode` (clean pill: `UPI`, `Cash`, `Card`, `Bank Transfer`, `Cheque`)
  - `Reference / Collected By`
  - `Amount` (`+₹10,000` in `$green-dark`, tabular-nums)
  - `Remaining Balance` (student's balance after this payment)
- **Row Click / Actions**: Opens a clean **Receipt Modal / Drawer** with full student details, component breakdown summary, amount paid, and **Print Receipt** button.

---

### Tab 4: `Fee Structure` (Admin / Super Admin)
Modeled on Framespik's `InvoiceEditor` line-item builder:
- **Purpose**: At the start of the academic year, Admin / Super Admin configures fee components, sets fixed prices, and assigns them to Class & Section.
- **Left / Top Selector**:
  - Academic Year selector (`2026–27`, `2027–28`, etc.)
  - Class & Section list or picker (showing configured classes/sections with their component count & lump-sum total, e.g., `Class 5 · Section A — 4 components — ₹37,000`, or `Not configured` badge).
  - Option to **Copy / Apply structure to multiple sections** in the same class (so an admin doesn't have to re-type for Section A, B, C if they share the same structure, while still allowing section-level customization).
- **Component Builder**:
  - Clean editable rows:
    - `Component Name` (e.g., `Tuition Fee`, `Transport Fee`, `Exam Fee`, `Lab Fee`)
    - `Fixed Price (₹)`
    - `Note / Optional`
    - Remove row button
  - `+ Add fee component` button
  - Live **Total Lump-Sum Fee** footer (`₹37,000`) + **Save Fee Structure** primary button.

---

## 4. Proposed API & Data Contract

Follows the existing pattern in `src/api/finance.js` and `src/api/studentFees.js` (`VITE_FINANCE_API_ENABLED` flag for live API via `apiCall`, with stateful local mock persistence so the entire workflow works immediately in the browser):

### 1. `GET /finance/fee-structures?year=2026`
Returns academic years, classes/sections, and each section's assigned component list.
```json
{
  "year": "2026",
  "structures": [
    {
      "id": "fs-5-A",
      "year": "2026",
      "class_id": "5",
      "grade": "Class 5",
      "section_id": "A",
      "section": "Section A",
      "total": 37000,
      "components": [
        { "id": "c1", "name": "Tuition Fee", "amount": 28000, "note": "Annual" },
        { "id": "c2", "name": "Transport Fee", "amount": 6000, "note": "Bus" },
        { "id": "c3", "name": "Lab & Activity Fee", "amount": 3000, "note": "" }
      ]
    }
  ]
}
```

### 2. `PUT /finance/fee-structures`
Saves/updates the component list and fixed prices for one or more `(year, class_id, section_ids[])`.

### 3. `GET /finance/collect/lookup?year=2026&query=ADM-101`
Finds student(s) by exact Admission Number (auto-opens if single exact match) or name/phone search, and `GET /finance/collect/student?year=2026&student_id=101` returns:
```json
{
  "year": "2026",
  "student": {
    "id": "101",
    "admission": "ADM-101",
    "student": "Aarav Kulkarni",
    "parent": "Sneha Kulkarni",
    "phone": "9849012341",
    "class_id": "5",
    "grade": "Class 5",
    "section_id": "A",
    "section": "Section A"
  },
  "components": [
    { "id": "c1", "name": "Tuition Fee", "amount": 28000 },
    { "id": "c2", "name": "Transport Fee", "amount": 6000 },
    { "id": "c3", "name": "Lab & Activity Fee", "amount": 3000 }
  ],
  "summary": {
    "total_fee": 37000,
    "paid": 15000,
    "balance": 22000,
    "status": "Partial"
  },
  "transactions": [
    {
      "id": "tx-1",
      "receipt_no": "RCP-2026-0012",
      "date": "2026-12-10",
      "mode": "UPI",
      "reference": "UTR482910",
      "amount": 15000
    }
  ]
}
```

### 4. `POST /finance/collect/pay`
Body:
```json
{
  "year": "2026",
  "student_id": "101",
  "amount": 10000,
  "mode": "UPI",
  "date": "2026-12-27",
  "reference": "UTR998812",
  "note": "Term payment"
}
```
Server atomically validates `0 < amount <= current_balance`, deducts from `balance`, increments `paid`, recalculates `status` (`Paid` / `Partial` / `Pending`), creates a `Transaction` record with a generated `receipt_no`, and returns the updated account + new transaction.

### 5. `GET /finance/transactions?year=2026&mode=...&from=...&to=...&search=...`
Returns all collected fee transactions newest-first.

---

## 5. Planned File Changes in `src/screens/Finance/` & `src/api/`

1. **Tab & Navigation Cleanup**:
   - Update `src/screens/Finance/financeSections.js` and `src/screens/Finance/index.jsx` to expose the 4 tabs:
     - `Overview`
     - `Collect Fees`
     - `Transactions`
     - `Fee Structure`
2. **API & Mock Store**:
   - Add `src/api/financeCollections.js` (wrapping `overview`, `fee-structures`, `lookup`, `section`, `student`, `pay`, `transactions` with mock fallback when `VITE_FINANCE_API_ENABLED !== "true"`).
   - Enhance `src/mocks/feeDirectory.js` (or add `src/mocks/financeStore.js`) with stateful `localStorage` persistence so creating a fee structure for a class & section immediately updates student fee components, and collecting a payment deducts the lump-sum balance and writes to `Transactions` & `Overview` live.
3. **UI Components**:
   - **`OverviewTab.jsx` & `OverviewTab.scss`**: Refactor to Framespik `OverviewV5` hairline style (no inner grid scrollbars, `$primary` CTA button to `Collect Fees`).
   - **`CollectFeesTab.jsx` & `CollectFeesTab.scss`**: Direct Admission Number lookup + Class & Section browser + 2-column Component Breakdown & Collect Payment rail (`Amount`, `Mode`, `Date`, `Reference/Note`, live new-balance calculation).
   - **`TransactionsTab.jsx` & `TransactionsTab.scss`**: Ledger table using `AdmissionsTable` / `EnquiryFiltersButton`-style Filters popover, Excel export, and Receipt modal/print view.
   - **`FeeStructureTab.jsx` & `FeeStructureTab.scss`**: Year + Class/Section selector + clean component editor (`Component Name`, `Fixed Price`, `+ Add component`, apply-to-sections toggle, save).

---

## 6. Verification Plan

1. **Functional Walkthrough (Mock / Local Persistence Mode)**:
   - Create/edit fee components & prices in **Fee Structure** for `Class 5 · Section A` → verify total lump sum updates.
   - Switch to **Collect Fees**, enter an admission number (e.g. `ADM-101`) directly → verify student's component breakdown and lump-sum total match `Class 5 · Section A`.
   - Also verify finding a student via `Class → Section → View students`.
   - Collect a partial payment → verify `Balance` deducts immediately, status becomes `Partial`, and the transaction appears in **Transactions** and **Overview**.
   - Collect the remaining balance → verify balance reaches `₹0` and status updates to `Paid`.
2. **Build & Lint**:
   - Run `npx eslint` on all created/modified files and `npm run build` (`vite build`).
