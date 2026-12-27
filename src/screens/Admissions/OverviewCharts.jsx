import { useState } from "react";
import { sum } from "./admissionHelpers.js";

const DONUT_COLORS = [
  "var(--ov-blue)",
  "var(--ov-navy)",
  "var(--ov-orange)",
  "var(--ov-green)",
  "var(--ov-muted)",
];

function TrendSection({ labels, totalSeries, hotSeries, subtitle }) {
  const [hoverIndex, setHoverIndex] = useState(null);

  const count = Math.max(1, labels.length);
  const peak = Math.max(1, ...totalSeries, ...hotSeries);

  const buildPath = (values) => {
    if (values.length === 1) return `M0 ${136 - (values[0] * 124) / peak}`;
    const step = 600 / (values.length - 1);
    const y = (i) => 136 - (values[i] * 124) / peak;
    return values.reduce((path, _, i) => {
      const mid = (i - 0.5) * step;
      return i
        ? `${path} C${mid} ${y(i - 1)} ${mid} ${y(i)} ${step * i} ${y(i)}`
        : `M0 ${y(0)}`;
    }, "");
  };

  const totalPath = buildPath(totalSeries);
  const hotPath = buildPath(hotSeries);
  const stepWidth = 100 / count;

  const activeIndex =
    hoverIndex !== null && hoverIndex < labels.length ? hoverIndex : null;

  return (
    <section className="ov-section">
      <header className="ov-section-head">
        <div>
          <h3>Enquiry trend</h3>
          <p>{subtitle}</p>
        </div>
        <div className="ov-legend">
          <span>
            <i style={{ "--c": "var(--ov-blue)" }} />
            All enquiries <b>{sum(totalSeries)}</b>
          </span>
          <span>
            <i className="is-dashed" style={{ "--c": "var(--ov-orange)" }} />
            Hot leads <b>{sum(hotSeries)}</b>
          </span>
        </div>
      </header>

      <div className="ov-chart">
        <div className="ov-yaxis" aria-hidden="true">
          <span>{peak}</span>
          <span>{Math.round(peak / 2)}</span>
          <span>0</span>
        </div>
        <div
          className="ov-plot-area"
          onMouseLeave={() => setHoverIndex(null)}
        >
          <svg
            viewBox="0 0 600 144"
            preserveAspectRatio="none"
            role="img"
            aria-label={labels
              .map((label, i) => `${label}: ${totalSeries[i]} enquiries`)
              .join(", ")}
          >
            {[12, 74, 136].map((y) => (
              <line key={y} x1="0" x2="600" y1={y} y2={y} />
            ))}
            <path
              d={`${totalPath} L600 144 H0 Z`}
              className="ov-area-fill"
            />
            <path d={totalPath} className="ov-line-total" />
            <path d={hotPath} className="ov-line-hot" />
            {activeIndex !== null && (
              <line
                x1={(activeIndex / Math.max(1, count - 1)) * 600}
                x2={(activeIndex / Math.max(1, count - 1)) * 600}
                y1="12"
                y2="136"
                className="ov-cursor-line"
              />
            )}
          </svg>

          <div className="ov-hit-grid">
            {labels.map((label, i) => (
              <div
                key={label + i}
                className="ov-hit-col"
                style={{ width: `${stepWidth}%` }}
                onMouseEnter={() => setHoverIndex(i)}
              />
            ))}
          </div>

          {activeIndex !== null && (
            <div
              className="ov-tooltip"
              style={{
                left: `${
                  count > 1
                    ? Math.min(86, Math.max(14, (activeIndex / (count - 1)) * 100))
                    : 50
                }%`,
              }}
            >
              <strong>{labels[activeIndex]}</strong>
              <span>
                <em>All</em>
                <b>{totalSeries[activeIndex]}</b>
              </span>
              <span>
                <em>Hot</em>
                <b>{hotSeries[activeIndex]}</b>
              </span>
            </div>
          )}

          <div className="ov-xaxis">
            {labels.map((label, i) => {
              const hide =
                labels.length > 14 &&
                i !== 0 &&
                i !== labels.length - 1 &&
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
  );
}

function SourceDonut({ items, total }) {
  return (
    <div className="ov-donut-wrap">
      {total > 0 ? (
        <>
          <div className="ov-donut">
            <svg viewBox="0 0 100 100" aria-hidden="true">
              {items.map(
                ([label, count], i) =>
                  count > 0 && (
                    <circle
                      key={label}
                      cx="50"
                      cy="50"
                      r="42"
                      fill="none"
                      strokeWidth="10"
                      stroke={DONUT_COLORS[i % DONUT_COLORS.length]}
                      pathLength="100"
                      transform="rotate(-90 50 50)"
                      strokeDasharray={`${Math.max(1, (count * 100) / total - 1.2)} 100`}
                      strokeDashoffset={
                        (-sum(items.slice(0, i).map((item) => item[1])) * 100) /
                        total
                      }
                    />
                  ),
              )}
            </svg>
            <div className="ov-donut-center">
              <strong>{total}</strong>
              <span>total</span>
            </div>
          </div>
          <ul className="ov-legend-list">
            {items.map(([label, count], i) => (
              <li key={label}>
                <i
                  style={{
                    "--c": DONUT_COLORS[i % DONUT_COLORS.length],
                  }}
                />
                <span>{label}</span>
                <b>{count}</b>
              </li>
            ))}
          </ul>
        </>
      ) : (
        <p className="ov-empty-note">No enquiries in this period.</p>
      )}
    </div>
  );
}

export { TrendSection, SourceDonut };
