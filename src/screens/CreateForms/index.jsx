import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams } from "react-router-dom";
import QRCode from "qrcode";
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import PageTitle from "../../components/PageTitle.jsx";
import DataTable from "../../components/DataTable.jsx";
import TypeAhead from "../../components/TypeAhead.jsx";
import { useDebouncedLoading } from "../../hooks/useDebouncedLoading.js";
import { formatDateTime } from "../../utils/helpers.js";
import {
  FORM_FIELD_TYPES,
  createEmptyField,
  createEmptyPage,
  createForm,
  deleteForm,
  getAnswerFields,
  getDefaultPlaceholder,
  getFieldTypeLabel,
  getForm,
  getForms,
  getPublicForm,
  getPublicFormUrl,
  isDisplayField,
  publishForm,
  updateForm,
} from "../../mocks/forms.js";
import { submitPublicForm } from "../../mocks/formResponses.js";
import { downloadFormQr } from "../../utils/downloadQr.js";
import { readFormImage } from "../../utils/readFormImage.js";
import logoMark from "../../assets/8am-mark.png";
import "../Roles/RoleModal.scss";
import "./CreateForms.scss";

function getOptionLetter(index) {
  return index < 26 ? String.fromCharCode(65 + index) : String(index + 1);
}


function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

function FormImage({ field, resizable = false, onResize }) {
  const wrapRef = useRef(null);
  const width = Number(field.imageWidth) || 100;
  const height = Number(field.imageHeight) || 0;
  const align = field.imageAlign || "center";

  const startResize = (event, axis) => {
    if (!resizable || !onResize || !wrapRef.current) return;
    event.preventDefault();
    event.stopPropagation();

    const wrap = wrapRef.current;
    const parentWidth = wrap.parentElement?.getBoundingClientRect().width || wrap.getBoundingClientRect().width;
    const startX = event.clientX;
    const startY = event.clientY;
    const startWidth = width;
    const startHeight = height || wrap.getBoundingClientRect().height;

    const handleMove = (moveEvent) => {
      const next = {};
      if (axis === "x" || axis === "both") {
        const deltaPercent = ((moveEvent.clientX - startX) / parentWidth) * 100;
        next.imageWidth = Math.round(clamp(startWidth + deltaPercent, 20, 100));
      }
      if (axis === "y" || axis === "both") {
        next.imageHeight = Math.round(clamp(startHeight + (moveEvent.clientY - startY), 80, 900));
      }
      onResize(next);
    };

    const handleUp = () => {
      window.removeEventListener("pointermove", handleMove);
      window.removeEventListener("pointerup", handleUp);
    };

    window.addEventListener("pointermove", handleMove);
    window.addEventListener("pointerup", handleUp);
  };

  if (!field.imageSrc) {
    return (
      <div className="form-image-empty">
        <i className="bi bi-image" aria-hidden="true"></i>
        <span>Add an image or map</span>
      </div>
    );
  }

  return (
    <div className={`form-image-block is-${align}`}>
      <div
        ref={wrapRef}
        className={`form-image-frame${resizable ? " is-resizable" : ""}`}
        style={{ width: `${width}%` }}
      >
        <img
          src={field.imageSrc}
          alt={field.label || "Form image"}
          style={height ? { height: `${height}px`, objectFit: "contain" } : undefined}
        />
        {resizable && (
          <>
            <button
              type="button"
              className="form-image-handle is-east"
              aria-label="Resize image width"
              onPointerDown={(event) => startResize(event, "x")}
            />
            <button
              type="button"
              className="form-image-handle is-south"
              aria-label="Resize image height"
              onPointerDown={(event) => startResize(event, "y")}
            />
            <button
              type="button"
              className="form-image-handle is-corner"
              aria-label="Resize image"
              onPointerDown={(event) => startResize(event, "both")}
            />
          </>
        )}
      </div>
    </div>
  );
}

const FILL_CHOICE_TYPES = new Set(["multiple_choice", "dropdown"]);

function buildInitialValues(fields) {
  return Object.fromEntries(
    fields.map((field) => {
      if (field.type === "checkboxes" || field.type === "file_upload") {
        return [field.id, []];
      }
      return [field.id, ""];
    }),
  );
}

function hasValue(value) {
  if (Array.isArray(value)) return value.length > 0;
  return String(value ?? "").trim() !== "";
}

function validateField(field, value) {
  if (isDisplayField(field)) return "";
  if (!field.required) {
    if (field.type === "file_upload") {
      const files = Array.isArray(value) ? value : [];
      if (files.length > field.fileMaxCount) {
        return `You can upload up to ${field.fileMaxCount} files`;
      }
    }
    return "";
  }

  if (field.type === "checkboxes") {
    return Array.isArray(value) && value.length > 0
      ? ""
      : "Please select at least one option";
  }

  if (field.type === "file_upload") {
    const files = Array.isArray(value) ? value : [];
    if (files.length === 0) return `${field.label} is required`;
    if (files.length > field.fileMaxCount) {
      return `You can upload up to ${field.fileMaxCount} files`;
    }
    return "";
  }

  return hasValue(value) ? "" : `${field.label} is required`;
}

