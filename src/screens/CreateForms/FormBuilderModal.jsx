import { useEffect, useState } from "react";
import "../Roles/RoleModal.scss";
import "./CreateForms.scss";
import TypeAhead from "../../components/TypeAhead.jsx";
import {
  FORM_FIELD_TYPES,
  createEmptyField,
  createForm,
  getFieldTypeLabel,
  getForm,
  updateForm,
} from "../../mocks/forms.js";

const CHOICE_TYPES = new Set(["multiple_choice", "checkboxes", "dropdown"]);
const GRID_TYPES = new Set(["multiple_choice_grid", "checkbox_grid"]);

function OptionList({ label, values, onChange, disabled }) {
  const updateValue = (index, value) => {
    onChange(values.map((item, itemIndex) => (itemIndex === index ? value : item)));
  };

  return (
    <div className="form-field is-full">
      <label>{label}</label>
      <div className="form-option-list">
        {values.map((value, index) => (
          <div className="form-option-row" key={`${label}-${index}`}>
            <input
              type="text"
              value={value}
              onChange={(e) => updateValue(index, e.target.value)}
              disabled={disabled}
            />
            <button
              type="button"
              className="action-icon danger"
              title={`Remove ${label.toLowerCase()}`}
              onClick={() => onChange(values.filter((_, itemIndex) => itemIndex !== index))}
              disabled={disabled || values.length === 1}
            >
              <i className="bi bi-x"></i>
            </button>
          </div>
        ))}
        <button
          type="button"
          className="secondary-button"
          onClick={() => onChange([...values, `${label.slice(0, -1)} ${values.length + 1}`])}
          disabled={disabled}
        >
          Add {label.slice(0, -1).toLowerCase()}
        </button>
      </div>
    </div>
  );
}

