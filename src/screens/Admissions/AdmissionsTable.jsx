import { useEffect, useRef, useState } from "react";

import "./AdmissionsTable.scss";
import "../../components/DataTable.scss";

const isAction = (col) => col.key === "actions";

function sortValue(row, key) {
  if (key === "joined") return Date.parse(row.joined);
  return row[key] ?? "";
}

function AdmissionsTable({
  rows,
  columns,
  title,
  unit = "record",
  onBack,
  toolbar,
  onExport,
  emptyText = "No records found",
  onRowOpen,
  searchKeys = [],
}) {
  // State management
  const [sort, setSort] = useState(null);
  const [query, setQuery] = useState("");
  const [hidden, setHidden] = useState([]);
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(10);
  const [sizeMenuOpen, setSizeMenuOpen] = useState(false);

  const scroll = useRef(null);
  const sizeMenuRef = useRef(null);

  // Effects
  useEffect(() => {
    if (!sizeMenuOpen) return undefined;
    const handlePointerDown = (event) => {
      if (!sizeMenuRef.current?.contains(event.target)) setSizeMenuOpen(false);
    };
    const handleKeyDown = (event) => {
      if (event.key === "Escape") setSizeMenuOpen(false);
    };
    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [sizeMenuOpen]);

  // Data processing
  const data = columns.filter((col) => !isAction(col));
  const actions = columns.find(isAction);
  const visible = data.filter((col) => !hidden.includes(col.key));
  const span = visible.length + (actions ? 1 : 0);

  const term = query.trim().toLowerCase();
  const keys = [...new Set([...data.map((col) => col.key), ...searchKeys])];
  const filtered = term
    ? rows.filter((row) =>
        keys.some((key) =>
          String(row[key] ?? "")
            .toLowerCase()
            .includes(term),
        ),
      )
    : [...rows];

  if (sort) {
    filtered.sort((a, b) => {
      const left = sortValue(a, sort.key);
      const right = sortValue(b, sort.key);
      const result =
        typeof left === "number" && typeof right === "number"
          ? left - right
          : String(left).toLowerCase().localeCompare(String(right).toLowerCase());
      return sort.asc ? result : -result;
    });
  }

  const pages = Math.max(1, Math.ceil(filtered.length / size));
  const active = Math.min(page, pages - 1);
  const start = active * size;
  const current = filtered.slice(start, start + size);
  const first = Math.max(0, Math.min(active - 2, pages - 5));

  // Event handlers
  const handlePageChange = (index) => {
    setPage(index);
    if (scroll.current) scroll.current.scrollTop = 0;
  };

  const handleSort = (key) => {
    if (sort?.key !== key) {
      setSort({ key, asc: true });
    } else if (sort.asc) {
      setSort({ key, asc: false });
    } else {
      setSort(null);
    }

    handlePageChange(0);
  };

  const handleSearch = (event) => {
    setQuery(event.target.value);
    handlePageChange(0);
  };

  const handleColumnsBlur = (event) => {
    if (!event.currentTarget.contains(event.relatedTarget)) {
      event.currentTarget.open = false;
    }
  };

  const handleColumnToggle = (col) => {
    setHidden((previous) =>
      previous.includes(col.key)
        ? previous.filter((key) => key !== col.key)
        : [...previous, col.key],
    );
    if (sort?.key === col.key) setSort(null);
  };

  const handleRowClick = (event, row) => {
    if (!event.target.closest("button, [popover]")) onRowOpen(row);
  };

  const handleRowKeyDown = (event, row) => {
    if (
      event.target === event.currentTarget &&
      ["Enter", " "].includes(event.key)
    ) {
      event.preventDefault();
      onRowOpen(row);
    }
  };

  const handleSizeChange = (nextSize) => {
    setSize(nextSize);
    handlePageChange(0);
    setSizeMenuOpen(false);
  };

  // UI rendering
  return (
    <section className="adm-table" data-unit={unit}>
      <div className="adm-tools">
        {onBack && (
          <button aria-label="Back to admission forms" onClick={onBack}>
            <i className="bi bi-arrow-left" />
          </button>
        )}
        <div className="adm-count">
          <h2 title={title}>{title}</h2>
        </div>
        {toolbar}
        <label className="adm-search">
          <i className="bi bi-search" />
          <input
            type="search"
            placeholder="Search"
            aria-label="Search records"
            value={query}
            onChange={handleSearch}
          />
        </label>
        <details onBlur={handleColumnsBlur}>
          <summary>
            <i className="bi bi-layout-three-columns" /> Columns
          </summary>
          <div className="adm-menu">
            {data.slice(1).map((col) => (
              <label key={col.key}>
                <input
                  type="checkbox"
                  checked={!hidden.includes(col.key)}
                  onChange={() => handleColumnToggle(col)}
                />{" "}
                {col.label}
              </label>
            ))}
          </div>
        </details>
        <button
          disabled={!onExport || !filtered.length}
          aria-label="Export"
          title="Export"
          onClick={() => onExport?.(filtered, visible)}
        >
          <i className="bi bi-download" />
        </button>
      </div>
      <div className="adm-scroll" ref={scroll}>
        <table>
          <thead>
            <tr>
              {visible.map((col) => {
                const sorted = sort?.key === col.key;
                const direction = sorted
                  ? sort.asc
                    ? "ascending"
                    : "descending"
                  : "none";
                const icon = sorted ? (sort.asc ? "up" : "down") : "expand";
                return (
                  <th key={col.key} aria-sort={direction}>
                    <button
                      className="sort-header-btn"
                      onClick={() => handleSort(col.key)}
                    >
                      {col.label}
                      <i
                        aria-hidden="true"
                        className={"bi bi-chevron-" + icon}
                      />
                    </button>
                  </th>
                );
              })}
              {actions && <th className="adm-fixed" aria-label="Actions" />}
            </tr>
          </thead>
          <tbody>
            {current.map((row) => (
              <tr
                key={row.id}
                className="adm-record"
                tabIndex={0}
                aria-label={"View " + (row.student || row.title)}
                onClick={(event) => handleRowClick(event, row)}
                onKeyDown={(event) => handleRowKeyDown(event, row)}
              >
                {visible.map((col) => (
                  <td key={col.key}>
                    {col.render ? col.render(row) : row[col.key]}
                  </td>
                ))}
                {actions && (
                  <td className="adm-fixed">{actions.render(row)}</td>
                )}
              </tr>
            ))}
            {!current.length && (
              <tr>
                <td colSpan={span}>
                  {query ? "No matching records" : emptyText}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      <footer>
        <span>
          Showing {filtered.length ? start + 1 : 0}–{start + current.length} of{" "}
          {filtered.length}
        </span>
        <div className="adm-page-size" ref={sizeMenuRef}>
          <span>Rows per page</span>
          <div className="adm-page-size-field">
            <button
              type="button"
              className="adm-page-size-trigger"
              aria-haspopup="listbox"
              aria-expanded={sizeMenuOpen}
              aria-label="Rows per page"
              onClick={() => setSizeMenuOpen((prev) => !prev)}
            >
              <span>{size}</span>
              <i
                className={`bi bi-chevron-down${
                  sizeMenuOpen ? " is-open" : ""
                }`}
                aria-hidden="true"
              />
            </button>
            {sizeMenuOpen && (
              <div
                className="adm-page-size-menu"
                role="listbox"
                aria-label="Rows per page"
              >
                {[10, 25, 50].map((n) => (
                  <button
                    key={n}
                    type="button"
                    role="option"
                    aria-selected={size === n}
                    className={size === n ? "is-selected" : undefined}
                    onClick={() => handleSizeChange(n)}
                  >
                    <span>{n}</span>
                    {size === n && (
                      <i className="bi bi-check2" aria-hidden="true" />
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>
        <div>
          <button
            disabled={!active}
            aria-label="Previous page"
            onClick={() => handlePageChange(active - 1)}
          >
            <i className="bi bi-chevron-left" />
          </button>
          {Array.from({ length: Math.min(pages, 5) }, (_, i) => first + i).map(
            (index) => (
              <button
                key={index}
                aria-current={index === active ? "page" : undefined}
                onClick={() => handlePageChange(index)}
              >
                {index + 1}
              </button>
            ),
          )}
          <button
            disabled={active >= pages - 1}
            aria-label="Next page"
            onClick={() => handlePageChange(active + 1)}
          >
            <i className="bi bi-chevron-right" />
          </button>
        </div>
      </footer>
    </section>
  );
}

export default AdmissionsTable;
