import { useState } from "react";

export default function ImportRowForm({
  row,
  showBranch,
  branchOptions,
  onCancel,
  onSave,
}) {
  // State management
  const [form, setForm] = useState(row);

  // Event handlers
  const setField = (key) => (event) => {
    setForm((current) => ({ ...current, [key]: event.target.value }));
  };

  const setBranch = (branchId) => {
    const option = branchOptions.find((o) => o.value === branchId);
    setForm((current) => ({
      ...current,
      branchId,
      branchName: option ? option.label : current.branchName,
    }));
  };

  const trimAll = (values) =>
    Object.fromEntries(
      Object.entries(values).map(([key, value]) => [
        key,
        typeof value === "string" ? value.trim() : value,
      ]),
    );

  // UI rendering
  const field = (key, label, placeholder = "") => (
    <div className="form-field">
      <label htmlFor={`import-${key}`}>{label}</label>
      <input
        id={`import-${key}`}
        type="text"
        value={form[key]}
        onChange={setField(key)}
        placeholder={placeholder}
      />
    </div>
  );

  return (
    <div className="add-user-overlay" onMouseDown={onCancel}>
      <div
        className="add-user-modal import-modal is-small"
        onMouseDown={(e) => e.stopPropagation()}
      >
        <div className="add-user-header">
          <div>
            <h2>Edit row</h2>
            <p>
              Changes apply to the preview only. Nothing is saved until you
              import.
            </p>
          </div>
          <button type="button" className="add-user-close" onClick={onCancel}>
            <i className="bi bi-x"></i>
          </button>
        </div>

        <div className="add-user-body">
          <div className="form-section">
            <h3 className="form-section-title">Student</h3>
            <div className="form-row">
              {field("fullName", "Student name *")}
              {field("admissionNumber", "Admission number *")}
            </div>
            {showBranch && (
              <div className="form-row">
                <div className="form-field">
                  <label htmlFor="import-branch">Branch *</label>
                  <select
                    id="import-branch"
                    value={form.branchId}
                    onChange={(e) => setBranch(e.target.value)}
                  >
                    <option value="">Select branch</option>
                    {branchOptions.map((option) => (
                      <option key={option.value} value={option.value}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            )}
          </div>

          <div className="form-section">
            <h3 className="form-section-title">Parent 1</h3>
            <div className="form-row">
              {field("parent1Name", "Parent name")}
              {field("parent1Phone", "Phone", "10 digits")}
              {field("parent1Relationship", "Relationship")}
            </div>
          </div>

          <div className="form-section">
            <h3 className="form-section-title">Parent 2 (optional)</h3>
            <div className="form-row">
              {field("parent2Name", "Parent name")}
              {field("parent2Phone", "Phone", "10 digits")}
              {field("parent2Relationship", "Relationship")}
            </div>
          </div>
        </div>

        <div className="add-user-footer">
          <button type="button" className="modal-cancel" onClick={onCancel}>
            Cancel
          </button>
          <button
            type="button"
            className="modal-save"
            onClick={() => onSave(trimAll(form))}
          >
            Save row
          </button>
        </div>
      </div>
    </div>
  );
}
