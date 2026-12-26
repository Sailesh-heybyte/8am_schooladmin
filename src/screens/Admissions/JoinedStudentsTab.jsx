import RecordTable from "./RecordTable";
import { date } from "./formatDate";

export default function JoinedStudentsTab({rows, open}) {
  return <RecordTable title="Joined Students" rows={rows} open={open} columns={[
    ["admission","Adm No"], ["student","Student name"],
    ["grade","Class & section", row => row.grade + " · " + row.section],
    ["parent","Parent & phone", row => <>{row.parent}<small>{row.phone}</small></>],
    ["fees","Fee status", row => <span className="record-tag" data-value={row.fees}>{row.fees}</span>],
    ["transport","Transport", row => row.route || row.transport],
    ["joined","Joined date", row => date(row.joined)],
  ]} />;
}
