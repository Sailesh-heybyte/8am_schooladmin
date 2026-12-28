import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

import AdmissionsTable from "./AdmissionsTable.jsx";
import RowActions from "./RowActions.jsx";
import EnquiryStatusPill from "./EnquiryStatusPill.jsx";

import { ENQUIRY_STATUSES, enquiryStatusLabel } from "../../mocks/admissions.js";
import { formatDateTime } from "../../utils/helpers.js";
import { downloadExcel, toExcelFileName } from "../../utils/exportExcel.js";
import { isSameDay, isThisWeek } from "../FormResponses/responseHelpers.js";

import "./EnquiryFiltersButton.scss";

const DEFAULT_FILTERS = {
  source: "all",
  status: "all",
  received: "all",
};

const RECEIVED_OPTIONS = [
  { value: "all", label: "Any time" },
  { value: "today", label: "Today" },
  { value: "week", label: "This week" },
];

const SEARCH_KEYS = [
  "student",
  "parent",
  "phone",
  "email",
  "grade",
  "year",
  "area",
  "source",
  "form",
];

function countActiveFilters(filters) {
  let count = 0;
  if (filters.source && filters.source !== "all") count += 1;
  if (filters.status && filters.status !== "all") count += 1;
  if (filters.received && filters.received !== "all") count += 1;
  return count;
}

const textCell = (key) => (row) => (
  <span className="response-value" title={row[key]}>
    {row[key] || "—"}
  </span>
);

