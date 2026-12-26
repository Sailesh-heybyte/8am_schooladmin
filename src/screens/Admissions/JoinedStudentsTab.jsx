import { useState } from "react";

import { createPortal, flushSync } from "react-dom";

import AdmissionDetails from "./AdmissionDetails.jsx";
import RecordTable from "./RecordTable.jsx";

import { date } from "./formatDate.js";

function JoinedStudentsTab({ rows, open }) {
  const [printRow, setPrintRow] = useState(null);

  function handleAction(row, mode) {
    if (mode === "View Admission Summary") return open(row);
    flushSync(() => setPrintRow(row));
    try {
      window.print();
    } finally {
      setPrintRow(null);
    }
  }

  return (
    <>
      {printRow &&
        createPortal(
          <article className="admission-print">
            <h1>Admission details</h1>
            <h2>{printRow.student}</h2>
            <AdmissionDetails row={printRow} />
          </article>,
          document.body,
        )}
      <RecordTable
        modes={["View Admission Summary", "Print Admission Details"]}
        onAction={handleAction}
        title="Joined Students"
        rows={rows}
        open={open}
        columns={[
          ["admission", "Adm No"],
          ["student", "Student name"],
          [
            "grade",
            "Class & section",
            (row) => row.grade + " · " + row.section,
          ],
          [
            "parent",
            "Parent & phone",
            (row) => (
              <>
                {row.parent}
                <small>{row.phone}</small>
              </>
            ),
          ],
          [
            "fees",
            "Fee status",
            (row) => (
              <span className="record-tag" data-value={row.fees}>
                {row.fees}
              </span>
            ),
          ],
          ["transport", "Transport", (row) => row.route || row.transport],
          ["joined", "Joined date", (row) => date(row.joined)],
        ]}
      />
    </>
  );
}

export default JoinedStudentsTab;
