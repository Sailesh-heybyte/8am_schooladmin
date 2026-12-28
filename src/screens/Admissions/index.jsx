import { useEffect, useState } from "react";

import OverviewTab from "./OverviewTab.jsx";
import EnquiriesTab from "./EnquiriesTab.jsx";
import AdmissionDrawer from "./AdmissionDrawer.jsx";

import { getEnquiries, updateEnquiryStatus } from "../../api/enquiries.js";

import "./Admissions.scss";
import "./EnquiriesTab.scss";

const ADMISSION_TABS = [
  ["Overview", "grid", OverviewTab],
  ["Enquiries", "inbox", EnquiriesTab],
];

function Admissions() {
  // State management
  const [records, setRecords] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const [notice, setNotice] = useState("");
  const [active, setActive] = useState("Overview");
  const [drawer, setDrawer] = useState(null);

  // Effects
  useEffect(() => {
    const controller = new AbortController();

    const fetchEnquiries = async () => {
      try {
        const list = await getEnquiries({}, controller.signal);
        if (!controller.signal.aborted) {
          setRecords(list);
          setError("");
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err.message || "Unable to load enquiries.");
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    };

    fetchEnquiries();
    return () => controller.abort();
  }, [retryCount]);

  // Data processing
  const View = ADMISSION_TABS.find(([label]) => label === active)[2];

  // Event handlers
  const handleRetry = () => {
    setError("");
    setLoading(true);
    setRetryCount((prev) => prev + 1);
  };

  const handleTabChange = (event, label) => {
    setActive(label);
    setNotice("");
    event.currentTarget.scrollIntoView({
      block: "nearest",
      inline: "nearest",
    });
  };

  const handleOpen = (row, mode = "Form Response") => {
    setNotice("");
    setDrawer({ row, mode });
  };

  const handleStatusChange = async (row, nextStatus) => {
    const previousStatus = row.status;
    if (previousStatus === nextStatus) return;

    setNotice("");
    setRecords((prev) =>
      prev.map((item) =>
        item.id === row.id ? { ...item, status: nextStatus } : item,
      ),
    );
    setDrawer((prev) =>
      prev && prev.row.id === row.id
        ? { ...prev, row: { ...prev.row, status: nextStatus } }
        : prev,
    );

    try {
      await updateEnquiryStatus(row.id, nextStatus);
    } catch (err) {
      setRecords((prev) =>
        prev.map((item) =>
          item.id === row.id ? { ...item, status: previousStatus } : item,
        ),
      );
      setDrawer((prev) =>
        prev && prev.row.id === row.id
          ? { ...prev, row: { ...prev.row, status: previousStatus } }
          : prev,
      );
      setNotice(err.message || "Could not update enquiry status.");
    }
  };

  // UI rendering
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
        {notice && (
          <div role="status" className="flow-message">
            {notice}
            <button aria-label="Dismiss" onClick={() => setNotice("")}>
              <i className="bi bi-x" />
            </button>
          </div>
        )}
        <View
          records={records}
          loading={loading}
          error={error}
          onRetry={handleRetry}
          onStatusChange={handleStatusChange}
          onViewEnquiries={() => setActive("Enquiries")}
          open={handleOpen}
        />
      </div>
      {drawer && (
        <div className="adm-leads adm-records">
          <AdmissionDrawer
            {...drawer}
            onStatusChange={handleStatusChange}
            close={() => setDrawer(null)}
          />
        </div>
      )}
    </div>
  );
}

export default Admissions;
