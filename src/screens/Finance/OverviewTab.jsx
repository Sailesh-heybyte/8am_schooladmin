import { useState, useEffect } from "react";

import OverviewCharts from "./OverviewCharts.jsx";
import OverviewRecords from "./OverviewRecords.jsx";
import Metrics from "./components/Metrics.jsx";

import { loadFinance, sample } from "../../api/finance.js";
import { shortDate } from "./overviewData.js";

import "./OverviewTab.scss";

function OverviewTab({ view, children }) {
  // State management
  const [filters, setFilters] = useState({});
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const [detail, setDetail] = useState(null);

  // Effects
  useEffect(() => {
    const controller = new AbortController();

    const loadOverview = async () => {
      try {
        const result = await loadFinance(filters, null, controller.signal);
        if (!controller.signal.aborted) setData(result);
      } catch {
        if (!controller.signal.aborted) setError(true);
      }
    };

    loadOverview();
    return () => controller.abort();
  }, [filters]);

  // Data processing
  const period = data?.period;
  const { year, span, offset } = period || {};
  const collections = view === "collections";
  const asOf = period
    ? shortDate.format(period.asOf) + " " + period.asOf.getFullYear()
    : "";

  // Event handlers
  const changePeriod = (next) => {
    setDetail(null);
    setData(null);
    setError(false);
    setFilters(next);
  };

  const handleRetry = () => changePeriod({ ...filters });
  const handleYearChange = (event) =>
    changePeriod({ year: event.target.value, span, offset: 0 });
  const handlePeriodChange = (event) =>
    changePeriod({ year, span: Number(event.target.value), offset: 0 });
  const handleClose = () => setDetail(null);

  const handleOpen = (title, group) =>
    setDetail({ title, group, filters: { year, span, offset } });

  // UI rendering
  if (!data)
    return (
      <section className="finance-content finance-message" role="status">
        {error ? (
          <>
            Unable to load Finance. <button onClick={handleRetry}>Retry</button>
          </>
        ) : (
          "Loading Finance…"
        )}
      </section>
    );

  return (
    <>
      <header className="finance-header">
        <div>
          <h2>Overview</h2>
          <p>
            {period.label}
            {sample
              ? " · Sample data"
              : " · Updated " +
                new Date(data.last_updated).toLocaleTimeString("en-IN")}
          </p>
        </div>
        <div className="finance-controls">
          <div className="finance-period">
            <button
              type="button"
              aria-label="Previous period"
              onClick={() => changePeriod(period.previous)}
              disabled={!period.previous}
            >
              <i className="bi bi-chevron-left" />
            </button>
            <select
              value={year}
              aria-label="Academic year"
              onChange={handleYearChange}
            >
              {data.academic_years.map(({ id, label }) => (
                <option key={id} value={id}>
                  {label}
                </option>
              ))}
            </select>
            <select
              value={span}
              aria-label="Period"
              onChange={handlePeriodChange}
            >
              {data.periods.map((item) => (
                <option key={item.span} value={item.span}>
                  {item.label}
                </option>
              ))}
            </select>
            <button
              type="button"
              aria-label="Next period"
              onClick={() => changePeriod(period.next)}
              disabled={!period.next}
            >
              <i className="bi bi-chevron-right" />
            </button>
          </div>
          {children}
        </div>
      </header>
      <section
        key={view}
        className="finance-content finance-overview"
        id="finance-content"
        aria-label={collections ? "Collections overview" : "Finance summary"}
      >
        {!data.summary.records ? (
          <div className="finance-message" role="status">
            No finance records for this period.
          </div>
        ) : (
          <>
            <Metrics data={data} collections={collections} open={handleOpen} />
            <OverviewCharts
              data={data}
              collections={collections}
              open={handleOpen}
            />
            <p className="finance-note">
              Fees include installments billed for the selected months ·
              Payments recorded through {asOf}
            </p>
          </>
        )}
      </section>
      {detail && <OverviewRecords detail={detail} onClose={handleClose} />}
    </>
  );
}

export default OverviewTab;
