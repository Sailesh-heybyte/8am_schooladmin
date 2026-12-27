import { useState } from "react";

import DashboardCard from "./DashboardCard.jsx";

import { compact, money, total } from "../overviewData.js";

function PaymentModes({ data, open }) {
  // State management
  const [active, setActive] = useState(null);

  // Data processing
  const modes = data.payment_modes;
  const paid = total(modes, "paid");
  const selected = modes.find((item) => item.group === active);
  let offset = 0;
  const segments = [];
  for (const mode of modes) {
    const start = paid ? (offset / paid) * 100 : 0;
    const size = paid ? (mode.paid / paid) * 100 : 0;
    offset += mode.paid;
    segments.push({ mode, start, size });
  }

  // Event handlers
  const handleMode = (mode) => open(mode.label + " payments", mode.group);
  const color = (index) =>
    `var(--mode-${index},hsl(218 75% ${30 + ((index * 17) % 45)}%))`;

  // UI rendering
  return (
    <DashboardCard
      title="Payment modes"
      onExpand={() => open("Payment modes", "receipts")}
    >
      <div className="finance-modes">
        <div className="finance-ring">
          <svg viewBox="0 0 120 120" aria-hidden="true">
            <circle cx="60" cy="60" r="52" />
            {segments.map(({ mode, start, size }, index) => (
              <circle
                key={mode.group}
                cx="60"
                cy="60"
                r="52"
                pathLength="100"
                strokeDasharray={`${size * 0.984} 100`}
                strokeDashoffset={-start}
                style={{
                  stroke: color(index),
                  opacity: selected && selected !== mode ? 0.3 : 1,
                }}
                onMouseEnter={() => setActive(mode.group)}
                onMouseLeave={() => setActive(null)}
                onClick={() => handleMode(mode)}
              />
            ))}
          </svg>
          <strong>
            {selected && paid > 0
              ? Math.round((selected.paid / paid) * 100) + "%"
              : compact(paid)}
          </strong>
          <span title={selected?.label}>{selected?.label || "Collected"}</span>
        </div>
        <div className="finance-mode-list">
          {modes.map((mode, index) => (
            <button
              key={mode.group}
              type="button"
              onClick={() => handleMode(mode)}
              onMouseEnter={() => setActive(mode.group)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(mode.group)}
              onBlur={() => setActive(null)}
              title={mode.label + " · " + money(mode.paid)}
            >
              <i style={{ background: color(index) }} />
              <span>{mode.label}</span>
              <strong>{compact(mode.paid)}</strong>
            </button>
          ))}
          {!modes.length && <span>No payments yet</span>}
        </div>
      </div>
    </DashboardCard>
  );
}

export default PaymentModes;
