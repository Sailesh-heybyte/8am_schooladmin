import { useEffect, useRef, useState } from "react";
import "./AdmissionsTable.scss";

import "../../components/DataTable.scss";

const collator = new Intl.Collator("en", { numeric: true, sensitivity: "base" });
const isAction = col => ["action", "actions"].includes(col.key);

function sortValue(row, key) {
  if (key === "joined") return Date.parse(row.joined);
  return row[key] ?? "";
}

export default function AdmissionsTable({ rows, columns, title, unit = "record", onBack, emptyText = "No records found", onRowOpen, searchKeys = [] }) {
  const [sort, setSort] = useState(null);
  const scroll = useRef(null);
  const [query, setQuery] = useState("");
  const [hidden, setHidden] = useState([]);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [sizeMenuOpen, setSizeMenuOpen] = useState(false);
  const sizeMenuRef = useRef(null);

  useEffect(() => {
    if (!sizeMenuOpen) return undefined;
    const handlePointerDown = event => {
      if (!sizeMenuRef.current?.contains(event.target)) setSizeMenuOpen(false);
    };
    const handleKeyDown = event => {
      if (event.key === "Escape") setSizeMenuOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [sizeMenuOpen]);
  const data = columns.filter(col => !isAction(col));
  const actions = columns.find(isAction);
  const visible = data.filter(col => !hidden.includes(col.key));
  const span = visible.length + (actions ? 1 : 0);
  const filtered = rows.filter(row =>
    [...data.map(col => col.key), ...searchKeys].some(key =>
      String(row[key] ?? "").toLowerCase().includes(query.trim().toLowerCase())));
  if (sort) {
    filtered.sort((a, b) => {
      const left = sortValue(a, sort.key);
      const right = sortValue(b, sort.key);
      const result = typeof left === "number" ? left - right : collator.compare(left, right);
      return sort.asc ? result : -result;
    });
  }
  const pages = Math.max(1, Math.ceil(filtered.length / size));
  const active = Math.min(page, pages - 1);
  const start = active * size;
  const first = Math.max(0, Math.min(active - 2, pages - 5));
  function go(index) {
    setPage(index);
    scroll.current.scrollTop = 0;
  }
  function changeSort(key) {
    setSort(sort?.key !== key ? {key, asc: true} : sort.asc ? {key, asc: false} : null);
    go(0);
  }
  const current = filtered.slice(start, start + size);

  function toggle(list, key) {
    return list.includes(key) ? list.filter(value => value !== key) : [...list, key];
  }

  return (
    <section className="adm-table" data-unit={unit}>
      <div className="adm-tools">
        {onBack && <button aria-label="Back to admission forms" onClick={onBack}><i className="bi bi-arrow-left" /></button>}
        <div className="adm-count"><h2 title={title}>{title}</h2></div>
        <label className="adm-search"><i className="bi bi-search" />
          <input type="search" placeholder="Search" aria-label="Search records" value={query}
            onChange={event => { setQuery(event.target.value); go(0); }} />
        </label>
        <details onBlur={event => {
          if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
        }}>
          <summary><i className="bi bi-layout-three-columns" /> Columns</summary>
          <div className="adm-menu">
            {data.slice(1).map(col => <label key={col.key}>
              <input type="checkbox" checked={!hidden.includes(col.key)}
                onChange={() => { setHidden(toggle(hidden, col.key)); if (sort?.key === col.key) setSort(null); }} /> {col.label}
            </label>)}
          </div>
        </details>
        <button disabled aria-label="Export" title="Export"><i className="bi bi-download" /></button>
      </div>
      <div className="adm-scroll" ref={scroll}>
        <table>
          <thead><tr>
            {visible.map(col => {
              const sorted = sort?.key === col.key;
              const direction = sorted ? (sort.asc ? "ascending" : "descending") : "none";
              const icon = sorted ? (sort.asc ? "up" : "down") : "expand";
              return <th key={col.key} aria-sort={direction}>
                <button className="sort-header-btn" onClick={() => changeSort(col.key)}>
                  {col.label}<i aria-hidden="true" className={"bi bi-chevron-" + icon} />
                </button>
              </th>;
            })}
            {actions && <th className="adm-fixed" aria-label="Actions" />}
          </tr></thead>
          <tbody>
            {current.map(row => (
              <tr key={row.id} className="adm-record" tabIndex={0} aria-label={"View " + (row.student || row.title)}
                onClick={event => {
                  if (!event.target.closest("button, [popover]")) onRowOpen(row);
                }}
                onKeyDown={event => {
                  if (event.target === event.currentTarget && ["Enter", " "].includes(event.key)) {
                    event.preventDefault();
                    onRowOpen(row);
                  }
                }}>
                {visible.map(col => <td key={col.key}>{col.render ? col.render(row) : row[col.key]}</td>)}
                {actions && <td className="adm-fixed">{actions.render(row)}</td>}
              </tr>
            ))}
            {!current.length && <tr><td colSpan={span}>{query ? "No matching records" : emptyText}</td></tr>}
          </tbody>
        </table>
      </div>
      <footer>
        <span>Showing {filtered.length ? start + 1 : 0}–{start + current.length} of {filtered.length}</span>
        <div className="adm-page-size" ref={sizeMenuRef}>
          <span>Rows per page</span>
          <div className="adm-page-size-field">
            <button
              type="button"
              className="adm-page-size-trigger"
              aria-haspopup="listbox"
              aria-expanded={sizeMenuOpen}
              aria-label="Rows per page"
              onClick={() => setSizeMenuOpen(prev => !prev)}
            >
              <span>{size}</span>
              <i className={`bi bi-chevron-down${sizeMenuOpen ? " is-open" : ""}`} aria-hidden="true" />
            </button>
            {sizeMenuOpen && (
              <div className="adm-page-size-menu" role="listbox" aria-label="Rows per page">
                {[10, 25, 50].map(n => (
                  <button
                    key={n}
                    type="button"
                    role="option"
                    aria-selected={size === n}
                    className={size === n ? "is-selected" : undefined}
                    onClick={() => {
                      setSize(n);
                      go(0);
                      setSizeMenuOpen(false);
                    }}
                  >
                    <span>{n}</span>
                    {size === n && <i className="bi bi-check2" aria-hidden="true" />}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
        <div>
          <button disabled={!active} aria-label="Previous page" onClick={() => go(active - 1)}><i className="bi bi-chevron-left" /></button>
          {Array.from({length: Math.min(pages, 5)}, (_, i) => first + i).map(index =>
            <button key={index} aria-current={index === active ? "page" : undefined}
              onClick={() => go(index)}>{index + 1}</button>)}
          <button disabled={active >= pages - 1} aria-label="Next page" onClick={() => go(active + 1)}><i className="bi bi-chevron-right" /></button>
        </div>
      </footer>
    </section>
  );
}
