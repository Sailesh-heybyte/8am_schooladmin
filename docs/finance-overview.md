# 8AM Finance overview

This is the proposed backend contract for Summary and Collections. The default build uses sample data. Set VITE_FINANCE_API_ENABLED=true alongside VITE_API_URL and rebuild to use the authenticated API. In API mode, errors never substitute sample data. Return JSON directly with Cache-Control: no-store. Scope both calls to the authenticated school and permitted branches, and authorize every group on the server.

## GET /finance/overview

Omit query parameters for the current school year. For a selected period send year (opaque string ID), span (months) and offset (integer, zero for latest period in the selected year). Return the full object below. The school determines the calendar and comparison window. The UI sends back the provided previous or next filter object. Use null at either boundary.

| Key | Required value |
| --- | --- |
| last_updated, time_zone | ISO timestamp with offset and IANA school time zone |
| academic_years | Array of {id, label} with string IDs |
| periods | Array of {span, label} for the period selector |
| period | {year, span, offset, label, as_of, previous, next}. Include the selected values in the selectors. Use YYYY-MM-DD for as_of. |
| summary | {records, students, expected, paid, balance, overdue_amount, receipts, outstanding, overdue, failed, refunds}. All numeric. Count unique student IDs. Outstanding and overdue count installments. Zero records displays an empty period. |
| comparison | {change} as a percentage change in collections vs the prior comparable period, null when unavailable |
| collection_trends | Ordered array of {label, expected, paid}. Bucket charges by due date and payments by actual payment time in the school time zone. |
| attention | Array of {label, count, group} |
| fee_breakdown, payment_modes | Arrays of {label, paid, group} |
| class_collections | Array of {label, expected, paid, rate, group}. Rate is in percentage points. |
| upcoming_dues | Ordered array of {date, amount, group} with YYYY-MM-DD dates |
| payment_statuses | Array of {label, count, amount, group}. Failed attempts show the attempted amount and contribute zero to collections. |
| recent_transactions, recent_receipts | Arrays of recent record objects, newest payment_at first. Return only the desired preview size. |

Amounts are numeric INR in rupees. Return empty arrays for empty groups. The dashboard derives average payment from paid and receipts and collection rate from paid and expected. Return the actual outstanding and overdue balances separately. Each group is a unique nonempty string within its list.

## GET /finance/overview/records

Send year, span, offset and group. Accept group IDs returned by the overview plus rows, receipts, attempts, outstanding, overdue, failed, refunds and upcoming for whole-card actions. Return all matching records for local search and paging. For example

```json
{
  "records": [{
    "id": "inst-17",
    "student_id": "s-17",
    "student": "Sample student",
    "grade": "Class 2",
    "fee": "Tuition",
    "due": "2026-12-15",
    "payment_at": "2026-12-13T10:30:00+05:30",
    "mode": "UPI",
    "status": "Partial",
    "amount": 2000,
    "expected": 3500,
    "paid": 2000,
    "balance": 1500
  }]
}
```

Use a unique row ID, null payment_at for unattempted charges and a display string for missing mode. Recent transactions and receipts require payment_at. Supply amount for display separately from paid.

## Refresh

One overview call on mount or period change. Both views share the current response. Hover and switching views issue no calls. A group opens with one records call. Recent row previews reuse the returned record. Open dialogs show a snapshot until reopened.

The overview loads when opened, when the selected year or period changes, or when the user selects Retry after a failed request. Returning focus to the page does not trigger a request. Reopen the overview or reload the page to see changes made by another user.

Generate a full example response from the repository root with

```sh
node --input-type=module -e 'import {mockOverview} from "./src/mocks/financeOverview.js"; console.log(JSON.stringify(mockOverview(), null, 2))'
node --test tests/finance.test.mjs
```
