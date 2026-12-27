# Student Fees API

Use the authenticated school and branch permissions on each endpoint. Authorize the requested year, class, section and student server-side. Return identifiers as strings, amounts in INR as numbers, school calendar dates as YYYY-MM-DD and no-store responses. The frontend uses the shared Finance API switch. These are proposed endpoints for backend implementation.

## GET /finance/student-fees/options

Return only academic years with their configured classes and sections. No student records. The UI switches years and classes locally.

```json
{"year":"2026","academic_years":[{"id":"2026","label":"2026–27","classes":[{"id":"5","label":"Class 5","sections":[{"id":"A","label":"Section A"}]}]}]}
```

## GET /finance/student-fees/section?year=2026&class_id=5&section_id=A

Require all three parameters. Return exactly the selected section, including accounts with no balance. Use an empty accounts array for an empty section.

```json
{
  "year":"2026","class_id":"5","section_id":"A","as_of":"2026-12-27",
  "accounts":[{
    "id":"101","student":"Sample student","admission":"ADM-101",
    "class_id":"5","grade":"Class 5","section_id":"A","section":"Section A",
    "expected":3500,"paid":2000,"balance":1500,"overdue":1500,
    "due":"2026-12-15","status":"Partial"
  }]
}
```

Expected is net payable after concessions. Due is the earliest unpaid date or null. Overdue includes only outstanding amounts due before as_of. Status is Paid, Partial or Pending. Overdue is an additional view that may overlap Partial and Pending. Summary totals cover the entire selected section. Search, sorting, paging and export operate locally on this section.

## POST /finance/student-fees/search

Send the search term in the body on submission only. Match student name, admission number or parent phone within the selected year. Enforce a maximum of ten authorized results. Return only student identity fields.

```json
{"year":"2026","query":"ADM-101","limit":10}
```
```json
{"year":"2026","matches":[{"id":"101","student":"Sample student","admission":"ADM-101","class_id":"5","grade":"Class 5","section_id":"A","section":"Section A"}]}
```

## GET /finance/student-fees/account?year=2026&id=101

Return year, as_of, account (one complete section account plus numeric concession), installments and payments. Each installment amount is net of discounts. Use the same cutoff as the section list. Include unique IDs and school-local payment dates. Example arrays follow.

```json
{
  "installments":[{"id":"i1","student_id":"101","fee":"Tuition","due":"2026-12-15","expected":3500,"paid":2000,"balance":1500,"status":"Overdue"}],
  "payments":[{"id":"p1","date":"2026-12-12","mode":"UPI","amount":2000}]
}
```

The statement uses the loaded account. Payment collection is reserved for the Collections module.
