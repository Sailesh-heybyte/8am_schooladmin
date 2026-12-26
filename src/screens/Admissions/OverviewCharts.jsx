import { sum } from "./admissionHelpers.js";

function Card({ span, title, subtitle, extra, children }) {
  return (
    <section style={{ "--span": span }}>
      <div className="ov-heading">
        <div>
          <h3>{title}</h3>
          {subtitle && <small>{subtitle}</small>}
        </div>
        {extra}
        <i aria-hidden="true" className="bi bi-arrow-up-right" />
      </div>
      {children}
    </section>
  );
}

function Trend({ daily, annual }) {
  const labels = daily ? ["Received", "Pending"] : ["Enquiries", "Joined"];
  const series = daily ? daily.series : annual;
  const months = daily
    ? daily.days.map((day) =>
        new Date(day + "T12:00").toLocaleDateString("en-GB", {
          weekday: "short",
        }),
      )
    : "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec"
        .split(" ")
        .slice(-series[0].length);
  const peak = Math.max(1, ...series.flat());

  function curve(values) {
    const step = 500 / (values.length - 1);
    const y = (i) => 144 - (values[i] * 136) / peak;
    return values.reduce((path, _, i) => {
      const mid = (i - 0.5) * step;
      return i
        ? path + ` C${mid} ${y(i - 1)} ${mid} ${y(i)} ${step * i} ${y(i)}`
        : "M0 " + y(0);
    }, "");
  }

  return (
    <Card
      span={daily ? 5 : 7}
      title={labels.join(" vs ")}
      extra={
        <div className="ov-key">
          {labels.map((label, i) => (
            <span key={label}>
              <em />
              {label} <b>{sum(series[i])}</b>
            </span>
          ))}
        </div>
      }
    >
      <div className="ov-plot">
        <svg
          viewBox="0 0 500 150"
          preserveAspectRatio="none"
          role="img"
          aria-label={months
            .map((m, i) => m + ": " + series[0][i] + " vs " + series[1][i])
            .join(", ")}
        >
          {[10, 77, 144].map((y) => (
            <line key={y} x2="500" y1={y} y2={y} />
          ))}
          <path
            d={curve(series[0]) + " L500 150 H0 Z"}
            fill="currentColor"
            opacity=".09"
          />
          {series.map((values, i) => (
            <path
              key={i}
              d={curve(values)}
              fill="none"
              stroke={i ? "var(--second)" : "currentColor"}
              strokeWidth="2"
              vectorEffect="non-scaling-stroke"
            />
          ))}
        </svg>
        <div>
          {months.map((m) => (
            <span key={m}>{m}</span>
          ))}
        </div>
      </div>
    </Card>
  );
}

function Gauge({ stats, percent, daily }) {
  return (
    <Card span={3} title={daily ? "Enquiries to leads" : "Conversion rate"}>
      <div className="ov-gauge">
        <svg viewBox="0 0 164 86" aria-hidden="true">
          {Array.from({ length: 41 }, (_, i) => (
            <line
              key={i}
              x1="5"
              x2="25"
              y1="80"
              y2="80"
              transform={`rotate(${i * 4.5} 82 80)`}
              stroke={i < percent * 0.41 ? "currentColor" : "var(--track)"}
              strokeWidth="2.4"
              strokeLinecap="round"
            />
          ))}
        </svg>
        <div>
          <strong>{percent}%</strong>
          {daily ? "converted" : "joined"}
        </div>
      </div>
      <div className="ov-stats">
        {stats.map(([name, value]) => (
          <div key={name}>
            {name}
            <b>{value}</b>
          </div>
        ))}
      </div>
    </Card>
  );
}

function Split({ items }) {
  const total = sum(items.map((item) => item[1]));

  return (
    <Card span={4} title="Class-wise split">
      <div className="ov-split">
        <div className="ov-ring">
          <svg viewBox="0 0 100 100" aria-hidden="true">
            {items.map(
              ([label, count], i) =>
                count > 0 && (
                  <circle
                    key={label}
                    cx="50"
                    cy="50"
                    r="44"
                    fill="none"
                    strokeWidth="10"
                    stroke={`var(--c${i})`}
                    pathLength="100"
                    transform="rotate(-90 50 50)"
                    strokeDasharray={`${(count * 100) / total - 1} 100`}
                    strokeDashoffset={
                      (-sum(items.slice(0, i).map((item) => item[1])) * 100) /
                      total
                    }
                  />
                ),
            )}
          </svg>
          <div>
            <b>{total}</b>joined
          </div>
        </div>
        <div>
          {items.map(([label, count], i) => (
            <span key={label}>
              <em style={{ background: `var(--c${i})` }} />
              {label}
              <b>{count}</b>
            </span>
          ))}
        </div>
      </div>
    </Card>
  );
}

export { Card, Trend, Gauge, Split };
