import { formatTimeLabel, pad2, parseTimeValue } from "./formHelpers.js";

function TimeChooser({ value, readOnly = false, onChange }) {
  // Data processing
  const parsed = parseTimeValue(value);
  const hasValue = Boolean(parsed);
  const hour12 = parsed ? parsed.hour24 % 12 || 12 : "";
  const minute = parsed ? parsed.minute : "";
  const period = parsed ? (parsed.hour24 >= 12 ? "PM" : "AM") : "";

  // Event handlers
  const commit = (nextHour12, nextMinute, nextPeriod) => {
    if (!nextHour12 || nextMinute === "" || !nextPeriod) return;
    let hour24 = Number(nextHour12) % 12;
    if (nextPeriod === "PM") hour24 += 12;
    onChange?.(`${pad2(hour24)}:${pad2(nextMinute)}`);
  };

  // UI rendering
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

export default TimeChooser;
