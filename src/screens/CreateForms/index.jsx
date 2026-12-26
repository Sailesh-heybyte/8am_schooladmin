import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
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
  configureAdmissions,
  createEmptyPage,
  createForm,
  deleteForm,
  getAnswerFields,
  getDefaultPlaceholder,
  getForm,
  getForms,
  getPublicForm,
  getPublicFormUrl,
  isDisplayField,
  publishForm,
  updateForm,
} from "../../mocks/forms.js";
import { deleteResponsesForForm, submitPublicForm } from "../../mocks/formResponses.js";
import { downloadFormQr } from "../../utils/downloadQr.js";
import { readFormImage } from "../../utils/readFormImage.js";
import logoMark from "../../assets/8am-mark.png";
import BuilderPageTabs from "./BuilderPageTabs.jsx";
import "../Roles/RoleModal.scss";
import "./CreateForms.scss";

const DEFAULT_FORM_TITLE = "Untitled form";
const FORM_TITLE_PLACEHOLDER = "Form title";
const PHONE_SCREEN_QUERY = "(max-width: 767px)";

function getIsPhoneScreen() {
  return window.matchMedia(PHONE_SCREEN_QUERY).matches;
}

function usePhoneScreen() {
  const [isPhoneScreen, setIsPhoneScreen] = useState(getIsPhoneScreen);

  useEffect(() => {
    const media = window.matchMedia(PHONE_SCREEN_QUERY);
    const syncView = () => setIsPhoneScreen(media.matches);
    syncView();
    media.addEventListener("change", syncView);
    return () => media.removeEventListener("change", syncView);
  }, []);

  return isPhoneScreen;
}

const PHONE_PREVIEW_WIDTH = 336.6;
const PHONE_PREVIEW_HEIGHT = 687.7;

function usePhonePreviewScale(enabled) {
  const [scale, setScale] = useState(1);

  useEffect(() => {
    if (!enabled) return undefined;

    const updateScale = () => {
      const next = Math.min(
        1,
        (window.innerWidth - 48) / PHONE_PREVIEW_WIDTH,
        (window.innerHeight - 96) / PHONE_PREVIEW_HEIGHT,
      );
      setScale(Number.isFinite(next) && next > 0 ? next : 1);
    };

    updateScale();
    window.addEventListener("resize", updateScale);
    return () => window.removeEventListener("resize", updateScale);
  }, [enabled]);

  return enabled ? scale : 1;
}

function PhoneStatusBar() {
  return (
    <div className="preview-phone-status" aria-hidden="true">
      <span className="preview-phone-time">9:19</span>
      <span className="preview-phone-trailing">
        <svg className="preview-phone-wifi" viewBox="0 0 12 12" width="12" height="12">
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
  );
}

function ViewModeToggle({ value, onChange }) {
  return (
    <div className="view-mode-toggle" role="group" aria-label="Form view">
      <button
        type="button"
        className={value === "desktop" ? "is-active" : ""}
        aria-pressed={value === "desktop"}
        aria-label="Desktop"
        title="Desktop"
        onClick={() => onChange("desktop")}
      >
        <i className="bi bi-display" aria-hidden="true"></i>
      </button>
      <button
        type="button"
        className={value === "mobile" ? "is-active" : ""}
        aria-pressed={value === "mobile"}
        aria-label="Mobile"
        title="Mobile"
        onClick={() => onChange("mobile")}
      >
        <i className="bi bi-phone" aria-hidden="true"></i>
      </button>
    </div>
  );
}

function getOptionLetter(index) {
  return index < 26 ? String.fromCharCode(65 + index) : String(index + 1);
}

function getEditableFormTitle(value) {
  const trimmed = String(value || "").trim();
  if (!trimmed || trimmed === DEFAULT_FORM_TITLE || trimmed === FORM_TITLE_PLACEHOLDER) {
    return "";
  }
  return value;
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

const PHONE_DIGIT_COUNT = 10;

function sanitizePhoneValue(raw) {
  return String(raw || "").replace(/\D/g, "").slice(0, PHONE_DIGIT_COUNT);
}

function validateField(field, value) {
  if (field.admissionKey === "email" && value && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)) {
    return "Enter a valid email address";
  }
  if (isDisplayField(field)) return "";

  if (field.type === "phone") {
    const digits = sanitizePhoneValue(value);
    if (!digits) {
      return field.required ? `${field.label || "This field"} is required` : "";
    }
    if (digits.length !== PHONE_DIGIT_COUNT) {
      return "Enter a 10-digit phone number";
    }
    return "";
  }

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
    if (files.length === 0) return `${field.label || "This field"} is required`;
    if (files.length > field.fileMaxCount) {
      return `You can upload up to ${field.fileMaxCount} files`;
    }
    return "";
  }

  return hasValue(value) ? "" : `${field.label || "This field"} is required`;
}

