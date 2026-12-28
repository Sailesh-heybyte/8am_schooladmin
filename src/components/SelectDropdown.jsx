import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

import "./SelectDropdown.scss";

/**
 * Custom single-select dropdown styled with the app theme.
 * Renders its listbox in a body portal to avoid clipping in toolbars/tables.
 */
function SelectDropdown({
  options = [],
  value = "",
  onChange,
  placeholder = "Select",
  ariaLabel = "Select option",
  searchable,
  searchPlaceholder = "Search...",
  className = "",
  disabled = false,
}) {
  // State management
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(-1);
  const [menuStyle, setMenuStyle] = useState(null);

  const rootRef = useRef(null);
  const triggerRef = useRef(null);
  const menuRef = useRef(null);
  const searchRef = useRef(null);
  const listboxId = useId();

  // Effects
  const computePosition = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return null;
    const rect = el.getBoundingClientRect();
    const minWidth = Math.max(rect.width, 256);
    const width = Math.min(minWidth, window.innerWidth - 16);
    const left = Math.max(
      8,
      Math.min(rect.left, window.innerWidth - width - 8),
    );
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const openUp = spaceBelow < 240 && spaceAbove > spaceBelow;

    return {
      left,
      width,
      maxHeight: Math.max(160, Math.min(320, openUp ? spaceAbove : spaceBelow)),
      top: openUp ? "auto" : rect.bottom + 6,
      bottom: openUp ? window.innerHeight - rect.top + 6 : "auto",
    };
  }, []);

  const closeMenu = useCallback(() => {
    setOpen(false);
    setQuery("");
    setActiveIndex(-1);
  }, []);

  useEffect(() => {
    if (!open) return undefined;

    const handlePointerDown = (event) => {
      if (
        rootRef.current?.contains(event.target) ||
        menuRef.current?.contains(event.target)
      ) {
        return;
      }
      closeMenu();
    };

    const handleReposition = () => {
      const nextPos = computePosition();
      if (nextPos) setMenuStyle(nextPos);
    };

    const handleKey = (event) => {
      if (event.key === "Escape") {
        event.preventDefault();
        closeMenu();
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKey);
    window.addEventListener("scroll", handleReposition, true);
    window.addEventListener("resize", handleReposition);

    const shouldFocusSearch = searchable ?? options.length > 6;
    const timer = shouldFocusSearch
      ? window.setTimeout(() => searchRef.current?.focus(), 0)
      : null;

    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKey);
      window.removeEventListener("scroll", handleReposition, true);
      window.removeEventListener("resize", handleReposition);
      if (timer !== null) window.clearTimeout(timer);
    };
  }, [open, closeMenu, computePosition, searchable, options.length]);

  // Data processing
  const showSearch = searchable ?? options.length > 6;

  const selected = useMemo(
    () =>
      options.find((opt) => String(opt.value) === String(value)) || options[0],
    [options, value],
  );

  const filteredOptions = useMemo(() => {
    const term = query.trim().toLowerCase();
    if (!term) return options;
    return options.filter((opt) =>
      String(opt.label || "").toLowerCase().includes(term),
    );
  }, [options, query]);

  // Event handlers
  const openMenu = useCallback(() => {
    if (disabled || options.length === 0) return;
    const nextPos = computePosition();
    if (!nextPos) return;
    setMenuStyle(nextPos);
    setQuery("");
    const selectedIdx = options.findIndex(
      (opt) => String(opt.value) === String(value),
    );
    setActiveIndex(selectedIdx >= 0 ? selectedIdx : 0);
    setOpen(true);
  }, [computePosition, disabled, options, value]);

  const handleSelect = (option) => {
    onChange?.(option.value);
    closeMenu();
    triggerRef.current?.focus();
  };

  const handleTriggerKeyDown = (event) => {
    if (disabled) return;

    if (event.key === "ArrowDown" || event.key === "ArrowUp") {
      event.preventDefault();
      if (!open) {
        openMenu();
        return;
      }
      if (!filteredOptions.length) return;
      const step = event.key === "ArrowDown" ? 1 : -1;
      setActiveIndex(
        (prev) =>
          (prev + step + filteredOptions.length) % filteredOptions.length,
      );
    } else if (event.key === "Enter" || event.key === " ") {
      event.preventDefault();
      if (!open) {
        openMenu();
      } else if (activeIndex >= 0 && filteredOptions[activeIndex]) {
        handleSelect(filteredOptions[activeIndex]);
      } else {
        closeMenu();
      }
    }
  };

  const handleSearchKeyDown = (event) => {
    if (event.key === "ArrowDown") {
      event.preventDefault();
      if (!filteredOptions.length) return;
      setActiveIndex((prev) => (prev + 1) % filteredOptions.length);
    } else if (event.key === "ArrowUp") {
      event.preventDefault();
      if (!filteredOptions.length) return;
      setActiveIndex(
        (prev) => (prev - 1 + filteredOptions.length) % filteredOptions.length,
      );
    } else if (event.key === "Enter") {
      event.preventDefault();
      if (activeIndex >= 0 && filteredOptions[activeIndex]) {
        handleSelect(filteredOptions[activeIndex]);
      }
    }
  };

  // UI rendering
  return (
    <div
      ref={rootRef}
      className={`select-dropdown ${open ? "is-open" : ""} ${className}`.trim()}
    >
      <button
        ref={triggerRef}
        type="button"
        className={`select-dropdown-trigger${open ? " is-open" : ""}`}
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? listboxId : undefined}
        disabled={disabled}
        onClick={() => (open ? closeMenu() : openMenu())}
        onKeyDown={handleTriggerKeyDown}
      >
        <span className="select-dropdown-label">
          {selected ? selected.label : placeholder}
        </span>
        {selected?.badge !== undefined && (
          <span className="select-dropdown-badge">{selected.badge}</span>
        )}
        <i
          className={`bi bi-chevron-down select-dropdown-chevron${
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
            id={listboxId}
            role="listbox"
            aria-label={ariaLabel}
            className="select-dropdown-menu"
            style={menuStyle}
          >
            {showSearch && (
              <div className="select-dropdown-search">
                <i className="bi bi-search" aria-hidden="true" />
                <input
                  ref={searchRef}
                  type="search"
                  value={query}
                  placeholder={searchPlaceholder}
                  onChange={(event) => {
                    setQuery(event.target.value);
                    setActiveIndex(0);
                  }}
                  onKeyDown={handleSearchKeyDown}
                />
              </div>
            )}

            <div className="select-dropdown-list">
              {filteredOptions.length > 0 ? (
                filteredOptions.map((option, index) => {
                  const isSelected =
                    String(option.value) === String(selected?.value ?? "");
                  const isActive = index === activeIndex;

                  return (
                    <button
                      key={option.value}
                      type="button"
                      role="option"
                      aria-selected={isSelected}
                      className={`select-dropdown-option${
                        isSelected ? " is-selected" : ""
                      }${isActive ? " is-active" : ""}`}
                      onMouseEnter={() => setActiveIndex(index)}
                      onMouseDown={(event) => event.preventDefault()}
                      onClick={() => handleSelect(option)}
                    >
                      <span className="select-dropdown-option-label">
                        {option.label}
                      </span>
                      <span className="select-dropdown-option-meta">
                        {option.badge !== undefined && (
                          <span className="select-dropdown-badge">
                            {option.badge}
                          </span>
                        )}
                        {isSelected && (
                          <i
                            className="bi bi-check2 select-dropdown-check"
                            aria-hidden="true"
                          />
                        )}
                      </span>
                    </button>
                  );
                })
              ) : (
                <p className="select-dropdown-empty">No matching options</p>
              )}
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}

export default SelectDropdown;
