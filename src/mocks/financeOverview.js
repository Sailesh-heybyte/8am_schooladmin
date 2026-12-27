import { studentAccounts } from "./studentFees.js";
import { sampleInstallments } from "./finance.js";
import { total, rate, shortDate } from "../screens/Finance/overviewData.js";
const monthName = new Intl.DateTimeFormat("en-IN", { month: "short" });

function calendarDate(date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-");
}

function record(row) {
  return {
    ...row,
    due: calendarDate(row.due),
    payment_at: row.payment_at?.toISOString() ?? null,
  };
}

function breakdown(rows, key) {
  const groups = new Map();
  rows.forEach((row) => {
    const label = row[key];
    if (!groups.has(label)) groups.set(label, { label, expected: 0, paid: 0 });
    const item = groups.get(label);
    item.expected += row.expected;
    item.paid += row.paid;
  });
  return Array.from(groups.values())
    .map((item) => ({
      ...item,
      rate: rate(item.paid, item.expected),
    }))
    .sort((a, b) => (key === "grade" ? b.rate - a.rate : b.paid - a.paid));
}

function getPeriod(today, year, span, offset, firstMonth) {
  // Months are counted from January 2000.
  const first = (year - 2000) * 12 + firstMonth;
  const current = (today.getFullYear() - 2000) * 12 + today.getMonth();
  const latest = Math.floor((current - first) / span) * span + first;
  const start = Math.min(first + 12 - span, latest) + offset * span;
  const end = Math.min(start + span - 1, current);
  const asOf = end === current ? today : new Date(2000, end + 1, 0);
  const from = new Date(2000, start, 1);
  const startYear =
    from.getFullYear() === asOf.getFullYear() ? "" : " " + from.getFullYear();
  const label =
    start === end
      ? monthName.format(from)
      : monthName.format(from) + startYear + " – " + monthName.format(asOf);
  return { start, end, asOf, label: label + " " + asOf.getFullYear(), first };
}

function getRows(start, end, asOf, school) {
  return Array.from({ length: end - start + 1 }, (_, i) =>
    sampleInstallments(start + i, asOf, school),
  ).flat();
}

function getTrend(rows, period) {
  const { start, end } = period;
  const singleMonth = end === start;
  const count = singleMonth ? 5 : end - start + 1;
  const buckets = Array.from({ length: count }, (_, i) => {
    const date = new Date(
      2000,
      start + (singleMonth ? 0 : i),
      singleMonth ? 1 + i * 6 : 1,
    );
    return {
      label: singleMonth
        ? date.getDate() +
          "–" +
          (i === 4
            ? new Date(2000, start + 1, 0).getDate()
            : date.getDate() + 5)
        : monthName.format(date),
      expected: 0,
      paid: 0,
    };
  });
  const bucket = (date) =>
    buckets[
      singleMonth
        ? Math.min(4, Math.floor((date.getDate() - 1) / 6))
        : (date.getMonth() - (start % 12) + 12) % 12
    ];
  rows.forEach(({ due, expected, paid, payment_at }) => {
    bucket(due).expected += expected;
    if (paid) bucket(payment_at).paid += paid;
  });
  return buckets;
}

