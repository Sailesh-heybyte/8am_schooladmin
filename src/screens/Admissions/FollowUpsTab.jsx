import { useState } from "react";
import { enquiryDay } from "../../mocks/admissions";
import RecordTable from "./RecordTable";
import { date } from "./formatDate";

function formatDueDate(value) {
  if (!value) return "—";
  const match = String(value).match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!match) return value;
  return `${match[3]}/${match[2]}/${match[1]}`;
}

function formatDueTime(value) {
  if (!value) return "";
  const match = String(value).match(/^(\d{1,2}):(\d{2})$/);
  if (!match) return value;
  const hour24 = Number(match[1]);
  const minute = match[2];
  if (!Number.isFinite(hour24) || hour24 > 23) return value;
  const period = hour24 >= 12 ? "pm" : "am";
  const hour12 = String(hour24 % 12 || 12).padStart(2, "0");
  return `${hour12}:${minute} ${period}`;
}

export default function FollowUpsTab({rows, open}) {
  const [tab, setTab] = useState("All");
  const today = enquiryDay(0);
  const tasks = rows.map(row => ({...row, status: row.done ? "Completed" :
    row.due < today ? "Overdue" : row.due === today ? "Today" : "Upcoming"}));
  const matching = label => tasks.filter(row => label === "All" || row.status === label);
  return <div className="adm-records">
    <div className="record-tabs">{["All","Overdue","Today","Upcoming","Completed"].map(label =>
      <button key={label} aria-pressed={tab === label} onClick={() => setTab(label)}>
        {label}
      </button>)}</div>
    <RecordTable key={tab} title="Follow-ups" open={open} rows={matching(tab)} columns={[
      ["student","Student / Parent", row => <>{row.student}<small>{row.parent}</small></>],
      ["phone","Phone"], ["grade","Applying class"], ["counselor","Counselor"],
      ["last","Last contact", row => date(row.last)],
      ["due","Next follow-up", row => row.done ? "—" : <>
        {formatDueDate(row.due)}
        {row.time && <small>{formatDueTime(row.time)}</small>}
      </>],
      ["status","Status", row => <span className="record-tag" data-value={row.status}>{row.status}</span>],
      ["outcome","Response status"],
    ]} />
  </div>;
}
