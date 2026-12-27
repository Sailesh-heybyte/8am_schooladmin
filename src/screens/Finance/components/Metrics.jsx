import { compact, money, rate } from "../overviewData.js";

function Metrics({ data, collections, open }) {
  // Data processing
  const {
    expected,
    paid,
    receipts,
    overdue,
    outstanding,
    refunds,
    failed,
    balance,
    overdue_amount,
    students,
  } = data.summary;
  const { change } = data.comparison;
  const comparison =
    change === null
      ? "No prior collections"
      : `${change > 0 ? "+" : ""}${change}% vs prior period`;
  const count = (items) =>
    items.toLocaleString("en-IN") +
    (items === 1 ? " installment" : " installments");
  const collected = [
    "Collected",
    "wallet2",
    compact(paid),
    comparison,
    "receipts",
  ];
  const metrics = collections
    ? [
        collected,
        [
          "Receipts",
          "receipt",
          receipts.toLocaleString("en-IN"),
          "Payments received",
          "receipts",
        ],
        [
          "Average payment",
          "cash-stack",
          receipts ? money(Math.round(paid / receipts)) : "—",
          "Per receipt",
          "receipts",
        ],
        [
          "Failed payments",
          "exclamation-circle",
          failed,
          "Unsuccessful attempts",
          "failed",
        ],
        [
          "Refund requests",
          "arrow-counterclockwise",
          refunds,
          "Awaiting review",
          "refunds",
        ],
      ]
    : [
        [
          "Total fees",
          "journal-text",
          compact(expected),
          students + " students",
          "rows",
        ],
        collected,
        [
          "Outstanding",
          "hourglass-split",
          compact(balance),
          count(outstanding),
          "outstanding",
        ],
        [
          "Overdue",
          "clock-history",
          compact(overdue_amount),
          count(overdue),
          "overdue",
        ],
        [
          "Collection rate",
          "graph-up",
          rate(paid, expected) + "%",
          "Of total fees",
          "rows",
        ],
      ];

  // UI rendering
  return (
    <div className="finance-metrics">
      {metrics.map(([label, icon, value, hint, records]) => (
        <button type="button" key={label} onClick={() => open(label, records)}>
          <span>
            {label}
            <i className={`bi bi-${icon}`} aria-hidden="true" />
          </span>
          <strong>{value}</strong>
          <small>{hint}</small>
        </button>
      ))}
    </div>
  );
}

export default Metrics;
