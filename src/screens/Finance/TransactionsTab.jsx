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

function TransactionsFilterButton({
  paymentModes,
  classes,
  filters,
  onChange,
}) {
  const [open, setOpen] = useState(false);
  const [menuStyle, setMenuStyle] = useState(null);
  const triggerRef = useRef(null);
  const popoverRef = useRef(null);

  const activeCount =
    (filters.mode !== "all" ? 1 : 0) +
    (filters.class_id !== "all" ? 1 : 0) +
    (filters.received !== "all" ? 1 : 0);

  const place = () => {
    const rect = triggerRef.current?.getBoundingClientRect();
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
    if (!open) return undefined;
    const onDown = (event) => {
      if (
        triggerRef.current?.contains(event.target) ||
        popoverRef.current?.contains(event.target)
      ) {
        return;
      }
      setOpen(false);
    };
    const onReposition = () => {
      const next = place();
      if (next) setMenuStyle(next);
    };
    const onKey = (event) => {
      if (event.key === "Escape") setOpen(false);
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
  }, [open]);

  const toggle = () => {
    if (open) {
      setOpen(false);
      return;
    }
    const pos = place();
    if (pos) {
      setMenuStyle(pos);
      setOpen(true);
    }
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={`enq-filters-trigger${open ? " is-open" : ""}${
          activeCount > 0 ? " is-set" : ""
        }`}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={toggle}
      >
        <i className="bi bi-sliders2" aria-hidden="true" />
        <span>Filters</span>
        {activeCount > 0 && (
          <span className="enq-filters-badge">{activeCount}</span>
        )}
      </button>

      {open &&
        menuStyle &&
        createPortal(
          <div
            ref={popoverRef}
            role="dialog"
            aria-label="Filter transactions"
            className="enq-filters-popover"
            style={menuStyle}
          >
            <div className="enq-filters-head">
              <p className="enq-filters-title">Filters</p>
              {activeCount > 0 && (
                <button
                  type="button"
                  className="enq-filters-reset"
                  onClick={() => onChange(DEFAULT_FILTERS)}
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
                    onClick={() => onChange({ ...filters, mode })}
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
                  onClick={() => onChange({ ...filters, class_id: "all" })}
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
                      onChange({ ...filters, class_id: grade.id })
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
                      onChange({ ...filters, received: opt.value })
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
                onClick={() => setOpen(false)}
              >
                Done
              </button>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

function TransactionsTab({
  year,
  academicYears,
  classes,
  paymentModes,
  onYearChange,
  refreshTick,
  onOpenReceipt,
}) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [exportError, setExportError] = useState("");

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

  const yearOptions = academicYears.map((item) => ({
    value: item.id,
    label: item.label,
  }));

  if (loading) {
    return <p className="fin-tx-loading">Loading transactions…</p>;
  }

  if (error) {
    return (
      <div className="finance-message" role="alert">
        {error}
      </div>
    );
  }

  const filterKey = `${year}|${filters.mode}|${filters.class_id}|${filters.received}`;

  return (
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
            <TransactionsFilterButton
              paymentModes={paymentModes}
              classes={classes}
              filters={filters}
              onChange={setFilters}
            />
          </div>
        }
        rows={filtered}
        columns={columns}
        searchKeys={[
          "receipt_no",
          "admission",
          "student",
          "grade",
          "section",
          "mode",
          "reference",
          "note",
        ]}
        onExport={handleExport}
        onRowOpen={onOpenReceipt}
        emptyText="No fee transactions found for the selected filters."
      />
    </div>
  );
}

export default TransactionsTab;
