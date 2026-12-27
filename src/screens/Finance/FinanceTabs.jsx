import { useLayoutEffect, useRef } from "react";

function FinanceTabs({ label, items, active, onChange, secondary = false }) {
  // State management
  const activeRef = useRef(null);

  // Effects
  useLayoutEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [active]);

  // Event handlers
  const handleTabClick = (id) => onChange(id);

  // UI rendering
  return (
    <nav
      className={secondary ? "finance-views" : "finance-pages"}
      aria-label={label}
    >
      {items.map((item) => (
        <button
          key={item.id}
          ref={item.id === active ? activeRef : null}
          type="button"
          aria-pressed={item.id === active}
          aria-controls={secondary ? "finance-content" : "finance-page"}
          onClick={() => handleTabClick(item.id)}
        >
          {!secondary && (
            <i className={`bi bi-${item.icon}`} aria-hidden="true" />
          )}
          {item.label}
        </button>
      ))}
    </nav>
  );
}

export default FinanceTabs;
