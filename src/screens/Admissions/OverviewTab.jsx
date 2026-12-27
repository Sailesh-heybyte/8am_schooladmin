import { useState } from "react";

import { TrendSection, SourceDonut } from "./OverviewCharts.jsx";

import { enquiryDay } from "../../mocks/admissions.js";
import { enquiryStatusLabel } from "../../api/enquiries.js";
import { formatYmd } from "./formatDate.js";
import { sum, percent } from "./admissionHelpers.js";
import { isThisWeek } from "../FormResponses/responseHelpers.js";

import "./OverviewTab.scss";

const PERIODS = [
  { key: "7d", label: "7 days" },
  { key: "30d", label: "30 days" },
  { key: "year", label: "This year" },
];

function OverviewTab({
  records,
  loading,
  error,
  onRetry,
  onViewEnquiries,
  open,
}) {
  const [period, setPeriod] = useState("30d");

  if (loading) {
    return (
      <div className="adm-overview">
        <div className="ov-canvas ov-state">Loading overview…</div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="adm-overview">
        <div className="ov-canvas ov-state" role="alert">
          <span>{error}</span>
          <button type="button" className="ov-btn" onClick={onRetry}>
            Retry
          </button>
        </div>
      </div>
    );
  }

  const today = enquiryDay(0);
  const year = today.slice(0, 4);
  const cutoff30 = enquiryDay(29);
  const cutoff7 = enquiryDay(6);

  const scoped = records.filter((row) => {
    if (period === "7d") return row.received >= cutoff7;
    if (period === "30d") return row.received >= cutoff30;
    return row.received.startsWith(year);
  });

  const hotCount = scoped.filter((row) => row.status === "hot").length;
  const coldCount = scoped.filter((row) => row.status === "cold").length;
  const deadCount = scoped.filter((row) => row.status === "dead").length;

  const todayCount = records.filter((row) => row.received === today).length;
  const weekCount = records.filter((row) =>
    isThisWeek(row.submittedAt),
  ).length;

  const buildDailySeries = (dayCount) => {
    const days = Array.from({ length: dayCount }, (_, i) =>
      enquiryDay(dayCount - 1 - i),
    );
    const labels = days.map((day) => {
      const date = new Date(day + "T12:00");
      return dayCount <= 7
        ? date.toLocaleDateString("en-GB", { weekday: "short" })
        : date.toLocaleDateString("en-GB", { day: "numeric", month: "short" });
    });
    const totalSeries = days.map(
      (day) => records.filter((row) => row.received === day).length,
    );
    const hotSeries = days.map(
      (day) =>
        records.filter((row) => row.received === day && row.status === "hot")
          .length,
    );
    return {
      labels,
      totalSeries,
      hotSeries,
      subtitle: `Received per day, last ${dayCount} days`,
    };
  };

  const buildMonthlySeries = () => {
    const labels = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(
      " ",
    );
    const yearRecords = records.filter((row) => row.received.startsWith(year));
    const totalSeries = labels.map(
      (_, i) =>
        yearRecords.filter((row) => Number(row.received.slice(5, 7)) === i + 1)
          .length,
    );
    const hotSeries = labels.map(
      (_, i) =>
        yearRecords.filter(
          (row) =>
            Number(row.received.slice(5, 7)) === i + 1 && row.status === "hot",
        ).length,
    );
    return {
      labels,
      totalSeries,
      hotSeries,
      subtitle: `Received per month, ${year}`,
    };
  };

  const trend =
    period === "7d"
      ? buildDailySeries(7)
      : period === "30d"
        ? buildDailySeries(30)
        : buildMonthlySeries();

  const sourceMap = new Map();
  scoped.forEach((row) => {
    const key = row.source || "Other";
    sourceMap.set(key, (sourceMap.get(key) || 0) + 1);
  });
  const sources = [...sourceMap.entries()].sort((a, b) => b[1] - a[1]);
  if (sources.length > 5) {
    sources.push(["Other", sum(sources.splice(4).map((item) => item[1]))]);
  }

  const gradeMap = new Map();
  scoped.forEach((row) => {
    const key = row.grade || "Unspecified";
    gradeMap.set(key, (gradeMap.get(key) || 0) + 1);
  });
  const classes = [...gradeMap.entries()].sort((a, b) => b[1] - a[1]);
  if (classes.length > 5) {
    classes.push(["Other", sum(classes.splice(4).map((item) => item[1]))]);
  }

  const todayDisplay = new Date().toLocaleDateString("en-GB", {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  const temperatureRows = [
    { key: "hot", label: "Hot Lead", count: hotCount, tone: "is-hot" },
    { key: "cold", label: "Cold Lead", count: coldCount, tone: "is-cold" },
    { key: "dead", label: "Dead Lead", count: deadCount, tone: "is-dead" },
  ];

  const recentRows = records.slice(0, 5);

  return (
    <div className="adm-overview">
      <div className="ov-canvas">
        <header className="ov-header">
          <div>
            <h2>Overview</h2>
            <p>{todayDisplay}</p>
          </div>
          <div className="ov-header-actions">
            <nav className="ov-periods" aria-label="Time period">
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
            {onViewEnquiries && (
              <button
                type="button"
                className="ov-btn"
                onClick={onViewEnquiries}
              >
                <span>View enquiries</span>
                <i className="bi bi-arrow-right" aria-hidden="true" />
              </button>
            )}
          </div>
        </header>

        <div className="ov-metrics">
          <div className="ov-metric">
            <span className="ov-metric-label">Total enquiries</span>
            <strong className="ov-metric-value">{scoped.length}</strong>
            <span className="ov-metric-foot">
              {todayCount} today · {weekCount} this week
            </span>
          </div>
          <div className="ov-metric">
            <span className="ov-metric-label">Hot leads</span>
            <strong className="ov-metric-value">{hotCount}</strong>
            <span className="ov-metric-foot">
              <i className="ov-dot is-hot" aria-hidden="true" />
              {percent(hotCount, scoped.length)}% of enquiries
            </span>
          </div>
          <div className="ov-metric">
            <span className="ov-metric-label">Cold leads</span>
            <strong className="ov-metric-value">{coldCount}</strong>
            <span className="ov-metric-foot">
              <i className="ov-dot is-cold" aria-hidden="true" />
              {percent(coldCount, scoped.length)}% of enquiries
            </span>
          </div>
          <div className="ov-metric">
            <span className="ov-metric-label">Dead leads</span>
            <strong className="ov-metric-value">{deadCount}</strong>
            <span className="ov-metric-foot">
              <i className="ov-dot is-dead" aria-hidden="true" />
              {percent(deadCount, scoped.length)}% of enquiries
            </span>
          </div>
        </div>

        <TrendSection {...trend} />

        <div className="ov-grid-3">
          <section className="ov-section">
            <header className="ov-section-head">
              <div>
                <h3>Lead temperature</h3>
                <p>Share across current enquiries</p>
              </div>
            </header>
            <div className="ov-bars">
              {temperatureRows.map((item) => (
                <div key={item.key} className="ov-bar-row">
                  <div className="ov-bar-meta">
                    <span>
                      <i className={`ov-dot ${item.tone}`} aria-hidden="true" />
                      {item.label}
                    </span>
                    <b>{item.count}</b>
                  </div>
                  <div className="ov-bar-track">
                    <span
                      className={`ov-bar-fill ${item.tone}`}
                      style={{
                        width: `${percent(item.count, scoped.length)}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
            <div className="ov-pairs">
              <div>
                <span>Hot rate</span>
                <strong>{percent(hotCount, scoped.length)}%</strong>
              </div>
              <div>
                <span>Today</span>
                <strong>{todayCount}</strong>
              </div>
              <div>
                <span>This week</span>
                <strong>{weekCount}</strong>
              </div>
            </div>
          </section>

          <section className="ov-section">
            <header className="ov-section-head">
              <div>
                <h3>Where enquiries come from</h3>
                <p>By source</p>
              </div>
            </header>
            <SourceDonut items={sources} total={scoped.length} />
          </section>

          <section className="ov-section">
            <header className="ov-section-head">
              <div>
                <h3>Top applying classes</h3>
                <p>{gradeMap.size} classes requested</p>
              </div>
            </header>
            {classes.length ? (
              <ul className="ov-class-list">
                {classes.map(([label, count]) => (
                  <li key={label}>
                    <div className="ov-class-main">
                      <span>{label}</span>
                      <b>{count}</b>
                    </div>
                    <div className="ov-bar-track">
                      <span
                        className="ov-bar-fill is-cold"
                        style={{ width: `${percent(count, scoped.length)}%` }}
                      />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="ov-empty-note">No class data yet.</p>
            )}
          </section>
        </div>

        <section className="ov-section">
          <header className="ov-section-head">
            <div>
              <h3>Recent enquiries</h3>
              <p>Latest 5 submissions across all sources</p>
            </div>
            {onViewEnquiries && records.length > 0 && (
              <button
                type="button"
                className="ov-link-btn"
                onClick={onViewEnquiries}
              >
                See all ({records.length})
              </button>
            )}
          </header>

          {recentRows.length ? (
            <ul className="ov-rows">
              {recentRows.map((row) => (
                <li key={row.id}>
                  <button
                    type="button"
                    className="ov-row-btn"
                    onClick={() => open(row, "Form Response")}
                  >
                    <i
                      className={`ov-dot is-${row.status}`}
                      aria-hidden="true"
                    />
                    <div className="ov-row-main">
                      <strong>
                        {row.student}
                        {row.grade ? ` · ${row.grade}` : ""}
                      </strong>
                      <span>
                        {row.source}
                        {row.phone ? ` · ${row.phone}` : ""}
                      </span>
                    </div>
                    <span className={`enq-status-pill is-${row.status}`}>
                      {enquiryStatusLabel(row.status)}
                    </span>
                    <span className="ov-row-date">
                      {row.received === today
                        ? "Today"
                        : formatYmd(row.received)}
                    </span>
                    <i
                      className="bi bi-chevron-right ov-row-chevron"
                      aria-hidden="true"
                    />
                  </button>
                </li>
              ))}
            </ul>
          ) : (
            <p className="ov-empty-note">No enquiries received yet.</p>
          )}
        </section>
      </div>
    </div>
  );
}

export default OverviewTab;
