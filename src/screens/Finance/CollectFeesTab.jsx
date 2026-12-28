import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import SelectDropdown from "../../components/SelectDropdown.jsx";
import {
  collectStudentFee,
  getCollectSectionStudents,
  getCollectStudentDetail,
  lookupCollectStudents,
} from "../../api/financeCollections.js";
import { money } from "./overviewData.js";

import "./CollectFeesTab.scss";

const createInitialPayment = (defaultMode) => ({
  amount: "",
  mode: defaultMode || "UPI",
  date: new Date().toLocaleDateString("sv-SE"),
  reference: "",
  note: "",
});

function CollectFeesTab({
  year,
  academicYears,
  classes,
  paymentModes,
  onYearChange,
  onPaymentRecorded,
  onOpenReceipt,
}) {
  // State management
  const [lookupMode, setLookupMode] = useState("admission");
  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState([]);
  const [dropdownOpen, setDropdownOpen] = useState(false);
  const [dropdownStyle, setDropdownStyle] = useState(null);

  const [classId, setClassId] = useState("");
  const [sectionId, setSectionId] = useState("");
  const [sectionStudents, setSectionStudents] = useState([]);

  const [selectedStudentId, setSelectedStudentId] = useState(null);
  const [detail, setDetail] = useState(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  const [payment, setPayment] = useState(() =>
    createInitialPayment(paymentModes[0]),
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");
  const [lastReceipt, setLastReceipt] = useState(null);

  const searchBoxRef = useRef(null);
  const dropdownRef = useRef(null);
  const lookupReqRef = useRef(null);

  // Effects
  const placeSuggestions = useCallback(() => {
    const rect = searchBoxRef.current?.getBoundingClientRect();
    if (!rect) return;
    setDropdownStyle({
      left: rect.left,
      top: rect.bottom + 6,
      width: Math.max(rect.width, 320),
    });
  }, []);

  useEffect(() => {
    if (!dropdownOpen) return undefined;
    const onDown = (event) => {
      if (
        searchBoxRef.current?.contains(event.target) ||
        dropdownRef.current?.contains(event.target)
      ) {
        return;
      }
      setDropdownOpen(false);
    };
    const onKey = (event) => {
      if (event.key === "Escape") setDropdownOpen(false);
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", placeSuggestions, true);
    window.addEventListener("resize", placeSuggestions);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", placeSuggestions, true);
      window.removeEventListener("resize", placeSuggestions);
    };
  }, [dropdownOpen, placeSuggestions]);

  useEffect(() => {
    if (!selectedStudentId) return undefined;
    const controller = new AbortController();

    const load = async () => {
      try {
        const res = await getCollectStudentDetail(
          year,
          selectedStudentId,
          controller.signal,
        );
        if (!controller.signal.aborted) {
          setDetail(res);
          setPayment((prev) => ({
            ...prev,
            amount:
              res.summary.balance > 0 ? String(res.summary.balance) : "",
          }));
          setError("");
        }
      } catch (err) {
        if (!controller.signal.aborted) {
          setError(err.message || "Unable to load student fee details.");
        }
      } finally {
        if (!controller.signal.aborted) setLoadingDetail(false);
      }
    };

    load();
    return () => controller.abort();
  }, [year, selectedStudentId]);

  // Data processing
  const selectedClass = classes.find((c) => c.id === classId) || null;
  const sections = selectedClass?.sections || [];
  const todayStr = new Date().toLocaleDateString("sv-SE");

  const yearOptions = academicYears.map((item) => ({
    value: item.id,
    label: item.label,
  }));
  const classOptions = classes.map((item) => ({
    value: item.id,
    label: item.label,
  }));
  const sectionOptions = sections.map((item) => ({
    value: item.id,
    label: item.label,
  }));
  const studentOptions = sectionStudents.map((stu) => ({
    value: stu.id,
    label: `${stu.student} (${stu.admission})`,
    badge: stu.balance > 0 ? money(stu.balance) : "Paid",
  }));
  const modeOptions = paymentModes.map((m) => ({ value: m, label: m }));

  const summary = detail?.summary;
  const collectedPct = summary?.total_fee
    ? Math.min(100, Math.round((summary.paid / summary.total_fee) * 100))
    : 0;
  const payingNow = Math.max(0, Number(payment.amount) || 0);
  const afterPayment = summary
    ? Math.max(0, summary.balance - payingNow)
    : 0;

  // Event handlers
  const selectStudent = (studentId, displayLabel) => {
    if (displayLabel) setQuery(displayLabel);
    setDropdownOpen(false);
    setLastReceipt(null);
    setError("");
    setPayment((prev) => ({ ...prev, reference: "", note: "" }));
    setLoadingDetail(true);
    setSelectedStudentId(studentId);
  };

  const handleQueryChange = async (value) => {
    setQuery(value);
    lookupReqRef.current?.abort();

    const term = value.trim();
    if (!term) {
      setSuggestions([]);
      setDropdownOpen(false);
      return;
    }

    const controller = new AbortController();
    lookupReqRef.current = controller;
    placeSuggestions();

    try {
      const list = await lookupCollectStudents(year, term, controller.signal);
      if (!controller.signal.aborted) {
        setSuggestions(list);
        setDropdownOpen(true);
      }
    } catch {
      if (!controller.signal.aborted) {
        setSuggestions([]);
      }
    }
  };

  const handleSearchSubmit = async (event) => {
    event.preventDefault();
    const term = query.trim();
    if (!term) return;
    try {
      const list = await lookupCollectStudents(year, term);
      setSuggestions(list);
      const exact = list.find(
        (item) => item.admission.toLowerCase() === term.toLowerCase(),
      );
      if (exact) {
        selectStudent(exact.id, `${exact.admission} · ${exact.student}`);
      } else if (list.length === 1) {
        selectStudent(list[0].id, `${list[0].admission} · ${list[0].student}`);
      } else {
        placeSuggestions();
        setDropdownOpen(true);
      }
    } catch (err) {
      setError(err.message || "Lookup failed.");
    }
  };

  const loadSectionList = async (cid, sid) => {
    try {
      const res = await getCollectSectionStudents(year, cid, sid);
      setSectionStudents(res.accounts || []);
    } catch {
      setSectionStudents([]);
    }
  };

  const handleClassChange = (nextClassId) => {
    setClassId(nextClassId);
    const nextSections =
      classes.find((c) => c.id === nextClassId)?.sections || [];
    const nextSec = nextSections.length === 1 ? nextSections[0].id : "";
    setSectionId(nextSec);
    setSectionStudents([]);
    if (nextClassId && nextSec) {
      loadSectionList(nextClassId, nextSec);
    }
  };

  const handleSectionChange = (nextSectionId) => {
    setSectionId(nextSectionId);
    if (classId && nextSectionId) {
      loadSectionList(classId, nextSectionId);
    } else {
      setSectionStudents([]);
    }
  };

  const handleCollectSubmit = async (event) => {
    event.preventDefault();
    if (!detail) return;
    const numeric = Number(payment.amount);
    if (!(numeric > 0)) {
      setError("Enter an amount greater than zero.");
      return;
    }
    if (numeric > detail.summary.balance) {
      setError(
        `Amount cannot exceed balance due (${money(detail.summary.balance)}).`,
      );
      return;
    }

    setSubmitting(true);
    setError("");
    try {
      const res = await collectStudentFee({
        year,
        student_id: detail.student.id,
        amount: numeric,
        mode: payment.mode,
        date: payment.date,
        reference: payment.reference,
        note: payment.note,
      });
      setDetail(res.detail);
      setPayment((prev) => ({
        ...prev,
        amount:
          res.detail.summary.balance > 0
            ? String(res.detail.summary.balance)
            : "",
        reference: "",
        note: "",
      }));
      setLastReceipt({
        ...res.transaction,
        total_fee: res.detail.summary.total_fee,
        student_balance: res.detail.summary.balance,
        components: res.detail.components,
      });
      if (classId && sectionId) {
        loadSectionList(classId, sectionId);
      }
      onPaymentRecorded?.();
    } catch (err) {
      setError(err.message || "Could not record payment.");
    } finally {
      setSubmitting(false);
    }
  };

  // UI rendering
  return (
    <div className="fin-collect">
      <div className="fin-collect-canvas">
        <header className="fin-collect-head">
          <div>
            <h2>Collect Fees</h2>
            <p>
              Enter an admission number or pick a class &amp; section to collect
              payment.
            </p>
          </div>
          <div className="fin-collect-controls">
            <nav className="fin-lookup-modes" aria-label="Lookup method">
              <button
                type="button"
                className={lookupMode === "admission" ? "is-active" : ""}
                onClick={() => setLookupMode("admission")}
              >
                By admission no.
              </button>
              <button
                type="button"
                className={lookupMode === "class" ? "is-active" : ""}
                onClick={() => {
                  setLookupMode("class");
                  setDropdownOpen(false);
                }}
              >
                By class &amp; section
              </button>
            </nav>
            {yearOptions.length > 0 && (
              <SelectDropdown
                ariaLabel="Academic year"
                options={yearOptions}
                value={year}
                onChange={(nextYear) => {
                  setSelectedStudentId(null);
                  setDetail(null);
                  setLastReceipt(null);
                  setSectionStudents([]);
                  onYearChange(nextYear);
                }}
                searchable={false}
              />
            )}
          </div>
        </header>

        <div className="fin-lookup-strip">
          {lookupMode === "admission" ? (
            <form
              ref={searchBoxRef}
              className="fin-lookup-input-wrap"
              onSubmit={handleSearchSubmit}
            >
              <i className="bi bi-search" aria-hidden="true" />
              <input
                type="search"
                aria-label="Enter admission number or student name"
                placeholder="Enter admission no. (e.g. ADM-1001), student name or phone…"
                value={query}
                onFocus={() => {
                  if (suggestions.length > 0) {
                    placeSuggestions();
                    setDropdownOpen(true);
                  }
                }}
                onChange={(e) => handleQueryChange(e.target.value)}
              />
              {query && (
                <button
                  type="button"
                  className="fin-lookup-clear"
                  aria-label="Clear"
                  onClick={() => {
                    setQuery("");
                    setSuggestions([]);
                    setDropdownOpen(false);
                  }}
                >
                  <i className="bi bi-x" />
                </button>
              )}
              <button
                type="submit"
                className="fin-lookup-go"
                disabled={!query.trim()}
              >
                Load
              </button>
            </form>
          ) : (
            <div className="fin-class-bar">
              <div className="fin-class-cell">
                <SelectDropdown
                  ariaLabel="Select class"
                  placeholder="Select class"
                  options={classOptions}
                  value={classId}
                  onChange={handleClassChange}
                  searchable={false}
                />
              </div>
              <div className="fin-class-cell">
                <SelectDropdown
                  ariaLabel="Select section"
                  placeholder="Select section"
                  options={sectionOptions}
                  value={sectionId}
                  onChange={handleSectionChange}
                  disabled={!sections.length}
                  searchable={false}
                />
              </div>
              <div className="fin-class-cell">
                <SelectDropdown
                  ariaLabel="Select student"
                  placeholder="Select student"
                  options={studentOptions}
                  value={selectedStudentId || ""}
                  onChange={(id) => {
                    const picked = sectionStudents.find((s) => s.id === id);
                    selectStudent(
                      id,
                      picked ? `${picked.admission} · ${picked.student}` : "",
                    );
                  }}
                  disabled={!sectionStudents.length}
                  searchable
                  searchPlaceholder="Search student or admission no..."
                />
              </div>
            </div>
          )}
        </div>

        {dropdownOpen &&
          dropdownStyle &&
          createPortal(
            <div
              ref={dropdownRef}
              className="fin-suggest-menu"
              style={dropdownStyle}
              role="listbox"
              aria-label="Matching students"
            >
              {suggestions.length > 0 ? (
                suggestions.map((row) => (
                  <button
                    key={row.id}
                    type="button"
                    role="option"
                    className="fin-suggest-item"
                    onMouseDown={(e) => e.preventDefault()}
                    onClick={() =>
                      selectStudent(row.id, `${row.admission} · ${row.student}`)
                    }
                  >
                    <div>
                      <strong>{row.student}</strong>
                      <small>
                        {row.admission} · {row.grade} · {row.section}
                      </small>
                    </div>
                    <span
                      className={`fin-suggest-due${
                        row.balance === 0 ? " is-paid" : ""
                      }`}
                    >
                      {row.balance > 0 ? `${money(row.balance)} due` : "Paid"}
                    </span>
                  </button>
                ))
              ) : (
                <p className="fin-suggest-empty">No matching students</p>
              )}
            </div>,
            document.body,
          )}

        {lastReceipt && (
          <div className="fin-receipt-notice" role="status">
            <div>
              <i className="bi bi-check-circle-fill" aria-hidden="true" />
              <span>
                Collected <strong>{money(lastReceipt.amount)}</strong> (
                {lastReceipt.receipt_no}) · Remaining balance:{" "}
                <strong>{money(lastReceipt.student_balance)}</strong>
              </span>
            </div>
            <button
              type="button"
              onClick={() => onOpenReceipt(lastReceipt)}
            >
              View receipt
            </button>
          </div>
        )}

        {!selectedStudentId ? (
          <div className="fin-collect-empty">
            <i className="bi bi-person-vcard" aria-hidden="true" />
            <h3>Ready to collect fees</h3>
            <p>
              Type an admission number (like <code>ADM-1005</code>) or pick a
              class &amp; section above to view the student&apos;s fee
              components and record a payment.
            </p>
          </div>
        ) : loadingDetail || !detail ? (
          <p className="fin-collect-loading">Loading fee structure…</p>
        ) : (
          <div className="fin-workspace">
            <div className="fin-sheet">
              <div className="fin-student-bar">
                <div>
                  <h3>{detail.student.student}</h3>
                  <p>
                    {detail.student.admission} · {detail.student.grade} ·{" "}
                    {detail.student.section}
                    {detail.student.parent
                      ? ` · Parent: ${detail.student.parent}`
                      : ""}
                  </p>
                </div>
                <span
                  className="finance-status"
                  data-status={summary.status}
                >
                  {summary.status}
                </span>
              </div>

              <div className="fin-progress">
                <div className="fin-progress-meta">
                  <span>
                    {money(summary.paid)} paid of {money(summary.total_fee)}
                  </span>
                  <b>{collectedPct}%</b>
                </div>
                <div className="fin-progress-track">
                  <span
                    className={`fin-progress-fill${
                      summary.balance === 0 ? " is-done" : ""
                    }`}
                    style={{ width: `${collectedPct}%` }}
                  />
                </div>
              </div>

              <div className="fin-lines-section">
                <h4>Fee components</h4>
                {detail.components.length > 0 ? (
                  <ul className="fin-lines">
                    {detail.components.map((item) => (
                      <li key={item.id}>
                        <div>
                          <span>{item.name}</span>
                          {item.note && <small>{item.note}</small>}
                        </div>
                        <b>{money(item.amount)}</b>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="fin-muted-copy">
                    No fee structure configured for {detail.student.grade} ·{" "}
                    {detail.student.section}.
                  </p>
                )}

                <div className="fin-lines-totals">
                  <div>
                    <span>Total lump-sum fee</span>
                    <b>{money(summary.total_fee)}</b>
                  </div>
                  <div>
                    <span>Paid so far</span>
                    <b className="is-paid">−{money(summary.paid)}</b>
                  </div>
                  <div className="is-grand">
                    <span>Balance due</span>
                    <strong>{money(summary.balance)}</strong>
                  </div>
                </div>
              </div>

              <div className="fin-lines-section">
                <h4>Payment history</h4>
                {detail.transactions.length > 0 ? (
                  <ul className="fin-tx-mini">
                    {detail.transactions.map((tx) => (
                      <li key={tx.id}>
                        <button
                          type="button"
                          onClick={() =>
                            onOpenReceipt({
                              ...tx,
                              total_fee: summary.total_fee,
                              student_balance: summary.balance,
                              components: detail.components,
                            })
                          }
                        >
                          <div>
                            <strong>{tx.receipt_no}</strong>
                            <small>
                              {new Date(
                                `${tx.date}T00:00:00`,
                              ).toLocaleDateString("en-IN", {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              })}{" "}
                              · {tx.mode}
                              {tx.reference ? ` · ${tx.reference}` : ""}
                            </small>
                          </div>
                          <span>+{money(tx.amount)}</span>
                        </button>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="fin-muted-copy">No payments recorded yet.</p>
                )}
              </div>
            </div>

            <aside className="fin-pay-rail">
              <div className="fin-pay-hero">
                <span>Balance due</span>
                <strong>{money(summary.balance)}</strong>
                <small>of {money(summary.total_fee)} lump sum</small>
              </div>

              {summary.balance > 0 ? (
                <form className="fin-pay-form" onSubmit={handleCollectSubmit}>
                  <div className="fin-pay-field">
                    <div className="fin-pay-label-row">
                      <label htmlFor="collect-amount">Amount to pay (₹)</label>
                      <span className="fin-pay-links">
                        <button
                          type="button"
                          onClick={() =>
                            setPayment((prev) => ({
                              ...prev,
                              amount: String(summary.balance),
                            }))
                          }
                        >
                          Full
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPayment((prev) => ({
                              ...prev,
                              amount: String(Math.round(summary.balance / 2)),
                            }))
                          }
                        >
                          50%
                        </button>
                      </span>
                    </div>
                    <input
                      id="collect-amount"
                      type="number"
                      min="1"
                      max={summary.balance}
                      step="1"
                      placeholder="0"
                      value={payment.amount}
                      onChange={(e) => {
                        setPayment((prev) => ({
                          ...prev,
                          amount: e.target.value,
                        }));
                        setError("");
                      }}
                    />
                  </div>

                  <div className="fin-pay-field">
                    <label>Payment mode</label>
                    <SelectDropdown
                      ariaLabel="Payment mode"
                      options={modeOptions}
                      value={payment.mode}
                      onChange={(mode) =>
                        setPayment((prev) => ({ ...prev, mode }))
                      }
                      searchable={false}
                    />
                  </div>

                  <div className="fin-pay-grid">
                    <div className="fin-pay-field">
                      <label htmlFor="collect-date">Date</label>
                      <input
                        id="collect-date"
                        type="date"
                        max={todayStr}
                        value={payment.date}
                        onChange={(e) =>
                          setPayment((prev) => ({
                            ...prev,
                            date: e.target.value,
                          }))
                        }
                      />
                    </div>
                    <div className="fin-pay-field">
                      <label htmlFor="collect-ref">Reference</label>
                      <input
                        id="collect-ref"
                        type="text"
                        placeholder="UTR / Cheque"
                        value={payment.reference}
                        onChange={(e) =>
                          setPayment((prev) => ({
                            ...prev,
                            reference: e.target.value,
                          }))
                        }
                      />
                    </div>
                  </div>

                  <div className="fin-pay-field">
                    <label htmlFor="collect-note">Note (optional)</label>
                    <input
                      id="collect-note"
                      type="text"
                      placeholder="Remarks"
                      value={payment.note}
                      onChange={(e) =>
                        setPayment((prev) => ({
                          ...prev,
                          note: e.target.value,
                        }))
                      }
                    />
                  </div>

                  {payingNow > 0 && payingNow <= summary.balance && (
                    <div className="fin-pay-after">
                      <span>After payment</span>
                      <b>
                        {afterPayment === 0
                          ? "Settled in full"
                          : `${money(afterPayment)} due`}
                      </b>
                    </div>
                  )}

                  {error && (
                    <p className="fin-pay-error" role="alert">
                      {error}
                    </p>
                  )}

                  <button
                    type="submit"
                    className="fin-pay-submit"
                    disabled={submitting || !(payingNow > 0)}
                  >
                    {submitting
                      ? "Recording…"
                      : `Collect ${payingNow > 0 ? money(payingNow) : "fee"}`}
                  </button>
                </form>
              ) : (
                <div className="fin-pay-settled">
                  <i className="bi bi-check-circle-fill" aria-hidden="true" />
                  <p>Fees for this year are paid in full.</p>
                </div>
              )}
            </aside>
          </div>
        )}
      </div>
    </div>
  );
}

export default CollectFeesTab;
