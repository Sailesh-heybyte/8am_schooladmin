import test from "node:test";
import assert from "node:assert/strict";
import { mockFees } from "../src/mocks/feeDirectory.js";

const now = new Date(2026, 11, 27);
const read = (action, params) => mockFees(action, params, now);
const { year, academic_years } = read("options");

test("Opening Student Fees only returns the school directory", () => {
  assert.deepEqual(Object.keys(read("options")), ["year", "academic_years"]);
  assert.ok(academic_years[0].classes.some((row) => row.sections.length === 1));
});

test("Section accounts are disjoint and individual balances reconcile", () => {
  const ids = new Set();
  for (const grade of academic_years[0].classes) {
    for (const section of grade.sections) {
      const { accounts } = read("section", {
        year,
        class_id: grade.id,
        section_id: section.id,
      });
      for (const row of accounts) {
        assert.equal(row.class_id, grade.id);
        assert.equal(row.section_id, section.id);
        assert.ok(!ids.has(row.id));
        ids.add(row.id);
        const { account, installments } = read("account", { year, id: row.id });
        assert.equal(account.admission, row.admission);
        assert.equal(
          installments.reduce((sum, item) => sum + item.balance, 0),
          row.balance
        );
      }
    }
  }
  assert.equal(ids.size, 160);
});

test("Search finds one account by name, number or phone and caps broad matches", () => {
  for (const query of ["aarav rao", "adm-1001", "9000000000"]) {
    assert.equal(read("search", { year, query }).matches[0].id, "0");
  }
  assert.equal(read("search", { year, query: "adm" }).matches.length, 10);
  assert.deepEqual(read("search", { year, query: "unmatched" }).matches, []);
});
