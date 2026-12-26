import { useEffect, useState } from "react";

import { useSortable } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";

import FormImage from "./FormImage.jsx";
import { RatingStars, ScaleSlider } from "./FieldControls.jsx";
import { TimeChooser } from "./DateTimeFields.jsx";

import { getDefaultPlaceholder, isDisplayField } from "../../mocks/forms.js";
import { readFormImage } from "../../utils/readFormImage.js";
import { getOptionLetter, getScaleBounds } from "./formHelpers.js";

function SortableCanvasField({
  field,
  questionNumber,
  selected,
  onSelect,
  onRemove,
  onChange,
  onImageError,
}) {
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

  const handleSelect = (event) => {
    event.stopPropagation();
    onSelect();
  };

  const handleRemove = (event) => {
    event.stopPropagation();
    onRemove();
  };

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
          <CanvasInlineEdit
            value={field.label}
            placeholder={isDisplayField(field) ? "Caption" : "Question"}
            className="question-title builder-canvas-heading"
            displayClassName="question-title"
            selected={selected}
            requiredMark={field.required && !isDisplayField(field)}
            onChange={(label) => onChange({ label })}
          />
          <CanvasInlineEdit
            value={field.helpText}
            placeholder="Help text"
            className="question-description builder-canvas-help"
            displayClassName="question-description"
            selected={selected}
            onChange={(helpText) => onChange({ helpText })}
          />
        </div>
      </div>
      <div className="question-body">
        <CanvasFieldBody
          field={field}
          selected={selected}
          onChange={onChange}
          onSelect={onSelect}
          onImageError={onImageError}
        />
      </div>
      {!isDisplayField(field) && (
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

const BUILDER_CHOICE_TYPES = new Set([
  "multiple_choice",
  "checkboxes",
  "dropdown",
]);

function stopCardClick(event) {
  event.stopPropagation();
}

function CanvasInlineEdit({
  value,
  placeholder,
  className,
  selected,
  displayClassName,
  requiredMark = false,
  onChange,
}) {
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    if (!selected) setEditing(false);
  }, [selected]);

  const shownValue = value === placeholder ? "" : value;

  const handleEdit = (event) => {
    stopCardClick(event);
    setEditing(true);
  };

  if (!editing) {
    if (!shownValue && !placeholder) return null;
    return (
      <div
        className={`${displayClassName}${shownValue ? "" : " is-empty"}`}
        onClick={handleEdit}
      >
        {shownValue || placeholder}
        {requiredMark && shownValue ? (
          <span className="required-mark"> *</span>
        ) : null}
      </div>
    );
  }

  return (
    <input
      autoFocus
      className={className}
      value={shownValue}
      onClick={stopCardClick}
      onChange={(event) => onChange(event.target.value)}
      onBlur={() => setEditing(false)}
      placeholder={placeholder}
    />
  );
}

function CanvasPreviewInput({ field, multiline = false }) {
  const previewPlaceholder =
    field.placeholder || getDefaultPlaceholder(field.type);

  if (multiline) {
    return (
      <textarea
        className="typeform-input typeform-textarea builder-answer-preview"
        rows={1}
        readOnly
        tabIndex={-1}
        value=""
        placeholder={previewPlaceholder}
      />
    );
  }

  return (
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

function CanvasFieldBody({
  field,
  selected,
  onChange,
  onSelect,
  onImageError,
}) {
  const [editingOption, setEditingOption] = useState(-1);

  useEffect(() => {
    if (!selected) setEditingOption(-1);
  }, [selected]);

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

  if (field.type === "image") {
    return (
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
  }

  if (BUILDER_CHOICE_TYPES.has(field.type)) {
    return (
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
  }

  if (field.type === "rating" || field.type === "linear_scale") {
    const { min, max } = getScaleBounds(field);

    return (
      <div className="scale-stack">
        {field.type === "rating" ? (
          <div className="builder-answer-preview">
            <RatingStars max={max} value="" readOnly />
          </div>
        ) : (
          <div className="builder-answer-preview">
            <ScaleSlider min={min} max={max} value="" readOnly />
          </div>
        )}
        {field.type === "rating" && (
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
        )}
        {field.type === "linear_scale" && (
          <div className="builder-inline-settings">
            <label>
              From
              <input
                type="number"
                value={field.scaleMin}
                onClick={stopCardClick}
                onChange={(event) => onChange({ scaleMin: event.target.value })}
              />
            </label>
            <label>
              To
              <input
                type="number"
                value={field.scaleMax}
                onClick={stopCardClick}
                onChange={(event) => onChange({ scaleMax: event.target.value })}
              />
            </label>
          </div>
        )}
      </div>
    );
  }

  if (field.type === "file_upload") {
    return (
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
  }

  if (field.type === "paragraph") {
    return <CanvasPreviewInput field={field} multiline />;
  }

  if (field.type === "date") {
    return (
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
  }

  if (field.type === "time") {
    return (
      <div className="builder-answer-preview">
        <TimeChooser value="" readOnly />
      </div>
    );
  }

  return <CanvasPreviewInput field={field} />;
}

export { CanvasInlineEdit };
export default SortableCanvasField;
