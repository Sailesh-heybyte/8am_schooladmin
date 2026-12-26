import { Link } from "react-router-dom";

import financeSections from "./financeSections.js";

function OverviewTab({ view }) {
  const showCollections = view === "collections";
  const sections = financeSections.filter(
    (section) => section.id !== "overview",
  );
  const collections = sections.find((section) => section.id === "collections");
  const shortcuts = showCollections ? collections.views : sections;

  return (
    <nav className="finance-shortcuts" aria-label="Finance shortcuts">
      {shortcuts.map((item) => (
        <Link
          key={item.id}
          to={
            showCollections
              ? `?tab=collections&view=${item.id}`
              : `?tab=${item.id}`
          }
        >
          <span className="finance-icon">
            <i className={`bi bi-${item.icon}`} aria-hidden="true" />
          </span>
          <span>
            <strong>{item.label}</strong>
            {item.description}
          </span>
          <i className="bi bi-arrow-up-right" aria-hidden="true" />
        </Link>
      ))}
    </nav>
  );
}

export default OverviewTab;
