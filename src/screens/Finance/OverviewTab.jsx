import { useEffect, useState } from "react";

import SelectDropdown from "../../components/SelectDropdown.jsx";
import { getFinanceOverview } from "../../api/financeCollections.js";
import { compact, dayOffset, money } from "./overviewData.js";

import "./OverviewTab.scss";

const PERIODS = [
  { key: "7d", label: "7 days" },
  { key: "30d", label: "30 days" },
  { key: "year", label: "This year" },
];

const DONUT_COLORS = [
  "var(--fin-blue)",
  "var(--fin-navy)",
  "var(--fin-green)",
  "var(--fin-orange)",
  "var(--fin-muted)",
];

function buildDailySeries(transactions, dayCount) {
  const days = Array.from({ length: dayCount }, (_, i) =>
    dayOffset(dayCount - 1 - i),
  );
  const labels = days.map((day) => {
    const date = new Date(day + "T12:00");
    return dayCount <= 7
      ? date.toLocaleDateString("en-GB", { weekday: "short" })
      : date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
  });
  const series = days.map((day) =>
    transactions
      .filter((tx) => tx.date === day)
      .reduce((sum, tx) => sum + Number(tx.amount || 0), 0),
  );
  return {
    labels,
    series,
    subtitle: `Collections per day, last ${dayCount} days`,
  };
}

function buildMonthlySeries(transactions, yearStr) {
  const labels = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
  const series = labels.map((_, i) =>
    transactions
      .filter(
        (tx) =>
          tx.date.startsWith(yearStr) &&
          Number(tx.date.slice(5, 7)) === i + 1,
      )
      .reduce((sum, tx) => sum + Number(tx.amount || 0), 0),
  );
  return {
    labels,
    series,
    subtitle: `Collections per month, ${yearStr}`,
  };
}

function buildTrendPath(values, peak) {
  if (values.length === 1) return `M0 ${136 - (values[0] * 124) / peak}`;
  const step = 600 / (values.length - 1);
  const y = (i) => 136 - (values[i] * 124) / peak;
  return values.reduce((path, _, i) => {
    const mid = (i - 0.5) * step;
    return i
      ? `${path} C${mid} ${y(i - 1)} ${mid} ${y(i)} ${step * i} ${y(i)}`
      : `M0 ${y(0)}`;
  }, "");
}

