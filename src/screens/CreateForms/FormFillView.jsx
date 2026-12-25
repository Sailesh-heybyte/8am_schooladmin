import { useMemo, useState } from "react";
import { getAnswerFields, isDisplayField } from "../../mocks/forms.js";
import logoMark from "../../assets/8am-mark.png";
import FormImage from "./FormImage.jsx";
import "./PublicForm.scss";

const CHOICE_TYPES = new Set(["multiple_choice", "dropdown"]);

function getOptionLetter(index) {
  return index < 26 ? String.fromCharCode(65 + index) : String(index + 1);
}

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

export default function FormFillView({ form, preview = false, onClose, onSubmit }) {
  const pages = form?.pages || [];
  const fields = getAnswerFields(form || {});
  const totalPages = pages.length;
  const isSinglePage = totalPages <= 1;
  const [currentStep, setCurrentStep] = useState(1);
  const [direction, setDirection] = useState("forward");
  const [values, setValues] = useState(() => buildInitialValues(fields));
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const visibleFields = pages[Math.max(currentStep - 1, 0)]?.fields || [];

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
          value={value ?? ""}
          placeholder={field.placeholder || "Type your answer here..."}
          onChange={(event) => updateValue(field.id, event.target.value)}
        />
      );
    }

    if (field.type === "date" || field.type === "time" || field.type === "number" || field.type === "phone") {
      return (
        <input
          className="typeform-input"
          type={field.type === "phone" ? "tel" : field.type}
          value={value ?? ""}
          placeholder={field.placeholder || ""}
          onChange={(event) => updateValue(field.id, event.target.value)}
        />
      );
    }

    if (CHOICE_TYPES.has(field.type)) {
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
        placeholder={field.placeholder || "Type your answer here..."}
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
          {!isSinglePage && (
            <p className="page-form-progress">
              Page {currentStep} of {totalPages}
            </p>
          )}
        </div>
        <div className="page-field-list">
          {visibleFields.map((field) => {
            if (isDisplayField(field) && !field.imageSrc && !preview) return null;
            return (
              <div className="page-field-block" key={field.id}>
                {field.label && (
                  <h2 className="question-title">
                    {field.label}
                    {field.required && !isDisplayField(field) && (
                      <span className="required-mark"> *</span>
                    )}
                  </h2>
                )}
                {field.helpText && <p className="page-field-help">{field.helpText}</p>}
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
          {!isSinglePage && currentStep > 1 && (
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
            {isLastPage
              ? isSubmitting
                ? "Submitting..."
                : "Submit"
              : "Next"}
          </button>
        </div>
      </div>
    );
  };

  return (
    <div className="public-form-page">
      <header className="site-brand-bar">
        <img src={logoMark} alt="" className="site-brand-logo" />
        <span>8AM</span>
      </header>

      {preview && (
        <button type="button" className="preview-close-btn" onClick={onClose}>
          Close preview
        </button>
      )}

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
        <div
          key={currentStep}
          className={`step-viewport ${transitionClass}`}
        >
          {renderContent()}
        </div>
      </main>
    </div>
  );
}
