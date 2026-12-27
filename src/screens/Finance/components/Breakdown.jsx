import { useState } from "react";

import DashboardCard from "./DashboardCard.jsx";

import { compact, money } from "../overviewData.js";

function Breakdown({ title, items, records, group, open }) {
  // State management
  const [pageStart, setStart] = useState(0);

  // Data processing
  const start = pageStart < items.length ? pageStart : 0;
  const visible = items.slice(start, start + 5);
  const byClass = group === "grade";
  const noun = byClass ? "classes" : "fee types";
  const highest = Math.max(1, ...items.map((item) => item.paid));

  // Event handlers
  const handlePrevious = () => setStart(start - 5);
  const handleNext = () => setStart(start + 5);

  // UI rendering
  return (
    <DashboardCard title={title} onExpand={() => open(title, records)}>
      <div className="finance-bars">
        {!items.length && <p>No records in this period.</p>}
        {visible.map((item) => (
          <button
            type="button"
            key={item.group}
            onClick={() => open(item.label, item.group)}
            title={
              byClass
                ? money(item.paid) + " of " + money(item.expected)
                : money(item.paid)
            }
          >
            <div title={item.label}>{item.label}</div>
            <span>
              <i
                style={{
                  width:
                    (byClass
                      ? Math.min(item.rate, 100)
                      : (item.paid / highest) * 100) + "%",
                }}
              />
            </span>
            <strong>{byClass ? item.rate + "%" : compact(item.paid)}</strong>
          </button>
        ))}
      </div>
      {items.length > 5 && (
        <div className="finance-class-pages">
          <span aria-live="polite">
            {start + 1}–{start + visible.length} of {items.length} {noun}
          </span>
          <button
            type="button"
            aria-label={"Previous " + noun}
            disabled={!start}
            onClick={handlePrevious}
          >
            <i className="bi bi-chevron-left" />
          </button>
          <button
            type="button"
            aria-label={"Next " + noun}
            disabled={start + 5 >= items.length}
            onClick={handleNext}
          >
            <i className="bi bi-chevron-right" />
          </button>
        </div>
      )}
    </DashboardCard>
  );
}

export default Breakdown;
