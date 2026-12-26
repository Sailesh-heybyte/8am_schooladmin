export const DEFAULT_FORM_TITLE = "Untitled form";

export function compareValues(a, b, direction) {
  const aEmpty = a === null || a === undefined || a === "";
  const bEmpty = b === null || b === undefined || b === "";

  if (aEmpty && bEmpty) return 0;
  if (aEmpty) return 1;
  if (bEmpty) return -1;

  let comparison;
  if (typeof a === "number" && typeof b === "number") {
    comparison = a - b;
  } else if (typeof a === "boolean" && typeof b === "boolean") {
    comparison = a === b ? 0 : a ? 1 : -1;
  } else {
    comparison = String(a).toLowerCase().localeCompare(String(b).toLowerCase());
  }

  return direction === "desc" ? -comparison : comparison;
}

export function formatAnswer(field, value) {
  if (field?.type === "checkboxes") {
    return Array.isArray(value) ? value.join(", ") : "";
  }
  if (field?.type === "file_upload") {
    return Array.isArray(value)
      ? value
          .map((file) => file?.name || file)
          .filter(Boolean)
          .join(", ")
      : "";
  }
  if (value === null || value === undefined) return "";
  return String(value).trim();
}

function startOfDay(date) {
  const next = new Date(date);
  next.setHours(0, 0, 0, 0);
  return next;
}

export function toYmd(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function isSameDay(value, compare = new Date()) {
  return toYmd(value) === toYmd(compare);
}

export function isThisWeek(value) {
  const date = startOfDay(value);
  if (Number.isNaN(date.getTime())) return false;
  const today = startOfDay(new Date());
  const weekday = today.getDay();
  const mondayOffset = weekday === 0 ? 6 : weekday - 1;
  const weekStart = new Date(today);
  weekStart.setDate(today.getDate() - mondayOffset);
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 7);
  return date >= weekStart && date < weekEnd;
}

export function formatRangeLabel(from, to) {
  if (!from && !to) return "All dates";
  const format = (value) => {
    if (!value) return "…";
    const date = new Date(`${value}T00:00:00`);
    return date.toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
    });
  };
  return `${format(from)} – ${format(to)}`;
}

export function formatDisplayDate(value) {
  if (!value) return "Select date";
  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
}

export function pageNumbersFor(currentPage, totalPages) {
  if (totalPages <= 7) {
    return Array.from({ length: totalPages }, (_, index) => index + 1);
  }

  const pages = [1];
  const start = Math.max(2, currentPage - 1);
  const end = Math.min(totalPages - 1, currentPage + 1);

  if (start > 2) pages.push("…");
  for (let page = start; page <= end; page += 1) pages.push(page);
  if (end < totalPages - 1) pages.push("…");
  pages.push(totalPages);
  return pages;
}
