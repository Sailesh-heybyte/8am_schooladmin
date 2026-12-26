import { useEffect, useId, useRef, useState } from "react";
import AdmissionsTable from "./AdmissionsTable";
import { actions } from "./recordActions";

const labels = { "Move to follow-up": "Follow-up", "Reject enquiry": "Reject" };

export function RowActions({ row, open }) {
  const modes = actions[row.step];
  const id = useId();
  const trigger = useRef(null);
  const panel = useRef(null);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    if (!expanded) return;
    const menu = panel.current;
    const dismiss = event => {
      if (event.target === window || !menu.contains(event.target)) menu.hidePopover();
    };
    window.addEventListener("scroll", dismiss, true);
    window.addEventListener("resize", dismiss);
    return () => {
      window.removeEventListener("scroll", dismiss, true);
      window.removeEventListener("resize", dismiss);
    };
  }, [expanded]);

  function toggle() {
    const menu = panel.current;
    if (menu.matches(":popover-open")) return menu.hidePopover();
    menu.showPopover();
    const rect = trigger.current.getBoundingClientRect();
    const bottom = trigger.current.closest(".adm-scroll").getBoundingClientRect().bottom;
    const height = menu.offsetHeight;
    const above = rect.bottom + height + 6 > Math.min(bottom, window.innerHeight) && rect.top > height + 12;
    menu.style.top = Math.max(6, Math.min(above ? rect.top - height - 6 : rect.bottom + 6,
      window.innerHeight - height - 6)) + "px";
    menu.style.left = Math.max(6, Math.min(rect.right - menu.offsetWidth, window.innerWidth - menu.offsetWidth - 6)) + "px";
    menu.querySelector("button").focus({preventScroll:true});
  }

  return <>
    <button ref={trigger} className="adm-more" aria-label={"Actions for " + row.student}
      aria-controls={id} popoverTarget={id} aria-expanded={expanded}
      onMouseDown={event => event.preventDefault()}
      onClick={event => { event.preventDefault(); toggle(); }}><i className="bi bi-three-dots" /></button>
    <div id={id} ref={panel} popover="auto" className="adm-row-menu"
      onToggle={event => setExpanded(event.newState === "open")}
      onKeyDown={event => {
        if (event.key === "Escape") {
          event.preventDefault();
          panel.current.hidePopover();
          trigger.current.focus({preventScroll:true});
        }
        if (["ArrowDown","ArrowUp"].includes(event.key)) {
          event.preventDefault();
          const items = [...panel.current.querySelectorAll("button")];
          const delta = event.key === "ArrowDown" ? 1 : -1;
          items[(items.indexOf(event.target) + delta + items.length) % items.length].focus();
        }
      }}>
      {modes.map(mode =>
        <button key={mode} className={["Reject enquiry","Mark as lost"].includes(mode) ? "danger" : ""}
          onClick={() => {
            panel.current.hidePopover();
            trigger.current.focus({preventScroll:true});
            open(row, mode);
          }}>
          {labels[mode] || mode}
        </button>)}
    </div>
  </>;
}

export default function RecordTable({ title, rows, columns, open }) {
  const fields = columns.map(([key, label, render]) => ({key, label, render}));
  if (actions[title]?.length) fields.push({key:"actions", render: row => <RowActions row={row} open={open} />});
  return <div className="adm-leads adm-records">
    <AdmissionsTable expandable={false} rows={rows} title={title} columns={fields}
      onRowOpen={open} searchKeys={["parent","phone","area","email","student","section"]} />
  </div>;
}