export function mockOverview(
  filters = {},
  group,
  school = {},
  now = new Date(),
) {
  const today = new Date(now);
  today.setHours(0, 0, 0, 0);
  const { firstMonth = 3, years = 3, horizon = 7 } = school;
  const current = today.getFullYear() - Number(today.getMonth() < firstMonth);
  const academic_years = Array.from({ length: years }, (_, i) => ({
    id: String(current - i),
    label: current - i + "–" + String(current - i + 1).slice(-2),
  }));
  const { year = String(current), span = 12, offset = 0 } = filters;
  const period = getPeriod(today, Number(year), span, offset, firstMonth);
  const { start, end, asOf } = period;
  const rows = getRows(start, end, asOf, school).sort((a, b) => b.due - a.due);
  if (group === "student-accounts") {
    const as_of = calendarDate(asOf);
    return {
      year,
      academic_years,
      as_of,
      accounts: studentAccounts(rows.map(record), as_of),
    };
  }
  if (group?.startsWith("student:")) {
    const studentId = group.slice("student:".length);
    return {
      records: rows.filter((row) => row.student_id === studentId).map(record),
    };
  }

  const previousEnd = end - span;
  const previousDate = new Date(2000, previousEnd + 1, 0);
  if (asOf.getDate() < new Date(2000, end + 1, 0).getDate()) {
    previousDate.setDate(Math.min(previousDate.getDate(), asOf.getDate()));
  }
  const previous = getRows(start - span, previousEnd, previousDate, school);
  const paid = total(rows, "paid");
  const expected = total(rows, "expected");
  const previousPaid = total(previous, "paid");

  const outstanding = rows.filter((row) => row.balance > 0);
  const overdue = outstanding.filter((row) => row.due < asOf);
  const failed = rows.filter((row) => row.status === "Failed");
  const attempts = rows
    .filter((row) => row.payment_at)
    .sort((a, b) => b.payment_at - a.payment_at);
  const receipts = attempts.filter((row) => row.paid > 0);
  const refunds = rows.filter((row) => row.refundRequested);
  const attention = [
    { label: "Overdue fees", rows: overdue },
    {
      label:
        +asOf === +today ? "Due today" : "Due on " + shortDate.format(asOf),
      rows: outstanding.filter((row) => +row.due === +asOf),
    },
    {
      label: "Pending approvals",
      rows: rows.filter((row) => row.needsApproval),
    },
    { label: "Failed payments", rows: failed },
    { label: "Pending refunds", rows: refunds },
  ];
  const lastDay = new Date(
    asOf.getFullYear(),
    asOf.getMonth(),
    asOf.getDate() + horizon,
  );
  const lastMonth = (lastDay.getFullYear() - 2000) * 12 + lastDay.getMonth();
  const scheduled = [
    ...outstanding,
    ...getRows(end + 1, lastMonth, asOf, school),
  ];
  const upcoming = Array.from({ length: horizon }, (_, index) => {
    const date = new Date(
      asOf.getFullYear(),
      asOf.getMonth(),
      asOf.getDate() + index + 1,
    );
    const items = scheduled.filter((row) => +row.due === +date);
    return { date, rows: items, amount: total(items, "balance") };
  });

  const groups = new Map(
    Object.entries({
      rows,
      receipts,
      attempts,
      overdue,
      outstanding,
      failed,
      refunds,
      upcoming: upcoming.flatMap((day) => day.rows),
    }),
  );
  const register = (key, items) => {
    groups.set(key, items);
    return key;
  };
  const split = (source, key) =>
    breakdown(source, key).map((item) => ({
      ...item,
      group: register(
        key + ":" + item.label,
        source.filter((row) => row[key] === item.label),
      ),
    }));
  const step = (delta) => {
    if (span === 12) {
      const id = String(Number(year) + delta);
      return academic_years.some((y) => y.id === id)
        ? { year: id, span, offset: 0 }
        : null;
    }
    if ((delta < 0 && start === period.first) || (delta > 0 && !offset))
      return null;
    return { year, span, offset: offset + delta };
  };
  const dashboard = {
    last_updated: now.toISOString(),
    academic_years,
    time_zone: Intl.DateTimeFormat().resolvedOptions().timeZone,
    periods: [
      { span: 12, label: "Academic year" },
      { span: 3, label: "Quarter" },
      { span: 1, label: "Month" },
    ],
    period: {
      year,
      span,
      offset,
      label: period.label,
      as_of: calendarDate(asOf),
      previous: step(-1),
      next: step(1),
    },
    summary: {
      records: rows.length,
      students: new Set(rows.map((row) => row.student_id)).size,
      expected,
      paid,
      balance: total(outstanding, "balance"),
      overdue_amount: total(overdue, "balance"),
      receipts: receipts.length,
      overdue: overdue.length,
      outstanding: outstanding.length,
      failed: failed.length,
      refunds: refunds.length,
    },
    comparison: {
      change: previousPaid
        ? Number((((paid - previousPaid) / previousPaid) * 100).toFixed(1))
        : null,
    },
    collection_trends: rows.length ? getTrend(rows, period) : [],
    fee_breakdown: split(receipts, "fee"),
    class_collections: split(rows, "grade"),
    payment_modes: split(receipts, "mode"),
    attention: attention.map(({ label, rows }, i) => ({
      label,
      count: rows.length,
      group: register("attention:" + i, rows),
    })),
    upcoming_dues: upcoming.map(({ date, amount, rows }) => ({
      date: calendarDate(date),
      amount,
      group: register("date:" + calendarDate(date), rows),
    })),
    payment_statuses: [...new Set(attempts.map((row) => row.status))].map(
      (label) => {
        const items = attempts.filter((row) => row.status === label);
        return {
          label,
          count: items.length,
          amount: total(items, "amount"),
          group: register("status:" + label, items),
        };
      },
    ),
    recent_transactions: attempts.slice(0, 5).map(record),
    recent_receipts: receipts.slice(0, 5).map(record),
  };
  if (!group) return dashboard;
  if (!groups.has(group)) throw new Error("Unknown group");
  return { records: groups.get(group).map(record) };
}
