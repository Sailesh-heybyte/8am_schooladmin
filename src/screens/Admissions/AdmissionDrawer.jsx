import { useState } from "react";

import AdmissionDetails, { Facts } from "./AdmissionDetails.jsx";
import AdmissionActionForm from "./AdmissionActionForm.jsx";

import { actions, primaryActions } from "./recordActions.js";

function AdmissionDrawer({ row, mode, close, save, records }) {
  const [view, setView] = useState(mode);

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
          <small>{row.step}</small>
          <h2>{row.student}</h2>
        </div>
        <button aria-label="Close" onClick={close}>
          <i className="bi bi-x-lg" />
        </button>
      </div>
      {DETAIL_TABS.includes(view) ? (
        <>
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
            <Facts title={row.form} items={row.answers} />
          )}
          {view === "Activity History" &&
            row.history.map((entry, index) => (
              <section key={index}>
                <h3>{entry.label}</h3>
                <small>{new Date(entry.at).toLocaleString("en-IN")}</small>
                <p>{entry.note}</p>
              </section>
            ))}
          <div className="flow-actions">
            {actions[row.step]?.map((action) => (
              <button
                key={action}
                className={primaryActions.has(action) ? "lead-save" : ""}
                onClick={() => setView(action)}
              >
                {action}
              </button>
            ))}
          </div>
        </>
      ) : (
        <AdmissionActionForm
          row={row}
          mode={view}
          records={records}
          save={save}
          cancel={() => setView("Details")}
        />
      )}
    </dialog>
  );
}

const DETAIL_TABS = ["Details", "Form Response", "Activity History"];

export default AdmissionDrawer;
