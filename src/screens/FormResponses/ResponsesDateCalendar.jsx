import { useState } from "react";

import { toYmd } from "./responseHelpers.js";

const CALENDAR_MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const CALENDAR_WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];

function ResponsesDateCalendar({ from, to, activeField, onSelect }) {
  // State management
  const [cursor, setCursor] = useState(() => {
    const selected = activeField === "to" ? to : from;
    const initial = selected ? new Date(`${selected}T00:00:00`) : new Date();
    return new Date(initial.getFullYear(), initial.getMonth(), 1);
  });

  // Data processing
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayYmd = toYmd(new Date());
  const cells = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];

  // UI rendering
  return (
    <div className="responses-calendar" role="dialog" aria-label="Choose date">
      <div className="responses-calendar-nav">
        <button
          type="button"
          aria-label="Previous month"
          onClick={() => setCursor(new Date(year, month - 1, 1))}
        >
          <i className="bi bi-chevron-left"></i>
        </button>
        <strong>
          {CALENDAR_MONTHS[month]} {year}
        </strong>
        <button
          type="button"
          aria-label="Next month"
          onClick={() => setCursor(new Date(year, month + 1, 1))}
        >
          <i className="bi bi-chevron-right"></i>
        </button>
      </div>
      <div className="responses-calendar-weekdays">
        {CALENDAR_WEEKDAYS.map((day, index) => (
          <span key={`${day}-${index}`}>{day}</span>
        ))}
      </div>
      <div className="responses-calendar-grid">
        {cells.map((day, index) => {
          if (!day) {
            return (
              <span
                key={`empty-${index}`}
                className="responses-calendar-empty"
              />
            );
          }
          const dateValue = `${year}-${String(month + 1).padStart(
            2,
            "0",
          )}-${String(day).padStart(2, "0")}`;
          const isStart = dateValue === from;
          const isEnd = dateValue === to;
          const inRange = Boolean(
            from && to && dateValue > from && dateValue < to,
          );
          return (
            <button
              type="button"
              key={dateValue}
              className={`responses-calendar-day${
                isStart || isEnd ? " is-selected" : ""
              }${inRange ? " is-in-range" : ""}${
                dateValue === todayYmd ? " is-today" : ""
              }`}
              onClick={() => onSelect(dateValue)}
            >
              {day}
            </button>
          );
        })}
      </div>
    </div>
  );
}

export default ResponsesDateCalendar;
