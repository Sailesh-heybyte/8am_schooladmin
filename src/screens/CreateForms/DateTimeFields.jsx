import { useEffect, useRef, useState } from "react";

import {
  WEEKDAYS,
  MONTHS,
  pad2,
  parseDateValue,
  parseTimeValue,
  formatDateInput,
  parseDateInput,
  maskDateInput,
  formatTimeLabel,
} from "./formHelpers.js";

function DateCalendar({ value, onChange }) {
  const [cursor, setCursor] = useState(
    () => parseDateValue(value) || new Date(),
  );

  const today = new Date();
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const cells = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];

  return (
    <div className="date-calendar" role="dialog" aria-label="Calendar">
      <div className="date-calendar-nav">
        <button
          type="button"
          aria-label="Previous month"
          onClick={() => setCursor(new Date(year, month - 1, 1))}
        >
          <i className="bi bi-chevron-left" aria-hidden="true"></i>
        </button>
        <strong>
          {MONTHS[month]} {year}
        </strong>
        <button
          type="button"
          aria-label="Next month"
          onClick={() => setCursor(new Date(year, month + 1, 1))}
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
        {cells.map((day, index) => {
          if (!day)
            return (
              <span key={`empty-${index}`} className="date-calendar-empty" />
            );
          const dateValue = `${year}-${pad2(month + 1)}-${pad2(day)}`;
          const isSelected = value === dateValue;
          const isToday =
            today.getFullYear() === year &&
            today.getMonth() === month &&
            today.getDate() === day;

          return (
            <button
              type="button"
              key={dateValue}
              className={`date-calendar-day${isSelected ? " is-selected" : ""}${
                isToday ? " is-today" : ""
              }`}
              aria-pressed={isSelected}
              onClick={() => onChange?.(dateValue)}
            >
              {day}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function DatePicker({ value, onChange }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(() => formatDateInput(value));

  const rootRef = useRef(null);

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

  const shown = formatDateInput(value);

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
          <DateCalendar value={value} onChange={chooseDate} />
        </div>
      )}
    </div>
  );
}

function TimeChooser({ value, readOnly = false, onChange }) {
  const parsed = parseTimeValue(value);
  const hasValue = Boolean(parsed);
  const hour12 = parsed ? parsed.hour24 % 12 || 12 : "";
  const minute = parsed ? parsed.minute : "";
  const period = parsed ? (parsed.hour24 >= 12 ? "PM" : "AM") : "";

  const commit = (nextHour12, nextMinute, nextPeriod) => {
    if (!nextHour12 || nextMinute === "" || !nextPeriod) return;
    let hour24 = Number(nextHour12) % 12;
    if (nextPeriod === "PM") hour24 += 12;
    onChange?.(`${pad2(hour24)}:${pad2(nextMinute)}`);
  };

  return (
    <div className={`time-chooser${hasValue ? " has-value" : ""}`}>
      <div className="time-chooser-value">
        {hasValue ? formatTimeLabel(value) : "Choose a time"}
      </div>
      <div className="time-chooser-controls">
        <label>
          Hour
          <select
            value={hour12}
            disabled={readOnly}
            tabIndex={readOnly ? -1 : 0}
            aria-label="Hour"
            onChange={(event) =>
              commit(
                event.target.value,
                minute === "" ? 0 : minute,
                period || "AM",
              )
            }
          >
            <option value="">--</option>
            {Array.from({ length: 12 }, (_, index) => index + 1).map((hour) => (
              <option key={hour} value={hour}>
                {pad2(hour)}
              </option>
            ))}
          </select>
        </label>
        <span className="time-chooser-colon" aria-hidden="true">
          :
        </span>
        <label>
          Minute
          <select
            value={minute}
            disabled={readOnly}
            tabIndex={readOnly ? -1 : 0}
            aria-label="Minute"
            onChange={(event) =>
              commit(hour12 || 12, event.target.value, period || "AM")
            }
          >
            <option value="">--</option>
            {Array.from({ length: 60 }, (_, index) => index).map((item) => (
              <option key={item} value={item}>
                {pad2(item)}
              </option>
            ))}
          </select>
        </label>
        <div className="time-chooser-period" role="group" aria-label="AM or PM">
          {["AM", "PM"].map((item) => (
            <button
              type="button"
              key={item}
              className={period === item ? "is-active" : ""}
              disabled={readOnly}
              tabIndex={readOnly ? -1 : 0}
              onClick={() =>
                commit(hour12 || 12, minute === "" ? 0 : minute, item)
              }
            >
              {item}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

export { DatePicker, TimeChooser };
