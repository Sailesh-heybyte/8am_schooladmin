import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import ResponsesDateCalendar from "./ResponsesDateCalendar.jsx";
import ResponseDetailModal from "./ResponseDetailModal.jsx";

import { formatDateTime } from "../../utils/helpers.js";
import { downloadExcel, toExcelFileName } from "../../utils/exportExcel.js";
import {
  DEFAULT_FORM_TITLE,
  compareValues,
  formatAnswer,
  toYmd,
  isSameDay,
  isThisWeek,
  formatRangeLabel,
  formatDisplayDate,
  pageNumbersFor,
} from "./responseHelpers.js";

const PAGE_SIZE_OPTIONS = [10, 25, 50];

function ResponsesTable({ form, fields, responses }) {
  // State management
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

  const toolbarRef = useRef(null);

  // Effects
  useEffect(() => {
    const handlePointerDown = (event) => {
      if (!toolbarRef.current?.contains(event.target)) {
        setOpenMenu("");
      }
    };
    document.addEventListener("mousedown", handlePointerDown);
    return () => document.removeEventListener("mousedown", handlePointerDown);
  }, []);

  // Data processing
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

  const getCellValue = useCallback((response, column) => {
    if (column.id === "submittedAt")
      return formatDateTime(response.submittedAt);
    return formatAnswer(column.field, response.answers?.[column.id]);
  }, []);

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

  // Search, sorting and pagination
  const filteredResponses = useMemo(() => {
    const query = search.trim().toLowerCase();

    return responses.filter((response) => {
      if (view === "today" && !isSameDay(response.submittedAt)) return false;
      if (view === "week" && !isThisWeek(response.submittedAt)) return false;

      const submittedYmd = toYmd(response.submittedAt);
      if (dateFrom && submittedYmd < dateFrom) return false;
      if (dateTo && submittedYmd > dateTo) return false;

      const values = columns.map((column) => getCellValue(response, column));
      if (
        query &&
        !values.some((value) => value.toLowerCase().includes(query))
      ) {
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

  const totalPages = Math.max(1, Math.ceil(sortedResponses.length / pageSize));
  const currentPage = Math.min(page, totalPages);
  const pageStart = (currentPage - 1) * pageSize;
  const pageRows = sortedResponses.slice(pageStart, pageStart + pageSize);

  const selectedSet = useMemo(() => new Set(selectedIds), [selectedIds]);
  const allFilteredSelected =
    sortedResponses.length > 0 &&
    sortedResponses.every((item) => selectedSet.has(item.id));

  const exportRows = selectedIds.length
    ? responses.filter((item) => selectedSet.has(item.id))
    : sortedResponses;

  // Event handlers
  const resetPage = () => setPage(1);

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

  const handleViewChange = (item) => {
    setView(item.id);
    resetPage();
  };

  const handleSearch = (event) => {
    setSearch(event.target.value);
    resetPage();
  };

  const handleDateMenu = () => {
    setOpenMenu((prev) => (prev === "date" ? "" : "date"));
    setDateField(dateFrom && !dateTo ? "to" : "from");
  };

  const handleDateSelect = (nextValue) => {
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
  };

  const handleClearDates = () => {
    setDateFrom("");
    setDateTo("");
    setDateField("from");
    resetPage();
  };

  const handleColumnToggle = (column) =>
    setHiddenColumns((prev) =>
      prev.includes(column.id)
        ? prev.filter((id) => id !== column.id)
        : [...prev, column.id],
    );

  const handlePageSizeChange = (event) => {
    setPageSize(Number(event.target.value));
    resetPage();
  };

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
        ...fields.map((field) =>
          formatAnswer(field, response.answers?.[field.id]),
        ),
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

  // UI rendering
  return (
    <>
      {downloadError && (
        <div className="add-user-error is-inline">{downloadError}</div>
      )}

      <div className="responses-table-card">
        <div className="responses-toolbar" ref={toolbarRef}>
          <div className="responses-toolbar-left">
            <div
              className="responses-views"
              role="tablist"
              aria-label="Response views"
            >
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
                  className={`responses-view${
                    view === item.id ? " is-active" : ""
                  }`}
                  onClick={() => handleViewChange(item)}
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
                onChange={handleSearch}
              />
            </label>

            <div className="responses-menu">
              <button
                type="button"
                className={`responses-tool-btn${
                  dateFrom || dateTo ? " is-active" : ""
                }`}
                onClick={handleDateMenu}
              >
                <i className="bi bi-calendar-event"></i>
                <span>{formatRangeLabel(dateFrom, dateTo)}</span>
              </button>
              {openMenu === "date" && (
                <div className="responses-popover is-calendar">
                  <div className="responses-date-fields">
                    <button
                      type="button"
                      className={`responses-date-field${
                        dateField === "from" ? " is-active" : ""
                      }`}
                      onClick={() => setDateField("from")}
                    >
                      <span>From</span>
                      <strong>{formatDisplayDate(dateFrom)}</strong>
                    </button>
                    <button
                      type="button"
                      className={`responses-date-field${
                        dateField === "to" ? " is-active" : ""
                      }`}
                      onClick={() => setDateField("to")}
                    >
                      <span>To</span>
                      <strong>{formatDisplayDate(dateTo)}</strong>
                    </button>
                  </div>
                  <ResponsesDateCalendar
                    key={`${dateField}-${
                      dateField === "to" ? dateTo : dateFrom
                    }`}
                    from={dateFrom}
                    to={dateTo}
                    activeField={dateField}
                    onSelect={handleDateSelect}
                  />
                  <button
                    type="button"
                    className="secondary-button"
                    onClick={handleClearDates}
                  >
                    Clear dates
                  </button>
                </div>
              )}
            </div>

            <div className="responses-menu">
              <button
                type="button"
                className={`responses-tool-btn${
                  hiddenColumns.length ? " is-active" : ""
                }`}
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
                        checked={
                          column.locked || !hiddenColumns.includes(column.id)
                        }
                        disabled={column.locked}
                        onChange={() => handleColumnToggle(column)}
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
                        sort.id === column.id && sort.direction
                          ? "is-sorted"
                          : ""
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
                    <tr
                      key={response.id}
                      className={selected ? "is-selected" : ""}
                    >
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
                <select value={pageSize} onChange={handlePageSizeChange}>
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

export default ResponsesTable;
