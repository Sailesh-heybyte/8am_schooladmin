import { useState } from "react";

import DashboardCard from "./DashboardCard.jsx";

import { money, shortDate, total } from "../overviewData.js";

function Schedule({ days, open }) {
  // State management
  const [active, setActive] = useState(null);

  // Data processing
  const max = Math.max(1, ...days.map((day) => day.amount));
  const selected = days[active];
  const range = !days.length
    ? ""
    : days.length === 1
    ? shortDate.format(days[0].date)
    : shortDate.format(days[0].date) +
      " – " +
      shortDate.format(days.at(-1).date);

  // Event handlers
  const handleExpand = () => open("Dues · " + range, "upcoming");
  const handleDay = (date, group) =>
    open("Due on " + shortDate.format(date), group);

  // UI rendering
  if (!days.length)
    return (
      <DashboardCard title="Upcoming dues">
        <p>No upcoming dues.</p>
      </DashboardCard>
    );

  return (
    <DashboardCard title="Upcoming dues" onExpand={handleExpand}>
      <div className="finance-schedule">
        <div>{range}</div>
        <div className="finance-days">
          {days.map(({ date, group, amount }, index) => (
            <button
              key={+date}
              type="button"
              onMouseEnter={() => setActive(index)}
              onMouseLeave={() => setActive(null)}
              onFocus={() => setActive(index)}
              onBlur={() => setActive(null)}
              aria-label={
                shortDate.format(date) + ", " + money(amount) + " due"
              }
              onClick={() => handleDay(date, group)}
            >
              {date.toLocaleDateString("en-IN", { weekday: "narrow" })}
              <strong
                style={{ "--intensity": (amount / max) * 90 + 6 + "%" }}
                className={amount / max > 0.61 ? "dark" : ""}
              >
                {date.getDate()}
              </strong>
            </button>
          ))}
        </div>
        <div>
          <b>{money(selected ? selected.amount : total(days, "amount"))}</b> due{" "}
          {selected
            ? "on " + shortDate.format(selected.date)
            : days.length === 1
            ? "on " + range
            : "over " + days.length + " days"}
        </div>
      </div>
    </DashboardCard>
  );
}

export default Schedule;
