import { useEffect, useId, useRef, useState } from "react";

const ACTION_MENU_LABELS = {
  "Move to follow-up": "Follow-up",
  "Reject enquiry": "Reject",
};

const DANGER_ACTIONS = new Set(["Reject enquiry", "Mark as lost"]);

function RowActions({ row, open, modes = [], disabled = [] }) {
  // State management
  const [expanded, setExpanded] = useState(false);

  const trigger = useRef(null);
  const panel = useRef(null);
  const id = useId();

  // Effects
  useEffect(() => {
    if (!expanded) return undefined;
    const menu = panel.current;
    const dismiss = (event) => {
      if (event.target === window || !menu.contains(event.target)) {
        menu.hidePopover();
      }
    };
    window.addEventListener("scroll", dismiss, true);
    window.addEventListener("resize", dismiss);
    return () => {
      window.removeEventListener("scroll", dismiss, true);
      window.removeEventListener("resize", dismiss);
    };
  }, [expanded]);

  // Event handlers
  const handleToggle = (event) => {
    event.preventDefault();

    const menu = panel.current;
    if (menu.matches(":popover-open")) return menu.hidePopover();
    menu.showPopover();
    const rect = trigger.current.getBoundingClientRect();
    const bottom = trigger.current
      .closest(".adm-scroll")
      .getBoundingClientRect().bottom;
    menu.style.removeProperty("max-height");
    const height = menu.offsetHeight;
    const belowSpace = window.innerHeight - rect.bottom - 12;
    const aboveSpace = rect.top - 12;
    const above =
      rect.bottom + height + 6 > Math.min(bottom, window.innerHeight) &&
      (aboveSpace >= height || aboveSpace > belowSpace);
    const available = above ? aboveSpace : belowSpace;
    menu.dataset.side = above ? "above" : "below";
    if (available > 60) menu.style.maxHeight = available + "px";
    menu.style.top =
      Math.max(
        6,
        Math.min(
          above ? rect.top - menu.offsetHeight - 6 : rect.bottom + 6,
          window.innerHeight - menu.offsetHeight - 6,
        ),
      ) + "px";
    menu.style.left =
      Math.max(
        6,
        Math.min(
          rect.right - menu.offsetWidth,
          window.innerWidth - menu.offsetWidth - 6,
        ),
      ) + "px";
    menu.querySelector("button")?.focus({ preventScroll: true });
  };

  const handleMenuKeyDown = (event) => {
    if (event.key === "Escape") {
      event.preventDefault();
      panel.current.hidePopover();
      trigger.current.focus({ preventScroll: true });
    }
    if (["ArrowDown", "ArrowUp"].includes(event.key)) {
      event.preventDefault();
      const items = [...panel.current.querySelectorAll("button:enabled")];
      const delta = event.key === "ArrowDown" ? 1 : -1;
      items[
        (items.indexOf(event.target) + delta + items.length) % items.length
      ]?.focus();
    }
  };

  const handleAction = (mode) => {
    panel.current.hidePopover();
    trigger.current.focus({ preventScroll: true });
    open(row, mode);
  };

  // UI rendering
  return (
    <>
      <button
        ref={trigger}
        className="adm-more"
        aria-label={"Actions for " + (row.student || row.title)}
        aria-controls={id}
        popoverTarget={id}
        aria-expanded={expanded}
        onMouseDown={(event) => event.preventDefault()}
        onClick={handleToggle}
      >
        <i className="bi bi-three-dots" />
      </button>
      <div
        id={id}
        ref={panel}
        popover="auto"
        className="adm-row-menu"
        onToggle={(event) => setExpanded(event.newState === "open")}
        onKeyDown={handleMenuKeyDown}
      >
        {modes.map((mode) => (
          <button
            key={mode}
            disabled={disabled.includes(mode)}
            title={
              disabled.includes(mode)
                ? "Publish the form to copy its link"
                : undefined
            }
            className={DANGER_ACTIONS.has(mode) ? "danger" : ""}
            onClick={() => handleAction(mode)}
          >
            {ACTION_MENU_LABELS[mode] || mode}
          </button>
        ))}
      </div>
    </>
  );
}

export { RowActions };
export default RowActions;
