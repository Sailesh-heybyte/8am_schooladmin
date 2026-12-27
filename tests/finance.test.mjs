import test from "node:test";
import assert from "node:assert/strict";
import { mockOverview } from "../src/mocks/financeOverview.js";

const now = new Date(2026, 11, 26, 23);
const sum = (rows, key) => rows.reduce((value, row) => value + row[key], 0);

for (const school of [
  { size: 0, horizon: 0 },
  {
    size: 1,
    years: 1,
    firstMonth: 11,
    horizon: 1,
    fees: ["Hostel"],
    modes: ["Transfer"],
  },
  {
    size: 300,
    years: 5,
    firstMonth: 6,
    horizon: 14,
    classes: 18,
    fees: [
      "Transport",
      "Arts",
      "Tuition",
      "Sports",
      "Meals",
      "Science",
      "Music",
    ],
    modes: ["Cash", "Card", "UPI", "Bank", "Cheque", "Wallet"],
  },
]) {
  test("School with " + school.size + " students", () => {
    const read = (filters, group) => mockOverview(filters, group, school, now);
    const data = read({});
    assert.equal(data.upcoming_dues.length, school.horizon);
    assert.equal(data.academic_years.length, school.years ?? 3);
    assert.equal(data.summary.students, school.size);
    assert.equal(
      data.summary.records,
      (12 - (school.firstMonth ?? 3)) * school.size,
    );
    if (school.size > 1) {
      assert.equal(data.fee_breakdown.length, school.fees.length);
      assert.equal(data.payment_modes.length, school.modes.length);
      assert.equal(data.class_collections.length, school.classes);
      assert.equal(
        read(data.period.previous).period.next.year,
        data.period.year,
      );
    }
    for (const span of [1, 3, 12]) {
      const filters = { span };
      const result = read(filters);
      const rows = read(filters, "rows").records;
      assert.equal(result.summary.balance, sum(rows, "balance"));
      for (const key of [
        "collection_trends",
        "payment_modes",
        "class_collections",
        "fee_breakdown",
      ])
        assert.equal(sum(result[key], "paid"), result.summary.paid);
      assert.equal(
        sum(result.collection_trends, "expected"),
        result.summary.expected,
      );
      assert.equal(
        sum(result.payment_statuses, "count"),
        result.summary.receipts + result.summary.failed,
      );
      for (const item of result.attention)
        assert.equal(read(filters, item.group).records.length, item.count);
      assert.deepEqual(
        read(filters, "attempts").records.slice(0, 5),
        result.recent_transactions,
      );
      if (span === 1 && rows.length) {
        const early = rows.filter(
          (row) => row.paid && new Date(row.payment_at).getDate() <= 6,
        );
        assert.equal(result.collection_trends[0].paid, sum(early, "paid"));
      }
    }
  });
}
