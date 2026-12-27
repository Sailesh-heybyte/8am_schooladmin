import { useState } from "react";

import { compact, money } from "../overviewData.js";

function Trend({ items, collections }) {
  // State management
  const [active, setActive] = useState(null);

  // Data processing
  const series = collections ? ["paid"] : ["expected", "paid"];
  const peak = Math.max(
    1,
    ...items.flatMap((item) => series.map((key) => item[key])),
  );
  const step = 10 ** Math.floor(Math.log10(peak / 3));
  const interval = Math.ceil(peak / 3 / step) * step;
  const scale = interval * 3;
  const single = items.length === 1;
  const stride = Math.ceil(items.length / 8);

  const x = (index) => (single ? 50 : (index / (items.length - 1)) * 100);
  const y = (value) => 100 - (value / scale) * 92;
  const line = (key) =>
    items
      .map((item, index) => {
        if (single) return `M0 ${y(item[key])} H100`;
        if (!index) return `M0 ${y(item[key])}`;
        const mid = x(index - 0.5);
        return `C${mid} ${y(items[index - 1][key])} ${mid} ${y(item[key])} ${x(
          index,
        )} ${y(item[key])}`;
      })
      .join(" ");

  // Event handlers
  const handleKeyDown = (event) => {
    if (event.key === "Escape") setActive(null);
  };

  // UI rendering
  if (!items.length) return <p>No collection trends for this period.</p>;

  return (
    <div className="finance-trend">
      <div className="finance-legend">
        {series.map((key) => (
          <span key={key}>
            <i className={key} />
            {key === "expected" ? "Expected" : "Collected"}
          </span>
        ))}
      </div>
      <div className="finance-plot" onMouseLeave={() => setActive(null)}>
        {[0, 1, 2, 3].map((level) => (
          <span
            className="finance-axis"
            key={level}
            style={{ top: y(level * interval) + "%" }}
          >
            {compact(level * interval)}
          </span>
        ))}
        <svg
          viewBox="0 0 100 100"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          {[8, 38.66, 69.33, 100].map((level) => (
            <line key={level} x2="100" y1={level} y2={level} />
          ))}
          <path className="area" d={line("paid") + " L100 100 H0 Z"} />
          {series.map((key) => (
            <path key={key} d={line(key)} className={key} />
          ))}
        </svg>
        {items.map((item, index) => (
          <button
            type="button"
            key={index}
            style={{
              left: x(index) + "%",
              width: single
                ? "100%"
                : (index === 0 || index === items.length - 1 ? 50 : 100) /
                    (items.length - 1) +
                  "%",
            }}
            onMouseEnter={() => setActive(index)}
            onFocus={() => setActive(index)}
            onClick={() => setActive(index)}
            onBlur={() => setActive(null)}
            onKeyDown={handleKeyDown}
            aria-label={`${item.label}, ${
              collections ? "" : "expected " + money(item.expected) + ", "
            }collected ${money(item.paid)}`}
          >
            {index % stride === 0 && (
              <span className="tick" title={item.label}>
                {item.label}
              </span>
            )}
            {active === index && (
              <>
                {series.map((key) => (
                  <i
                    key={key}
                    className={key}
                    style={{ top: y(item[key]) + "%" }}
                  />
                ))}
                <span
                  className="finance-tooltip"
                  style={{ transform: `translateX(-${x(index)}%)` }}
                >
                  <b>{item.label}</b>
                  {!collections && (
                    <span>
                      Expected <strong>{money(item.expected)}</strong>
                    </span>
                  )}
                  <span>
                    Collected <strong>{money(item.paid)}</strong>
                  </span>
                </span>
              </>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

export default Trend;
