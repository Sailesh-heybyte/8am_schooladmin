import { useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

import AdmissionsTable from "../Admissions/AdmissionsTable.jsx";
import SelectDropdown from "../../components/SelectDropdown.jsx";
import { getFinanceTransactions } from "../../api/financeCollections.js";
import { money } from "./overviewData.js";
import { downloadExcel, toExcelFileName } from "../../utils/exportExcel.js";
import { isSameDay, isThisWeek } from "../FormResponses/responseHelpers.js";

import "../Admissions/Admissions.scss";
import "../Admissions/EnquiryFiltersButton.scss";
import "./TransactionsTab.scss";

const DEFAULT_FILTERS = {
  mode: "all",
  class_id: "all",
  received: "all",
};

const RECEIVED_OPTIONS = [
  { value: "all", label: "Any time" },
  { value: "today", label: "Today" },
  { value: "week", label: "This week" },
];

const SEARCH_KEYS = [
  "receipt_no",
  "admission",
  "student",
  "grade",
  "section",
  "mode",
  "reference",
  "note",
];

function TransactionsTab({
  year,
  academicYears,
  classes,
  paymentModes,
  onYearChange,
  refreshTick,
  onOpenReceipt,
}) {
  // State management
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [exportError, setExportError] = useState("");
  const [filterOpen, setFilterOpen] = useState(false);
  const [menuStyle, setMenuStyle] = useState(null);

  const filterTriggerRef = useRef(null);
  const filterPopoverRef = useRef(null);

  // Effects
  const placeFilters = () => {
    const rect = filterTriggerRef.current?.getBoundingClientRect();
    if (!rect) return null;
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
  };

  useEffect(() => {
    if (!filterOpen) return undefined;
    const onDown = (event) => {
      if (
        filterTriggerRef.current?.contains(event.target) ||
        filterPopoverRef.current?.contains(event.target)
      ) {
        return;
      }
      setFilterOpen(false);
    };
    const onReposition = () => {
      const next = placeFilters();
      if (next) setMenuStyle(next);
    };
    const onKey = (event) => {
      if (event.key === "Escape") setFilterOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onReposition, true);
    window.addEventListener("resize", onReposition);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onReposition, true);
      window.removeEventListener("resize", onReposition);
    };
  }, [filterOpen]);

  useEffect(() => {
    const controller = new AbortController();
    const load = async () => {
      try {
        const list = await getFinanceTransactions(year, {}, controller.signal);
        if (!controller.signal.aborted) {
          setRows(list);
          setError("");
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err.message || "Unable to load transactions.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };
    load();
    return () => controller.abort();
  }, [year, refreshTick]);

  // Data processing
  const filtered = useMemo(
    () =>
      rows.filter((tx) => {
        if (filters.mode !== "all" && tx.mode !== filters.mode) return false;
        if (filters.class_id !== "all" && tx.class_id !== filters.class_id) {
          return false;
        }
        if (filters.received === "today" && !isSameDay(`${tx.date}T12:00:00`)) {
          return false;
        }
        if (
          filters.received === "week" &&
          !isThisWeek(`${tx.date}T12:00:00`)
        ) {
          return false;
        }
        return true;
      }),
    [rows, filters],
  );

  const yearOptions = academicYears.map((item) => ({
    value: item.id,
    label: item.label,
  }));

  const filterKey = `${year}|${filters.mode}|${filters.class_id}|${filters.received}`;
  const activeFilterCount =
    (filters.mode !== "all" ? 1 : 0) +
    (filters.class_id !== "all" ? 1 : 0) +
    (filters.received !== "all" ? 1 : 0);

  const columns = [
    {
      key: "receipt_no",
      label: "Receipt",
      render: (row) => <strong>{row.receipt_no}</strong>,
    },
    {
      key: "date",
      label: "Date",
      render: (row) =>
        new Date(`${row.date}T00:00:00`).toLocaleDateString("en-IN", {
          day: "numeric",
          month: "short",
          year: "numeric",
        }),
    },
    {
      key: "student",
      label: "Student",
      render: (row) => (
        <span className="fin-tx-student">
          <strong>{row.student}</strong>
          <small>{row.admission}</small>
        </span>
      ),
    },
    {
      key: "grade",
      label: "Class",
      render: (row) => `${row.grade} · ${row.section}`,
    },
    {
      key: "mode",
      label: "Mode",
      render: (row) => <span className="fin-tx-mode">{row.mode}</span>,
    },
    {
      key: "reference",
      label: "Reference",
      render: (row) => row.reference || row.note || "—",
    },
    {
      key: "amount",
      label: "Amount",
      render: (row) => (
        <strong className="fin-tx-amount">+{money(row.amount)}</strong>
      ),
    },
    {
      key: "student_balance",
      label: "Balance",
      render: (row) => money(row.student_balance ?? 0),
    },
  ];

  // Event handlers
  const handleToggleFilters = () => {
    if (filterOpen) {
      setFilterOpen(false);
      return;
    }
    const pos = placeFilters();
    if (pos) {
      setMenuStyle(pos);
      setFilterOpen(true);
    }
  };

  const handleExport = async (exportRows, visible) => {
    setExportError("");
    try {
      await downloadExcel(
        toExcelFileName("finance-transactions", year),
        visible.map((col) => col.label),
        exportRows.map((row) =>
          visible.map((col) =>
            col.key === "grade"
              ? `${row.grade} · ${row.section}`
              : (row[col.key] ?? ""),
          ),
        ),
      );
    } catch (err) {
      setExportError(err.message || "Could not export transactions.");
    }
  };

  // UI rendering
  return loading ? (
    <p className="fin-tx-loading">Loading transactions…</p>
  ) : error ? (
    <div className="finance-message" role="alert">
      {error}
    </div>
  ) : (
    <div className="admissions fin-transactions">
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
        title="Transactions"
        unit="transaction"
        toolbar={
          <div className="fin-tx-tools">
            {yearOptions.length > 0 && (
              <SelectDropdown
                ariaLabel="Academic year"
                options={yearOptions}
                value={year}
                onChange={onYearChange}
                searchable={false}
              />
            )}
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
                  aria-label="Filter transactions"
                  className="enq-filters-popover"
                  style={menuStyle}
                >
                  <div className="enq-filters-head">
                    <p className="enq-filters-title">Filters</p>
                    {activeFilterCount > 0 && (
                      <button
                        type="button"
                        className="enq-filters-reset"
                        onClick={() => setFilters(DEFAULT_FILTERS)}
                      >
                        Reset
                      </button>
                    )}
                  </div>

                  <section className="enq-filters-group">
                    <p className="enq-filters-label">Payment mode</p>
                    <div className="enq-filters-choices">
                      {["all", ...paymentModes].map((mode) => (
                        <button
                          key={mode}
                          type="button"
                          className={`enq-filter-chip${
                            filters.mode === mode ? " is-active" : ""
                          }`}
                          onClick={() =>
                            setFilters((prev) => ({ ...prev, mode }))
                          }
                        >
                          {mode === "all" ? "All modes" : mode}
                        </button>
                      ))}
                    </div>
                  </section>

                  <section className="enq-filters-group">
                    <p className="enq-filters-label">Class</p>
                    <div className="enq-filters-choices">
                      <button
                        type="button"
                        className={`enq-filter-chip${
                          filters.class_id === "all" ? " is-active" : ""
                        }`}
                        onClick={() =>
                          setFilters((prev) => ({ ...prev, class_id: "all" }))
                        }
                      >
                        All classes
                      </button>
                      {classes.map((grade) => (
                        <button
                          key={grade.id}
                          type="button"
                          className={`enq-filter-chip${
                            filters.class_id === grade.id ? " is-active" : ""
                          }`}
                          onClick={() =>
                            setFilters((prev) => ({
                              ...prev,
                              class_id: grade.id,
                            }))
                          }
                        >
                          {grade.label}
                        </button>
                      ))}
                    </div>
                  </section>

                  <section className="enq-filters-group">
                    <p className="enq-filters-label">Date</p>
                    <div className="enq-filters-choices">
                      {RECEIVED_OPTIONS.map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          className={`enq-filter-chip${
                            filters.received === opt.value ? " is-active" : ""
                          }`}
                          onClick={() =>
                            setFilters((prev) => ({
                              ...prev,
                              received: opt.value,
                            }))
                          }
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </section>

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
          </div>
        }
        rows={filtered}
        columns={columns}
        searchKeys={SEARCH_KEYS}
        onExport={handleExport}
        onRowOpen={onOpenReceipt}
        emptyText="No fee transactions found for the selected filters."
      />
    </div>
  );
}

export default TransactionsTab;
