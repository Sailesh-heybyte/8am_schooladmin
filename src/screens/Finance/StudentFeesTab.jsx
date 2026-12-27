import { useState, useEffect } from "react";

import ClassSectionPicker from "./components/ClassSectionPicker.jsx";
import StudentFeeSearch from "./components/StudentFeeSearch.jsx";
import StudentFeesTable from "./components/StudentFeesTable.jsx";
import StudentFeeDrawer from "./components/StudentFeeDrawer.jsx";

import { loadFeeOptions } from "../../api/studentFees.js";
import { sample } from "../../api/finance.js";

import "../Admissions/Admissions.scss";
import "./StudentFeesTab.scss";

function StudentFeesTab({ views }) {
  // State management
  const [options, setOptions] = useState(null);
  const [yearId, setYearId] = useState("");
  const [selection, setSelection] = useState(null);
  const [previous, setPrevious] = useState(null);
  const [detail, setDetail] = useState(null);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);

  // Effects
  useEffect(() => {
    const controller = new AbortController();
    loadFeeOptions(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) setOptions(data);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [retry]);

  // Data processing
  const year = options?.academic_years.find(
    (item) => item.id === (yearId || options.year),
  );

  // Event handlers
  const handleYear = (event) => {
    setYearId(event.target.value);
    setSelection(null);
    setPrevious(null);
  };
  const handleBack = () => {
    setPrevious(selection);
    setSelection(null);
  };
  const handleOpen = (row, mode) =>
    setDetail({ row, history: mode === "Payment history" });
  const handleRetry = () => {
    setError(false);
    setRetry((value) => value + 1);
  };

  // UI rendering
  return (
    <>
      <header
        className={selection ? "finance-header" : "finance-header fee-intro"}
      >
        <div className="fee-heading">
          {selection && (
            <button
              className="fee-control"
              aria-label="Back to class selection"
              onClick={handleBack}
            >
              <i className="bi bi-arrow-left" />
            </button>
          )}
          <div>
            <h2>
              {selection
                ? selection.grade.label + " · " + selection.section.label
                : "Student Fees"}
            </h2>
            {selection && <p>Student Fees</p>}
          </div>
          {sample && <span className="fee-demo">Sample data</span>}
        </div>
        <div className="fee-heading">
          {selection && (
            <button className="fee-control" onClick={handleBack}>
              Change class &amp; section
            </button>
          )}
          {year && (
            <label className="fee-year">
              <i className="bi bi-calendar4" aria-hidden="true" />
              <select
                aria-label="Academic year"
                value={year.id}
                onChange={handleYear}
              >
                {options.academic_years.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.label}
                  </option>
                ))}
              </select>
              <i className="bi bi-chevron-down" aria-hidden="true" />
            </label>
          )}
        </div>
      </header>
      <section
        className="finance-content student-fees"
        id="finance-content"
        aria-label="Student fees"
      >
        {error ? (
          <div className="finance-message" role="alert">
            Unable to load classes. <button onClick={handleRetry}>Retry</button>
          </div>
        ) : !options ? (
          <p className="finance-message">Loading classes…</p>
        ) : !year ? (
          <p className="finance-message">No academic years configured.</p>
        ) : selection ? (
          <StudentFeesTable
            year={year}
            selection={selection}
            views={views}
            open={handleOpen}
          />
        ) : (
          <div className="fee-landing" key={year.id}>
            <ClassSectionPicker
              classes={year.classes}
              initial={previous}
              onSelect={setSelection}
            />

            <StudentFeeSearch year={year.id} open={handleOpen} />
          </div>
        )}
      </section>
      {detail && (
        <StudentFeeDrawer
          year={year}
          detail={detail}
          close={() => setDetail(null)}
        />
      )}
    </>
  );
}
export default StudentFeesTab;