function formatAnswer(field, value) {
  if (field.type === "checkboxes") {
    return Array.isArray(value) ? value.join(", ") : "";
  }
  if (field.type === "file_upload") {
    return Array.isArray(value) ? value.map((file) => file.name).join(", ") : "";
  }
  return String(value ?? "").trim();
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

function ValidationPill({ message }) {
  if (!message) return null;
  return (
    <div className="validation-pill" role="alert">
      <i className="bi bi-exclamation-triangle-fill" aria-hidden="true"></i>
      <span>{message}</span>
    </div>
  );
}

function FormFillView({ form, preview = false, onClose, onSubmit }) {
  const pages = useMemo(() => form?.pages || [], [form]);
  const fields = getAnswerFields(form || {});
  const totalPages = pages.length;
  const isSinglePage = totalPages <= 1;
  const [currentStep, setCurrentStep] = useState(1);
  const [direction, setDirection] = useState("forward");
  const [values, setValues] = useState(() => buildInitialValues(fields));
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const visibleFields = pages[currentStep - 1]?.fields || [];
  const questionNumbers = useMemo(() => {
    const numbers = {};
    let nextNumber = 1;
    pages.forEach((page) => {
      (page.fields || []).forEach((field) => {
        if (!isDisplayField(field)) {
          numbers[field.id] = nextNumber;
          nextNumber += 1;
        }
      });
    });
    return numbers;
  }, [pages]);

  const updateValue = (fieldId, nextValue) => {
    setValues((prev) => ({ ...prev, [fieldId]: nextValue }));
    setError("");
    setSubmitError("");
  };

  const validateFields = (pageFields) => {
    for (const field of pageFields) {
      const message = validateField(field, values[field.id]);
      if (message) {
        setError(message);
        return false;
      }
    }
    setError("");
    return true;
  };

  const goNext = () => {
    if (!validateFields(visibleFields)) return false;
    setDirection("forward");
    setCurrentStep((prev) => Math.min(prev + 1, totalPages));
    return true;
  };

  const goPrev = () => {
    if (currentStep <= 1) return;
    setError("");
    setSubmitError("");
    setDirection("backward");
    setCurrentStep((prev) => Math.max(prev - 1, 1));
  };

  const handleSubmit = async () => {
    if (!form) return;
    if (!validateFields(isSinglePage ? fields : visibleFields)) return;
    if (!isSinglePage) {
      for (let index = 0; index < pages.length; index += 1) {
        const pageFields = pages[index].fields || [];
        for (const field of pageFields) {
          const message = validateField(field, values[field.id]);
          if (message) {
            setError(message);
            setCurrentStep(index + 1);
            return;
          }
        }
      }
    }

    setIsSubmitting(true);
    setSubmitError("");
    try {
      await onSubmit?.(form, values);
      setDirection("forward");
      setCurrentStep(totalPages + 1);
    } catch (err) {
      setSubmitError(err.message || "Could not submit this form.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const resetForm = () => {
    setValues(buildInitialValues(fields));
    setError("");
    setSubmitError("");
    setDirection("backward");
    setCurrentStep(1);
  };

  const progressValue = useMemo(() => {
    if (totalPages === 0) return 0;
    return Math.min(totalPages, Math.max(currentStep - 1, 0));
  }, [currentStep, totalPages]);

  const isQuestion = currentStep >= 1 && currentStep <= totalPages;
  const isLastPage = currentStep === totalPages;
  const transitionClass = direction === "backward" ? "slide-in-down" : "slide-in-up";

  const renderQuestionBody = (field) => {
    const value = values[field.id];

    if (field.type === "image") {
      if (!field.imageSrc && !preview) return null;
      return <FormImage field={field} />;
    }

    if (field.type === "paragraph") {
      return (
        <textarea
          className="typeform-input typeform-textarea"
          rows={1}
          value={value ?? ""}
          placeholder={field.placeholder || getDefaultPlaceholder(field.type)}
          onChange={(event) => {
            event.target.style.height = "auto";
            event.target.style.height = `${event.target.scrollHeight}px`;
            updateValue(field.id, event.target.value);
          }}
        />
      );
    }

    if (field.type === "date" || field.type === "time" || field.type === "number" || field.type === "phone") {
      return (
        <input
          className="typeform-input"
          type={field.type === "phone" ? "tel" : field.type}
          value={value ?? ""}
          placeholder={field.placeholder || getDefaultPlaceholder(field.type)}
          onChange={(event) => updateValue(field.id, event.target.value)}
        />
      );
    }

    if (FILL_CHOICE_TYPES.has(field.type)) {
      return (
        <div className="choices-stack" role="radiogroup" aria-label={field.label}>
          {field.options.map((option, index) => (
            <ChoiceOption
              key={`${field.id}-${option}`}
              letter={getOptionLetter(index)}
              label={option}
              role="radio"
              selected={value === option}
              onToggle={() => updateValue(field.id, value === option ? "" : option)}
            />
          ))}
        </div>
      );
    }

    if (field.type === "checkboxes") {
      const selected = Array.isArray(value) ? value : [];
      return (
        <div className="choices-stack" role="group" aria-label={field.label}>
          {field.options.map((option, index) => (
            <ChoiceOption
              key={`${field.id}-${option}`}
              letter={getOptionLetter(index)}
              label={option}
              role="checkbox"
              selected={selected.includes(option)}
              onToggle={() =>
                updateValue(
                  field.id,
                  selected.includes(option)
                    ? selected.filter((item) => item !== option)
                    : [...selected, option],
                )
              }
            />
          ))}
        </div>
      );
    }

    if (field.type === "linear_scale" || field.type === "rating") {
      const min = field.type === "rating" ? 1 : Number(field.scaleMin) || 1;
      const max =
        field.type === "rating"
          ? Number(field.ratingMax) || 5
          : Number(field.scaleMax) || 5;
      const options = [];
      for (let number = min; number <= max; number += 1) options.push(String(number));

      return (
        <div className="scale-stack">
          <div className="choices-stack" role="radiogroup" aria-label={field.label}>
            {options.map((option, index) => (
              <ChoiceOption
                key={`${field.id}-${option}`}
                letter={getOptionLetter(index)}
                label={option}
                role="radio"
                selected={String(value) === option}
                onToggle={() =>
                  updateValue(field.id, String(value) === option ? "" : option)
                }
              />
            ))}
          </div>
        </div>
      );
    }

    if (field.type === "file_upload") {
      const files = Array.isArray(value) ? value : [];
      return (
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
                onClick={() =>
                  updateValue(
                    field.id,
                    files.filter((_, fileIndex) => fileIndex !== index),
                  )
                }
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
              <span className="dropzone-title">
                <strong>Choose file</strong> or drag here
              </span>
              <span className="dropzone-subtitle">
                Up to {field.fileMaxCount} file
                {field.fileMaxCount > 1 ? "s" : ""} · Max {field.fileMaxSizeMb} MB
              </span>
              <input
                type="file"
                accept={field.fileTypes || undefined}
                multiple={field.fileMaxCount > 1}
                onChange={(event) => {
                  const picked = Array.from(event.target.files || []);
                  const maxBytes = Number(field.fileMaxSizeMb) * 1024 * 1024;
                  const tooBig = picked.find((file) => file.size > maxBytes);
                  if (tooBig) {
                    setError(`Each file must be ${field.fileMaxSizeMb} MB or smaller`);
                    event.target.value = "";
                    return;
                  }
                  const nextFiles =
                    field.fileMaxCount === 1
                      ? picked.slice(0, 1)
                      : [...files, ...picked].slice(0, field.fileMaxCount);
                  updateValue(field.id, nextFiles);
                  event.target.value = "";
                }}
              />
            </label>
          )}
        </div>
      );
    }

    return (
      <input
        className="typeform-input"
        type="text"
        value={value ?? ""}
        placeholder={field.placeholder || getDefaultPlaceholder(field.type)}
        onChange={(event) => updateValue(field.id, event.target.value)}
      />
    );
  };

  const renderContent = () => {
    if (currentStep > totalPages) {
      const summaryRows = fields
        .map((field) => ({
          key: field.id,
          label: field.label,
          value: formatAnswer(field, values[field.id]),
        }))
        .filter((row) => row.value);

      return (
        <div className="welcome-step">
          <div className="welcome-content">
            <div className="thank-you-check" aria-hidden="true">
              <i className="bi bi-check-lg"></i>
            </div>
            <h1 className="welcome-title">Submitted!</h1>
            <p className="welcome-description">
              {preview
                ? "This is a preview. The response was not saved."
                : (
                  <>
                    Your response has been recorded for <strong>{form.title}</strong>.
                  </>
                )}
            </p>
            {summaryRows.length > 0 && (
              <div className="submission-summary" aria-label="Submitted details">
                {summaryRows.map((row) => (
                  <div className="summary-row" key={row.key}>
                    <span>{row.label}</span>
                    <strong>{row.value}</strong>
                  </div>
                ))}
              </div>
            )}
            <div className="welcome-actions">
              <button
                type="button"
                className="hero-register-btn"
                onClick={resetForm}
              >
                Submit another response
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="question-step is-page-stack">
        <div className="page-form-header">
          <h1 className="page-form-title">{form.title}</h1>
          {form.description && (
            <p className="page-form-description">{form.description}</p>
          )}
        </div>
        <div className="page-field-list">
          {visibleFields.map((field) => {
            if (isDisplayField(field) && !field.imageSrc && !preview) return null;
            return (
              <div className="page-field-block" key={field.id}>
                <div className="question-header">
                  {questionNumbers[field.id] && (
                    <span className="question-number-badge" aria-hidden="true">
                      {questionNumbers[field.id]}
                    </span>
                  )}
                  <div className="question-heading-group">
                    {field.label && (
                      <h2 className="question-title">
                        {field.label}
                        {field.required && !isDisplayField(field) && (
                          <span className="required-mark"> *</span>
                        )}
                      </h2>
                    )}
                    {field.helpText && (
                      <p className="question-description">{field.helpText}</p>
                    )}
                  </div>
                </div>
                <div className="question-body">{renderQuestionBody(field)}</div>
              </div>
            );
          })}
          <ValidationPill message={error} />
        </div>
        {submitError && (
          <div className="submit-error-banner" role="alert">
            <i className="bi bi-exclamation-triangle-fill" aria-hidden="true"></i>
            <span>{submitError}</span>
          </div>
        )}
        <div className="question-actions-bar">
          {currentStep > 1 && (
            <button
              type="button"
              className="hero-register-btn is-secondary"
              onClick={goPrev}
              disabled={isSubmitting}
            >
              Back
            </button>
          )}
          <button
            type="button"
            className="hero-register-btn"
            onClick={isLastPage ? handleSubmit : goNext}
            disabled={isSubmitting}
          >
            {isLastPage ? (
              isSubmitting ? (
                "Submitting..."
              ) : (
                <>
                  <span>Submit</span>
                  <i className="bi bi-arrow-right ok-arrow" aria-hidden="true"></i>
                </>
              )
            ) : (
              <>
                <span>OK</span>
                <i className="bi bi-arrow-right ok-arrow" aria-hidden="true"></i>
              </>
            )}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className={`public-form-page${preview ? " is-preview" : ""}`}>
      {preview && (
        <button type="button" className="preview-close-btn" onClick={onClose}>
          Close preview
        </button>
      )}

      <header className="site-brand-bar">
        <img src={logoMark} alt="" className="site-brand-logo" />
        <span>8AM</span>
      </header>

      {isQuestion && !isSinglePage && (
        <div className="form-progress-header">
          <div
            className="form-progress-track"
            role="progressbar"
            aria-label="Form completion progress"
            aria-valuemin={0}
            aria-valuemax={totalPages}
            aria-valuenow={progressValue}
          >
            <div
              className="form-progress-fill"
              style={{
                width: `${totalPages ? (progressValue / totalPages) * 100 : 0}%`,
              }}
            />
          </div>
        </div>
      )}

      <main className="typeform-stage" aria-live="polite">
        <div key={currentStep} className={`step-viewport ${transitionClass}`}>
          {renderContent()}
        </div>
      </main>
    </div>
  );
}

const BUILDER_CHOICE_TYPES = new Set(["multiple_choice", "checkboxes", "dropdown"]);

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

  if (!editing) {
    if (!value && !selected) return null;
    return (
      <div
        className={displayClassName}
        onClick={(event) => {
          stopCardClick(event);
          setEditing(true);
        }}
      >
        {value || placeholder}
        {requiredMark && value ? <span className="required-mark"> *</span> : null}
      </div>
    );
  }

  return (
    <input
      autoFocus
      className={className}
      value={value}
      onClick={stopCardClick}
      onChange={(event) => onChange(event.target.value)}
      onBlur={() => setEditing(false)}
      placeholder={placeholder}
    />
  );
}

function CanvasPreviewInput({
  field,
  selected,
  onChange,
  onSelect,
  multiline = false,
}) {
  const [editing, setEditing] = useState(false);
  const inputRef = useRef(null);
  const previewPlaceholder = field.placeholder || getDefaultPlaceholder(field.type);

  useEffect(() => {
    if (!selected) setEditing(false);
  }, [selected]);

  useEffect(() => {
    if (editing) inputRef.current?.focus();
  }, [editing]);

  const startEdit = (event) => {
    stopCardClick(event);
    onSelect?.();
    setEditing(true);
  };

  const resizeTextarea = (element) => {
    if (!multiline || !element) return;
    element.style.height = "auto";
    element.style.height = `${element.scrollHeight}px`;
  };

  if (!editing) {
    if (multiline) {
      return (
        <textarea
          ref={inputRef}
          className="typeform-input typeform-textarea"
          rows={1}
          readOnly
          value=""
          placeholder={previewPlaceholder}
          onClick={startEdit}
          onFocus={startEdit}
        />
      );
    }

    return (
      <input
        ref={inputRef}
        className="typeform-input"
        type="text"
        readOnly
        value=""
        placeholder={previewPlaceholder}
        onClick={startEdit}
        onFocus={startEdit}
      />
    );
  }

  if (multiline) {
    return (
      <textarea
        ref={inputRef}
        className="typeform-input typeform-textarea builder-placeholder-input"
        rows={1}
        value={field.placeholder}
        onClick={stopCardClick}
        onChange={(event) => {
          resizeTextarea(event.target);
          onChange({ placeholder: event.target.value });
        }}
        onBlur={() => setEditing(false)}
        placeholder={getDefaultPlaceholder(field.type)}
      />
    );
  }

  return (
    <input
      ref={inputRef}
      className="typeform-input builder-placeholder-input"
      type="text"
      value={field.placeholder}
      onClick={stopCardClick}
      onChange={(event) => onChange({ placeholder: event.target.value })}
      onBlur={() => setEditing(false)}
      placeholder={getDefaultPlaceholder(field.type)}
    />
  );
}

function CanvasFieldBody({ field, selected, onChange, onSelect, onImageError }) {
  if (field.type === "image") {
    return (
      <div className="builder-image-preview">
        <FormImage field={field} resizable={selected} onResize={onChange} />
        {selected && (
          <>
            <label className="builder-image-upload">
              {field.imageSrc ? "Replace image" : "Upload image or map"}
              <input
                type="file"
                accept="image/*"
                onClick={stopCardClick}
                onChange={async (event) => {
                  const file = event.target.files?.[0];
                  event.target.value = "";
                  if (!file) return;
                  try {
                    const imageSrc = await readFormImage(file);
                    onChange({ imageSrc });
                  } catch (err) {
                    onImageError(err.message);
                  }
                }}
              />
            </label>
            <div className="builder-image-align">
              {["left", "center", "right"].map((align) => (
                <button
                  type="button"
                  key={align}
                  className={field.imageAlign === align ? "is-active" : ""}
                  onClick={(event) => {
                    event.stopPropagation();
                    onChange({ imageAlign: align });
                  }}
                >
                  {align}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    );
  }

  if (BUILDER_CHOICE_TYPES.has(field.type)) {
    return (
      <div className="choices-stack">
        {field.options.map((option, index) => (
          <div className="typeform-choice-option builder-choice-edit" key={`${field.id}-${index}`}>
            <span className="choice-key-badge" aria-hidden="true">
              {getOptionLetter(index)}
            </span>
            <input
              className="choice-label-text"
              value={option}
              onClick={stopCardClick}
              onChange={(event) =>
                onChange({
                  options: field.options.map((item, itemIndex) =>
                    itemIndex === index ? event.target.value : item,
                  ),
                })
              }
            />
            <button
              type="button"
              className="builder-option-remove"
              title="Remove option"
              onClick={(event) => {
                event.stopPropagation();
                onChange({
                  options: field.options.filter((_, itemIndex) => itemIndex !== index),
                });
              }}
              disabled={field.options.length === 1}
            >
              <i className="bi bi-x"></i>
            </button>
          </div>
        ))}
        <button
          type="button"
          className="builder-add-option"
          onClick={(event) => {
            event.stopPropagation();
            onChange({ options: [...field.options, `Option ${field.options.length + 1}`] });
          }}
        >
          Add option
        </button>
      </div>
    );
  }

  if (field.type === "rating" || field.type === "linear_scale") {
    const min = field.type === "rating" ? 1 : Number(field.scaleMin) || 1;
    const max =
      field.type === "rating" ? Number(field.ratingMax) || 5 : Number(field.scaleMax) || 5;
    const options = [];
    for (let number = min; number <= max; number += 1) options.push(String(number));

    return (
      <div className="scale-stack">
        <div className="choices-stack">
          {options.map((option, index) => (
            <div className="typeform-choice-option" key={`${field.id}-${option}`}>
              <span className="choice-key-badge" aria-hidden="true">
                {getOptionLetter(index)}
              </span>
              <span className="choice-label-text">{option}</span>
            </div>
          ))}
        </div>
        {selected && field.type === "rating" && (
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
        {selected && field.type === "linear_scale" && (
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
          <span className="dropzone-title">
            <strong>Choose file</strong> or drag here
          </span>
          <span className="dropzone-subtitle">
            Up to {field.fileMaxCount} file
            {field.fileMaxCount > 1 ? "s" : ""} · Max {field.fileMaxSizeMb} MB
          </span>
        </div>
        {selected && (
          <input
            className="typeform-input"
            value={field.fileTypes}
            onClick={stopCardClick}
            onChange={(event) => onChange({ fileTypes: event.target.value })}
            placeholder="Allowed file types, e.g. pdf, jpg, png"
          />
        )}
      </div>
    );
  }

  if (field.type === "paragraph") {
    return (
      <CanvasPreviewInput
        field={field}
        selected={selected}
        onChange={onChange}
        onSelect={onSelect}
        multiline
      />
    );
  }

  const inputType =
    field.type === "number"
      ? "number"
      : field.type === "phone"
        ? "tel"
        : field.type === "date" || field.type === "time"
          ? field.type
          : "text";

  if (field.type === "date" || field.type === "time") {
    return <input className="typeform-input" type={inputType} readOnly />;
  }

  return (
    <CanvasPreviewInput
      field={field}
      selected={selected}
      onChange={onChange}
      onSelect={onSelect}
    />
  );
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
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: field.id,
  });

  return (
    <div
      ref={setNodeRef}
      className={`page-field-block builder-canvas-field${selected ? " is-selected" : ""}`}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.55 : 1,
      }}
      onClick={(event) => {
        event.stopPropagation();
        onSelect();
      }}
    >
      <div className="builder-canvas-tools">
        <button type="button" className="builder-drag-handle" {...attributes} {...listeners}>
          <i className="bi bi-grip-vertical"></i>
        </button>
        <button
          type="button"
          className="action-icon danger"
          title="Remove field"
          onClick={(event) => {
            event.stopPropagation();
            onRemove();
          }}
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
      {selected && !isDisplayField(field) && (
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

function FormBuilder({ formId, onClose, onPublished }) {
  const isEdit = Boolean(formId);
  const [savedFormId, setSavedFormId] = useState(formId);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [pages, setPages] = useState([createEmptyPage()]);
  const [activePageIndex, setActivePageIndex] = useState(0);
  const [selectedFieldId, setSelectedFieldId] = useState("");
  const [fieldSearch, setFieldSearch] = useState("");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));
  const activePage = pages[activePageIndex] || pages[0];
  const questionNumbers = useMemo(() => {
    const numbers = {};
    let nextNumber = 1;
    pages.forEach((page) => {
      page.fields.forEach((field) => {
        if (!isDisplayField(field)) {
          numbers[field.id] = nextNumber;
          nextNumber += 1;
        }
      });
    });
    return numbers;
  }, [pages]);

  const groupedFields = useMemo(() => {
    const query = fieldSearch.trim().toLowerCase();
    const visible = FORM_FIELD_TYPES.filter((item) =>
      item.label.toLowerCase().includes(query),
    );
    return ["Basic Fields", "Advanced Fields"].map((group) => ({
      group,
      items: visible.filter((item) => item.group === group),
    }));
  }, [fieldSearch]);

  useEffect(() => {
    if (!formId) return undefined;
    let isMounted = true;
    setLoading(true);
    getForm(formId)
      .then((form) => {
        if (!isMounted) return;
        setSavedFormId(form.id);
        setTitle(form.title || "");
        setDescription(form.description || "");
        setPages(form.pages?.length ? form.pages : [createEmptyPage()]);
      })
      .catch((err) => {
        if (isMounted) setError(err.message);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, [formId]);

  const payload = () => {
    const normalizedPages = pages.map((page) => ({
      ...page,
      fields: page.fields.map((field) => ({
        ...field,
        label: isDisplayField(field)
          ? field.label.trim()
          : field.label.trim() || "Question",
        options: field.options.map((option) => option.trim()).filter(Boolean),
        required: isDisplayField(field) ? false : field.required,
      })),
    }));
    const filledPages = normalizedPages.filter((page) => page.fields.length > 0);

    return {
      title: title.trim() || "Untitled form",
      description: description.trim(),
      pages: filledPages.length > 0 ? filledPages : normalizedPages,
    };
  };

  const hasDraftContent = () =>
    Boolean(savedFormId) ||
    Boolean(title.trim()) ||
    Boolean(description.trim()) ||
    pages.some((page) => page.fields.length > 0);

  const persistDraft = async () => {
    const data = payload();
    if (savedFormId) return updateForm(savedFormId, data);
    const created = await createForm({ ...data, published: false });
    setSavedFormId(created.id);
    return created;
  };

  const updateActivePageFields = (updater) => {
    setPages((prev) =>
      prev.map((page, index) =>
        index === activePageIndex ? { ...page, fields: updater(page.fields) } : page,
      ),
    );
  };

  const addField = (type) => {
    const field = createEmptyField(type);
    updateActivePageFields((fields) => [...fields, field]);
    setSelectedFieldId(field.id);
  };

  const handleDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return;
    updateActivePageFields((fields) => {
      const oldIndex = fields.findIndex((field) => field.id === active.id);
      const newIndex = fields.findIndex((field) => field.id === over.id);
      return arrayMove(fields, oldIndex, newIndex);
    });
  };

  const handleClose = async () => {
    if (!hasDraftContent()) {
      onClose();
      return;
    }

    setSaving(true);
    try {
      await persistDraft();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    setError("");
    if (!title.trim()) {
      setError("Form title is required.");
      return;
    }
    if (pages.every((page) => page.fields.length === 0)) {
      setError("Add at least one field before publishing.");
      return;
    }
    if (
      pages.some((page) =>
        page.fields.some((field) => isDisplayField(field) && !field.imageSrc),
      )
    ) {
      setError("Upload an image for every Image field before publishing.");
      return;
    }

    setSaving(true);
    try {
      const draft = await persistDraft();
      const published = await publishForm(draft.id, payload());
      onPublished(published);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="form-builder-shell">
        <p>Loading form...</p>
      </div>
    );
  }

  return (
    <div className="form-builder-shell">
      {error && <div className="form-builder-error">{error}</div>}

      <div className="form-builder-layout">
        <aside className="form-builder-sidebar">
          <h2 className="builder-sidebar-title">Add Fields</h2>
          <label className="builder-search">
            <i className="bi bi-search"></i>
            <input
              type="search"
              value={fieldSearch}
              onChange={(event) => setFieldSearch(event.target.value)}
              placeholder="Search for fields"
            />
          </label>
          {groupedFields.map(({ group, items }) =>
            items.length === 0 ? null : (
              <div className="builder-field-group" key={group}>
                <h3>{group}</h3>
                {items.map((item) => (
                  <button
                    type="button"
                    className="builder-field-type"
                    key={item.value}
                    onClick={() => addField(item.value)}
                  >
                    <i className={`bi ${item.icon}`}></i>
                    <span>{item.label}</span>
                    <i className="bi bi-plus"></i>
                  </button>
                ))}
              </div>
            ),
          )}
        </aside>

        <main className="form-builder-canvas">
          <div className="builder-page-bar">
            <button
              type="button"
              className="form-builder-back"
              onClick={handleClose}
              disabled={saving}
              aria-label="Back"
            >
              <i className="bi bi-arrow-left"></i>
            </button>
            {pages.map((page, index) => (
              <button
                type="button"
                key={page.id}
                className={`builder-page-tab${index === activePageIndex ? " is-active" : ""}`}
                onClick={() => {
                  setActivePageIndex(index);
                  setSelectedFieldId("");
                }}
              >
                Page {index + 1}
              </button>
            ))}
            {pages.length > 1 && (
              <button
                type="button"
                className="builder-remove-page"
                onClick={() => {
                  setPages((prev) => prev.filter((_, index) => index !== activePageIndex));
                  setActivePageIndex((prev) => Math.max(0, prev - 1));
                  setSelectedFieldId("");
                }}
              >
                Remove page
              </button>
            )}
            <div className="builder-page-bar-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() => setPreviewOpen(true)}
              >
                <i className="bi bi-eye"></i>
                Preview
              </button>
              <button type="button" className="primary-button" onClick={handlePublish} disabled={saving}>
                <i className="bi bi-send"></i>
                {saving ? "Publishing..." : "Publish"}
              </button>
            </div>
          </div>

          <div className="builder-canvas-card">
            <div
              className="public-form-page is-builder-canvas"
              onClick={() => setSelectedFieldId("")}
            >
              <div className="question-step is-page-stack">
                <div
                  className="page-form-header"
                  onClick={(event) => event.stopPropagation()}
                >
                  <CanvasInlineEdit
                    value={title}
                    placeholder="Form title"
                    className="page-form-title builder-canvas-heading"
                    displayClassName="page-form-title"
                    selected
                    onChange={setTitle}
                  />
                  <CanvasInlineEdit
                    value={description}
                    placeholder="Form description"
                    className="page-form-description builder-canvas-help"
                    displayClassName="page-form-description"
                    selected
                    onChange={setDescription}
                  />
                </div>
                {activePage.fields.length === 0 ? (
                  <div className="builder-empty-canvas">
                    <p>This page is blank. Add a field from the left to show it here.</p>
                  </div>
                ) : (
                  <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                    <SortableContext
                      items={activePage.fields.map((field) => field.id)}
                      strategy={verticalListSortingStrategy}
                    >
                      <div className="page-field-list">
                        {activePage.fields.map((field) => (
                          <SortableCanvasField
                            key={field.id}
                            field={field}
                            questionNumber={questionNumbers[field.id]}
                            selected={field.id === selectedFieldId}
                            onSelect={() => setSelectedFieldId(field.id)}
                            onRemove={() => {
                              updateActivePageFields((fields) =>
                                fields.filter((item) => item.id !== field.id),
                              );
                              if (selectedFieldId === field.id) setSelectedFieldId("");
                            }}
                            onChange={(patch) => {
                              updateActivePageFields((fields) =>
                                fields.map((item) =>
                                  item.id === field.id ? { ...item, ...patch } : item,
                                ),
                              );
                            }}
                            onImageError={(message) => setError(message)}
                          />
                        ))}
                      </div>
                    </SortableContext>
                  </DndContext>
                )}

                <div
                  className="question-actions-bar"
                  onClick={(event) => event.stopPropagation()}
                >
                  <button
                    type="button"
                    className="hero-register-btn"
                    onClick={() => {
                      setPages((prev) => [...prev, createEmptyPage()]);
                      setActivePageIndex(pages.length);
                      setSelectedFieldId("");
                    }}
                  >
                    <span>Next page</span>
                    <i className="bi bi-arrow-right ok-arrow" aria-hidden="true"></i>
                  </button>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>

      {previewOpen && (
        <div className="builder-preview-overlay">
          <FormFillView
            form={payload()}
            preview
            onClose={() => setPreviewOpen(false)}
            onSubmit={async () => {}}
          />
        </div>
      )}
    </div>
  );
}

function FormShareModal({
  form,
  heading = "Form created",
  showFields = false,
  onClose,
}) {
  const publicUrl = getPublicFormUrl(form);
  const [qrSrc, setQrSrc] = useState("");
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (!publicUrl) {
      setQrSrc("");
      return;
    }

    let isMounted = true;
    QRCode.toDataURL(publicUrl, { width: 240, margin: 1 })
      .then((src) => {
        if (isMounted) setQrSrc(src);
      })
      .catch(() => {
        if (isMounted) setError("Could not generate the QR code.");
      });

    return () => {
      isMounted = false;
    };
  }, [publicUrl]);

  useEffect(() => {
    if (!copied) return undefined;
    const timeoutId = window.setTimeout(() => setCopied(false), 2000);
    return () => window.clearTimeout(timeoutId);
  }, [copied]);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
    } catch {
      setError("Could not copy the form link.");
    }
  };

  const handleDownload = async () => {
    if (!publicUrl) return;
    try {
      await downloadFormQr(form, publicUrl);
    } catch {
      setError("Could not download the QR code.");
    }
  };

  return (
    <div className="add-user-overlay" onMouseDown={onClose}>
      <div
        className="add-user-modal is-medium form-share-modal"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="add-user-header">
          <div>
            <h2>{heading}</h2>
            <p>{form.title}</p>
          </div>
          <button type="button" className="add-user-close" onClick={onClose}>
            <i className="bi bi-x"></i>
          </button>
        </div>

        <div className="add-user-body is-padded">
          {showFields && (
            <div className="form-share-details">
              {form.description && <p>{form.description}</p>}
              <ul>
                {form.fields.map((field) => (
                  <li key={field.id}>
                    {field.label}
                    <span>
                      {getFieldTypeLabel(field.type)}
                      {field.required ? " · Required" : ""}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {publicUrl ? (
            <>
              <div className="form-share-link">
                <label>Public link</label>
                <div className="form-share-link-row">
                  <input type="text" value={publicUrl} readOnly />
                  <button
                    type="button"
                    className="secondary-button form-share-copy"
                    onClick={handleCopy}
                  >
                    <i className={`bi ${copied ? "bi-check2" : "bi-copy"}`}></i>
                    {copied ? "Copied" : "Copy"}
                  </button>
                </div>
              </div>

              <div className="form-share-qr">
                {qrSrc ? (
                  <img src={qrSrc} alt={`QR code for ${form.title}`} />
                ) : (
                  <p>Generating QR code...</p>
                )}
              </div>
            </>
          ) : (
            <p className="form-share-draft-note">
              This form is still a draft. Publish it to create a public link and QR code.
            </p>
          )}

          {error && <div className="add-user-error is-inline">{error}</div>}
        </div>

        <div className="add-user-footer">
          <button type="button" className="modal-cancel" onClick={onClose}>
            Close
          </button>
          {publicUrl && (
            <button
              type="button"
              className="modal-save"
              onClick={handleDownload}
              disabled={!qrSrc}
            >
              Download QR
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export function PublicForm() {
  const { publicId } = useParams();
  const [form, setForm] = useState(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [notFound, setNotFound] = useState(false);

  const loadForm = useCallback(() => {
    setLoading(true);
    setLoadError("");
    setNotFound(false);

    getPublicForm(publicId)
      .then((data) => {
        setForm(data);
      })
      .catch((err) => {
        setForm(null);
        if (err.status === 404) {
          setNotFound(true);
        } else {
          setLoadError(err.message || "Could not open this form.");
        }
      })
      .finally(() => {
        setLoading(false);
      });
  }, [publicId]);

  useEffect(() => {
    loadForm();
  }, [loadForm]);

  if (loading || notFound || loadError || !form) {
    return (
      <div className="public-form-page">
        <header className="site-brand-bar">
          <img src={logoMark} alt="" className="site-brand-logo" />
          <span>8AM</span>
        </header>
        <main className="typeform-stage">
          {loading ? (
            <div className="schema-state-card" role="status">
              <div className="schema-state-spinner" aria-hidden="true" />
              <p>Loading form...</p>
            </div>
          ) : notFound ? (
            <div className="schema-state-card" role="status">
              <i className="bi bi-file-earmark-x schema-state-icon" aria-hidden="true" />
              <h2 className="schema-state-title">Form does not exist</h2>
              <p>The link may be invalid or no longer accepting responses.</p>
            </div>
          ) : (
            <div className="schema-state-card" role="alert">
              <i className="bi bi-exclamation-triangle schema-state-icon" aria-hidden="true" />
              <h2 className="schema-state-title">Form unavailable</h2>
              {loadError && <p>{loadError}</p>}
              <button type="button" className="hero-register-btn" onClick={loadForm}>
                Try again
              </button>
            </div>
          )}
        </main>
      </div>
    );
  }

  return <FormFillView form={form} onSubmit={submitPublicForm} />;
}

export default function CreateForms() {
  const [forms, setForms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedFormId, setSelectedFormId] = useState("");
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);
  const [formIdToEdit, setFormIdToEdit] = useState(null);
  const [shareForm, setShareForm] = useState(null);
  const [shareHeading, setShareHeading] = useState("Form created");
  const [showShareFields, setShowShareFields] = useState(false);
  const [formToDelete, setFormToDelete] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");
  const [actionError, setActionError] = useState("");
  const [copiedFormId, setCopiedFormId] = useState("");

  const loadForms = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getForms();
      setForms(data);
    } catch (err) {
      setError(err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let isMounted = true;

    getForms()
      .then((data) => {
        if (!isMounted) return;
        setForms(data);
      })
      .catch((err) => {
        if (!isMounted) return;
        setError(err);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, []);

  const showLoading = useDebouncedLoading(loading, 250);

  const formOptions = useMemo(
    () =>
      forms.map((form) => ({
        value: form.id,
        label: form.title,
      })),
    [forms],
  );

  const visibleForms = useMemo(() => {
    if (!selectedFormId) return forms;
    return forms.filter((form) => String(form.id) === String(selectedFormId));
  }, [forms, selectedFormId]);

  const openCreate = () => {
    setFormIdToEdit(null);
    setIsBuilderOpen(true);
  };

  const openShare = (form, { heading, showFields }) => {
    setShareForm(form);
    setShareHeading(heading);
    setShowShareFields(showFields);
  };

  const handleView = async (form) => {
    setActionError("");
    try {
      const detail = await getForm(form.id);
      openShare(detail, { heading: "View form", showFields: true });
    } catch (err) {
      setActionError(err.message);
    }
  };

  useEffect(() => {
    if (!copiedFormId) return undefined;
    const timeoutId = window.setTimeout(() => setCopiedFormId(""), 2000);
    return () => window.clearTimeout(timeoutId);
  }, [copiedFormId]);

  const handleCopyLink = async (form) => {
    const publicUrl = getPublicFormUrl(form);
    if (!publicUrl) {
      setActionError("This form does not have a public link yet.");
      return;
    }

    setActionError("");
    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopiedFormId(form.id);
    } catch {
      setActionError("Could not copy the form link.");
    }
  };

  const handleDownloadQr = async (form) => {
    const publicUrl = getPublicFormUrl(form);
    if (!publicUrl) {
      setActionError("This form does not have a public link yet.");
      return;
    }

    setActionError("");
    try {
      await downloadFormQr(form, publicUrl);
    } catch {
      setActionError("Could not download the QR code.");
    }
  };

  const handlePublished = async (savedForm) => {
    setIsBuilderOpen(false);
    setFormIdToEdit(null);
    setForms((prev) => {
      const withoutSaved = prev.filter(
        (form) => String(form.id) !== String(savedForm.id),
      );
      return [savedForm, ...withoutSaved];
    });
    setError(null);
    setSelectedFormId("");
    await loadForms();
    openShare(savedForm, { heading: "Form published", showFields: false });
  };

  const handleBuilderClose = async () => {
    setIsBuilderOpen(false);
    setFormIdToEdit(null);
    await loadForms();
  };

  const handleDelete = async () => {
    if (!formToDelete) return;
    setIsDeleting(true);
    setDeleteError("");
    try {
      await deleteForm(formToDelete.id);
      setFormToDelete(null);
      if (String(selectedFormId) === String(formToDelete.id)) {
        setSelectedFormId("");
      }
      await loadForms();
    } catch (err) {
      setDeleteError(err.message);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <PageTitle
        title="Create Forms"
        description="Create custom forms and review the forms already created."
        button="+ Create Form"
        onButtonClick={openCreate}
      />

      <div className="filter-card admin-filter">
        <div className="filter-row">
          <div className="filter-group">
            <label>Form:</label>
            <TypeAhead
              options={formOptions}
              value={selectedFormId}
              onChange={setSelectedFormId}
              placeholder="Search forms"
              emptyMessage="No forms created"
              noMatchMessage="No forms found"
            />
          </div>

          {selectedFormId && (
            <button
              type="button"
              className="secondary-button"
              onClick={() => setSelectedFormId("")}
            >
              Clear
            </button>
          )}
        </div>
      </div>

      {(error || actionError) && (
        <div className="table-state-card">
          <div className="state-icon-badge danger">
            <i className="bi bi-exclamation-triangle"></i>
          </div>
          <h3>{actionError ? "Couldn't complete that action" : "Couldn't load forms"}</h3>
          <p>{actionError || error.message}</p>
          <button
            type="button"
            className="state-action-btn secondary"
            onClick={loadForms}
          >
            <i className="bi bi-arrow-clockwise"></i>
            <span>Retry</span>
          </button>
        </div>
      )}

      {error && forms.length === 0 ? null : loading ? (
        <div className="table-card">
          <div className="table-empty">
            <span>{showLoading ? "Loading…" : ""}</span>
          </div>
        </div>
      ) : forms.length === 0 ? (
        <div className="branch-empty-card">
          <i className="bi bi-ui-checks"></i>
          <h3>No forms found</h3>
          <p>Created forms will appear here.</p>
          <button type="button" className="branch-empty-action" onClick={openCreate}>
            + Create Form
          </button>
        </div>
      ) : (
        <DataTable
          headers={[
            { label: "Form name", sortKey: "name" },
            { label: "Created", sortKey: "created" },
            "Public link",
            "Actions",
          ]}
          className="users-table-card"
          rows={visibleForms.map((form) => {
            const publicUrl = getPublicFormUrl(form);
            return [
              form.title,
              formatDateTime(form.createdAt),
              form.published && publicUrl ? (
                <div key={`link-${form.id}`} className="form-public-link-cell">
                  <span className="form-public-link">{publicUrl}</span>
                  <button
                    type="button"
                    className="action-icon"
                    title={copiedFormId === form.id ? "Copied" : "Copy link"}
                    onClick={() => handleCopyLink(form)}
                  >
                    <i
                      className={`bi ${
                        copiedFormId === form.id ? "bi-check2" : "bi-copy"
                      }`}
                    ></i>
                  </button>
                </div>
              ) : (
                "Draft"
              ),
              <div key={`actions-${form.id}`} className="action-buttons">
                <button
                  type="button"
                  className="action-icon"
                  title="View"
                  onClick={() => handleView(form)}
                >
                  <i className="bi bi-eye"></i>
                </button>
                {form.published && (
                  <button
                    type="button"
                    className="action-icon"
                    title="Download QR"
                    onClick={() => handleDownloadQr(form)}
                  >
                    <i className="bi bi-download"></i>
                  </button>
                )}
                <button
                  type="button"
                  className="action-icon"
                  title="Edit"
                  onClick={() => {
                    setFormIdToEdit(form.id);
                    setIsBuilderOpen(true);
                  }}
                >
                  <i className="bi bi-pencil"></i>
                </button>
                <button
                  type="button"
                  className="action-icon danger"
                  title="Delete"
                  onClick={() => {
                    setDeleteError("");
                    setFormToDelete(form);
                  }}
                >
                  <i className="bi bi-trash"></i>
                </button>
              </div>,
            ];
          })}
          sortValues={visibleForms.map((form) => [
            form.title,
            form.createdAt,
            getPublicFormUrl(form),
            null,
          ])}
          itemLabel="forms"
          totalCount={forms.length}
        />
      )}

      {isBuilderOpen && (
        <FormBuilder
          formId={formIdToEdit}
          onClose={handleBuilderClose}
          onPublished={handlePublished}
        />
      )}

      {shareForm && (
        <FormShareModal
          form={shareForm}
          heading={shareHeading}
          showFields={showShareFields}
          onClose={() => setShareForm(null)}
        />
      )}

      {formToDelete && (
        <div
          className="add-user-overlay"
          onMouseDown={() => !isDeleting && setFormToDelete(null)}
        >
          <div
            className="add-user-modal is-confirm"
            onMouseDown={(event) => event.stopPropagation()}
          >
            <div className="add-user-header">
              <div>
                <h2>Delete Form</h2>
                <p>{formToDelete.title}</p>
              </div>
              <button
                type="button"
                className="add-user-close"
                onClick={() => setFormToDelete(null)}
                disabled={isDeleting}
              >
                <i className="bi bi-x"></i>
              </button>
            </div>
            <div className="add-user-body is-padded">
              <p className="confirm-text">
                Delete this form? The public link and QR code will stop working.
              </p>
              {deleteError && (
                <div className="add-user-error is-inline">{deleteError}</div>
              )}
            </div>
            <div className="add-user-footer">
              <button
                type="button"
                className="modal-cancel"
                onClick={() => setFormToDelete(null)}
                disabled={isDeleting}
              >
                Cancel
              </button>
              <button
                type="button"
                className="modal-save is-danger"
                onClick={handleDelete}
                disabled={isDeleting}
              >
                {isDeleting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
