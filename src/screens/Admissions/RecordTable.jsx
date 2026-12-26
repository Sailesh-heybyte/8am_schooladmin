import { useEffect, useId, useRef, useState } from "react";

import AdmissionsTable from "./AdmissionsTable.jsx";

import { actionMenuLabels, actions, dangerActions } from "./recordActions.js";

function RecordTable({ title, rows, columns, open, modes, onAction }) {
  const fields = columns.map(([key, label, render]) => ({
    key,
    label,
    render,
  }));
  fields.push({
    key: "actions",
    render: (row) => (
      <RowActions row={row} modes={modes} open={onAction || open} />
    ),
  });

  return (
    <div className="adm-leads adm-records">
      <AdmissionsTable
        rows={rows}
        title={title}
        columns={fields}
        onRowOpen={open}
        searchKeys={["parent", "phone", "area", "email", "student", "section"]}
      />
    </div>
  );
}

function RowActions({ row, open, modes = actions[row.step], disabled = [] }) {
  const [expanded, setExpanded] = useState(false);

  const trigger = useRef(null);
  const panel = useRef(null);
  const id = useId();

  useEffect(() => {
    if (!expanded) return;
    const menu = panel.current;
    const dismiss = (event) => {
      if (event.target === window || !menu.contains(event.target))
        menu.hidePopover();
    };
    window.addEventListener("scroll", dismiss, true);
    window.addEventListener("resize", dismiss);
    return () => {
      window.removeEventListener("scroll", dismiss, true);
      window.removeEventListener("resize", dismiss);
    };
  }, [expanded]);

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
    menu.querySelector("button").focus({ preventScroll: true });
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
      ].focus();
    }
  };

  const handleAction = (mode) => {
    panel.current.hidePopover();
    trigger.current.focus({ preventScroll: true });
    open(row, mode);
  };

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
            className={dangerActions.has(mode) ? "danger" : ""}
            onClick={() => handleAction(mode)}
          >
            {actionMenuLabels[mode] || mode}
          </button>
        ))}
      </div>
    </>
  );
}

export { RowActions };
export default RecordTable;
