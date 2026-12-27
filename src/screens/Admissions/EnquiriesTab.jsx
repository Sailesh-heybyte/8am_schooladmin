import { useMemo, useState } from "react";

import AdmissionsTable from "./AdmissionsTable.jsx";
import { RowActions } from "./RecordTable.jsx";
import { EnquiryStatusPill } from "./EnquiryStatusControl.jsx";
import EnquiryFiltersButton from "./EnquiryFiltersButton.jsx";

import { enquiryStatusLabel } from "../../api/enquiries.js";
import { formatDateTime } from "../../utils/helpers.js";
import { downloadExcel, toExcelFileName } from "../../utils/exportExcel.js";
import { isSameDay, isThisWeek } from "../FormResponses/responseHelpers.js";

const DEFAULT_FILTERS = {
  source: "all",
  status: "all",
  received: "all",
};

function EnquiriesTab({
  records,
  loading,
  error,
  onRetry,
  onStatusChange,
  open,
}) {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [exportError, setExportError] = useState("");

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

  const handleRowAction = (row) => {
    open(row, "Form Response");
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
      render: (row) => <DateTimeCell value={row.submittedAt} />,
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

  if (loading) return <p>Loading enquiries…</p>;

  if (error) {
    return (
      <div className="flow-message" role="alert">
        <span>{error}</span>
        <button type="button" onClick={onRetry}>
          Retry
        </button>
      </div>
    );
  }

  const filterKey = `${filters.source}|${filters.status}|${filters.received}`;
  const isFiltered =
    filters.source !== "all" ||
    filters.status !== "all" ||
    filters.received !== "all";

  return (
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
          <EnquiryFiltersButton
            sources={sources}
            filters={filters}
            onChange={setFilters}
          />
        }
        columns={columns}
        rows={filteredRecords}
        searchKeys={[
          "student",
          "parent",
          "phone",
          "email",
          "grade",
          "year",
          "area",
          "source",
          "form",
        ]}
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

function textCell(key) {
  return (row) => (
    <span className="response-value" title={row[key]}>
      {row[key] || "—"}
    </span>
  );
}

function DateTimeCell({ value }) {
  if (!value) return "—";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "—";
  return (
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
  );
}

export default EnquiriesTab;
