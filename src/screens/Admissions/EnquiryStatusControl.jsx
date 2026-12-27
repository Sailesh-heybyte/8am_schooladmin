import { useCallback, useEffect, useId, useRef, useState } from "react";
import { createPortal } from "react-dom";

import {
  ENQUIRY_STATUSES,
  enquiryStatusLabel,
  normalizeEnquiryStatus,
} from "../../api/enquiries.js";

import "./EnquiryStatusControl.scss";

/**
 * Minimal clickable status pill for table rows; opens a lightweight "Move to" popover.
 */
export function EnquiryStatusPill({
  value,
  onChange,
  disabled = false,
  ariaLabel = "Change lead status",
}) {
  const [open, setOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(0);
  const [menuStyle, setMenuStyle] = useState(null);

  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const menuId = useId();

  const status = normalizeEnquiryStatus(value);
  const label = enquiryStatusLabel(status);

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

  const openMenu = () => {
    if (disabled) return;
    const pos = computePosition();
    if (!pos) return;
    const idx = ENQUIRY_STATUSES.findIndex((item) => item.value === status);
    setActiveIndex(idx >= 0 ? idx : 0);
    setMenuStyle(pos);
    setOpen(true);
  };

  useEffect(() => {
    if (!open) return undefined;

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
        if (picked && picked.value !== status) {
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
  }, [open, activeIndex, computePosition, onChange, status]);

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

/**
 * Minimal hairline 3-step lead temperature track for the detail drawer.
 */
export function EnquiryStatusTrack({
  value,
  onChange,
  disabled = false,
  ariaLabel = "Lead status",
}) {
  const status = normalizeEnquiryStatus(value);
  const activeIndex = Math.max(
    0,
    ENQUIRY_STATUSES.findIndex((item) => item.value === status),
  );

  const handleKeyDown = (event) => {
    if (disabled) return;
    if (event.key === "ArrowRight" || event.key === "ArrowDown") {
      event.preventDefault();
      const next =
        ENQUIRY_STATUSES[(activeIndex + 1) % ENQUIRY_STATUSES.length];
      onChange?.(next.value);
    } else if (event.key === "ArrowLeft" || event.key === "ArrowUp") {
      event.preventDefault();
      const prev =
        ENQUIRY_STATUSES[
          (activeIndex - 1 + ENQUIRY_STATUSES.length) %
            ENQUIRY_STATUSES.length
        ];
      onChange?.(prev.value);
    }
  };

  return (
    <div
      className={`enq-track tone-${status}${disabled ? " is-disabled" : ""}`}
      role="radiogroup"
      aria-label={ariaLabel}
      onKeyDown={handleKeyDown}
    >
      <div className="enq-track-rail" aria-hidden="true">
        <span
          className="enq-track-fill"
          style={{ width: `${(activeIndex / (ENQUIRY_STATUSES.length - 1)) * 100}%` }}
        />
      </div>
      {ENQUIRY_STATUSES.map((option, index) => {
        const selected = option.value === status;
        const passed = index <= activeIndex;
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={disabled}
            className={`enq-track-step is-${option.value}${
              passed ? " is-done" : ""
            }${selected ? " is-current" : ""}`}
            onClick={() => {
              if (!selected && !disabled) onChange?.(option.value);
            }}
          >
            <span className="enq-track-node" aria-hidden="true" />
            <span className="enq-track-label">{option.label}</span>
          </button>
        );
      })}
    </div>
  );
}
