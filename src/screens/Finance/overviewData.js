const currency = new Intl.NumberFormat("en-IN");
const shortDate = new Intl.DateTimeFormat("en-IN", {
  day: "numeric",
  month: "short",
});

function money(value) {
  return "₹" + currency.format(value);
}

function compact(value) {
  if (value < 10000) return money(value);
  const [unit, suffix] = value >= 100000 ? [100000, "L"] : [1000, "K"];
  return "₹" + Number((value / unit).toFixed(2)) + suffix;
}

function total(rows, key) {
  return rows.reduce((sum, row) => sum + row[key], 0);
}

function rate(paid, expected) {
  return expected ? Number(((paid / expected) * 100).toFixed(1)) : 0;
}

function dayOffset(daysAgo) {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return date.toLocaleDateString("sv-SE");
}

export { compact, dayOffset, money, rate, shortDate, total };
