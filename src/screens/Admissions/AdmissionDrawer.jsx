import { useState } from "react";

import AdmissionDetails, { Facts } from "./AdmissionDetails.jsx";
import { EnquiryStatusTrack } from "./EnquiryStatusControl.jsx";

function AdmissionDrawer({
  row,
  mode = "Form Response",
  onStatusChange,
  close,
}) {
  const [view, setView] = useState(
    DETAIL_TABS.includes(mode) ? mode : "Form Response",
  );

  return (
    <dialog
      className="lead-drawer student-drawer flow-drawer"
      aria-label={row.student}
      ref={(node) => {
        if (node && !node.open) node.showModal();
      }}
      onCancel={close}
    >
      <div className="lead-line">
        <div>
          <small>{row.source || row.form}</small>
          <h2>{row.student}</h2>
        </div>
        <button aria-label="Close" onClick={close}>
          <i className="bi bi-x-lg" />
        </button>
      </div>
      <div style={{ marginTop: "12px" }}>
        <EnquiryStatusTrack
          value={row.status}
          ariaLabel={`Lead status for ${row.student}`}
          onChange={(nextStatus) => onStatusChange?.(row, nextStatus)}
        />
      </div>
      <div className="flow-tabs">
        {DETAIL_TABS.map((tab) => (
          <button
            key={tab}
            aria-pressed={view === tab}
            onClick={() => setView(tab)}
          >
            {tab}
          </button>
        ))}
      </div>
      {view === "Details" && <AdmissionDetails row={row} />}
      {view === "Form Response" && (
        <Facts title={row.form || "Submitted details"} items={row.answers} />
      )}
    </dialog>
  );
}

const DETAIL_TABS = ["Form Response", "Details"];

export default AdmissionDrawer;
