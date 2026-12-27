import { useState } from "react";

function ClassSectionPicker({ classes, initial, onSelect }) {
  // State management
  const [classId, setClassId] = useState(initial?.grade.id || "");
  const [sectionId, setSectionId] = useState(initial?.section.id || "");

  // Data processing
  const grade = classes.find((item) => item.id === classId);
  const sections = grade?.sections || [];
  const section = sections.find((item) => item.id === sectionId);

  // Event handlers
  const handleClass = (event) => {
    const id = event.target.value;
    const choices = classes.find((item) => item.id === id)?.sections || [];
    setClassId(id);
    setSectionId(choices.length === 1 ? choices[0].id : "");
  };
  const handleSubmit = (event) => {
    event.preventDefault();
    if (grade && section) onSelect({ grade, section });
  };

  // UI rendering
  return (
    <form className="fee-fields" onSubmit={handleSubmit}>
      <label>
        <i className="bi bi-layers" aria-hidden="true" />
        <span>Class</span>
        <select
          value={classId}
          onChange={handleClass}
          disabled={!classes.length}
        >
          <option value="">
            {classes.length ? "Select class" : "No classes configured"}
          </option>
          {classes.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
        <i className="bi bi-chevron-down" aria-hidden="true" />
      </label>
      <label>
        <i className="bi bi-people" aria-hidden="true" />
        <span>Section</span>
        <select
          value={sectionId}
          disabled={!sections.length}
          onChange={(event) => setSectionId(event.target.value)}
        >
          <option value="">
            {grade && !sections.length
              ? "No sections configured"
              : "Select section"}
          </option>
          {sections.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
        <i className="bi bi-chevron-down" aria-hidden="true" />
      </label>
      <button className="fee-submit" disabled={!section}>
        View students <i className="bi bi-arrow-right" aria-hidden="true" />
      </button>
    </form>
  );
}

export default ClassSectionPicker;
