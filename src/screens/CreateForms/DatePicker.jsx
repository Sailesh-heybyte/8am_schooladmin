import { useEffect, useRef, useState } from "react";

import {
  MONTHS,
  WEEKDAYS,
  formatDateInput,
  maskDateInput,
  pad2,
  parseDateInput,
  parseDateValue,
} from "./formHelpers.js";

function DatePicker({ value, onChange }) {
  // State management
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(() => formatDateInput(value));
  const [cursor, setCursor] = useState(
    () => parseDateValue(value) || new Date(),
  );

  const rootRef = useRef(null);

  // Effects
  useEffect(() => {
    if (!open) return undefined;

    const closeOnOutside = (event) => {
      if (!rootRef.current?.contains(event.target)) setOpen(false);
    };
    const closeOnEscape = (event) => {
      if (event.key === "Escape") setOpen(false);
    };

    document.addEventListener("mousedown", closeOnOutside);
    document.addEventListener("keydown", closeOnEscape);
    return () => {
      document.removeEventListener("mousedown", closeOnOutside);
      document.removeEventListener("keydown", closeOnEscape);
    };
  }, [open]);

  // Data processing
  const shown = formatDateInput(value);
  const today = new Date();
  const calYear = cursor.getFullYear();
  const calMonth = cursor.getMonth();
  const firstWeekday = new Date(calYear, calMonth, 1).getDay();
  const daysInMonth = new Date(calYear, calMonth + 1, 0).getDate();
  const calendarCells = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];

  // Event handlers
  const commitDraft = (text) => {
    const nextValue = parseDateInput(text);
    if (!text.trim()) {
      onChange?.("");
      setDraft("");
      return;
    }
    if (nextValue) {
      onChange?.(nextValue);
      setDraft(formatDateInput(nextValue));
      return;
    }
    setDraft(shown);
  };

  const chooseDate = (nextValue) => {
    onChange?.(nextValue);
    setDraft(formatDateInput(nextValue));
    setOpen(false);
  };

  // UI rendering
  return (
    <div
      className={`date-picker-field${open ? " is-open" : ""}`}
      ref={rootRef}
      onClick={(event) => event.stopPropagation()}
    >
      <div className="date-picker-control">
        <input
          className="date-picker-input"
          type="text"
          inputMode="numeric"
          value={draft}
          placeholder="DD/MM/YYYY"
          aria-label="Date"
          onFocus={() => setDraft(shown)}
          onChange={(event) => setDraft(maskDateInput(event.target.value))}
          onBlur={(event) => commitDraft(event.target.value)}
        />
        <button
          type="button"
          className="date-picker-icon"
          aria-label="Open calendar"
          aria-expanded={open}
          onMouseDown={(event) => event.preventDefault()}
          onClick={() => setOpen((current) => !current)}
        >
          <i className="bi bi-calendar3" aria-hidden="true"></i>
        </button>
      </div>
      {open && (
        <div className="date-calendar-dropdown">
          <div className="date-calendar" role="dialog" aria-label="Calendar">
            <div className="date-calendar-nav">
              <button
                type="button"
                aria-label="Previous month"
                onClick={() => setCursor(new Date(calYear, calMonth - 1, 1))}
              >
                <i className="bi bi-chevron-left" aria-hidden="true"></i>
              </button>
              <strong>
                {MONTHS[calMonth]} {calYear}
              </strong>
              <button
                type="button"
                aria-label="Next month"
                onClick={() => setCursor(new Date(calYear, calMonth + 1, 1))}
              >
                <i className="bi bi-chevron-right" aria-hidden="true"></i>
              </button>
            </div>
            <div className="date-calendar-weekdays">
              {WEEKDAYS.map((day, index) => (
                <span key={`${day}-${index}`}>{day}</span>
              ))}
            </div>
            <div className="date-calendar-grid">
              {calendarCells.map((day, index) => {
                if (!day) {
                  return (
                    <span
                      key={`empty-${index}`}
                      className="date-calendar-empty"
                    />
                  );
                }
                const dateValue = `${calYear}-${pad2(calMonth + 1)}-${pad2(
                  day,
                )}`;
                const isSelected = value === dateValue;
                const isToday =
                  today.getFullYear() === calYear &&
                  today.getMonth() === calMonth &&
                  today.getDate() === day;

                return (
                  <button
                    type="button"
                    key={dateValue}
                    className={`date-calendar-day${
                      isSelected ? " is-selected" : ""
                    }${isToday ? " is-today" : ""}`}
                    aria-pressed={isSelected}
                    onClick={() => chooseDate(dateValue)}
                  >
                    {day}
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export default DatePicker;
