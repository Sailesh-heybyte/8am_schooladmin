import { useMemo, useState } from "react";

import { PhoneStatusBar, ViewModeToggle } from "./PreviewControls.jsx";
import FormImage from "./FormImage.jsx";
import { RatingStars, ScaleSlider, ChoiceOption } from "./FieldControls.jsx";
import { DatePicker, TimeChooser } from "./DateTimeFields.jsx";

import {
  getIsPhoneScreen,
  usePhoneScreen,
  PHONE_PREVIEW_WIDTH,
  PHONE_PREVIEW_HEIGHT,
  usePhonePreviewScale,
} from "./usePhonePreview.js";

import {
  getAnswerFields,
  getDefaultPlaceholder,
  isDisplayField,
} from "../../mocks/forms.js";
import {
  getOptionLetter,
  buildInitialValues,
  PHONE_DIGIT_COUNT,
  sanitizePhoneValue,
  validateField,
  formatAnswer,
  getScaleBounds,
} from "./formHelpers.js";

import logoMark from "../../assets/8am-mark.png";

function FormFillView({ form, preview = false, onClose, onSubmit }) {
  const [currentStep, setCurrentStep] = useState(1);
  const [direction, setDirection] = useState("forward");
  const [viewMode, setViewMode] = useState(() =>
    getIsPhoneScreen() ? "mobile" : "desktop",
  );

  const [values, setValues] = useState(() =>
    buildInitialValues(getAnswerFields(form || {})),
  );
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState("");

  const isPhoneScreen = usePhoneScreen();

  const activeViewMode = isPhoneScreen ? "mobile" : viewMode;
  const showPhoneFrame =
    preview && !isPhoneScreen && activeViewMode === "mobile";
  const phoneScale = usePhonePreviewScale(showPhoneFrame);

  const pages = useMemo(() => form?.pages || [], [form]);
  const fields = getAnswerFields(form || {});
  const totalPages = pages.length;
  const isSinglePage = totalPages <= 1;

  const visibleFields = pages[currentStep - 1]?.fields || [];
  const renderedFields = visibleFields.filter(
    (field) => !(isDisplayField(field) && !field.imageSrc && !preview),
  );
  const isSingleFieldPage = renderedFields.length === 1;
  const isStartPage = currentStep === 1 && visibleFields.length === 0;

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

  const progressValue = useMemo(() => {
    if (totalPages === 0) return 0;
    return Math.min(totalPages, Math.max(currentStep - 1, 0));
  }, [currentStep, totalPages]);

  const isQuestion = currentStep >= 1 && currentStep <= totalPages;
  const isLastPage = currentStep === totalPages;
  const transitionClass =
    direction === "backward" ? "slide-in-down" : "slide-in-up";

  // Field changes
  const updateValue = (fieldId, nextValue) => {
    setValues((prev) => ({ ...prev, [fieldId]: nextValue }));
    setError("");
    setSubmitError("");
  };

  const handleTextAreaChange = (event, field) => {
    event.target.style.height = "auto";
    event.target.style.height = `${event.target.scrollHeight}px`;
    updateValue(field.id, event.target.value);
  };

  const handlePhoneChange = (event, field) => {
    const nextValue = sanitizePhoneValue(event.target.value);
    event.target.value = nextValue;
    updateValue(field.id, nextValue);
  };

  const handleChoiceToggle = (field, selected, option) =>
    updateValue(
      field.id,
      selected.includes(option)
        ? selected.filter((item) => item !== option)
        : [...selected, option],
    );

  const handleRemoveFile = (field, files, index) =>
    updateValue(
      field.id,
      files.filter((_, fileIndex) => fileIndex !== index),
    );

  const handleFileChange = (event, field, files) => {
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
  };

  // Validation and navigation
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

  // Field rendering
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
          onChange={(event) => handleTextAreaChange(event, field)}
        />
      );
    }

    if (field.type === "date") {
      return (
        <DatePicker
          value={value ?? ""}
          onChange={(nextValue) => updateValue(field.id, nextValue)}
        />
      );
    }

    if (field.type === "time") {
      return (
        <TimeChooser
          value={value ?? ""}
          onChange={(nextValue) => updateValue(field.id, nextValue)}
        />
      );
    }

    if (field.type === "phone") {
      return (
        <input
          className="typeform-input"
          type="tel"
          inputMode="numeric"
          autoComplete="tel"
          maxLength={PHONE_DIGIT_COUNT}
          value={sanitizePhoneValue(value)}
          placeholder={field.placeholder || getDefaultPlaceholder(field.type)}
          onChange={(event) => handlePhoneChange(event, field)}
        />
      );
    }

    if (field.type === "number") {
      return (
        <input
          className="typeform-input"
          type="number"
          value={value ?? ""}
          placeholder={field.placeholder || getDefaultPlaceholder(field.type)}
          onChange={(event) => updateValue(field.id, event.target.value)}
        />
      );
    }

    if (field.admissionKey && field.type === "dropdown") {
      return (
        <select
          className="typeform-input"
          aria-label={field.label}
          value={value || ""}
          onChange={(event) => updateValue(field.id, event.target.value)}
        >
          <option value="">Select {field.label.toLowerCase()}</option>
          {field.options.map((option) => (
            <option key={option}>{option}</option>
          ))}
        </select>
      );
    }

    if (FILL_CHOICE_TYPES.has(field.type)) {
      return (
        <div
          className="choices-stack"
          role="radiogroup"
          aria-label={field.label}
        >
          {field.options.map((option, index) => (
            <ChoiceOption
              key={`${field.id}-${option}`}
              letter={getOptionLetter(index)}
              label={option}
              role="radio"
              selected={value === option}
              onToggle={() =>
                updateValue(field.id, value === option ? "" : option)
              }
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
              onToggle={() => handleChoiceToggle(field, selected, option)}
            />
          ))}
        </div>
      );
    }

    if (field.type === "rating") {
      const { max } = getScaleBounds(field);
      return (
        <div className="scale-stack">
          <RatingStars
            max={max}
            value={value}
            onChange={(nextValue) => updateValue(field.id, nextValue)}
          />
        </div>
      );
    }

    if (field.type === "linear_scale") {
      const { min, max } = getScaleBounds(field);
      return (
        <div className="scale-stack">
          <ScaleSlider
            min={min}
            max={max}
            value={value}
            onChange={(nextValue) => updateValue(field.id, nextValue)}
          />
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
                onClick={() => handleRemoveFile(field, files, index)}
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
                onChange={(event) => handleFileChange(event, field, files)}
              />
            </label>
          )}
        </div>
      );
    }

    return (
      <input
        className="typeform-input"
        type={field.admissionKey === "email" ? "email" : "text"}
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
              {preview ? (
                "This is a preview. The response was not saved."
              ) : (
                <>
                  Your response has been recorded for{" "}
                  <strong>{form.title}</strong>.
                </>
              )}
            </p>
            {summaryRows.length > 0 && (
              <div
                className="submission-summary"
                aria-label="Submitted details"
              >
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
      <div
        className={`question-step is-page-stack${
          isSingleFieldPage ? " is-single-field" : ""
        }${isStartPage ? " is-start-page" : ""}`}
      >
        {currentStep === 1 && (
          <div className="page-form-header">
            <h1 className="page-form-title">{form.title}</h1>
            {form.description && (
              <p className="page-form-description">{form.description}</p>
            )}
          </div>
        )}
        {!isStartPage && (
          <div className="page-field-list">
            {visibleFields.map((field) => {
              if (isDisplayField(field) && !field.imageSrc && !preview)
                return null;
              return (
                <div className="page-field-block" key={field.id}>
                  <div className="question-header">
                    {questionNumbers[field.id] && (
                      <span
                        className="question-number-badge"
                        aria-hidden="true"
                      >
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
                  <div className="question-body">
                    {renderQuestionBody(field)}
                  </div>
                </div>
              );
            })}
            <ValidationPill message={error} />
          </div>
        )}
        {submitError && (
          <div className="submit-error-banner" role="alert">
            <i
              className="bi bi-exclamation-triangle-fill"
              aria-hidden="true"
            ></i>
            <span>{submitError}</span>
          </div>
        )}
        <div className="question-actions-bar">
          {currentStep > 1 && (
            <>
              <button
                type="button"
                className="hero-register-btn is-secondary desktop-back-button"
                onClick={goPrev}
                disabled={isSubmitting}
              >
                Back
              </button>
              <button
                type="button"
                className="mobile-back-button"
                onClick={goPrev}
                disabled={isSubmitting}
                aria-label="Previous page"
              >
                <i className="bi bi-chevron-up" aria-hidden="true"></i>
              </button>
            </>
          )}
          <button
            type="button"
            className="hero-register-btn"
            onClick={isLastPage ? handleSubmit : goNext}
            disabled={isSubmitting}
          >
            {isLastPage && !isStartPage ? (
              isSubmitting ? (
                "Submitting..."
              ) : (
                <>
                  <span>Submit</span>
                  <i
                    className="bi bi-arrow-right ok-arrow"
                    aria-hidden="true"
                  ></i>
                </>
              )
            ) : (
              <>
                <span>{isStartPage ? "Start" : "OK"}</span>
                <i
                  className="bi bi-arrow-right ok-arrow"
                  aria-hidden="true"
                ></i>
              </>
            )}
          </button>
        </div>
      </div>
    );
  };

  const formPage = (
    <div
      className={`public-form-page${
        preview && activeViewMode === "mobile" ? " is-mobile-view" : ""
      }`}
    >
      {!preview && (
        <header className="site-brand-bar">
          <img src={logoMark} alt="" className="site-brand-logo" />
          <span>8AM</span>
        </header>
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
                width: `${
                  totalPages ? (progressValue / totalPages) * 100 : 0
                }%`,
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

  if (!preview) return formPage;

  return (
    <>
      <button type="button" className="preview-close-btn" onClick={onClose}>
        Close preview
      </button>
      {!isPhoneScreen && (
        <div className="preview-view-toggle">
          <ViewModeToggle value={viewMode} onChange={setViewMode} />
        </div>
      )}
      {showPhoneFrame ? (
        <div className="preview-phone-stage">
          <div
            className="preview-phone-slot"
            style={{
              width: `${PHONE_PREVIEW_WIDTH * phoneScale}px`,
              height: `${PHONE_PREVIEW_HEIGHT * phoneScale}px`,
            }}
          >
            <div
              className="preview-phone"
              style={{ transform: `scale(${phoneScale})` }}
            >
              <div className="preview-phone-screen">
                <div className="preview-phone-island" aria-hidden="true"></div>
                <PhoneStatusBar />
                <div className="preview-phone-content">{formPage}</div>
              </div>
            </div>
          </div>
        </div>
      ) : (
        formPage
      )}
    </>
  );
}

const FILL_CHOICE_TYPES = new Set(["multiple_choice", "dropdown"]);

function ValidationPill({ message }) {
  if (!message) return null;
  return (
    <div className="validation-pill" role="alert">
      <i className="bi bi-exclamation-triangle-fill" aria-hidden="true"></i>
      <span>{message}</span>
    </div>
  );
}

export default FormFillView;
