import { useState } from "react";

import RecordTable from "./RecordTable.jsx";

import { enquiryDay } from "../../mocks/admissions.js";
import { date, formatYmd, formatTime12h } from "./formatDate.js";

function FollowUpsTab({ rows, open }) {
  const [tab, setTab] = useState("All");

  const today = enquiryDay(0);
  const tasks = rows.map((row) => ({
    ...row,
    status: getFollowUpStatus(row, today),
  }));
  const matching =
    tab === "All" ? tasks : tasks.filter((row) => row.status === tab);

  return (
    <div className="adm-records">
      <div className="record-tabs">
        {FOLLOW_UP_TABS.map((label) => (
          <button
            key={label}
            aria-pressed={tab === label}
            onClick={() => setTab(label)}
          >
            {label}
          </button>
        ))}
      </div>
      <RecordTable
        key={tab}
        title="Follow-ups"
        open={open}
        rows={matching}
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
          ["counselor", "Counselor"],
          ["last", "Last contact", (row) => date(row.last)],
          [
            "due",
            "Next follow-up",
            (row) =>
              row.done ? (
                "—"
              ) : (
                <>
                  {formatYmd(row.due)}
                  {row.time && <small>{formatTime12h(row.time)}</small>}
                </>
              ),
          ],
          [
            "status",
            "Status",
            (row) => (
              <span className="record-tag" data-value={row.status}>
                {row.status}
              </span>
            ),
          ],
          ["outcome", "Response status"],
        ]}
      />
    </div>
  );
}

const FOLLOW_UP_TABS = ["All", "Overdue", "Today", "Upcoming", "Completed"];

function getFollowUpStatus(row, today) {
  if (row.done) return "Completed";
  if (row.due < today) return "Overdue";
  if (row.due === today) return "Today";
  return "Upcoming";
}

export default FollowUpsTab;