export default function FormBuilderModal({ formId, onClose, onSaved }) {
  const isEdit = Boolean(formId);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [fields, setFields] = useState([]);
  const [nextFieldType, setNextFieldType] = useState("short_answer");
  const [loading, setLoading] = useState(isEdit);
  const [error, setError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (!formId) return;

    let isMounted = true;
    setLoading(true);
    getForm(formId)
      .then((form) => {
        if (!isMounted) return;
        setTitle(form.title);
        setDescription(form.description);
        setFields(form.fields);
      })
      .catch((err) => {
        if (!isMounted) return;
        setError(err.message);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });

    return () => {
      isMounted = false;
    };
  }, [formId]);

  const requestClose = () => {
    if (isSubmitting) return;
    onClose();
  };

  const updateField = (fieldId, patch) => {
    setFields((prev) =>
      prev.map((field) => (field.id === fieldId ? { ...field, ...patch } : field)),
    );
  };

  const handleSubmit = async (event) => {
    event.preventDefault();
    setError("");

    if (!title.trim()) {
      setError("Form title is required.");
      return;
    }
    if (fields.length === 0) {
      setError("Add at least one field.");
      return;
    }
    if (fields.some((field) => !field.label.trim())) {
      setError("Each field needs a question.");
      return;
    }

    const payload = {
      title: title.trim(),
      description: description.trim(),
      fields: fields.map((field) => ({
        ...field,
        label: field.label.trim(),
        options: field.options.map((option) => option.trim()).filter(Boolean),
        rows: field.rows.map((row) => row.trim()).filter(Boolean),
        columns: field.columns.map((column) => column.trim()).filter(Boolean),
      })),
    };

    setIsSubmitting(true);
    try {
      const saved = isEdit
        ? await updateForm(formId, payload)
        : await createForm(payload);
      await onSaved(saved, { created: !isEdit });
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="add-user-overlay">
      <div
        className="add-user-modal role-modal form-builder-modal"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <div className="add-user-header">
          <div>
            <h2>{isEdit ? "Edit Form" : "Create Form"}</h2>
            <p>Add a title and the questions people will answer.</p>
          </div>
          <button
            type="button"
            className="add-user-close"
            onClick={requestClose}
            disabled={isSubmitting}
          >
            <i className="bi bi-x"></i>
          </button>
        </div>

        <form onSubmit={handleSubmit}>
          <div className="add-user-body">
            {loading ? (
              <p className="roles-message is-loading">Loading form...</p>
            ) : (
              <>
                <div className="form-section">
                  <h3 className="form-section-title">Form details</h3>
                  <div className="form-row">
                    <div className="form-field is-full">
                      <label htmlFor="form-title">Title</label>
                      <input
                        id="form-title"
                        type="text"
                        value={title}
                        onChange={(e) => setTitle(e.target.value)}
                        placeholder="Parent feedback"
                        disabled={isSubmitting}
                      />
                    </div>
                  </div>
                  <div className="form-row">
                    <div className="form-field is-full">
                      <label htmlFor="form-description">Description</label>
                      <textarea
                        id="form-description"
                        rows={3}
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                        placeholder="Tell people what this form is for."
                        disabled={isSubmitting}
                      />
                    </div>
                  </div>
                </div>

                <div className="form-section">
                  <h3 className="form-section-title">Fields</h3>
                  <div className="form-row">
                    <div className="form-field is-wide">
                      <label>Add field</label>
                      <TypeAhead
                        options={FORM_FIELD_TYPES}
                        value={nextFieldType}
                        onChange={setNextFieldType}
                        placeholder="Choose a field type"
                        disabled={isSubmitting}
                      />
                    </div>
                    <div className="form-field form-add-field-action">
                      <label>&nbsp;</label>
                      <button
                        type="button"
                        className="secondary-button"
                        onClick={() =>
                          setFields((prev) => [...prev, createEmptyField(nextFieldType)])
                        }
                        disabled={isSubmitting || !nextFieldType}
                      >
                        Add field
                      </button>
                    </div>
                  </div>

                  {fields.length === 0 ? (
                    <p className="roles-message">No fields added yet.</p>
                  ) : (
                    <div className="form-builder-fields">
                      {fields.map((field, index) => (
                        <div className="form-builder-field" key={field.id}>
                          <div className="form-builder-field-header">
                            <strong>
                              {index + 1}. {getFieldTypeLabel(field.type)}
                            </strong>
                            <button
                              type="button"
                              className="action-icon danger"
                              title="Remove field"
                              onClick={() =>
                                setFields((prev) =>
                                  prev.filter((item) => item.id !== field.id),
                                )
                              }
                              disabled={isSubmitting}
                            >
                              <i className="bi bi-trash"></i>
                            </button>
                          </div>

                          <div className="form-row">
                            <div className="form-field is-full">
                              <label>Question</label>
                              <input
                                type="text"
                                value={field.label}
                                onChange={(e) =>
                                  updateField(field.id, { label: e.target.value })
                                }
                                placeholder="Enter the question"
                                disabled={isSubmitting}
                              />
                            </div>
                          </div>

                          <label className="checkbox-label form-required-toggle">
                            <input
                              type="checkbox"
                              checked={field.required}
                              onChange={(e) =>
                                updateField(field.id, { required: e.target.checked })
                              }
                              disabled={isSubmitting}
                            />
                            <span>Required</span>
                          </label>

                          {CHOICE_TYPES.has(field.type) && (
                            <OptionList
                              label="Options"
                              values={field.options}
                              onChange={(options) => updateField(field.id, { options })}
                              disabled={isSubmitting}
                            />
                          )}

                          {GRID_TYPES.has(field.type) && (
                            <>
                              <OptionList
                                label="Rows"
                                values={field.rows}
                                onChange={(rows) => updateField(field.id, { rows })}
                                disabled={isSubmitting}
                              />
                              <OptionList
                                label="Columns"
                                values={field.columns}
                                onChange={(columns) =>
                                  updateField(field.id, { columns })
                                }
                                disabled={isSubmitting}
                              />
                            </>
                          )}

                          {field.type === "linear_scale" && (
                            <>
                              <div className="form-row">
                                <div className="form-field">
                                  <label>From</label>
                                  <input
                                    type="number"
                                    value={field.scaleMin}
                                    onChange={(e) =>
                                      updateField(field.id, {
                                        scaleMin: e.target.value,
                                      })
                                    }
                                    disabled={isSubmitting}
                                  />
                                </div>
                                <div className="form-field">
                                  <label>To</label>
                                  <input
                                    type="number"
                                    value={field.scaleMax}
                                    onChange={(e) =>
                                      updateField(field.id, {
                                        scaleMax: e.target.value,
                                      })
                                    }
                                    disabled={isSubmitting}
                                  />
                                </div>
                              </div>
                              <div className="form-row">
                                <div className="form-field is-wide">
                                  <label>Low label</label>
                                  <input
                                    type="text"
                                    value={field.scaleMinLabel}
                                    onChange={(e) =>
                                      updateField(field.id, {
                                        scaleMinLabel: e.target.value,
                                      })
                                    }
                                    disabled={isSubmitting}
                                  />
                                </div>
                                <div className="form-field is-wide">
                                  <label>High label</label>
                                  <input
                                    type="text"
                                    value={field.scaleMaxLabel}
                                    onChange={(e) =>
                                      updateField(field.id, {
                                        scaleMaxLabel: e.target.value,
                                      })
                                    }
                                    disabled={isSubmitting}
                                  />
                                </div>
                              </div>
                            </>
                          )}

                          {field.type === "rating" && (
                            <div className="form-row">
                              <div className="form-field">
                                <label>Maximum rating</label>
                                <input
                                  type="number"
                                  min="3"
                                  max="10"
                                  value={field.ratingMax}
                                  onChange={(e) =>
                                    updateField(field.id, {
                                      ratingMax: e.target.value,
                                    })
                                  }
                                  disabled={isSubmitting}
                                />
                              </div>
                            </div>
                          )}

                          {field.type === "file_upload" && (
                            <>
                              <div className="form-row">
                                <div className="form-field is-full">
                                  <label>Allowed file types</label>
                                  <input
                                    type="text"
                                    value={field.fileTypes}
                                    onChange={(e) =>
                                      updateField(field.id, {
                                        fileTypes: e.target.value,
                                      })
                                    }
                                    placeholder="pdf, jpg, png"
                                    disabled={isSubmitting}
                                  />
                                </div>
                              </div>
                              <div className="form-row">
                                <div className="form-field">
                                  <label>Max size (MB)</label>
                                  <input
                                    type="number"
                                    min="1"
                                    value={field.fileMaxSizeMb}
                                    onChange={(e) =>
                                      updateField(field.id, {
                                        fileMaxSizeMb: e.target.value,
                                      })
                                    }
                                    disabled={isSubmitting}
                                  />
                                </div>
                                <div className="form-field">
                                  <label>Max files</label>
                                  <input
                                    type="number"
                                    min="1"
                                    value={field.fileMaxCount}
                                    onChange={(e) =>
                                      updateField(field.id, {
                                        fileMaxCount: e.target.value,
                                      })
                                    }
                                    disabled={isSubmitting}
                                  />
                                </div>
                              </div>
                            </>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </>
            )}
          </div>

          {error && <div className="add-user-error">{error}</div>}

          <div className="add-user-footer">
            <button
              type="button"
              className="modal-cancel"
              onClick={requestClose}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button
              type="submit"
              className="modal-save"
              disabled={isSubmitting || loading}
            >
              {isSubmitting ? "Saving..." : isEdit ? "Save changes" : "Create form"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
