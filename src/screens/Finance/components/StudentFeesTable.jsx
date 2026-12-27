import { useState, useEffect } from "react";

import AdmissionsTable from "../../Admissions/AdmissionsTable.jsx";
import { RowActions } from "../../Admissions/RecordTable.jsx";
import FinanceTabs from "../FinanceTabs.jsx";
import StudentFeeSummary from "./StudentFeeSummary.jsx";

import { loadSection } from "../../../api/studentFees.js";
import { money } from "../overviewData.js";
import { downloadExcel, toExcelFileName } from "../../../utils/exportExcel.js";

function StudentFeesTable({ year, selection, views, open }) {
  // State management
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [exportError, setExportError] = useState(false);
  const [active, setActive] = useState("all");

  // Effects
  useEffect(() => {
    const controller = new AbortController();
    const params = {
      year: year.id,
      class_id: selection.grade.id,
      section_id: selection.section.id,
    };
    loadSection(params, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setData(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [year, selection, retry]);

  // Data processing
  const accounts = data?.accounts || [];
  const groups = {
    all: accounts,
    overdue: accounts.filter((row) => row.overdue > 0),
  };
  for (const status of ["paid", "partial", "pending"])
    groups[status] = accounts.filter(
      (row) => row.status.toLowerCase() === status,
    );
  const tabs = views.map((view) => ({
    ...view,
    label: view.label + " " + groups[view.id].length,
  }));
  const dateFormat = new Intl.DateTimeFormat("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
  const formatDate = (value) =>
    dateFormat.format(new Date(value + "T00:00:00"));

  const columns = [
    {
      key: "student",
      label: "Student",
      render: (row) => <strong>{row.student}</strong>,
    },
    { key: "admission", label: "Admission no." },
    {
      key: "expected",
      label: "Total fees",
      render: (row) => money(row.expected),
    },
    { key: "paid", label: "Paid", render: (row) => money(row.paid) },
    {
      key: "balance",
      label: "Balance",
      render: (row) => <strong>{money(row.balance)}</strong>,
    },
    {
      key: "due",
      label: "Earliest due",
      render: (row) =>
        row.due ? (
          <span className={row.overdue ? "fees-late" : undefined}>
            {formatDate(row.due)}
          </span>
        ) : (
          "—"
        ),
    },
    {
      key: "overdue",
      label: "Overdue",
      render: (row) =>
        row.overdue ? (
          <span className="fees-late">{money(row.overdue)}</span>
        ) : (
          "—"
        ),
    },
    {
      key: "status",
      label: "Status",
      render: (row) => (
        <span className="finance-status" data-status={row.status}>
          {row.status}
        </span>
      ),
    },
    {
      key: "actions",
      render: (row) => (
        <RowActions
          row={row}
          modes={["Open account", "Payment history"]}
          open={open}
        />
      ),
    },
  ];

  // Event handlers
  const handleExport = async (filtered, visible) => {
    setExportError(false);
    try {
      await downloadExcel(
        toExcelFileName(
          [
            "student-fees",
            year.label,
            selection.grade.label,
            selection.section.label,
          ].join("-"),
          active,
        ),
        visible.map((column) => column.label),
        filtered.map((row) => visible.map((column) => row[column.key])),
      );
    } catch {
      setExportError(true);
    }
  };

  const handleRetry = () => {
    setError(false);
    setRetry((value) => value + 1);
  };

  // UI rendering
  if (!data)
    return (
      <div className="finance-message" role="status">
        {error ? (
          <>
            Unable to load this section.{" "}
            <button onClick={handleRetry}>Retry</button>
          </>
        ) : (
          "Loading students…"
        )}
      </div>
    );
  return (
    <>
      <StudentFeeSummary accounts={accounts} />
      <FinanceTabs
        secondary
        label="Payment status"
        items={tabs}
        active={active}
        onChange={setActive}
      />
      {exportError && <p role="alert">Export failed. Please try again.</p>}
      <div className="admissions fees-accounts">
        <AdmissionsTable
          key={active}
          title="Students"
          rows={groups[active]}
          columns={columns}
          onRowOpen={(row) => open(row)}
          onExport={handleExport}
          emptyText="No student accounts in this view."
        />
      </div>
    </>
  );
}
export default StudentFeesTable;
