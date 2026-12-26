import { useState } from "react";
import { enquiryDay } from "../../mocks/admissions";
import RecordTable from "./RecordTable";
import { date } from "./formatDate";

export default function FollowUpsTab({rows, open}) {
  const [tab, setTab] = useState("All");
  const today = enquiryDay(0);
  const tasks = rows.map(row => ({...row, status: row.done ? "Completed" :
    row.due < today ? "Overdue" : row.due === today ? "Today" : "Upcoming"}));
  const matching = label => tasks.filter(row => label === "All" || row.status === label);
  return <div className="adm-records">
    <div className="record-tabs">{["All","Overdue","Today","Upcoming","Completed"].map(label =>
      <button key={label} aria-pressed={tab === label} onClick={() => setTab(label)}>
        {label} <span>{matching(label).length}</span>
      </button>)}</div>
    <RecordTable key={tab} title="Follow-ups" open={open} rows={matching(tab)} columns={[
      ["student","Student / Parent", row => <>{row.student}<small>{row.parent}</small></>],
      ["phone","Phone"], ["grade","Applying class"], ["counselor","Counselor"],
      ["last","Last contact", row => date(row.last)],
      ["due","Next follow-up", row => row.done ? "Completed" : <>
        {date(row.due)} · {row.time}<small><span className="record-tag" data-value={row.status}>{row.status}</span></small></>],
      ["outcome","Response status"],
    ]} />
  </div>;
}
