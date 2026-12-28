import { useEffect, useState } from "react";
import { isDisplayField } from "../../mocks/forms.js";

export const DEFAULT_FORM_TITLE = "Untitled form";

export const FORM_TITLE_PLACEHOLDER = "Form title";

export function getOptionLetter(index) {
  return index < 26 ? String.fromCharCode(65 + index) : String(index + 1);
}

export function getEditableFormTitle(value) {
  const trimmed = String(value || "").trim();
  if (
    !trimmed ||
    trimmed === DEFAULT_FORM_TITLE ||
    trimmed === FORM_TITLE_PLACEHOLDER
  ) {
    return "";
  }
  return value;
}

export function clamp(value, min, max) {
  return Math.min(max, Math.max(min, value));
}

export function buildInitialValues(fields) {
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

export const PHONE_DIGIT_COUNT = 10;

export function sanitizePhoneValue(raw) {
  return String(raw || "")
    .replace(/\D/g, "")
    .slice(0, PHONE_DIGIT_COUNT);
}

export function validateField(field, value) {
  if (
    field.admissionKey === "email" &&
    value &&
    !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(value)
  ) {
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

export function formatAnswer(field, value) {
  if (field.type === "checkboxes") {
    return Array.isArray(value) ? value.join(", ") : "";
  }
  if (field.type === "file_upload") {
    return Array.isArray(value)
      ? value.map((file) => file.name).join(", ")
      : "";
  }
  if (field.type === "date")
    return formatDateInput(value) || String(value ?? "").trim();
  if (field.type === "time")
    return formatTimeLabel(value) || String(value ?? "").trim();
  return String(value ?? "").trim();
}

export function getScaleBounds(field) {
  if (field.type === "rating") {
    return { min: 1, max: Math.max(1, Number(field.ratingMax) || 5) };
  }

  const minValue = Number(field.scaleMin);
  const maxValue = Number(field.scaleMax);
  const min = Number.isFinite(minValue) ? minValue : 1;
  const max = Number.isFinite(maxValue) ? maxValue : 5;
  return min <= max ? { min, max } : { min: max, max: min };
}

export const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];

export const MONTHS = [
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

export function pad2(value) {
  return String(value).padStart(2, "0");
}

export function parseDateValue(value) {
  const match = String(value || "").match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return null;
  const date = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
  );
  return Number.isNaN(date.getTime()) ? null : date;
}

export function parseTimeValue(value) {
  const match = String(value || "").match(/^(\d{2}):(\d{2})$/);
  if (!match) return null;
  const hour24 = Number(match[1]);
  const minute = Number(match[2]);
  if (hour24 > 23 || minute > 59) return null;
  return { hour24, minute };
}

export function formatDateInput(value) {
  const date = parseDateValue(value);
  if (!date) return "";
  return `${pad2(date.getDate())}/${pad2(
    date.getMonth() + 1,
  )}/${date.getFullYear()}`;
}

export function parseDateInput(text) {
  const match = String(text || "")
    .trim()
    .match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (!match) return "";
  const day = Number(match[1]);
  const month = Number(match[2]);
  const year = Number(match[3]);
  const date = new Date(year, month - 1, day);
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day
  ) {
    return "";
  }
  return `${year}-${pad2(month)}-${pad2(day)}`;
}

export function maskDateInput(raw) {
  const digits = String(raw || "")
    .replace(/\D/g, "")
    .slice(0, 8);
  if (digits.length <= 2) return digits;
  if (digits.length <= 4) return `${digits.slice(0, 2)}/${digits.slice(2)}`;
  return `${digits.slice(0, 2)}/${digits.slice(2, 4)}/${digits.slice(4)}`;
}

export function formatTimeLabel(value) {
  const parsed = parseTimeValue(value);
  if (!parsed) return "";
  const hour12 = parsed.hour24 % 12 || 12;
  return `${hour12}:${pad2(parsed.minute)} ${
    parsed.hour24 >= 12 ? "PM" : "AM"
  }`;
}

const PHONE_SCREEN_QUERY = "(max-width: 767px)";

export const PHONE_PREVIEW_WIDTH = 336.6;

export const PHONE_PREVIEW_HEIGHT = 687.7;

export function getIsPhoneScreen() {
  return window.matchMedia(PHONE_SCREEN_QUERY).matches;
}

export function usePhoneScreen() {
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

export function usePhonePreviewScale(enabled) {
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
