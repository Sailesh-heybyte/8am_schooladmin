import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

import {
  ENQUIRY_STATUSES,
  enquiryStatusLabel,
  normalizeEnquiryStatus,
} from "../../mocks/admissions.js";

import "./EnquiryStatusControl.scss";

function EnquiryStatusPill({
  value,
  onChange,
  disabled = false,
  ariaLabel = "Change lead status",
}) {
  // State management
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [menuStyle, setMenuStyle] = useState(null);

  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const menuId = useId();

  // Effects
  const computePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const width = 168;
    const left = Math.max(
      8,
      Math.min(rect.left, window.innerWidth - width - 8),
    );
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const openUp = spaceBelow < 160 && spaceAbove > spaceBelow;

    return {
      width,
      left,
      top: openUp ? "auto" : rect.bottom + 6,
      bottom: openUp ? window.innerHeight - rect.top + 6 : "auto",
    };
  }, []);

  useEffect(() => {
    if (!open) return undefined;

    const currentStatus = normalizeEnquiryStatus(value);

    const handlePointerDown = (event) => {
      if (
        triggerRef.current?.contains(event.target) ||
        menuRef.current?.contains(event.target)
      ) {
        return;
      }
      setOpen(false);
    };

    const handleReposition = () => {
      const pos = computePosition();
      if (pos) setMenuStyle(pos);
    };

    const handleKey = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        setOpen(false);
        triggerRef.current?.focus();
      } else if (event.key === "ArrowDown") {
        event.preventDefault();
        setActiveIndex((prev) => (prev + 1) % ENQUIRY_STATUSES.length);
      } else if (event.key === "ArrowUp") {
        event.preventDefault();
        setActiveIndex(
          (prev) =>
            (prev - 1 + ENQUIRY_STATUSES.length) % ENQUIRY_STATUSES.length,
        );
      } else if (event.key === "Enter") {
        event.preventDefault();
        const picked = ENQUIRY_STATUSES[activeIndex];
        if (picked && picked.value !== currentStatus) {
          onChange?.(picked.value);
        }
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
  }, [open, activeIndex, computePosition, onChange, value]);

  // Data processing
  const status = normalizeEnquiryStatus(value);
  const label = enquiryStatusLabel(status);

  // Event handlers
  const openMenu = () => {
    if (disabled) return;
    const pos = computePosition();
    if (!pos) return;
    const idx = ENQUIRY_STATUSES.findIndex((item) => item.value === status);
    setActiveIndex(idx >= 0 ? idx : 0);
    setMenuStyle(pos);
    setOpen(true);
  };

  // UI rendering
  return (
    <>
      <button
        ref={triggerRef}
        type="button"
        className={`enq-status-pill-btn is-${status}${open ? " is-open" : ""}`}
        aria-label={`${ariaLabel}: ${label}`}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        disabled={disabled}
        onClick={(event) => {
          event.stopPropagation();
          if (open) setOpen(false);
          else openMenu();
        }}
      >
        <span className={`enq-status-dot is-${status}`} aria-hidden="true" />
        <span>{label}</span>
        <i
          className={`bi bi-chevron-down enq-status-chevron${
            open ? " is-open" : ""
          }`}
          aria-hidden="true"
        />
      </button>

      {open &&
        menuStyle &&
        createPortal(
          <div
            ref={menuRef}
            id={menuId}
            role="menu"
            aria-label="Move to lead status"
            className="enq-status-popover"
            style={menuStyle}
            onClick={(event) => event.stopPropagation()}
          >
            <p className="enq-status-popover-label">Move to</p>
            {ENQUIRY_STATUSES.map((option, index) => {
              const selected = option.value === status;
              const active = index === activeIndex;
              return (
                <button
                  key={option.value}
                  type="button"
                  role="menuitemradio"
                  aria-checked={selected}
                  className={`enq-status-popover-item${
                    selected ? " is-selected" : ""
                  }${active ? " is-active" : ""}`}
                  onMouseEnter={() => setActiveIndex(index)}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => {
                    if (option.value !== status) onChange?.(option.value);
                    setOpen(false);
                    triggerRef.current?.focus();
                  }}
                >
                  <span
                    className={`enq-status-dot is-${option.value}`}
                    aria-hidden="true"
                  />
                  <span>{option.label}</span>
                  {selected && (
                    <i
                      className="bi bi-check2 enq-status-check"
                      aria-hidden="true"
                    />
                  )}
                </button>
              );
            })}
          </div>,
          document.body,
        )}
    </>
  );
}

export default EnquiryStatusPill;
