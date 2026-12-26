import { useEffect, useState } from "react";
import { readAdmissions, saveAdmission } from "../../mocks/admissions";
import OverviewTab from "./OverviewTab";
import EnquiriesTab from "./EnquiriesTab";
import FollowUpsTab from "./FollowUpsTab";
import LeadsTab from "./LeadsTab";
import JoinedStudentsTab from "./JoinedStudentsTab";
import AdmissionDrawer from "./AdmissionDrawer";
import "./Admissions.scss";
import "./LeadsTab.scss";
import "./StudentRecords.scss";
import "./EnquiriesTab.scss";

const sections = [
  ["Overview", "grid", OverviewTab], ["Enquiries", "inbox", EnquiriesTab],
  ["Follow-ups", "telephone", FollowUpsTab], ["Leads", "person-plus", LeadsTab],
  ["Joined Students", "mortarboard", JoinedStudentsTab],
];

export default function Admissions() {
  const [records, setRecords] = useState(readAdmissions);
  const [active, setActive] = useState("Overview");
  const [drawer, setDrawer] = useState(null);
  const [message, setMessage] = useState("");
  useEffect(() => {
    const refresh = () => setRecords(readAdmissions());
    window.addEventListener("storage", refresh);
    window.addEventListener("focus", refresh);
    return () => {
      window.removeEventListener("storage", refresh);
      window.removeEventListener("focus", refresh);
    };
  }, []);
  function open(row, mode = "Details") {
    setMessage("");
    setDrawer({row, mode});
  }
  function save(changes, label, note) {
    saveAdmission(drawer.row, changes, label, note);
    setRecords(readAdmissions());
    setDrawer(null);
    setMessage(drawer.row.student + " · " + label);
  }
  const View = sections.find(([label]) => label === active)[2];
  return <div className="admissions">
    <nav className="adm-pages" aria-label="Admissions">
      {sections.map(([label, icon]) => (
        <button key={label} type="button" aria-pressed={active === label}
          aria-controls="admissions-page" onClick={event => {
            setActive(label);
            setMessage("");
            event.currentTarget.scrollIntoView({ block: "nearest", inline: "nearest" });
          }}>
          <i aria-hidden="true" className={"bi bi-" + icon} />{label}
        </button>
      ))}
    </nav>
    <div className="adm-page" id="admissions-page" role="region" aria-label={active}>
      {message && <div role="status" className="flow-message">{message}
        <button aria-label="Dismiss" onClick={() => setMessage("")}><i className="bi bi-x" /></button></div>}
      <View records={records} rows={records.filter(row => row.step === active)} open={open} />
    </div>
    {drawer && <div className="adm-leads adm-records"><AdmissionDrawer {...drawer} records={records} save={save} close={() => setDrawer(null)} /></div>}
  </div>;
}
