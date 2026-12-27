import test from "node:test";
import assert from "node:assert/strict";
import { studentAccounts } from "../src/mocks/studentFees.js";
import { mockOverview } from "../src/mocks/financeOverview.js";

test("Same name, different IDs, partial arrears and a balance due today", () => {
  const charge = {
    student: "Alex",
    student_id: "a",
    grade: "Class 1",
    expected: 100,
    paid: 0,
    balance: 100,
    due: "2026-12-10",
  };
  const accounts = studentAccounts(
    [
      { ...charge, paid: 50, balance: 50 },
      { ...charge, due: "2026-12-20" },
      { ...charge, student_id: "b", due: "2026-12-15" },
      { ...charge, student_id: "c", paid: 100, balance: 0 },
    ],
    "2026-12-15",
  );
  assert.deepEqual(
    accounts.map((row) => [
      row.id,
      row.status,
      row.balance,
      row.overdue,
      row.due,
    ]),
    [
      ["a", "Partial", 150, 50, "2026-12-10"],
      ["b", "Pending", 100, 0, "2026-12-15"],
      ["c", "Paid", 0, 0, null],
    ],
  );
});

for (const size of [0, 1, 300]) {
  test(
    "Summary and installment records reconcile for " + size + " students",
    () => {
      const now = new Date(2026, 11, 27);
      for (const year of ["2025", "2026"]) {
        const read = (group) =>
          mockOverview({ year }, group, { size, firstMonth: 5 }, now);
        const { accounts } = read("student-accounts");
        const { summary } = read();
        assert.equal(accounts.length, size);
        for (const key of ["expected", "paid", "balance", "overdue"]) {
          assert.equal(
            accounts.reduce((sum, row) => sum + row[key], 0),
            summary[key === "overdue" ? "overdue_amount" : key],
          );
        }
        if (size) {
          const { records } = read(accounts[0].group);
          assert.ok(records.every((row) => row.student_id === accounts[0].id));
          assert.equal(
            records.reduce((sum, row) => sum + row.balance, 0),
            accounts[0].balance,
          );
        }
      }
    },
  );
}
