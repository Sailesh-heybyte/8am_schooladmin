import { useSearchParams } from "react-router-dom";

import FinanceTabs from "./FinanceTabs.jsx";
import OverviewTab from "./OverviewTab.jsx";

import financeSections from "./financeSections.js";

import "./Finance.scss";

function Finance() {
  const [searchParams, setSearchParams] = useSearchParams();

  const activeTab = searchParams.get("tab");
  const activeView = searchParams.get("view");
  const section =
    financeSections.find((item) => item.id === activeTab) || financeSections[0];
  const view =
    section.views.find((item) => item.id === activeView) || section.views[0];

  const handleTabChange = (tab) => {
    if (tab !== section.id) setSearchParams({ tab });
  };

  const handleViewChange = (id) => {
    if (id !== view.id) setSearchParams({ tab: section.id, view: id });
  };

  return (
    <div className="finance">
      <FinanceTabs
        label="Finance"
        items={financeSections}
        active={section.id}
        onChange={handleTabChange}
      />

      <header className="finance-header">
        <div>
          <h2>{section.label}</h2>
          <p>{section.description}</p>
        </div>
        <FinanceTabs
          secondary
          label={`${section.label} views`}
          items={section.views}
          active={view.id}
          onChange={handleViewChange}
        />
      </header>

      <section
        className="finance-content"
        id="finance-content"
        aria-label={`${section.label} — ${view.label}`}
      >
        {section.id === "overview" ? (
          <OverviewTab view={view.id} />
        ) : (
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
        )}
      </section>
    </div>
  );
}

export default Finance;
