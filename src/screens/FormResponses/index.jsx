import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { useDebouncedLoading } from "../../hooks/useDebouncedLoading.js";
import { formatDateTime } from "../../utils/helpers.js";
import { downloadExcel, toExcelFileName } from "../../utils/exportExcel.js";
import { getAnswerFields, getForm } from "../../mocks/forms.js";
import { getFormResponses } from "../../mocks/formResponses.js";
import "../../components/DataTable.scss";
import "../Roles/RoleModal.scss";
import "./FormResponses.scss";

const DEFAULT_FORM_TITLE = "Untitled form";
const PAGE_SIZE_OPTIONS = [10, 25, 50];

function compareValues(a, b, direction) {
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

function formatAnswer(field, value) {
  if (field?.type === "checkboxes") {
    return Array.isArray(value) ? value.join(", ") : "";
  }
  if (field?.type === "file_upload") {
    return Array.isArray(value)
      ? value.map((file) => file?.name || file).filter(Boolean).join(", ")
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

function toYmd(value) {
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function isSameDay(value, compare = new Date()) {
  return toYmd(value) === toYmd(compare);
}

function isThisWeek(value) {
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

function formatRangeLabel(from, to) {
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

function formatDisplayDate(value) {
  if (!value) return "Select date";
  const [year, month, day] = value.split("-");
  return `${day}/${month}/${year}`;
}

const CALENDAR_MONTHS = [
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
const CALENDAR_WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];

function ResponsesDateCalendar({ from, to, activeField, onSelect }) {
  const selected = activeField === "to" ? to : from;
  const initial = selected ? new Date(`${selected}T00:00:00`) : new Date();
  const [cursor, setCursor] = useState(
    () => new Date(initial.getFullYear(), initial.getMonth(), 1),
  );
  const year = cursor.getFullYear();
  const month = cursor.getMonth();
  const firstWeekday = new Date(year, month, 1).getDay();
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const todayYmd = toYmd(new Date());
  const cells = [
    ...Array.from({ length: firstWeekday }, () => null),
    ...Array.from({ length: daysInMonth }, (_, index) => index + 1),
  ];

  return (
    <div className="responses-calendar" role="dialog" aria-label="Choose date">
      <div className="responses-calendar-nav">
        <button
          type="button"
          aria-label="Previous month"
          onClick={() => setCursor(new Date(year, month - 1, 1))}
        >
          <i className="bi bi-chevron-left"></i>
        </button>
        <strong>
          {CALENDAR_MONTHS[month]} {year}
        </strong>
        <button
          type="button"
          aria-label="Next month"
          onClick={() => setCursor(new Date(year, month + 1, 1))}
        >
          <i className="bi bi-chevron-right"></i>
        </button>
      </div>
      <div className="responses-calendar-weekdays">
        {CALENDAR_WEEKDAYS.map((day, index) => (
          <span key={`${day}-${index}`}>{day}</span>
        ))}
      </div>
      <div className="responses-calendar-grid">
        {cells.map((day, index) => {
          if (!day) {
            return <span key={`empty-${index}`} className="responses-calendar-empty" />;
          }
          const dateValue = `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
          const isStart = dateValue === from;
          const isEnd = dateValue === to;
          const inRange = Boolean(from && to && dateValue > from && dateValue < to);
          return (
            <button
              type="button"
              key={dateValue}
              className={`responses-calendar-day${isStart || isEnd ? " is-selected" : ""}${
                inRange ? " is-in-range" : ""
              }${dateValue === todayYmd ? " is-today" : ""}`}
              onClick={() => onSelect(dateValue)}
            >
              {day}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function pageNumbersFor(currentPage, totalPages) {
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

function ResponseDetailModal({ form, response, fields, onClose }) {
  return (
    <div className="add-user-overlay" onMouseDown={onClose}>
      <div
        className="add-user-modal"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="add-user-header">
          <div>
            <h2>Response details</h2>
            <p>{form.title || DEFAULT_FORM_TITLE}</p>
          </div>
          <button type="button" className="add-user-close" onClick={onClose}>
            <i className="bi bi-x"></i>
          </button>
        </div>
        <div className="add-user-body is-padded">
          <div className="response-detail-list">
            <div className="response-detail-row">
              <span>Submitted</span>
              <strong>{formatDateTime(response.submittedAt)}</strong>
            </div>
            {fields.map((field) => (
              <div key={field.id} className="response-detail-row">
                <span>{field.label || "Untitled question"}</span>
                <strong>{formatAnswer(field, response.answers?.[field.id]) || "—"}</strong>
              </div>
            ))}
          </div>
        </div>
        <div className="add-user-footer">
          <button type="button" className="modal-cancel" onClick={onClose}>
            Close
          </button>
        </div>
      </div>
    </div>
  );
}

function ResponsesTable({
  form,
  fields,
  responses,
}) {
  const toolbarRef = useRef(null);
  const [view, setView] = useState("all");
  const [search, setSearch] = useState("");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [dateField, setDateField] = useState("from");
  const [sort, setSort] = useState({ id: null, direction: null });
  const [hiddenColumns, setHiddenColumns] = useState([]);
  const [selectedIds, setSelectedIds] = useState([]);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [openMenu, setOpenMenu] = useState("");
  const [detailResponse, setDetailResponse] = useState(null);
  const [downloadError, setDownloadError] = useState("");

  const columns = useMemo(
    () => [
      { id: "submittedAt", label: "Submitted", locked: true },
      ...fields.map((field) => ({
        id: field.id,
        label: field.label || "Untitled question",
        field,
      })),
    ],
    [fields],
  );

  const visibleColumns = columns.filter(
    (column) => column.locked || !hiddenColumns.includes(column.id),
  );

  const getCellValue = useCallback(
    (response, column) => {
      if (column.id === "submittedAt") return formatDateTime(response.submittedAt);
      return formatAnswer(column.field, response.answers?.[column.id]);
    },
    [],
  );

  const getSortValue = useCallback((response, column) => {
    if (column.id === "submittedAt") return response.submittedAt || "";
    const raw = response.answers?.[column.id];
    if (
      column.field &&
      ["number", "rating", "linear_scale"].includes(column.field.type)
    ) {
      const numeric = Number(raw);
      return Number.isFinite(numeric) ? numeric : "";
    }
    return formatAnswer(column.field, raw);
  }, []);

  const filteredResponses = useMemo(() => {
    const query = search.trim().toLowerCase();

    return responses.filter((response) => {
      if (view === "today" && !isSameDay(response.submittedAt)) return false;
      if (view === "week" && !isThisWeek(response.submittedAt)) return false;

      const submittedYmd = toYmd(response.submittedAt);
      if (dateFrom && submittedYmd < dateFrom) return false;
      if (dateTo && submittedYmd > dateTo) return false;

      const values = columns.map((column) => getCellValue(response, column));
      if (query && !values.some((value) => value.toLowerCase().includes(query))) {
        return false;
      }

      return true;
    });
  }, [responses, view, search, dateFrom, dateTo, columns, getCellValue]);

  const sortedResponses = useMemo(() => {
    if (!sort.id || !sort.direction) return filteredResponses;
    const column = columns.find((item) => item.id === sort.id);
    if (!column) return filteredResponses;
    return [...filteredResponses].sort((left, right) =>
      compareValues(
        getSortValue(left, column),
        getSortValue(right, column),
        sort.direction,
      ),
    );
  }, [filteredResponses, sort, columns, getSortValue]);

  const handleSortClick = (columnId) => {
    setSort((prev) => {
      if (prev.id !== columnId) {
        return { id: columnId, direction: "asc" };
      }
      if (prev.direction === "asc") {
        return { id: columnId, direction: "desc" };
      }
      return { id: null, direction: null };
    });
    resetPage();
  };

  const resetPage = () => setPage(1);

  useEffect(() => {
    const handlePointerDown = (event) => {
      if (!toolbarRef.current?.contains(event.target)) {
        setOpenMenu("");
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  const totalPages = Math.max(1, Math.ceil(sortedResponses.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageStart = (currentPage - 1) * pageSize;
  const pageRows = sortedResponses.slice(pageStart, pageStart + pageSize);
  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const allFilteredSelected =
    sortedResponses.length > 0 &&
    sortedResponses.every((item) => selectedSet.has(item.id));

  const toggleSelected = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id],
    );
  };

  const toggleSelectAll = () => {
    if (allFilteredSelected) {
      const filteredIds = new Set(sortedResponses.map((item) => item.id));
      setSelectedIds((prev) => prev.filter((id) => !filteredIds.has(id)));
      return;
    }
    setSelectedIds((prev) => [
      ...new Set([...prev, ...sortedResponses.map((item) => item.id)]),
    ]);
  };

  const exportRows = selectedIds.length
    ? responses.filter((item) => selectedSet.has(item.id))
    : sortedResponses;

  const handleDownload = async () => {
    setDownloadError("");
    try {
      const headers = [
        "Submitted at",
        ...fields.map((field) => field.label || "Untitled question"),
        "Response id",
      ];
      const rows = exportRows.map((response) => [
        formatDateTime(response.submittedAt),
        ...fields.map((field) => formatAnswer(field, response.answers?.[field.id])),
        response.id,
      ]);
      await downloadExcel(
        toExcelFileName(form.title || DEFAULT_FORM_TITLE),
        headers,
        rows,
      );
    } catch (err) {
      setDownloadError(err.message || "Could not download Excel.");
    }
  };

  return (
    <>
      {downloadError && <div className="add-user-error is-inline">{downloadError}</div>}

      <div className="responses-table-card">
        <div className="responses-toolbar" ref={toolbarRef}>
          <div className="responses-toolbar-left">
            <div className="responses-views" role="tablist" aria-label="Response views">
              {[
                { id: "all", label: "All" },
                { id: "today", label: "Today" },
                { id: "week", label: "This week" },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  role="tab"
                  aria-selected={view === item.id}
                  className={`responses-view${view === item.id ? " is-active" : ""}`}
                  onClick={() => {
                    setView(item.id);
                    resetPage();
                  }}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          <div className="responses-toolbar-tools">
            <label className="responses-search">
              <i className="bi bi-search"></i>
              <input
                type="search"
                value={search}
                placeholder="Search responses"
                onChange={(event) => {
                  setSearch(event.target.value);
                  resetPage();
                }}
              />
            </label>

            <div className="responses-menu">
              <button
                type="button"
                className={`responses-tool-btn${dateFrom || dateTo ? " is-active" : ""}`}
                onClick={() => {
                  setOpenMenu((prev) => (prev === "date" ? "" : "date"));
                  setDateField(dateFrom && !dateTo ? "to" : "from");
                }}
              >
                <i className="bi bi-calendar-event"></i>
                <span>{formatRangeLabel(dateFrom, dateTo)}</span>
              </button>
              {openMenu === "date" && (
                <div className="responses-popover is-calendar">
                  <div className="responses-date-fields">
                    <button
                      type="button"
                      className={`responses-date-field${dateField === "from" ? " is-active" : ""}`}
                      onClick={() => setDateField("from")}
                    >
                      <span>From</span>
                      <strong>{formatDisplayDate(dateFrom)}</strong>
                    </button>
                    <button
                      type="button"
                      className={`responses-date-field${dateField === "to" ? " is-active" : ""}`}
                      onClick={() => setDateField("to")}
                    >
                      <span>To</span>
                      <strong>{formatDisplayDate(dateTo)}</strong>
                    </button>
                  </div>
                  <ResponsesDateCalendar
                    key={`${dateField}-${dateField === "to" ? dateTo : dateFrom}`}
                    from={dateFrom}
                    to={dateTo}
                    activeField={dateField}
                    onSelect={(nextValue) => {
                      if (dateField === "from") {
                        setDateFrom(nextValue);
                        if (dateTo && nextValue > dateTo) setDateTo("");
                        setDateField("to");
                      } else if (dateFrom && nextValue < dateFrom) {
                        setDateTo(dateFrom);
                        setDateFrom(nextValue);
                      } else {
                        setDateTo(nextValue);
                      }
                      resetPage();
                    }}
                  />
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={() => {
                      setDateFrom("");
                      setDateTo("");
                      setDateField("from");
                      resetPage();
                    }}
                  >
                    Clear dates
                  </button>
                </div>
              )}
            </div>

            <div className="responses-menu">
              <button
                type="button"
                className={`responses-tool-btn${hiddenColumns.length ? " is-active" : ""}`}
                onClick={() =>
                  setOpenMenu((prev) => (prev === "columns" ? "" : "columns"))
                }
              >
                <i className="bi bi-layout-three-columns"></i>
                <span>Columns</span>
              </button>
              {openMenu === "columns" && (
                <div className="responses-popover is-columns">
                  {columns.map((column) => (
                    <label key={column.id} className="responses-check-option">
                      <input
                        type="checkbox"
                        checked={column.locked || !hiddenColumns.includes(column.id)}
                        disabled={column.locked}
                        onChange={() =>
                          setHiddenColumns((prev) =>
                            prev.includes(column.id)
                              ? prev.filter((id) => id !== column.id)
                              : [...prev, column.id],
                          )
                        }
                      />
                      <span>{column.label}</span>
                    </label>
                  ))}
                </div>
              )}
            </div>

            <button
              type="button"
              className="responses-icon-btn"
              title={
                selectedIds.length
                  ? "Download selected responses"
                  : "Download Excel"
              }
              aria-label="Download Excel"
              onClick={handleDownload}
              disabled={exportRows.length === 0}
            >
              <i className="bi bi-download"></i>
            </button>
          </div>
        </div>

        <div className="responses-table-scroll">
          <table>
            <thead>
              <tr>
                <th className="is-check">
                  <label className="responses-checkbox">
                    <input
                      type="checkbox"
                      checked={allFilteredSelected}
                      onChange={toggleSelectAll}
                      aria-label="Select all responses"
                    />
                  </label>
                </th>
                {visibleColumns.map((column) => (
                  <th key={column.id}>
                    <button
                      type="button"
                      className={`sort-header-btn ${
                        sort.id === column.id && sort.direction ? "is-sorted" : ""
                      }`}
                      onClick={() => handleSortClick(column.id)}
                    >
                      <span>{column.label}</span>
                      <i
                        className={`bi ${
                          sort.id === column.id
                            ? sort.direction === "asc"
                              ? "bi-chevron-up"
                              : sort.direction === "desc"
                                ? "bi-chevron-down"
                                : "bi-chevron-expand"
                            : "bi-chevron-expand"
                        }`}
                      />
                    </button>
                  </th>
                ))}
                <th className="is-actions"> </th>
              </tr>
            </thead>
            <tbody>
              {pageRows.length > 0 ? (
                pageRows.map((response) => {
                  const selected = selectedSet.has(response.id);
                  return (
                    <tr key={response.id} className={selected ? "is-selected" : ""}>
                      <td className="is-check">
                        <label className="responses-checkbox">
                          <input
                            type="checkbox"
                            checked={selected}
                            onChange={() => toggleSelected(response.id)}
                            aria-label="Select response"
                          />
                        </label>
                      </td>
                      {visibleColumns.map((column) => (
                        <td key={`${response.id}-${column.id}`}>
                          {getCellValue(response, column) || "—"}
                        </td>
                      ))}
                      <td className="is-actions">
                        <button
                          type="button"
                          className="action-icon"
                          title="View response"
                          onClick={() => setDetailResponse(response)}
                        >
                          <i className="bi bi-three-dots"></i>
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td
                    className="responses-empty"
                    colSpan={visibleColumns.length + 2}
                  >
                    No matching responses.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="responses-footer">
          <span>
            {sortedResponses.length === 0
              ? "Showing 0 of 0"
              : `Showing ${pageStart + 1}–${Math.min(
                  pageStart + pageSize,
                  sortedResponses.length,
                )} of ${sortedResponses.length}`}
          </span>
          <div className="responses-paging">
            <label className="responses-page-size">
              Rows per page
              <span className="responses-page-size-field">
                <select
                  value={pageSize}
                  onChange={(event) => {
                    setPageSize(Number(event.target.value));
                    resetPage();
                  }}
                >
                  {PAGE_SIZE_OPTIONS.map((size) => (
                    <option key={size} value={size}>
                      {size}
                    </option>
                  ))}
                </select>
                <i className="bi bi-chevron-down" aria-hidden="true"></i>
              </span>
            </label>
            <div className="responses-pages">
              <button
                type="button"
                disabled={currentPage === 1}
                onClick={() => setPage((value) => Math.max(1, value - 1))}
              >
                <i className="bi bi-chevron-left"></i>
              </button>
              {pageNumbersFor(currentPage, totalPages).map((item, index) =>
                item === "…" ? (
                  <span key={`ellipsis-${index}`}>…</span>
                ) : (
                  <button
                    key={item}
                    type="button"
                    className={currentPage === item ? "is-selected" : ""}
                    onClick={() => setPage(item)}
                  >
                    {item}
                  </button>
                ),
              )}
              <button
                type="button"
                disabled={currentPage === totalPages}
                onClick={() =>
                  setPage((value) => Math.min(totalPages, value + 1))
                }
              >
                <i className="bi bi-chevron-right"></i>
              </button>
            </div>
          </div>
        </div>
      </div>

      {detailResponse && (
        <ResponseDetailModal
          form={form}
          response={detailResponse}
          fields={fields}
          onClose={() => setDetailResponse(null)}
        />
      )}
    </>
  );
}

function FormResponsesDetail({ formId, category = "forms" }) {
  const navigate = useNavigate();
  const basePath = category === "admissions" ? "/admissions" : "/create-forms";
  const [form, setForm] = useState(null);
  const [responses, setResponses] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notFound, setNotFound] = useState(false);

  const loadDetail = useCallback(async () => {
    setLoading(true);
    setError(null);
    setNotFound(false);
    try {
      const nextForm = await getForm(formId);
      if (!nextForm.published) {
        setForm(null);
        setResponses([]);
        setNotFound(true);
        return;
      }
      const nextResponses = await getFormResponses(formId);
      setForm(nextForm);
      setResponses(nextResponses);
    } catch (err) {
      setForm(null);
      setResponses([]);
      if (err.status === 404) {
        setNotFound(true);
      } else {
        setError(err);
      }
    } finally {
      setLoading(false);
    }
  }, [formId]);

  useEffect(() => {
    let isMounted = true;

    getForm(formId)
      .then(async (nextForm) => {
        if (!isMounted) return;
        if (!nextForm.published) {
          setForm(null);
          setResponses([]);
          setNotFound(true);
          return;
        }
        const nextResponses = await getFormResponses(formId);
        if (!isMounted) return;
        setForm(nextForm);
        setResponses(nextResponses);
      })
      .catch((err) => {
        if (!isMounted) return;
        setForm(null);
        setResponses([]);
        if (err.status === 404) {
          setNotFound(true);
        } else {
          setError(err);
        }
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [formId]);

  const showLoading = useDebouncedLoading(loading, 250);
  const fields = form ? getAnswerFields(form) : [];

  return (
    <div className="form-responses-screen is-detail">
      <div className="form-responses-detail-heading">
        <button
          type="button"
          className="form-responses-back"
          onClick={() => navigate(basePath)}
          aria-label={
            category === "admissions" ? "Back to admissions" : "Back to forms"
          }
        >
          <i className="bi bi-arrow-left"></i>
        </button>
        <div>
          <h2>{form?.title || DEFAULT_FORM_TITLE}</h2>
          <p>
            {form
              ? `${responses.length} response${responses.length === 1 ? "" : "s"}`
              : "Review submissions for this form."}
          </p>
        </div>
      </div>

      {error && (
        <div className="table-state-card">
          <div className="state-icon-badge danger">
            <i className="bi bi-exclamation-triangle"></i>
          </div>
          <h3>Couldn't load responses</h3>
          <p>{error.message}</p>
          <button
            type="button"
            className="state-action-btn secondary"
            onClick={loadDetail}
          >
            <i className="bi bi-arrow-clockwise"></i>
            <span>Retry</span>
          </button>
        </div>
      )}

      {notFound ? (
        <div className="branch-empty-card">
          <i className="bi bi-inbox"></i>
          <h3>Form not available</h3>
          <p>Only published forms can show responses.</p>
          <button
            type="button"
            className="branch-empty-action"
            onClick={() => navigate(basePath)}
          >
            {category === "admissions" ? "Back to admissions" : "Back to forms"}
          </button>
        </div>
      ) : loading ? (
        <div className="table-card">
          <div className="table-empty">
            <span>{showLoading ? "Loading…" : ""}</span>
          </div>
        </div>
      ) : form ? (
        <ResponsesTable
          form={form}
          fields={fields}
          responses={responses}
        />
      ) : null}
    </div>
  );
}

export default function FormResponses({ category = "forms" }) {
  const { formId } = useParams();
  return <FormResponsesDetail formId={formId} category={category} />;
}