function OverviewTab({
  year,
  academicYears,
  onYearChange,
  refreshTick,
  onCollectFees,
  onViewTransactions,
  onOpenReceipt,
}) {
  // State management
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [retryTick, setRetryTick] = useState(0);
  const [period, setPeriod] = useState("30d");
  const [hoverIndex, setHoverIndex] = useState(null);

  // Effects
  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      try {
        const res = await getFinanceOverview(year, controller.signal);
        if (!controller.signal.aborted) {
          setData(res);
          setError("");
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err.message || "Unable to load Finance overview.");
        }
      }
    };
    load();
    return () => controller.abort();
  }, [year, refreshTick, retryTick]);

  // Data processing
  const yearOptions = academicYears.map((item) => ({
    value: item.id,
    label: item.label,
  }));
  const today = dayOffset(0);
  const yearStr = today.slice(0, 4);

  const summary = data?.summary;
  const statusCounts = data?.status_counts;
  const byMode = data?.by_mode || [];
  const byClass = data?.by_class || [];
  const transactions = data?.transactions || [];

  const trend =
    period === "7d"
      ? buildDailySeries(transactions, 7)
      : period === "30d"
        ? buildDailySeries(transactions, 30)
        : buildMonthlySeries(transactions, yearStr);

  const peak = Math.max(1000, ...trend.series);
  const count = Math.max(1, trend.labels.length);
  const trendPath = buildTrendPath(trend.series, peak);
  const periodCollected = trend.series.reduce((s, v) => s + v, 0);
  const totalByMode = byMode.reduce((s, m) => s + m.amount, 0);
  const topClasses = [...byClass].sort((a, b) => b.paid - a.paid).slice(0, 5);
  const recentTxs = transactions.slice(0, 5);
  const activeHover =
    hoverIndex !== null && hoverIndex < trend.labels.length ? hoverIndex : null;

  const statusRows = statusCounts
    ? [
        {
          key: "Paid",
          label: "Paid in full",
          count: statusCounts.Paid,
          tone: "is-paid",
        },
        {
          key: "Partial",
          label: "Partial",
          count: statusCounts.Partial,
          tone: "is-partial",
        },
        {
          key: "Pending",
          label: "Pending",
          count: statusCounts.Pending,
          tone: "is-pending",
        },
      ]
    : [];

  // Event handlers
  const handleRetry = () => {
    setError("");
    setRetryTick((prev) => prev + 1);
  };

  // UI rendering
  return (
    <div className="fin-overview">
      {!data && !error ? (
        <div className="fin-ov-canvas fin-ov-state">Loading overview…</div>
      ) : error ? (
        <div className="fin-ov-canvas fin-ov-state" role="alert">
          <span>{error}</span>
          <button type="button" className="fin-ov-btn" onClick={handleRetry}>
            Retry
          </button>
        </div>
      ) : (
        <div className="fin-ov-canvas">
        <header className="fin-ov-header">
          <div>
            <h2>Overview</h2>
            <p>
              {summary.students_count} students · {summary.collection_rate}%
              collected
            </p>
          </div>
          <div className="fin-ov-actions">
            {yearOptions.length > 0 && (
              <SelectDropdown
                ariaLabel="Academic year"
                options={yearOptions}
                value={year}
                onChange={onYearChange}
                searchable={false}
              />
            )}
            <nav className="fin-ov-periods" aria-label="Period">
              {PERIODS.map((item) => (
                <button
                  key={item.key}
                  type="button"
                  className={item.key === period ? "is-active" : ""}
                  onClick={() => setPeriod(item.key)}
                >
                  {item.label}
                </button>
              ))}
            </nav>
            <button
              type="button"
              className="fin-ov-btn"
              onClick={onCollectFees}
            >
              <span>Collect fees</span>
              <i className="bi bi-arrow-right" aria-hidden="true" />
            </button>
          </div>
        </header>

        <div className="fin-ov-metrics">
          <div className="fin-ov-metric">
            <span className="fin-ov-metric-label">Total expected</span>
            <strong className="fin-ov-metric-value">
              {compact(summary.expected)}
            </strong>
            <span className="fin-ov-metric-foot">
              Across {summary.students_count} student accounts
            </span>
          </div>
          <div className="fin-ov-metric">
            <span className="fin-ov-metric-label">Total collected</span>
            <strong className="fin-ov-metric-value">
              {compact(summary.collected)}
            </strong>
            <span className="fin-ov-metric-foot">
              <i className="fin-ov-dot is-paid" aria-hidden="true" />
              {summary.collection_rate}% · {money(summary.today_collected)} today
            </span>
          </div>
          <div className="fin-ov-metric">
            <span className="fin-ov-metric-label">Remaining balance</span>
            <strong className="fin-ov-metric-value">
              {compact(summary.balance)}
            </strong>
            <span className="fin-ov-metric-foot">
              <i className="fin-ov-dot is-pending" aria-hidden="true" />
              {summary.due_accounts} students with balance due
            </span>
          </div>
          <div className="fin-ov-metric">
            <span className="fin-ov-metric-label">Transactions</span>
            <strong className="fin-ov-metric-value">
              {summary.transactions_count}
            </strong>
            <span className="fin-ov-metric-foot">
              {money(periodCollected)} in selected period
            </span>
          </div>
        </div>

        <section className="fin-ov-section">
          <header className="fin-ov-section-head">
            <div>
              <h3>Collection trend</h3>
              <p>{trend.subtitle}</p>
            </div>
            <div className="fin-ov-legend">
              <span>
                <i style={{ "--c": "var(--fin-blue)" }} />
                Collected <b>{money(periodCollected)}</b>
              </span>
            </div>
          </header>

          <div className="fin-ov-chart">
            <div className="fin-ov-yaxis" aria-hidden="true">
              <span>{compact(peak)}</span>
              <span>{compact(Math.round(peak / 2))}</span>
              <span>₹0</span>
            </div>
            <div
              className="fin-ov-plot"
              onMouseLeave={() => setHoverIndex(null)}
            >
              <svg viewBox="0 0 600 144" preserveAspectRatio="none">
                {[12, 74, 136].map((y) => (
                  <line key={y} x1="0" x2="600" y1={y} y2={y} />
                ))}
                <path
                  d={`${trendPath} L600 144 H0 Z`}
                  className="fin-ov-area"
                />
                <path d={trendPath} className="fin-ov-line" />
                {activeHover !== null && (
                  <line
                    x1={(activeHover / Math.max(1, count - 1)) * 600}
                    x2={(activeHover / Math.max(1, count - 1)) * 600}
                    y1="12"
                    y2="136"
                    className="fin-ov-cursor"
                  />
                )}
              </svg>

              <div className="fin-ov-hits">
                {trend.labels.map((label, i) => (
                  <div
                    key={label + i}
                    style={{ width: `${100 / count}%` }}
                    onMouseEnter={() => setHoverIndex(i)}
                  />
                ))}
              </div>

              {activeHover !== null && (
                <div
                  className="fin-ov-tooltip"
                  style={{
                    left: `${
                      count > 1
                        ? Math.min(
                            86,
                            Math.max(14, (activeHover / (count - 1)) * 100),
                          )
                        : 50
                    }%`,
                  }}
                >
                  <strong>{trend.labels[activeHover]}</strong>
                  <b>{money(trend.series[activeHover])}</b>
                </div>
              )}

              <div className="fin-ov-xaxis">
                {trend.labels.map((label, i) => {
                  const hide =
                    trend.labels.length > 14 &&
                    i !== 0 &&
                    i !== trend.labels.length - 1 &&
                    i % 5 !== 0;
                  return (
                    <span key={label + i} className={hide ? "is-hidden" : ""}>
                      {label}
                    </span>
                  );
                })}
              </div>
            </div>
          </div>
        </section>

        <div className="fin-ov-grid-3">
          <section className="fin-ov-section">
            <header className="fin-ov-section-head">
              <div>
                <h3>By payment mode</h3>
                <p>Share of collected fees</p>
              </div>
            </header>
            {totalByMode > 0 ? (
              <div className="fin-ov-donut-wrap">
                <div className="fin-ov-donut">
                  <svg viewBox="0 0 100 100" aria-hidden="true">
                    {byMode.map((item, i) => (
                      <circle
                        key={item.label}
                        cx="50"
                        cy="50"
                        r="42"
                        fill="none"
                        strokeWidth="10"
                        stroke={DONUT_COLORS[i % DONUT_COLORS.length]}
                        pathLength="100"
                        transform="rotate(-90 50 50)"
                        strokeDasharray={`${Math.max(1, (item.amount * 100) / totalByMode - 1.2)} 100`}
                        strokeDashoffset={
                          (-byMode
                            .slice(0, i)
                            .reduce((s, x) => s + x.amount, 0) *
                            100) /
                          totalByMode
                        }
                      />
                    ))}
                  </svg>
                  <div className="fin-ov-donut-center">
                    <strong>{compact(totalByMode)}</strong>
                    <span>collected</span>
                  </div>
                </div>
                <ul className="fin-ov-legend-list">
                  {byMode.map((item, i) => (
                    <li key={item.label}>
                      <i
                        style={{
                          "--c": DONUT_COLORS[i % DONUT_COLORS.length],
                        }}
                      />
                      <span>{item.label}</span>
                      <b>{compact(item.amount)}</b>
                    </li>
                  ))}
                </ul>
              </div>
            ) : (
              <p className="fin-ov-empty">No payments recorded yet.</p>
            )}
          </section>

          <section className="fin-ov-section">
            <header className="fin-ov-section-head">
              <div>
                <h3>Collection by class</h3>
                <p>Top 5 classes by collected amount</p>
              </div>
            </header>
            <ul className="fin-ov-bars">
              {topClasses.map((item) => (
                <li key={item.class_id}>
                  <div className="fin-ov-bar-meta">
                    <span>{item.label}</span>
                    <b>
                      {compact(item.paid)} ({item.rate}%)
                    </b>
                  </div>
                  <div className="fin-ov-bar-track">
                    <span
                      className="fin-ov-bar-fill is-partial"
                      style={{ width: `${item.rate}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section className="fin-ov-section">
            <header className="fin-ov-section-head">
              <div>
                <h3>Account status</h3>
                <p>Student fee completion</p>
              </div>
            </header>
            <ul className="fin-ov-bars">
              {statusRows.map((item) => (
                <li key={item.key}>
                  <div className="fin-ov-bar-meta">
                    <span>
                      <i
                        className={`fin-ov-dot ${item.tone}`}
                        aria-hidden="true"
                      />
                      {item.label}
                    </span>
                    <b>{item.count}</b>
                  </div>
                  <div className="fin-ov-bar-track">
                    <span
                      className={`fin-ov-bar-fill ${item.tone}`}
                      style={{
                        width: `${
                          summary.students_count
                            ? Math.round(
                                (item.count / summary.students_count) * 100,
                              )
                            : 0
                        }%`,
                      }}
                    />
                  </div>
                </li>
              ))}
            </ul>
            <div className="fin-ov-pairs">
              <div>
                <span>Paid</span>
                <strong>{statusCounts.Paid}</strong>
              </div>
              <div>
                <span>Partial</span>
                <strong>{statusCounts.Partial}</strong>
              </div>
              <div>
                <span>Pending</span>
                <strong>{statusCounts.Pending}</strong>
              </div>
            </div>
          </section>
        </div>

        <section className="fin-ov-section">
          <header className="fin-ov-section-head">
            <div>
              <h3>Recent transactions</h3>
              <p>Latest 5 fee payments</p>
            </div>
            {transactions.length > 0 && (
              <button
                type="button"
                className="fin-ov-link"
                onClick={onViewTransactions}
              >
                See all ({transactions.length})
              </button>
            )}
          </header>

          {recentTxs.length ? (
            <ul className="fin-ov-rows">
              {recentTxs.map((tx) => (
                <li key={tx.id}>
                  <button
                    type="button"
                    className="fin-ov-row-btn"
                    onClick={() => onOpenReceipt(tx)}
                  >
                    <i className="fin-ov-dot is-paid" aria-hidden="true" />
                    <div className="fin-ov-row-main">
                      <strong>
                        {tx.student} · {tx.admission}
                      </strong>
                      <span>
                        {tx.grade} · {tx.section} · {tx.mode}
                        {tx.reference ? ` · ${tx.reference}` : ""}
                      </span>
                    </div>
                    <span className="fin-ov-row-amount">
                      +{money(tx.amount)}
                    </span>
                    <span className="fin-ov-row-date">
                      {new Date(`${tx.date}T00:00:00`).toLocaleDateString(
                        "en-IN",
                        { day: "numeric", month: "short" },
                      )}
                    </span>
                    <i
                      className="bi bi-chevron-right fin-ov-row-chevron"
                      aria-hidden="true"
                    />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="fin-ov-empty">No transactions recorded yet.</p>
          )}
        </section>
      </div>
      )}
    </div>
  );
}

export default OverviewTab;
