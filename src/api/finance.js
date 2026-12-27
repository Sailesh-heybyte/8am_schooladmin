import { apiCall } from "./client.js";

const sample = import.meta.env.VITE_FINANCE_API_ENABLED !== "true";

function check(condition) {
  if (!condition) throw new Error("Invalid Finance response");
}

function dateOnly(value) {
  const date = new Date(value + "T00:00:00");
  check(Number.isFinite(+date));
  return date;
}

function validate(item, numbers = [], strings = []) {
  check(
    numbers.every((key) => Number.isFinite(item[key])) &&
      strings.every((key) => typeof item[key] === "string" && item[key].length),
  );
}

function parseRow(row) {
  validate(
    row,
    ["amount", "expected", "paid", "balance"],
    ["student", "grade", "fee", "mode", "status"],
  );
  const payment_at = row.payment_at ? new Date(row.payment_at) : null;
  check(row.id != null && (!payment_at || Number.isFinite(+payment_at)));
  return { ...row, due: dateOnly(row.due), payment_at };
}

function parseOverview(data) {
  const { period, summary, comparison } = data;
  check(Number.isFinite(Date.parse(data.last_updated)));
  validate(period, ["span", "offset"], ["label", "year"]);
  data.academic_years.forEach((item) => validate(item, [], ["id", "label"]));
  data.periods.forEach((item) => validate(item, ["span"], ["label"]));
  check(data.periods.some((item) => item.span === period.span));
  validate(data, [], ["time_zone"]);
  const paymentDate = new Intl.DateTimeFormat("en-IN", {
    timeZone: data.time_zone,
    day: "numeric",
    month: "short",
  });
  check(data.academic_years.some((year) => year.id === period.year));
  validate(summary, [
    "students",
    "records",
    "expected",
    "paid",
    "balance",
    "overdue_amount",
    "receipts",
    "outstanding",
    "overdue",
    "failed",
    "refunds",
  ]);
  check(comparison.change === null || Number.isFinite(comparison.change));
  data.collection_trends.forEach((item) =>
    validate(item, ["expected", "paid"], ["label"]),
  );
  for (const key of [
    "fee_breakdown",
    "payment_modes",
    "class_collections",
    "payment_statuses",
    "attention",
  ]) {
    data[key].forEach((item) => {
      validate(item, [], ["label", "group"]);
      if (key === "class_collections") validate(item, ["expected", "rate"]);
      if (key === "payment_statuses") validate(item, ["amount"]);
      validate(item, [
        key === "attention" || key === "payment_statuses" ? "count" : "paid",
      ]);
    });
  }
  const recent = (rows) =>
    rows.map((row) => {
      check(row.payment_at);
      return {
        ...parseRow(row),
        paymentDate: paymentDate.format(new Date(row.payment_at)),
      };
    });
  return {
    ...data,
    period: { ...period, asOf: dateOnly(period.as_of) },
    upcoming_dues: data.upcoming_dues.map((item) => {
      validate(item, ["amount"], ["group"]);
      return { ...item, date: dateOnly(item.date) };
    }),
    recent_receipts: recent(data.recent_receipts),
    recent_transactions: recent(data.recent_transactions),
  };
}

async function loadFinance(filters, group, signal) {
  let data;
  if (sample) {
    const { mockOverview } = await import("../mocks/financeOverview.js");
    data = mockOverview(filters, group);
  } else {
    const params = new URLSearchParams(filters);
    if (group) params.set("group", group);
    const path = "/finance/overview" + (group ? "/records" : "");
    data = await apiCall(path + (params.size ? "?" + params : ""), {
      signal,
      cache: "no-store",
    });
  }
  return group ? data.records.map(parseRow) : parseOverview(data);
}

export { loadFinance, sample };
