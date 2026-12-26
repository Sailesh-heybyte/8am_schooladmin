import { useLayoutEffect, useRef } from "react";

function FinanceTabs({ label, items, active, onChange, secondary = false }) {
  const activeRef = useRef(null);

  useLayoutEffect(() => {
    activeRef.current?.scrollIntoView({ block: "nearest", inline: "nearest" });
  }, [active]);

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
          aria-controls="finance-content"
          onClick={() => onChange(item.id)}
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
