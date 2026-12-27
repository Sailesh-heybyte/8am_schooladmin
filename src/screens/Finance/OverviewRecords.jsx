import { useState, useEffect, useRef } from "react";

import { loadFinance, sample } from "../../api/finance.js";
import { money, shortDate, total } from "./overviewData.js";

function OverviewRecords({ detail, onClose }) {
  // State management
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(0);
  const [records, setRecords] = useState(
    Array.isArray(detail.group) ? detail.group : null,
  );
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const dialogRef = useRef(null);
  const scrollRef = useRef(null);

  // Effects
  useEffect(() => {
    const dialog = dialogRef.current;
    dialog.showModal();
    return () => dialog.close();
  }, []);

  useEffect(() => {
    if (Array.isArray(detail.group)) return;
    const controller = new AbortController();
    loadFinance(detail.filters, detail.group, controller.signal)
      .then((items) => {
        if (!controller.signal.aborted) setRecords(items);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [detail, retry]);

  // Data processing
  const term = query.trim().toLowerCase();
  const rows = term
    ? (records || []).filter((row) =>
        [row.student, row.grade, row.fee, row.mode, row.status].some((value) =>
          value.toLowerCase().includes(term),
        ),
      )
    : records || [];
  const start = page * 10;
  const visible = rows.slice(start, start + 10);

  // Event handlers
  const handleRetry = () => {
    setError(false);
    setRetry(retry + 1);
  };

  const handlePage = (next) => {
    setPage(next);
    scrollRef.current.scrollTop = 0;
  };

  const handleSearch = (event) => {
    setQuery(event.target.value);
    handlePage(0);
  };

  // UI rendering
  return (
    <dialog
      ref={dialogRef}
      className="finance-dialog"
      aria-labelledby="finance-detail-title"
      onCancel={onClose}
    >
      <header>
        <div>
          <h2 id="finance-detail-title">{detail.title}</h2>
          <p>
            {sample && "Sample data · "}
            {rows.length} {rows.length === 1 ? "installment" : "installments"}
          </p>
        </div>
        <button type="button" aria-label="Close" onClick={onClose}>
          <i className="bi bi-x-lg" />
        </button>
      </header>
      {!records ? (
        <div className="finance-message" role="status">
          {error ? (
            <>
              Unable to load records.{" "}
              <button onClick={handleRetry}>Retry</button>
            </>
          ) : (
            "Loading records…"
          )}
        </div>
      ) : (
        <>
          <div className="finance-totals">
            <span>
              Fees <strong>{money(total(rows, "expected"))}</strong>
            </span>
            <span>
              Paid <strong>{money(total(rows, "paid"))}</strong>
            </span>
            <span>
              Balance <strong>{money(total(rows, "balance"))}</strong>
            </span>
            <input
              type="search"
              aria-label="Search installments"
              placeholder="Search installments"
              value={query}
              onChange={handleSearch}
            />
          </div>
          <div className="finance-table" ref={scrollRef}>
            <table>
              <thead>
                <tr>
                  <th>Student</th>
                  <th>Fee type</th>
                  <th>Due date</th>
                  <th>Mode</th>
                  <th>Status</th>
                  <th>Paid</th>
                  <th>Balance</th>
                </tr>
              </thead>
              <tbody>
                {visible.map((row) => (
                  <tr key={row.id}>
                    <td>
                      {row.student}
                      <small>{row.grade}</small>
                    </td>
                    <td>{row.fee}</td>
                    <td>
                      {shortDate.format(row.due)} {row.due.getFullYear()}
                    </td>
                    <td>{row.mode}</td>
                    <td>
                      <span className="finance-status" data-status={row.status}>
                        {row.status}
                      </span>
                    </td>
                    <td>{money(row.paid)}</td>
                    <td>{money(row.balance)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {!rows.length && (
              <p>
                {term
                  ? "No matching installments"
                  : "No installments in this group"}
              </p>
            )}
          </div>
          <footer>
            <span aria-live="polite">
              {rows.length
                ? `Showing ${start + 1}–${start + visible.length} of ${
                    rows.length
                  }`
                : "0 results"}
            </span>
            <button
              type="button"
              aria-label="Previous page"
              disabled={page === 0}
              onClick={() => handlePage(page - 1)}
            >
              <i className="bi bi-chevron-left" />
            </button>
            <button
              type="button"
              aria-label="Next page"
              disabled={start + 10 >= rows.length}
              onClick={() => handlePage(page + 1)}
            >
              <i className="bi bi-chevron-right" />
            </button>
          </footer>
        </>
      )}
    </dialog>
  );
}

export default OverviewRecords;
