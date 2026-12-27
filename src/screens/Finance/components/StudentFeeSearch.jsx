import { useState, useEffect, useRef } from "react";

import { searchStudents } from "../../../api/studentFees.js";

function StudentFeeSearch({ year, open }) {
  // State management
  const [query, setQuery] = useState("");
  const [results, setResults] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(false);
  const input = useRef(null);
  const request = useRef(null);

  // Effects
  useEffect(() => () => request.current?.abort(), []);

  // Data processing
  const initials = (name) => {
    const parts = name.trim().split(/\s+/);
    return [parts[0], parts.length > 1 ? parts.at(-1) : ""]
      .map((part) => Array.from(part)[0])
      .join("")
      .toUpperCase();
  };

  // Event handlers
  const handleChange = (value) => {
    request.current?.abort();
    setLoading(false);
    setResults(null);
    setError(false);
    setQuery(value);
  };
  const handleClear = () => {
    handleChange("");
    input.current.focus();
  };

  const handleSearch = async (event) => {
    event.preventDefault();
    if (!query.trim() || loading) return;
    const controller = new AbortController();
    request.current = controller;
    setLoading(true);
    setError(false);
    setResults(null);
    try {
      const matches = await searchStudents(
        year,
        query.trim(),
        controller.signal,
      );
      if (!controller.signal.aborted) setResults(matches);
    } catch {
      if (!controller.signal.aborted) setError(true);
    } finally {
      if (!controller.signal.aborted) setLoading(false);
    }
  };

  // UI rendering
  return (
    <form className="fee-search" onSubmit={handleSearch}>
      <label htmlFor="fee-search-input">Find a student</label>
      <div className="fee-search-bar">
        <i className="bi bi-search" />
        <input
          ref={input}
          id="fee-search-input"
          type="search"
          autoComplete="off"
          placeholder="Name, admission number or parent phone"
          value={query}
          onChange={(event) => handleChange(event.target.value)}
        />
        {query && (
          <button
            className="fee-clear"
            type="button"
            onClick={handleClear}
            aria-label="Clear search"
          >
            <i className="bi bi-x-lg" />
          </button>
        )}
        <button type="submit" disabled={!query.trim() || loading}>
          {loading ? "Searching…" : "Search"}
        </button>
      </div>
      <section aria-live="polite">
        {error && <p>Search failed. Please try again.</p>}
        {results?.length === 0 && (
          <p>No students found for this academic year.</p>
        )}
        {results?.map((row) => (
          <button key={row.id} type="button" onClick={() => open(row)}>
            <span className="fee-avatar" aria-hidden="true">
              {initials(row.student)}
            </span>
            <span className="fee-identity">
              <strong>{row.student}</strong>
              <small>{row.admission}</small>
            </span>
            <span>
              {row.grade} · {row.section}
            </span>
            <i className="bi bi-arrow-up-right" aria-hidden="true" />
          </button>
        ))}
        {results?.length === 10 && (
          <p>Showing 10 matches. Refine your search to narrow the list.</p>
        )}
      </section>
    </form>
  );
}
export default StudentFeeSearch;