function formatAnswer(field, value) {
  if (field.type === "checkboxes") {
    return Array.isArray(value) ? value.join(", ") : "";
  }
  if (field.type === "file_upload") {
    return Array.isArray(value) ? value.map((file) => file.name).join(", ") : "";
  }
  if (field.type === "date") return formatDateInput(value) || String(value ?? "").trim();
  if (field.type === "time") return formatTimeLabel(value) || String(value ?? "").trim();
  return String(value ?? "").trim();
}

function getScaleBounds(field) {
  if (field.type === "rating") {
    return { min: 1, max: Math.max(1, Number(field.ratingMax) || 5) };
  }

  const minValue = Number(field.scaleMin);
  const maxValue = Number(field.scaleMax);
  const min = Number.isFinite(minValue) ? minValue : 1;
  const max = Number.isFinite(maxValue) ? maxValue : 5;
  return min <= max ? { min, max } : { min: max, max: min };
}

function RatingStars({ max, value, readOnly = false, onChange }) {
  const selected = Number(value) || 0;
  const [hover, setHover] = useState(0);
  const shown = hover || selected;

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
            onClick={() => {
              if (readOnly) return;
              onChange?.(selected === star ? "" : String(star));
            }}
          >
            <i className={`bi ${star <= shown ? "bi-star-fill" : "bi-star"}`} aria-hidden="true"></i>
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

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function pad2(value) {
  return String(value).padStart(2, "0");
}

function parseDateValue(value) {
  const match = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return Number.isNaN(date.getTime()) ? null : date;
}

function parseTimeValue(value) {
  const match = String(value || "").match(/^(\d{2}):(\d{2})$/);
  if (!match) return null;
  const hour24 = Number(match[1]);
  const minute = Number(match[2]);
  if (hour24 > 23 || minute > 59) return null;
  return { hour24, minute };
}

function formatDateInput(value) {
  const date = parseDateValue(value);
  if (!date) return "";
  return `${pad2(date.getDate())}/${pad2(date.getMonth() + 1)}/${date.getFullYear()}`;
}

function parseDateInput(text) {
  const match = String(text || "")
    .trim()
    .match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!match) return "";
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
    return "";
  }
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

function maskDateInput(raw) {
  const digits = String(raw || "").replace(/\D/g, "").slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

function formatTimeLabel(value) {
  const parsed = parseTimeValue(value);
  if (!parsed) return "";
  const hour12 = parsed.hour24 % 12 || 12;
  return `${hour12}:${pad2(parsed.minute)} ${parsed.hour24 >= 12 ? "PM" : "AM"}`;
}

function DateCalendar({ value, onChange }) {
  const selected = parseDateValue(value);
  const today = new Date();
  const [cursor, setCursor] = useState(() => selected || today);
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
          if (!day) return <span key={`empty-${index}`} className="date-calendar-empty" />;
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
              className={`date-calendar-day${isSelected ? " is-selected" : ""}${isToday ? " is-today" : ""}`}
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
  const rootRef = useRef(null);
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(() => formatDateInput(value));
  const shown = formatDateInput(value);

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
      <div className="time-chooser-value">{hasValue ? formatTimeLabel(value) : "Choose a time"}</div>
      <div className="time-chooser-controls">
        <label>
          Hour
          <select
            value={hour12}
            disabled={readOnly}
            tabIndex={readOnly ? -1 : 0}
            aria-label="Hour"
            onChange={(event) => commit(event.target.value, minute === "" ? 0 : minute, period || "AM")}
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
            onChange={(event) => commit(hour12 || 12, event.target.value, period || "AM")}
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
              onClick={() => commit(hour12 || 12, minute === "" ? 0 : minute, item)}
            >
              {item}
            </button>
          ))}
        </div>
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

function ValidationPill({ message }) {
  if (!message) return null;
  return (
    <div className="validation-pill" role="alert">
      <i className="bi bi-exclamation-triangle-fill" aria-hidden="true"></i>
      <span>{message}</span>
    </div>
  );
}

