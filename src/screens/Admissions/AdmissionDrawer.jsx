import { useState } from "react";

import {
  ENQUIRY_STATUSES,
  enquiryStatusLabel,
  normalizeEnquiryStatus,
} from "../../mocks/admissions.js";
import { formatDateTime } from "../../utils/helpers.js";

import "./EnquiryStatusControl.scss";

const DETAIL_TABS = ["Form Response", "Details"];

function AdmissionDrawer({
  row,
  mode = "Form Response",
  onStatusChange,
  close,
}) {
  // State management
  const [view, setView] = useState(
    DETAIL_TABS.includes(mode) ? mode : "Form Response",
  );

  // Data processing
  const status = normalizeEnquiryStatus(row.status);
  const activeTrackIndex = Math.max(
    0,
    ENQUIRY_STATUSES.findIndex((item) => item.value === status),
  );

  const studentItems = [
    ["Student", row.student],
    ["Applying class", row.grade],
    ["Academic year", row.year],
    ["Area", row.area],
  ];
  const parentItems = [
    ["Name", row.parent],
    ["Phone", row.phone],
    ["Email", row.email],
    ["Address", row.area],
  ];
  const enquiryItems = [
    ["Source", row.source],
    ["Status", enquiryStatusLabel(row.status)],
    ["Form", row.form],
    ["Received", formatDateTime(row.submittedAt)],
  ];

  const factSections =
    view === "Details"
      ? [
          { title: "Student details", items: studentItems },
          { title: "Parent details", items: parentItems },
          { title: "Enquiry", items: enquiryItems },
        ]
      : [{ title: row.form || "Submitted details", items: row.answers }];

  // Event handlers
  const handleDialogRef = (node) => {
    if (node && !node.open) node.showModal();
  };

  const handleTrackKeyDown = (event) => {
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      const next =
        ENQUIRY_STATUSES[(activeTrackIndex + 1) % ENQUIRY_STATUSES.length];
      onStatusChange?.(row, next.value);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      const prev =
        ENQUIRY_STATUSES[
          (activeTrackIndex - 1 + ENQUIRY_STATUSES.length) %
            ENQUIRY_STATUSES.length
        ];
      onStatusChange?.(row, prev.value);
    }
  };

  // UI rendering
  return (
    <dialog
      className="lead-drawer student-drawer flow-drawer"
      aria-label={row.student}
      ref={handleDialogRef}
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
        <div
          className={`enq-track tone-${status}`}
          role="radiogroup"
          aria-label={`Lead status for ${row.student}`}
          onKeyDown={handleTrackKeyDown}
        >
          <div className="enq-track-rail" aria-hidden="true">
            <span
              className="enq-track-fill"
              style={{
                width: `${
                  (activeTrackIndex / (ENQUIRY_STATUSES.length - 1)) * 100
                }%`,
              }}
            />
          </div>
          {ENQUIRY_STATUSES.map((option, index) => {
            const selected = option.value === status;
            const passed = index <= activeTrackIndex;
            return (
              <button
                key={option.value}
                type="button"
                role="radio"
                aria-checked={selected}
                className={`enq-track-step is-${option.value}${
                  passed ? " is-done" : ""
                }${selected ? " is-current" : ""}`}
                onClick={() => {
                  if (!selected) onStatusChange?.(row, option.value);
                }}
              >
                <span className="enq-track-node" aria-hidden="true" />
                <span className="enq-track-label">{option.label}</span>
              </button>
            );
          })}
        </div>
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
      {factSections.map((section) => (
        <section key={section.title}>
          <h3>{section.title}</h3>
          <dl>
            {section.items.map(([label, value], i) => (
              <div key={i}>
                <dt>{label}</dt>
                <dd>{value || "—"}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </dialog>
  );
}

export default AdmissionDrawer;
