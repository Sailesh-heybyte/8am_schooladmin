import RecordTable from "./RecordTable.jsx";

import { date } from "./formatDate.js";

function LeadsTab({ rows, open }) {
  return (
    <RecordTable
      title="Leads"
      open={open}
      rows={rows}
      columns={[
        [
          "student",
          "Student / Parent",
          (row) => (
            <>
              {row.student}
              <small>{row.parent}</small>
            </>
          ),
        ],
        ["phone", "Phone"],
        ["grade", "Applying class"],
        ["year", "Academic year"],
        [
          "stage",
          "Admission stage",
          (row) => (
            <span className="record-tag" data-value={row.stage}>
              {row.stage}
            </span>
          ),
        ],
        ["counselor", "Counselor"],
        ["created", "Created", (row) => date(row.created)],
      ]}
    />
  );
}

export default LeadsTab;
