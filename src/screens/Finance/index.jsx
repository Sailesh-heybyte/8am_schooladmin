import { useState } from "react";

import FinanceTabs from "./FinanceTabs.jsx";
import StudentFeesTab from "./StudentFeesTab.jsx";
import OverviewTab from "./OverviewTab.jsx";

import financeSections from "./financeSections.js";

import "./Finance.scss";

function Finance() {
  // State management
  const [activeTab, setActiveTab] = useState(financeSections[0].id);
  const [activeView, setActiveView] = useState(null);

  // Data processing
  const section = financeSections.find((item) => item.id === activeTab);
  const view =
    section.views.find((item) => item.id === activeView) || section.views[0];

  // Event handlers
  const handleTabChange = (tab) => {
    if (tab === activeTab) return;

    setActiveTab(tab);
    setActiveView(null);
  };

  // UI rendering
  const views = (
    <FinanceTabs
      secondary
      label={`${section.label} views`}
      items={section.views}
      active={view.id}
      onChange={setActiveView}
    />
  );

  return (
    <div className="finance">
      <FinanceTabs
        label="Finance"
        items={financeSections}
        active={section.id}
        onChange={handleTabChange}
      />

      <div
        className="finance-page"
        id="finance-page"
        role="region"
        aria-label={section.label}
      >
        {section.id === "overview" ? (
          <OverviewTab view={view.id}>{views}</OverviewTab>
        ) : section.id === "student-fees" ? (
          <StudentFeesTab views={section.views} />
        ) : (
          <>
            <header className="finance-header">
              <div>
                <h2>{section.label}</h2>
                <p>{section.description}</p>
              </div>
              {views}
            </header>
            <section
              className="finance-content"
              id="finance-content"
              aria-label={`${section.label} — ${view.label}`}
            >
              <div className="finance-empty">
                <span className="finance-icon">
                  <i
                    className={`bi bi-${view.icon || section.icon}`}
                    aria-hidden="true"
                  />
                </span>
                <h3>{view.title || view.label}</h3>
                <p>This view is coming soon.</p>
              </div>
            </section>
          </>
        )}
      </div>
    </div>
  );
}

export default Finance;