function FormFillView({
  form,
  preview = false,
  onClose,
  onSubmit,
}) {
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
  const isPhoneScreen = usePhoneScreen();
  const [viewMode, setViewMode] = useState(() =>
    getIsPhoneScreen() ? "mobile" : "desktop",
  );
  const activeViewMode = isPhoneScreen ? "mobile" : viewMode;
  const showPhoneFrame = preview && !isPhoneScreen && activeViewMode === "mobile";
  const phoneScale = usePhonePreviewScale(showPhoneFrame);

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
          onChange={(event) => {
            const nextValue = sanitizePhoneValue(event.target.value);
            event.target.value = nextValue;
            updateValue(field.id, nextValue);
          }}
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
        <select className="typeform-input" aria-label={field.label} value={value || ""}
          onChange={event => updateValue(field.id, event.target.value)}>
          <option value="">Select {field.label.toLowerCase()}</option>
          {field.options.map(option => <option key={option}>{option}</option>)}
        </select>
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
              <span>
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
        )}
        {submitError && (
          <div className="submit-error-banner" role="alert">
            <i className="bi bi-exclamation-triangle-fill" aria-hidden="true"></i>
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
                  <i className="bi bi-arrow-right ok-arrow" aria-hidden="true"></i>
                </>
              )
            ) : (
              <>
                <span>{isStartPage ? "Start" : "OK"}</span>
                <i className="bi bi-arrow-right ok-arrow" aria-hidden="true"></i>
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

  const shownValue = value === placeholder ? "" : value;

  if (!editing) {
    if (!shownValue && !placeholder) return null;
    return (
      <div
        className={`${displayClassName}${shownValue ? "" : " is-empty"}`}
        onClick={(event) => {
          stopCardClick(event);
          setEditing(true);
        }}
      >
        {shownValue || placeholder}
        {requiredMark && shownValue ? <span className="required-mark"> *</span> : null}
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
  const previewPlaceholder = field.placeholder || getDefaultPlaceholder(field.type);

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

function CanvasFieldBody({ field, selected, onChange, onSelect, onImageError }) {
  const [editingOption, setEditingOption] = useState(-1);

  useEffect(() => {
    if (!selected) setEditingOption(-1);
  }, [selected]);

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
      </div>
    );
  }

  if (BUILDER_CHOICE_TYPES.has(field.type)) {
    return (
      <div className="choices-stack">
        {field.options.map((option, index) =>
          editingOption === index ? (
            <div className="typeform-choice-option builder-choice-edit" key={`${field.id}-${index}`}>
              <span className="choice-key-badge" aria-hidden="true">
                {getOptionLetter(index)}
              </span>
              <input
                autoFocus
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
                onBlur={() => setEditingOption(-1)}
              />
              <button
                type="button"
                className="builder-option-remove"
                title="Remove option"
                onMouseDown={(event) => event.preventDefault()}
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
          ) : (
            <button
              type="button"
              className="typeform-choice-option"
              key={`${field.id}-${index}`}
              onClick={(event) => {
                stopCardClick(event);
                onSelect?.();
                setEditingOption(index);
              }}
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
      <div className="builder-canvas-tools" onClick={stopCardClick}>
        <button type="button" className="builder-drag-handle" {...attributes} {...listeners}>
          <i className="bi bi-grip-vertical"></i>
        </button>
        <button
          type="button"
          className="action-icon danger"
          disabled={Boolean(field.admissionKey)}
          title={field.admissionKey ? "Standard Admissions field" : "Remove field"}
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

function FormBuilder({ formId, onClose, onPublished }) {
  const isEdit = Boolean(formId);
  const [savedFormId, setSavedFormId] = useState(formId);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isAdmissions, setIsAdmissions] = useState(false);
  const [pages, setPages] = useState([createEmptyPage()]);
  const [activePageIndex, setActivePageIndex] = useState(0);
  const [selectedFieldId, setSelectedFieldId] = useState("");
  const [fieldSearch, setFieldSearch] = useState("");
  const [previewOpen, setPreviewOpen] = useState(false);
  const isPhoneScreen = usePhoneScreen();
  const activeViewMode = isPhoneScreen ? "mobile" : "desktop";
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
        setTitle(getEditableFormTitle(form.title));
        setDescription(form.description || "");
        setIsAdmissions(Boolean(form.isAdmissions));
        setPages(configureAdmissions(form.pages?.length ? form.pages : [createEmptyPage()], form.isAdmissions));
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

  const payload = ({ fallbackTitle = false } = {}) => {
    const normalizedPages = pages.map((page) => ({
      ...page,
      fields: page.fields.map((field) => ({
        ...field,
        label: field.label.trim(),
        options: field.options.map((option) => option.trim()).filter(Boolean),
        required: isDisplayField(field) ? false : field.required,
      })),
    }));
    const filledPages = normalizedPages.filter((page) => page.fields.length > 0);
    const nextTitle = getEditableFormTitle(title);
    const previewPages =
      filledPages.length > 0
        ? normalizedPages.filter(
            (page, index) => index === 0 || page.fields.length > 0,
          )
        : normalizedPages;

    return {
      title: nextTitle || (fallbackTitle ? DEFAULT_FORM_TITLE : ""),
      description: description.trim(),
      isAdmissions,
      pages: previewPages,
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
    setSelectedFieldId("");
  };

  const removePageAt = (indexToRemove) => {
    if (pages.length <= 1) return;
    const remaining = pages.filter((_, index) => index !== indexToRemove);
    const standard = pages[indexToRemove].fields.filter(field => field.admissionKey);
    setPages(remaining.map((page, index) => index ? page : {...page, fields: [...standard, ...page.fields]}));
    setActivePageIndex((prev) => {
      if (indexToRemove < prev) return prev - 1;
      if (indexToRemove === prev) return Math.max(0, Math.min(prev, pages.length - 2));
      return prev;
    });
    setSelectedFieldId("");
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
    if (!getEditableFormTitle(title)) {
      setError("Form title is required.");
      return;
    }
    if (isAdmissions && pages.some(page => page.fields.some(field =>
      field.admissionKey && (!field.label.trim() ||
        (field.type === "dropdown" && !field.options.some(option => option.trim())))))) {
      setError("Add a label and available options for each Admissions field.");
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
      {error && (
        <div className="form-builder-error" role="alert">
          <i className="bi bi-exclamation-circle" aria-hidden="true"></i>
          <span>{error}</span>
          <button
            type="button"
            className="form-builder-error-close"
            aria-label="Dismiss"
            onClick={() => setError("")}
          >
            <i className="bi bi-x"></i>
          </button>
        </div>
      )}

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
            <button
              type="button"
              role="switch"
              aria-checked={isAdmissions}
              className={`builder-admissions-toggle${isAdmissions ? " is-active" : ""}`}
              onClick={() => {
                setPages(configureAdmissions(pages, !isAdmissions));
                setIsAdmissions(!isAdmissions);
                setActivePageIndex(0);
                setSelectedFieldId("");
              }}
            >
              <span className="builder-admissions-switch" aria-hidden="true">
                <span className="builder-admissions-thumb" />
              </span>
              <span>Admissions</span>
            </button>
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

          <BuilderPageTabs
            pages={pages}
            activePageIndex={activePageIndex}
            onSelectPage={(index) => {
              setActivePageIndex(index);
              setSelectedFieldId("");
            }}
            onAddPage={() => {
              setPages((prev) => [...prev, createEmptyPage()]);
              setActivePageIndex(pages.length);
              setSelectedFieldId("");
            }}
            onRemovePage={removePageAt}
          />

          <div className="builder-canvas-card">
            <div className="builder-canvas-body">
              <div
                className={`public-form-page is-builder-canvas${
                  activeViewMode === "mobile" ? " is-mobile-view" : ""
                }`}
                onClick={() => setSelectedFieldId("")}
              >
              <div
                className={`question-step is-page-stack${
                  activePage.fields.length === 1 ? " is-single-field" : ""
                }`}
              >
                {activePageIndex === 0 && (
                  <div
                    className="page-form-header"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <CanvasInlineEdit
                      value={getEditableFormTitle(title)}
                      placeholder={FORM_TITLE_PLACEHOLDER}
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
                )}
                {activePage.fields.length === 0 ? (
                  <div className="builder-empty-canvas">
                    <p>This page is blank. Add a field to show it here.</p>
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
          </div>
        </main>
      </div>

      {previewOpen && (
        <div className="builder-preview-overlay">
          <FormFillView
            form={payload({ fallbackTitle: true })}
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
  onClose,
  heading = "Form published",
  qrView = false,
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
        className="add-user-modal is-medium"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="add-user-header">
          <div>
            <h2>{heading}</h2>
            <p>{form.title || DEFAULT_FORM_TITLE}</p>
          </div>
          <div className="form-share-header-actions">
            {qrView && publicUrl && (
              <button
                type="button"
                className="add-user-close form-share-download"
                title="Download QR"
                aria-label="Download QR"
                onClick={handleDownload}
                disabled={!qrSrc}
              >
                <i className="bi bi-download"></i>
              </button>
            )}
            <button type="button" className="add-user-close" onClick={onClose}>
              <i className="bi bi-x"></i>
            </button>
          </div>
        </div>

        <div className="add-user-body is-padded">
          {publicUrl && (
            <>
              {!qrView && (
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
              )}

              <div className={`form-share-qr${qrView ? " is-qr-view" : ""}`}>
                {qrSrc ? (
                  <img src={qrSrc} alt={`QR code for ${form.title || DEFAULT_FORM_TITLE}`} />
                ) : (
                  <p>Generating QR code...</p>
                )}
              </div>
            </>
          )}

          {error && <div className="add-user-error is-inline">{error}</div>}
        </div>

        <div className="add-user-footer">
          <button type="button" className="modal-cancel" onClick={onClose}>
            Close
          </button>
          {!qrView && publicUrl && (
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
  const navigate = useNavigate();
  const [forms, setForms] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [selectedFormId, setSelectedFormId] = useState("");
  const [isBuilderOpen, setIsBuilderOpen] = useState(false);
  const [formIdToEdit, setFormIdToEdit] = useState(null);
  const [shareForm, setShareForm] = useState(null);
  const [qrForm, setQrForm] = useState(null);
  const [viewForm, setViewForm] = useState(null);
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
        label: form.title || DEFAULT_FORM_TITLE,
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

  const handleView = (form) => {
    setActionError("");
    setViewForm(form);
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

  const handlePublished = async (savedForm) => {
    setIsBuilderOpen(false);
    setFormIdToEdit(null);
    setError(null);
    setSelectedFormId("");
    await loadForms();
    setShareForm(savedForm);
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
      await deleteResponsesForForm(formToDelete.id);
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
    <div className="create-forms-screen">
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
            const isPublished = Boolean(form.published && publicUrl);
            return [
              form.title || DEFAULT_FORM_TITLE,
              formatDateTime(form.createdAt),
              <div key={`link-${form.id}`} className="form-public-link-cell">
                {isPublished ? (
                  <span className="form-public-link-wrap">
                    <button
                      type="button"
                      className="form-public-link is-copyable"
                      title="Tap to copy"
                      aria-label={`Copy public link for ${form.title || DEFAULT_FORM_TITLE}`}
                      onClick={() => handleCopyLink(form)}
                    >
                      {publicUrl}
                    </button>
                    {String(copiedFormId) === String(form.id) && (
                      <span className="form-public-link-copied" role="status">
                        Copied to clipboard
                      </span>
                    )}
                  </span>
                ) : (
                  <span className="form-public-link is-draft">Draft</span>
                )}
              </div>,
              <div key={`actions-${form.id}`} className="action-buttons">
                <button
                  type="button"
                  className="action-icon"
                  title="View"
                  onClick={() => handleView(form)}
                >
                  <i className="bi bi-eye"></i>
                </button>
                <button
                  type="button"
                  className={`action-icon${isPublished ? "" : " is-unavailable"}`}
                  title={isPublished ? "View QR" : "Available after publish"}
                  disabled={!isPublished}
                  onClick={() => setQrForm(form)}
                >
                  <i className="bi bi-qr-code"></i>
                </button>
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
                <button
                  type="button"
                  className={`action-icon${isPublished ? "" : " is-unavailable"}`}
                  title={isPublished ? "View responses" : "Available after publish"}
                  disabled={!isPublished}
                  onClick={() => navigate(`/create-forms/${form.id}/responses`)}
                >
                  <i className="bi bi-inbox"></i>
                </button>
              </div>,
            ];
          })}
          sortValues={visibleForms.map((form) => [
            form.title || DEFAULT_FORM_TITLE,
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
          onClose={() => setShareForm(null)}
        />
      )}

      {qrForm && (
        <FormShareModal
          form={qrForm}
          heading="Form QR"
          qrView
          onClose={() => setQrForm(null)}
        />
      )}

      {viewForm && (
        <div className="builder-preview-overlay">
          <FormFillView
            form={viewForm}
            preview
            onClose={() => setViewForm(null)}
            onSubmit={async () => {}}
          />
        </div>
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
    </div>
  );
}
