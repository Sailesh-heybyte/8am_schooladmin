import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { ENQUIRY_STATUSES } from "../../api/enquiries.js";

import "./EnquiryFiltersButton.scss";

const RECEIVED_OPTIONS = [
  { value: "all", label: "Any time" },
  { value: "today", label: "Today" },
  { value: "week", label: "This week" },
];

function countActiveFilters(filters) {
  let count = 0;
  if (filters.source && filters.source !== "all") count += 1;
  if (filters.status && filters.status !== "all") count += 1;
  if (filters.received && filters.received !== "all") count += 1;
  return count;
}

function ChoiceGroup({ label, options, value, onChange }) {
  return (
    <section className="enq-filters-group">
      <p className="enq-filters-label">{label}</p>
      <div className="enq-filters-choices">
        {options.map((option) => {
          const active = String(value) === String(option.value);
          return (
            <button
              key={option.value}
              type="button"
              className={`enq-filter-chip${active ? " is-active" : ""}${
                option.tone ? ` tone-${option.tone}` : ""
              }`}
              onClick={() => onChange(option.value)}
            >
              {option.tone && (
                <span className={`enq-chip-dot is-${option.tone}`} aria-hidden="true" />
              )}
              <span>{option.label}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}

function EnquiryFiltersButton({ sources = [], filters, onChange }) {
  const [open, setOpen] = useState(false);
  const [menuStyle, setMenuStyle] = useState(null);

  const triggerRef = useRef(null);
  const popoverRef = useRef(null);

  const activeCount = countActiveFilters(filters);

  const computePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const width = Math.min(340, window.innerWidth - 16);
    const left = Math.max(
      8,
      Math.min(rect.right - width, window.innerWidth - width - 8),
    );
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const openUp = spaceBelow < 320 && spaceAbove > spaceBelow;

    return {
      width,
      left,
      top: openUp ? "auto" : rect.bottom + 8,
      bottom: openUp ? window.innerHeight - rect.top + 8 : "auto",
      maxHeight: Math.max(220, Math.min(460, openUp ? spaceAbove : spaceBelow)),
    };
  }, []);

  const toggle = () => {
    if (open) {
      setOpen(false);
      return;
    }
    const nextPos = computePosition();
    if (nextPos) {
      setMenuStyle(nextPos);
      setOpen(true);
    }
  };

  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (event) => {
      if (
        triggerRef.current?.contains(event.target) ||
        popoverRef.current?.contains(event.target)
      ) {
        return;
      }
      setOpen(false);
    };

    const handleReposition = () => {
      const nextPos = computePosition();
      if (nextPos) setMenuStyle(nextPos);
    };

    const handleKey = (event) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKey);
    window.addEventListener("scroll", handleReposition, true);
    window.addEventListener("resize", handleReposition);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKey);
      window.removeEventListener("scroll", handleReposition, true);
      window.removeEventListener("resize", handleReposition);
    };
  }, [open, computePosition]);

  const sourceOptions = [
    { value: "all", label: "All sources" },
    ...sources.map((src) => ({ value: src, label: src })),
  ];

  const statusOptions = [
    { value: "all", label: "All statuses" },
    ...ENQUIRY_STATUSES.map((item) => ({
      value: item.value,
      label: item.label,
      tone: item.value,
    })),
  ];

  const handleReset = () => {
    onChange({ source: "all", status: "all", received: "all" });
  };

  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={`enq-filters-trigger${open ? " is-open" : ""}${
          activeCount > 0 ? " is-set" : ""
        }`}
        aria-expanded={open}
        aria-haspopup="dialog"
        onClick={toggle}
      >
        <i className="bi bi-sliders2" aria-hidden="true" />
        <span>Filters</span>
        {activeCount > 0 && (
          <span className="enq-filters-badge">{activeCount}</span>
        )}
      </button>

      {open &&
        menuStyle &&
        createPortal(
          <div
            ref={popoverRef}
            role="dialog"
            aria-label="Filter enquiries"
            className="enq-filters-popover"
            style={menuStyle}
          >
            <div className="enq-filters-head">
              <p className="enq-filters-title">Filters</p>
              {activeCount > 0 && (
                <button
                  type="button"
                  className="enq-filters-reset"
                  onClick={handleReset}
                >
                  Reset
                </button>
              )}
            </div>

            <ChoiceGroup
              label="Source"
              options={sourceOptions}
              value={filters.source}
              onChange={(source) => onChange({ ...filters, source })}
            />

            <ChoiceGroup
              label="Lead status"
              options={statusOptions}
              value={filters.status}
              onChange={(status) => onChange({ ...filters, status })}
            />

            <ChoiceGroup
              label="Received"
              options={RECEIVED_OPTIONS}
              value={filters.received}
              onChange={(received) => onChange({ ...filters, received })}
            />

            <div className="enq-filters-foot">
              <button
                type="button"
                className="enq-filters-done"
                onClick={() => setOpen(false)}
              >
                Done
              </button>
            </div>
          </div>,
          document.body,
        )}
    </>
  );
}

export default EnquiryFiltersButton;