function EnquiriesTab({
  records,
  loading,
  error,
  onRetry,
  onStatusChange,
  open,
}) {
  // State management
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [filterOpen, setFilterOpen] = useState(false);
  const [menuStyle, setMenuStyle] = useState(null);
  const [exportError, setExportError] = useState("");

  const filterTriggerRef = useRef(null);
  const filterPopoverRef = useRef(null);

  // Effects
  const computeFilterPosition = useCallback(() => {
    const el = filterTriggerRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const width = Math.min(340, window.innerWidth - 16);
    const left = Math.max(
      8,
      Math.min(rect.right - width, window.innerWidth - width - 8),
    );
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const openUp = spaceBelow < 320 && spaceAbove > spaceBelow;

    return {
      width,
      left,
      top: openUp ? "auto" : rect.bottom + 8,
      bottom: openUp ? window.innerHeight - rect.top + 8 : "auto",
      maxHeight: Math.max(220, Math.min(460, openUp ? spaceAbove : spaceBelow)),
    };
  }, []);

  useEffect(() => {
    if (!filterOpen) return undefined;

    const handlePointerDown = (event) => {
      if (
        filterTriggerRef.current?.contains(event.target) ||
        filterPopoverRef.current?.contains(event.target)
      ) {
        return;
      }
      setFilterOpen(false);
    };

    const handleReposition = () => {
      const nextPos = computeFilterPosition();
      if (nextPos) setMenuStyle(nextPos);
    };

    const handleKey = (event) => {
      if (event.key === "Escape") {
        setFilterOpen(false);
        filterTriggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKey);
    window.addEventListener("scroll", handleReposition, true);
    window.addEventListener("resize", handleReposition);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKey);
      window.removeEventListener("scroll", handleReposition, true);
      window.removeEventListener("resize", handleReposition);
    };
  }, [filterOpen, computeFilterPosition]);

  // Data processing
  const sources = useMemo(
    () =>
      [...new Set(records.map((row) => row.source).filter(Boolean))].sort(
        (a, b) => a.localeCompare(b),
      ),
    [records],
  );

  const filteredRecords = useMemo(
    () =>
      records.filter((row) => {
        if (filters.source !== "all" && row.source !== filters.source) {
          return false;
        }
        if (filters.status !== "all" && row.status !== filters.status) {
          return false;
        }
        if (filters.received === "today" && !isSameDay(row.submittedAt)) {
          return false;
        }
        if (filters.received === "week" && !isThisWeek(row.submittedAt)) {
          return false;
        }
        return true;
      }),
    [records, filters],
  );

  const filterKey = `${filters.source}|${filters.status}|${filters.received}`;
  const isFiltered =
    filters.source !== "all" ||
    filters.status !== "all" ||
    filters.received !== "all";

  const activeFilterCount = countActiveFilters(filters);
  const filterGroups = [
    {
      key: "source",
      label: "Source",
      value: filters.source,
      options: [
        { value: "all", label: "All sources" },
        ...sources.map((src) => ({ value: src, label: src })),
      ],
    },
    {
      key: "status",
      label: "Lead status",
      value: filters.status,
      options: [
        { value: "all", label: "All statuses" },
        ...ENQUIRY_STATUSES.map((item) => ({
          value: item.value,
          label: item.label,
          tone: item.value,
        })),
      ],
    },
    {
      key: "received",
      label: "Received",
      value: filters.received,
      options: RECEIVED_OPTIONS,
    },
  ];

  // Event handlers
  const handleToggleFilters = () => {
    if (filterOpen) {
      setFilterOpen(false);
      return;
    }
    const nextPos = computeFilterPosition();
    if (nextPos) {
      setMenuStyle(nextPos);
      setFilterOpen(true);
    }
  };

  const handleResetFilters = () => {
    setFilters(DEFAULT_FILTERS);
  };

  const handleRowAction = (row) => {
    open(row, "Form Response");
  };

  const handleExport = async (exportRows, visibleColumns) => {
    setExportError("");
    try {
      const exportColumns = visibleColumns.filter(
        (col) => col.key !== "actions",
      );
      const headers = exportColumns.map((col) => col.label);
      const rows = exportRows.map((row) =>
        exportColumns.map((col) => {
          if (col.key === "submittedAt") return formatDateTime(row.submittedAt);
          if (col.key === "status") return enquiryStatusLabel(row.status);
          return row[col.key] || "";
        }),
      );
      await downloadExcel(
        toExcelFileName("Admissions Enquiries"),
        headers,
        rows,
      );
    } catch (err) {
      setExportError(err.message || "Could not export enquiries.");
    }
  };

  const columns = [
    { key: "student", label: "Student Name", render: textCell("student") },
    { key: "parent", label: "Parent Name", render: textCell("parent") },
    { key: "phone", label: "Phone", render: textCell("phone") },
    { key: "grade", label: "Applying Class", render: textCell("grade") },
    {
      key: "source",
      label: "Source",
      render: (row) => (
        <span className="enq-source-tag">{row.source || "—"}</span>
      ),
    },
    {
      key: "status",
      label: "Lead Status",
      render: (row) => (
        <EnquiryStatusPill
          value={row.status}
          ariaLabel={`Lead status for ${row.student}`}
          onChange={(nextStatus) => onStatusChange(row, nextStatus)}
        />
      ),
    },
    { key: "year", label: "Academic Year", render: textCell("year") },
    { key: "email", label: "Email", render: textCell("email") },
    { key: "area", label: "Area", render: textCell("area") },
    {
      key: "submittedAt",
      label: "Received",
      render: (row) => {
        const parsed = row.submittedAt ? new Date(row.submittedAt) : null;
        const isValid = Boolean(parsed && !Number.isNaN(parsed.getTime()));
        return isValid ? (
          <span className="response-datetime">
            {parsed.toLocaleDateString("en-IN", {
              timeZone: "Asia/Kolkata",
              day: "2-digit",
              month: "2-digit",
              year: "numeric",
            })}
            <small>
              {parsed.toLocaleTimeString("en-IN", {
                timeZone: "Asia/Kolkata",
                hour: "2-digit",
                minute: "2-digit",
                hour12: true,
              })}
            </small>
          </span>
        ) : (
          "—"
        );
      },
    },
    {
      key: "actions",
      render: (row) => (
        <RowActions
          row={row}
          modes={["View Details"]}
          open={handleRowAction}
        />
      ),
    },
  ];

  // UI rendering
  return loading ? (
    <p>Loading enquiries…</p>
  ) : error ? (
    <div className="flow-message" role="alert">
      <span>{error}</span>
      <button type="button" onClick={onRetry}>
        Retry
      </button>
    </div>
  ) : (
    <div className="adm-leads adm-records adm-enquiries">
      {exportError && (
        <div role="status" className="flow-message">
          {exportError}
          <button aria-label="Dismiss" onClick={() => setExportError("")}>
            <i className="bi bi-x" />
          </button>
        </div>
      )}
      <AdmissionsTable
        key={filterKey}
        title="Enquiries"
        unit="enquiry"
        toolbar={
          <>
            <button
              ref={filterTriggerRef}
              type="button"
              className={`enq-filters-trigger${filterOpen ? " is-open" : ""}${
                activeFilterCount > 0 ? " is-set" : ""
              }`}
              aria-expanded={filterOpen}
              aria-haspopup="dialog"
              onClick={handleToggleFilters}
            >
              <i className="bi bi-sliders2" aria-hidden="true" />
              <span>Filters</span>
              {activeFilterCount > 0 && (
                <span className="enq-filters-badge">{activeFilterCount}</span>
              )}
            </button>

            {filterOpen &&
              menuStyle &&
              createPortal(
                <div
                  ref={filterPopoverRef}
                  role="dialog"
                  aria-label="Filter enquiries"
                  className="enq-filters-popover"
                  style={menuStyle}
                >
                  <div className="enq-filters-head">
                    <p className="enq-filters-title">Filters</p>
                    {activeFilterCount > 0 && (
                      <button
                        type="button"
                        className="enq-filters-reset"
                        onClick={handleResetFilters}
                      >
                        Reset
                      </button>
                    )}
                  </div>

                  {filterGroups.map((group) => (
                    <section key={group.key} className="enq-filters-group">
                      <p className="enq-filters-label">{group.label}</p>
                      <div className="enq-filters-choices">
                        {group.options.map((option) => {
                          const active =
                            String(group.value) === String(option.value);
                          return (
                            <button
                              key={option.value}
                              type="button"
                              className={`enq-filter-chip${
                                active ? " is-active" : ""
                              }${option.tone ? ` tone-${option.tone}` : ""}`}
                              onClick={() =>
                                setFilters((prev) => ({
                                  ...prev,
                                  [group.key]: option.value,
                                }))
                              }
                            >
                              {option.tone && (
                                <span
                                  className={`enq-chip-dot is-${option.tone}`}
                                  aria-hidden="true"
                                />
                              )}
                              <span>{option.label}</span>
                            </button>
                          );
                        })}
                      </div>
                    </section>
                  ))}

                  <div className="enq-filters-foot">
                    <button
                      type="button"
                      className="enq-filters-done"
                      onClick={() => setFilterOpen(false)}
                    >
                      Done
                    </button>
                  </div>
                </div>,
                document.body,
              )}
          </>
        }
        columns={columns}
        rows={filteredRecords}
        searchKeys={SEARCH_KEYS}
        onExport={handleExport}
        onRowOpen={(row) => open(row, "Form Response")}
        emptyText={
          isFiltered
            ? "No enquiries match the selected filters."
            : "No enquiries received yet."
        }
      />
    </div>
  );
}

export default EnquiriesTab;
