import { useEffect, useState } from "react";

import OverviewTab from "./OverviewTab.jsx";
import EnquiriesTab from "./EnquiriesTab.jsx";
import FollowUpsTab from "./FollowUpsTab.jsx";
import LeadsTab from "./LeadsTab.jsx";
import JoinedStudentsTab from "./JoinedStudentsTab.jsx";
import AdmissionDrawer from "./AdmissionDrawer.jsx";

import { readAdmissions, saveAdmission } from "../../mocks/admissions.js";

import "./Admissions.scss";
import "./LeadsTab.scss";
import "./StudentRecords.scss";
import "./EnquiriesTab.scss";

function Admissions() {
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

  const View = ADMISSION_TABS.find(([label]) => label === active)[2];

  const handleTabChange = (event, label) => {
    setActive(label);
    setMessage("");
    event.currentTarget.scrollIntoView({
      block: "nearest",
      inline: "nearest",
    });
  };

  const handleOpen = (row, mode = "Details") => {
    setMessage("");
    setDrawer({ row, mode });
  };

  const handleSave = (changes, label, note) => {
    saveAdmission(drawer.row, changes, label, note);
    setRecords(readAdmissions());
    setDrawer(null);
    setMessage(drawer.row.student + " · " + label);
  };

  return (
    <div className="admissions">
      <nav className="adm-pages" aria-label="Admissions">
        {ADMISSION_TABS.map(([label, icon]) => (
          <button
            key={label}
            type="button"
            aria-pressed={active === label}
            aria-controls="admissions-page"
            onClick={(event) => handleTabChange(event, label)}
          >
            <i aria-hidden="true" className={"bi bi-" + icon} />
            {label}
          </button>
        ))}
      </nav>
      <div
        className="adm-page"
        id="admissions-page"
        role="region"
        aria-label={active}
      >
        {message && (
          <div role="status" className="flow-message">
            {message}
            <button aria-label="Dismiss" onClick={() => setMessage("")}>
              <i className="bi bi-x" />
            </button>
          </div>
        )}
        <View
          records={records}
          rows={records.filter((row) => row.step === active)}
          open={handleOpen}
        />
      </div>
      {drawer && (
        <div className="adm-leads adm-records">
          <AdmissionDrawer
            {...drawer}
            records={records}
            save={handleSave}
            close={() => setDrawer(null)}
          />
        </div>
      )}
    </div>
  );
}

const ADMISSION_TABS = [
  ["Overview", "grid", OverviewTab],
  ["Enquiries", "inbox", EnquiriesTab],
  ["Follow-ups", "telephone", FollowUpsTab],
  ["Leads", "person-plus", LeadsTab],
  ["Joined Students", "mortarboard", JoinedStudentsTab],
];

export default Admissions;
