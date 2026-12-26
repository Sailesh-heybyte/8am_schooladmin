import { useState } from "react";

function RatingStars({ max, value, readOnly = false, onChange }) {
  const [hover, setHover] = useState(0);

  const selected = Number(value) || 0;
  const shown = hover || selected;

  const handleRatingChange = (star) => {
    if (readOnly) return;
    onChange?.(selected === star ? "" : String(star));
  };

  return (
    <div className="rating-stars" role="radiogroup" aria-label="Rating">
      {Array.from({ length: max }, (_, index) => {
        const star = index + 1;
        return (
          <button
            type="button"
            key={star}
            className={`rating-star${star <= shown ? " is-active" : ""}`}
            disabled={readOnly}
            tabIndex={readOnly ? -1 : 0}
            aria-label={`${star} star${star > 1 ? "s" : ""}`}
            aria-checked={selected === star}
            role="radio"
            onMouseEnter={() => {
              if (!readOnly) setHover(star);
            }}
            onMouseLeave={() => setHover(0)}
            onClick={() => handleRatingChange(star)}
          >
            <i
              className={`bi ${star <= shown ? "bi-star-fill" : "bi-star"}`}
              aria-hidden="true"
            ></i>
          </button>
        );
      })}
    </div>
  );
}

function ScaleSlider({ min, max, value, readOnly = false, onChange }) {
  const hasValue = String(value ?? "").trim() !== "";
  const current = hasValue ? Number(value) : min;
  const progress = max === min ? 100 : ((current - min) / (max - min)) * 100;

  return (
    <div className={`scale-slider${hasValue ? " has-value" : ""}`}>
      <div className="scale-slider-value">{hasValue ? current : "–"}</div>
      <input
        className="scale-slider-input"
        type="range"
        min={min}
        max={max}
        step="1"
        value={current}
        disabled={readOnly}
        tabIndex={readOnly ? -1 : 0}
        style={{ "--scale-progress": `${progress}%` }}
        aria-label="Slider"
        onChange={(event) => onChange?.(event.target.value)}
      />
      <div className="scale-slider-labels">
        <span>{min}</span>
        <span>{max}</span>
      </div>
    </div>
  );
}

function ChoiceOption({ letter, label, selected, role, onToggle }) {
  return (
    <button
      type="button"
      role={role}
      aria-checked={selected}
      className={`typeform-choice-option${selected ? " is-selected" : ""}`}
      onClick={onToggle}
    >
      <span className="choice-key-badge" aria-hidden="true">
        {letter}
      </span>
      <span className="choice-label-text">{label}</span>
      <span className="choice-check-indicator" aria-hidden="true">
        {selected && <i className="bi bi-check-lg"></i>}
      </span>
    </button>
  );
}

export { RatingStars, ScaleSlider, ChoiceOption };
