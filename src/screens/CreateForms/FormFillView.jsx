import { useMemo, useState } from "react";

import FormQuestionInput from "./FormQuestionInput.jsx";

import { getAnswerFields, isDisplayField } from "../../mocks/forms.js";
import {
  PHONE_PREVIEW_HEIGHT,
  PHONE_PREVIEW_WIDTH,
  buildInitialValues,
  formatAnswer,
  getIsPhoneScreen,
  usePhonePreviewScale,
  usePhoneScreen,
  validateField,
} from "./formHelpers.js";

import logoMark from "../../assets/8am-mark.png";

function FormFillView({ form, preview = false, onClose, onSubmit }) {
  // State management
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

  // Data processing
  const pages = useMemo(() => form?.pages || [], [form]);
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
  const fields = getAnswerFields(form || {});
  const totalPages = pages.length;
  const isSinglePage = totalPages <= 1;

  const visibleFields = pages[currentStep - 1]?.fields || [];
  const renderedFields = visibleFields.filter(
    (field) => !(isDisplayField(field) && !field.imageSrc && !preview),
  );
  const isSingleFieldPage = renderedFields.length === 1;
  const isStartPage = currentStep === 1 && visibleFields.length === 0;

  const progressValue =
    totalPages === 0
      ? 0
      : Math.min(totalPages, Math.max(currentStep - 1, 0));

  const isQuestion = currentStep >= 1 && currentStep <= totalPages;
  const isLastPage = currentStep === totalPages;
  const transitionClass =
    direction === "backward" ? "slide-in-down" : "slide-in-up";
  const summaryRows =
    currentStep > totalPages
      ? fields
          .map((field) => ({
            key: field.id,
            label: field.label,
            value: formatAnswer(field, values[field.id]),
          }))
          .filter((row) => row.value)
      : [];

  // Event handlers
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

  // UI rendering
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
          {currentStep > totalPages ? (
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
          ) : (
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
                  {renderedFields.map((field) => (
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
                            <p className="question-description">
                              {field.helpText}
                            </p>
                          )}
                        </div>
                      </div>
                      <div className="question-body">
                        <FormQuestionInput
                          field={field}
                          value={values[field.id]}
                          preview={preview}
                          onChange={(nextValue) =>
                            updateValue(field.id, nextValue)
                          }
                          onError={setError}
                        />
                      </div>
                    </div>
                  ))}
                  {error && (
                    <div className="validation-pill" role="alert">
                      <i
                        className="bi bi-exclamation-triangle-fill"
                        aria-hidden="true"
                      ></i>
                      <span>{error}</span>
                    </div>
                  )}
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
          )}
        </div>
      </main>
    </div>
  );

  return !preview ? (
    formPage
  ) : (
    <>
      <button type="button" className="preview-close-btn" onClick={onClose}>
        Close preview
      </button>
      {!isPhoneScreen && (
        <div className="preview-view-toggle">
          <div className="view-mode-toggle" role="group" aria-label="Form view">
            <button
              type="button"
              className={viewMode === "desktop" ? "is-active" : ""}
              aria-pressed={viewMode === "desktop"}
              aria-label="Desktop"
              title="Desktop"
              onClick={() => setViewMode("desktop")}
            >
              <i className="bi bi-display" aria-hidden="true"></i>
            </button>
            <button
              type="button"
              className={viewMode === "mobile" ? "is-active" : ""}
              aria-pressed={viewMode === "mobile"}
              aria-label="Mobile"
              title="Mobile"
              onClick={() => setViewMode("mobile")}
            >
              <i className="bi bi-phone" aria-hidden="true"></i>
            </button>
          </div>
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
                <div className="preview-phone-status" aria-hidden="true">
                  <span className="preview-phone-time">9:19</span>
                  <span className="preview-phone-trailing">
                    <svg
                      className="preview-phone-wifi"
                      viewBox="0 0 12 12"
                      width="12"
                      height="12"
                    >
                      <path
                        d="M1.2 4.35c2.7-2.45 6.9-2.45 9.6 0"
                        fill="none"
                        stroke="#000"
                        strokeWidth="1.25"
                        strokeLinecap="round"
                      />
                      <path
                        d="M2.85 6.15c1.75-1.55 4.55-1.55 6.3 0"
                        fill="none"
                        stroke="#000"
                        strokeWidth="1.25"
                        strokeLinecap="round"
                      />
                      <path
                        d="M4.5 7.9c.85-.75 2.15-.75 3 0"
                        fill="none"
                        stroke="#000"
                        strokeWidth="1.25"
                        strokeLinecap="round"
                      />
                      <circle cx="6" cy="9.55" r="0.7" fill="#000" />
                    </svg>
                    <span className="preview-phone-battery">
                      <span className="preview-phone-battery-level"></span>
                    </span>
                  </span>
                </div>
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

export default FormFillView;
