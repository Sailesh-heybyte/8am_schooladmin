import { useState } from "react";

import FormImage from "./FormImage.jsx";
import DatePicker from "./DatePicker.jsx";
import TimeChooser from "./TimeChooser.jsx";

import { getDefaultPlaceholder } from "../../mocks/forms.js";
import {
  PHONE_DIGIT_COUNT,
  getOptionLetter,
  getScaleBounds,
  sanitizePhoneValue,
} from "./formHelpers.js";

const FILL_CHOICE_TYPES = new Set(["multiple_choice", "dropdown"]);

function FormQuestionInput({
  field,
  value,
  preview,
  onChange,
  onError,
}) {
  // State management
  const [hoverRating, setHoverRating] = useState(0);

  // Event handlers
  const handleTextAreaChange = (event) => {
    event.target.style.height = "auto";
    event.target.style.height = `${event.target.scrollHeight}px`;
    onChange(event.target.value);
  };

  const handlePhoneChange = (event) => {
    const nextValue = sanitizePhoneValue(event.target.value);
    event.target.value = nextValue;
    onChange(nextValue);
  };

  const handleChoiceToggle = (selected, option) => {
    onChange(
      selected.includes(option)
        ? selected.filter((item) => item !== option)
        : [...selected, option],
    );
  };

  const handleRemoveFile = (files, index) => {
    onChange(files.filter((_, fileIndex) => fileIndex !== index));
  };

  const handleFileChange = (event, files) => {
    const picked = Array.from(event.target.files || []);
    const maxBytes = Number(field.fileMaxSizeMb) * 1024 * 1024;
    const tooBig = picked.find((file) => file.size > maxBytes);
    if (tooBig) {
      onError(`Each file must be ${field.fileMaxSizeMb} MB or smaller`);
      event.target.value = "";
      return;
    }
    const nextFiles =
      field.fileMaxCount === 1
        ? picked.slice(0, 1)
        : [...files, ...picked].slice(0, field.fileMaxCount);
    onChange(nextFiles);
    event.target.value = "";
  };

  // Data processing
  let control;

  if (field.type === "image") {
    control = !field.imageSrc && !preview ? null : <FormImage field={field} />;
  } else if (field.type === "paragraph") {
    control = (
      <textarea
        className="typeform-input typeform-textarea"
        rows={1}
        value={value ?? ""}
        placeholder={field.placeholder || getDefaultPlaceholder(field.type)}
        onChange={handleTextAreaChange}
      />
    );
  } else if (field.type === "date") {
    control = <DatePicker value={value ?? ""} onChange={onChange} />;
  } else if (field.type === "time") {
    control = <TimeChooser value={value ?? ""} onChange={onChange} />;
  } else if (field.type === "phone") {
    control = (
      <input
        className="typeform-input"
        type="tel"
        inputMode="numeric"
        autoComplete="tel"
        maxLength={PHONE_DIGIT_COUNT}
        value={sanitizePhoneValue(value)}
        placeholder={field.placeholder || getDefaultPlaceholder(field.type)}
        onChange={handlePhoneChange}
      />
    );
  } else if (field.type === "number") {
    control = (
      <input
        className="typeform-input"
        type="number"
        value={value ?? ""}
        placeholder={field.placeholder || getDefaultPlaceholder(field.type)}
        onChange={(event) => onChange(event.target.value)}
      />
    );
  } else if (field.admissionKey && field.type === "dropdown") {
    control = (
      <select
        className="typeform-input"
        aria-label={field.label}
        value={value || ""}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">Select {field.label.toLowerCase()}</option>
        {field.options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    );
  } else if (FILL_CHOICE_TYPES.has(field.type) || field.type === "checkboxes") {
    const isMultiChoice = field.type === "checkboxes";
    const selectedChoices =
      isMultiChoice && Array.isArray(value) ? value : [];
    control = (
      <div
        className="choices-stack"
        role={isMultiChoice ? "group" : "radiogroup"}
        aria-label={field.label}
      >
        {field.options.map((option, index) => {
          const selected = isMultiChoice
            ? selectedChoices.includes(option)
            : value === option;
          return (
            <button
              key={`${field.id}-${option}`}
              type="button"
              role={isMultiChoice ? "checkbox" : "radio"}
              aria-checked={selected}
              className={`typeform-choice-option${
                selected ? " is-selected" : ""
              }`}
              onClick={() =>
                isMultiChoice
                  ? handleChoiceToggle(selectedChoices, option)
                  : onChange(selected ? "" : option)
              }
            >
              <span className="choice-key-badge" aria-hidden="true">
                {getOptionLetter(index)}
              </span>
              <span className="choice-label-text">{option}</span>
              <span className="choice-check-indicator" aria-hidden="true">
                {selected && <i className="bi bi-check-lg"></i>}
              </span>
            </button>
          );
        })}
      </div>
    );
  } else if (field.type === "rating") {
    const { max } = getScaleBounds(field);
    const selectedRating = Number(value) || 0;
    const shownRating = hoverRating || selectedRating;
    control = (
      <div className="scale-stack">
        <div className="rating-stars" role="radiogroup" aria-label="Rating">
          {Array.from({ length: max }, (_, index) => {
            const star = index + 1;
            return (
              <button
                type="button"
                key={star}
                className={`rating-star${
                  star <= shownRating ? " is-active" : ""
                }`}
                aria-label={`${star} star${star > 1 ? "s" : ""}`}
                aria-checked={selectedRating === star}
                role="radio"
                onMouseEnter={() => setHoverRating(star)}
                onMouseLeave={() => setHoverRating(0)}
                onClick={() =>
                  onChange?.(selectedRating === star ? "" : String(star))
                }
              >
                <i
                  className={`bi ${
                    star <= shownRating ? "bi-star-fill" : "bi-star"
                  }`}
                  aria-hidden="true"
                ></i>
              </button>
            );
          })}
        </div>
      </div>
    );
  } else if (field.type === "linear_scale") {
    const { min, max } = getScaleBounds(field);
    const hasValue = String(value ?? "").trim() !== "";
    const current = hasValue ? Number(value) : min;
    const progress =
      max === min ? 100 : ((current - min) / (max - min)) * 100;
    control = (
      <div className="scale-stack">
        <div className={`scale-slider${hasValue ? " has-value" : ""}`}>
          <div className="scale-slider-value">{hasValue ? current : "–"}</div>
          <input
            className="scale-slider-input"
            type="range"
            min={min}
            max={max}
            step="1"
            value={current}
            style={{ "--scale-progress": `${progress}%` }}
            aria-label="Slider"
            onChange={(event) => onChange?.(event.target.value)}
          />
          <div className="scale-slider-labels">
            <span>{min}</span>
            <span>{max}</span>
          </div>
        </div>
      </div>
    );
  } else if (field.type === "file_upload") {
    const files = Array.isArray(value) ? value : [];
    control = (
      <div className="file-upload-field">
        {files.map((file, index) => (
          <div className="selected-file-card" key={`${file.name}-${index}`}>
            <div className="selected-file-icon" aria-hidden="true">
              <i className="bi bi-file-earmark-text"></i>
            </div>
            <div className="selected-file-meta">
              <strong>{file.name}</strong>
              <span>{Math.max(1, Math.round(file.size / 1024))} KB</span>
            </div>
            <button
              type="button"
              className="remove-file-btn"
              onClick={() => handleRemoveFile(files, index)}
              aria-label={`Remove ${file.name}`}
            >
              <i className="bi bi-x-lg"></i>
            </button>
          </div>
        ))}
        {files.length < field.fileMaxCount && (
          <label className="file-dropzone">
            <span className="dropzone-icon" aria-hidden="true">
              <i className="bi bi-cloud-arrow-up"></i>
            </span>
            <span>
              <strong>Choose file</strong> or drag here
            </span>
            <span className="dropzone-subtitle">
              Up to {field.fileMaxCount} file
              {field.fileMaxCount > 1 ? "s" : ""} · Max {field.fileMaxSizeMb}{" "}
              MB
            </span>
            <input
              type="file"
              accept={field.fileTypes || undefined}
              multiple={field.fileMaxCount > 1}
              onChange={(event) => handleFileChange(event, files)}
            />
          </label>
        )}
      </div>
    );
  } else {
    control = (
      <input
        className="typeform-input"
        type={field.admissionKey === "email" ? "email" : "text"}
        value={value ?? ""}
        placeholder={field.placeholder || getDefaultPlaceholder(field.type)}
        onChange={(event) => onChange(event.target.value)}
      />
    );
  }

  // UI rendering
  return control;
}

export default FormQuestionInput;
