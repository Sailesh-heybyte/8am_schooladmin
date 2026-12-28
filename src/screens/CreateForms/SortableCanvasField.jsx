import { useEffect, useState } from "react";
import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

import FormImage from "./FormImage.jsx";
import TimeChooser from "./TimeChooser.jsx";

import { getDefaultPlaceholder, isDisplayField } from "../../mocks/forms.js";
import { readFormImage } from "../../utils/readFormImage.js";
import { getOptionLetter, getScaleBounds } from "./formHelpers.js";

const BUILDER_CHOICE_TYPES = new Set([
  "multiple_choice",
  "checkboxes",
  "dropdown",
]);

function stopCardClick(event) {
  event.stopPropagation();
}

function SortableCanvasField({
  field,
  questionNumber,
  selected,
  onSelect,
  onRemove,
  onChange,
  onImageError,
}) {
  // State management
  const [editingInline, setEditingInline] = useState("");
  const [editingOption, setEditingOption] = useState(-1);
  const {
    attributes,
    listeners,
    setNodeRef,
    transform,
    transition,
    isDragging,
  } = useSortable({
    id: field.id,
  });

  // Effects
  useEffect(() => {
    if (!selected) {
      setEditingInline("");
      setEditingOption(-1);
    }
  }, [selected]);

  // Data processing
  const isDisplay = isDisplayField(field);
  const labelPlaceholder = isDisplay ? "Caption" : "Question";
  const shownLabel = field.label === labelPlaceholder ? "" : field.label;
  const shownHelpText =
    field.helpText === "Help text" ? "" : field.helpText;
  const previewPlaceholder =
    field.placeholder || getDefaultPlaceholder(field.type);

  // Event handlers
  const handleSelect = (event) => {
    event.stopPropagation();
    onSelect();
  };

  const handleRemove = (event) => {
    event.stopPropagation();
    onRemove();
  };

  const handleOptionChange = (event, index) =>
    onChange({
      options: field.options.map((item, itemIndex) =>
        itemIndex === index ? event.target.value : item,
      ),
    });

  const handleRemoveOption = (event, index) => {
    event.stopPropagation();
    onChange({
      options: field.options.filter((_, itemIndex) => itemIndex !== index),
    });
  };

  const handleEditOption = (event, index) => {
    stopCardClick(event);
    onSelect?.();
    setEditingOption(index);
  };

  const handleAddOption = (event) => {
    event.stopPropagation();
    onChange({
      options: [...field.options, `Option ${field.options.length + 1}`],
    });
  };

  const handleImageChange = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    try {
      const imageSrc = await readFormImage(file);
      onChange({ imageSrc });
    } catch (err) {
      onImageError(err.message);
    }
  };

  const handleAlign = (event, align) => {
    event.stopPropagation();
    onChange({ imageAlign: align });
  };

  let bodyContent;
  if (field.type === "image") {
    bodyContent = (
      <div className="builder-image-preview">
        <FormImage field={field} resizable onResize={onChange} />
        <label className="builder-image-upload">
          {field.imageSrc ? "Replace image" : "Upload image or map"}
          <input
            type="file"
            accept="image/*"
            onClick={stopCardClick}
            onChange={handleImageChange}
          />
        </label>
        <div className="builder-image-align">
          {["left", "center", "right"].map((align) => (
            <button
              type="button"
              key={align}
              className={field.imageAlign === align ? "is-active" : ""}
              onClick={(event) => handleAlign(event, align)}
            >
              {align}
            </button>
          ))}
        </div>
      </div>
    );
  } else if (BUILDER_CHOICE_TYPES.has(field.type)) {
    bodyContent = (
      <div className="choices-stack">
        {field.options.map((option, index) =>
          editingOption === index ? (
            <div
              className="typeform-choice-option builder-choice-edit"
              key={`${field.id}-${index}`}
            >
              <span className="choice-key-badge" aria-hidden="true">
                {getOptionLetter(index)}
              </span>
              <input
                autoFocus
                className="choice-label-text"
                value={option}
                onClick={stopCardClick}
                onChange={(event) => handleOptionChange(event, index)}
                onBlur={() => setEditingOption(-1)}
              />
              <button
                type="button"
                className="builder-option-remove"
                title="Remove option"
                onMouseDown={(event) => event.preventDefault()}
                onClick={(event) => handleRemoveOption(event, index)}
                disabled={field.options.length === 1}
              >
                <i className="bi bi-x"></i>
              </button>
            </div>
          ) : (
            <button
              type="button"
              className="typeform-choice-option"
              key={`${field.id}-${index}`}
              onClick={(event) => handleEditOption(event, index)}
            >
              <span className="choice-key-badge" aria-hidden="true">
                {getOptionLetter(index)}
              </span>
              <span className="choice-label-text">{option}</span>
            </button>
          ),
        )}
        <button
          type="button"
          className="builder-add-option"
          onClick={handleAddOption}
        >
          Add option
        </button>
      </div>
    );
  } else if (field.type === "rating" || field.type === "linear_scale") {
    const { min, max } = getScaleBounds(field);
    bodyContent = (
      <div className="scale-stack">
        {field.type === "rating" ? (
          <>
            <div className="builder-answer-preview">
              <div className="rating-stars" role="radiogroup" aria-label="Rating">
                {Array.from({ length: max }, (_, index) => (
                  <button
                    type="button"
                    key={index + 1}
                    className="rating-star"
                    disabled
                    tabIndex={-1}
                    aria-label={`${index + 1} star${index > 0 ? "s" : ""}`}
                    aria-checked={false}
                    role="radio"
                  >
                    <i className="bi bi-star" aria-hidden="true"></i>
                  </button>
                ))}
              </div>
            </div>
            <label className="builder-inline-setting">
              Maximum rating
              <input
                type="number"
                min="3"
                max="10"
                value={field.ratingMax}
                onClick={stopCardClick}
                onChange={(event) => onChange({ ratingMax: event.target.value })}
              />
            </label>
          </>
        ) : (
          <>
            <div className="builder-answer-preview">
              <div className="scale-slider">
                <div className="scale-slider-value">–</div>
                <input
                  className="scale-slider-input"
                  type="range"
                  min={min}
                  max={max}
                  step="1"
                  value={min}
                  disabled
                  tabIndex={-1}
                  style={{ "--scale-progress": `${max === min ? 100 : 0}%` }}
                  aria-label="Slider"
                />
                <div className="scale-slider-labels">
                  <span>{min}</span>
                  <span>{max}</span>
                </div>
              </div>
            </div>
            <div className="builder-inline-settings">
              <label>
                From
                <input
                  type="number"
                  value={field.scaleMin}
                  onClick={stopCardClick}
                  onChange={(event) =>
                    onChange({ scaleMin: event.target.value })
                  }
                />
              </label>
              <label>
                To
                <input
                  type="number"
                  value={field.scaleMax}
                  onClick={stopCardClick}
                  onChange={(event) =>
                    onChange({ scaleMax: event.target.value })
                  }
                />
              </label>
            </div>
          </>
        )}
      </div>
    );
  } else if (field.type === "file_upload") {
    bodyContent = (
      <div className="file-upload-field">
        <div className="file-dropzone">
          <span className="dropzone-icon" aria-hidden="true">
            <i className="bi bi-cloud-arrow-up"></i>
          </span>
          <span>
            <strong>Choose file</strong> or drag here
          </span>
          <span className="dropzone-subtitle">
            Up to {field.fileMaxCount} file
            {field.fileMaxCount > 1 ? "s" : ""} · Max {field.fileMaxSizeMb} MB
          </span>
        </div>
        <input
          className="typeform-input builder-file-types"
          value={field.fileTypes}
          onClick={stopCardClick}
          onChange={(event) => onChange({ fileTypes: event.target.value })}
          placeholder="Allowed file types, e.g. pdf, jpg, png"
        />
      </div>
    );
  } else if (field.type === "paragraph") {
    bodyContent = (
      <textarea
        className="typeform-input typeform-textarea builder-answer-preview"
        rows={1}
        readOnly
        tabIndex={-1}
        value=""
        placeholder={previewPlaceholder}
      />
    );
  } else if (field.type === "date") {
    bodyContent = (
      <div className="date-picker-field builder-answer-preview">
        <div className="date-picker-control">
          <input
            className="date-picker-input"
            type="text"
            value=""
            placeholder="DD/MM/YYYY"
            readOnly
            tabIndex={-1}
          />
          <span className="date-picker-icon" aria-hidden="true">
            <i className="bi bi-calendar3"></i>
          </span>
        </div>
      </div>
    );
  } else if (field.type === "time") {
    bodyContent = (
      <div className="builder-answer-preview">
        <TimeChooser value="" readOnly />
      </div>
    );
  } else {
    bodyContent = (
      <input
        className="typeform-input builder-answer-preview"
        type="text"
        readOnly
        tabIndex={-1}
        value=""
        placeholder={previewPlaceholder}
      />
    );
  }

  // UI rendering
  return (
    <div
      ref={setNodeRef}
      className={`page-field-block builder-canvas-field${
        selected ? " is-selected" : ""
      }`}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.55 : 1,
      }}
      onClick={handleSelect}
    >
      <div className="builder-canvas-tools" onClick={stopCardClick}>
        <button
          type="button"
          className="builder-drag-handle"
          {...attributes}
          {...listeners}
        >
          <i className="bi bi-grip-vertical"></i>
        </button>
        <button
          type="button"
          className="action-icon danger"
          disabled={Boolean(field.admissionKey)}
          title={
            field.admissionKey ? "Standard Admissions field" : "Remove field"
          }
          onClick={handleRemove}
        >
          <i className="bi bi-trash"></i>
        </button>
      </div>
      <div className="question-header">
        {questionNumber && (
          <span className="question-number-badge" aria-hidden="true">
            {questionNumber}
          </span>
        )}
        <div className="question-heading-group">
          {editingInline === "label" ? (
            <input
              autoFocus
              className="question-title builder-canvas-heading"
              value={shownLabel}
              onClick={stopCardClick}
              onChange={(event) => onChange({ label: event.target.value })}
              onBlur={() => setEditingInline("")}
              placeholder={labelPlaceholder}
            />
          ) : (
            <div
              className={`question-title${shownLabel ? "" : " is-empty"}`}
              onClick={(event) => {
                stopCardClick(event);
                onSelect?.();
                setEditingInline("label");
              }}
            >
              {shownLabel || labelPlaceholder}
              {field.required && !isDisplay && shownLabel ? (
                <span className="required-mark"> *</span>
              ) : null}
            </div>
          )}

          {editingInline === "helpText" ? (
            <input
              autoFocus
              className="question-description builder-canvas-help"
              value={shownHelpText}
              onClick={stopCardClick}
              onChange={(event) => onChange({ helpText: event.target.value })}
              onBlur={() => setEditingInline("")}
              placeholder="Help text"
            />
          ) : (
            <div
              className={`question-description${
                shownHelpText ? "" : " is-empty"
              }`}
              onClick={(event) => {
                stopCardClick(event);
                onSelect?.();
                setEditingInline("helpText");
              }}
            >
              {shownHelpText || "Help text"}
            </div>
          )}
        </div>
      </div>
      <div className="question-body">{bodyContent}</div>
      {!isDisplay && (
        <label className="builder-required-row">
          Required
          <input
            type="checkbox"
            checked={field.required}
            onClick={stopCardClick}
            onChange={(event) => onChange({ required: event.target.checked })}
          />
        </label>
      )}
    </div>
  );
}

export default SortableCanvasField;
