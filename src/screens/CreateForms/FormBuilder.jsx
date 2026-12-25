import { useEffect, useMemo, useState } from "react";
import {
  DndContext,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
} from "@dnd-kit/core";
import {
  SortableContext,
  arrayMove,
  useSortable,
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  FORM_FIELD_TYPES,
  createEmptyField,
  createEmptyPage,
  createForm,
  getFieldTypeLabel,
  getForm,
  publishForm,
  updateForm,
} from "../../mocks/forms.js";
import logoMark from "../../assets/8am-mark.png";
import FormFillView from "./FormFillView.jsx";
import "./FormBuilder.scss";

const CHOICE_TYPES = new Set(["multiple_choice", "checkboxes", "dropdown"]);

function OptionEditor({ label, values, onChange }) {
  return (
    <div className="builder-config-block">
      <label>{label}</label>
      {values.map((value, index) => (
        <div className="builder-option-row" key={`${label}-${index}`}>
          <input
            type="text"
            value={value}
            onChange={(event) =>
              onChange(values.map((item, itemIndex) => (itemIndex === index ? event.target.value : item)))
            }
          />
          <button
            type="button"
            className="action-icon danger"
            onClick={() => onChange(values.filter((_, itemIndex) => itemIndex !== index))}
            disabled={values.length === 1}
          >
            <i className="bi bi-x"></i>
          </button>
        </div>
      ))}
      <button
        type="button"
        className="secondary-button"
        onClick={() => onChange([...values, `${label.slice(0, -1)} ${values.length + 1}`])}
      >
        Add {label.slice(0, -1).toLowerCase()}
      </button>
    </div>
  );
}

function FieldPreview({ field }) {
  if (field.type === "paragraph") {
    return <textarea readOnly placeholder={field.placeholder || "Enter text"} />;
  }
  if (field.type === "dropdown") {
    return (
      <select disabled>
        <option>{field.placeholder || "Select an option"}</option>
        {field.options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </select>
    );
  }
  if (field.type === "multiple_choice" || field.type === "checkboxes") {
    return (
      <div className="builder-choice-preview">
        {field.options.map((option) => (
          <label key={option}>
            <input type={field.type === "checkboxes" ? "checkbox" : "radio"} disabled />
            {option}
          </label>
        ))}
      </div>
    );
  }
  if (field.type === "rating") {
    return (
      <div className="builder-rating-preview">
        {Array.from({ length: Number(field.ratingMax) || 5 }, (_, index) => (
          <span key={index}>{index + 1}</span>
        ))}
      </div>
    );
  }
  if (field.type === "linear_scale") {
    return (
      <input
        type="range"
        min={field.scaleMin}
        max={field.scaleMax}
        disabled
      />
    );
  }
  if (field.type === "file_upload") {
    return <div className="builder-file-preview">Click to upload or drag and drop</div>;
  }

  const inputType =
    field.type === "number"
      ? "number"
      : field.type === "phone"
        ? "tel"
        : field.type === "date" || field.type === "time"
          ? field.type
          : "text";

  return <input type={inputType} readOnly placeholder={field.placeholder || "Enter your answer"} />;
}

function SortableFieldCard({ field, selected, onSelect, onDuplicate, onRemove }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id: field.id,
  });

  return (
    <div
      ref={setNodeRef}
      className={`builder-field-card${selected ? " is-selected" : ""}`}
      style={{
        transform: CSS.Transform.toString(transform),
        transition,
        opacity: isDragging ? 0.55 : 1,
      }}
      onClick={onSelect}
    >
      <button type="button" className="builder-drag-handle" {...attributes} {...listeners}>
        <i className="bi bi-grip-vertical"></i>
      </button>
      <div className="builder-field-card-body">
        <div className="builder-field-card-label">
          {field.label || getFieldTypeLabel(field.type)}
          {field.required && <span>*</span>}
        </div>
        {field.helpText && <p>{field.helpText}</p>}
        <FieldPreview field={field} />
      </div>
      <div className="builder-field-card-actions">
        <button
          type="button"
          className="action-icon"
          title="Duplicate field"
          onClick={(event) => {
            event.stopPropagation();
            onDuplicate();
          }}
        >
          <i className="bi bi-copy"></i>
        </button>
        <button
          type="button"
          className="action-icon danger"
          title="Remove field"
          onClick={(event) => {
            event.stopPropagation();
            onRemove();
          }}
        >
          <i className="bi bi-trash"></i>
        </button>
      </div>
    </div>
  );
}

export default function FormBuilder({ formId, onClose, onPublished }) {
  const isEdit = Boolean(formId);
  const [savedFormId, setSavedFormId] = useState(formId);
  const [isPublished, setIsPublished] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [pages, setPages] = useState([createEmptyPage()]);
  const [activePageIndex, setActivePageIndex] = useState(0);
  const [selectedFieldId, setSelectedFieldId] = useState("");
  const [configTab, setConfigTab] = useState("form");
  const [fieldSearch, setFieldSearch] = useState("");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));
  const activePage = pages[activePageIndex] || pages[0];
  const selectedField = activePage?.fields.find((field) => field.id === selectedFieldId) || null;

  const groupedFields = useMemo(() => {
    const query = fieldSearch.trim().toLowerCase();
    const visible = FORM_FIELD_TYPES.filter((item) =>
      item.label.toLowerCase().includes(query),
    );
    return ["Basic Fields", "Advanced Fields"].map((group) => ({
      group,
      items: visible.filter((item) => item.group === group),
    }));
  }, [fieldSearch]);

  useEffect(() => {
    if (!formId) return undefined;
    let isMounted = true;
    setLoading(true);
    getForm(formId)
      .then((form) => {
        if (!isMounted) return;
        setSavedFormId(form.id);
        setTitle(form.title || "");
        setDescription(form.description || "");
        setPages(form.pages?.length ? form.pages : [createEmptyPage()]);
        setIsPublished(Boolean(form.published));
      })
      .catch((err) => {
        if (isMounted) setError(err.message);
      })
      .finally(() => {
        if (isMounted) setLoading(false);
      });
    return () => {
      isMounted = false;
    };
  }, [formId]);

  const payload = () => {
    const normalizedPages = pages.map((page) => ({
      ...page,
      fields: page.fields.map((field) => ({
        ...field,
        label: field.label.trim() || getFieldTypeLabel(field.type),
        options: field.options.map((option) => option.trim()).filter(Boolean),
      })),
    }));
    const filledPages = normalizedPages.filter((page) => page.fields.length > 0);

    return {
      title: title.trim() || "Untitled form",
      description: description.trim(),
      pages: filledPages.length > 0 ? filledPages : normalizedPages,
    };
  };

  const hasDraftContent = () =>
    Boolean(savedFormId) ||
    Boolean(title.trim()) ||
    Boolean(description.trim()) ||
    pages.some((page) => page.fields.length > 0);

  const persistDraft = async () => {
    const data = payload();
    if (savedFormId) return updateForm(savedFormId, data);
    const created = await createForm({ ...data, published: false });
    setSavedFormId(created.id);
    return created;
  };

  const updateActivePageFields = (updater) => {
    setPages((prev) =>
      prev.map((page, index) =>
        index === activePageIndex ? { ...page, fields: updater(page.fields) } : page,
      ),
    );
  };

  const addField = (type) => {
    const field = createEmptyField(type);
    updateActivePageFields((fields) => [...fields, field]);
    setSelectedFieldId(field.id);
    setConfigTab("field");
  };

  const updateSelectedField = (patch) => {
    if (!selectedField) return;
    updateActivePageFields((fields) =>
      fields.map((field) => (field.id === selectedField.id ? { ...field, ...patch } : field)),
    );
  };

  const handleDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return;
    updateActivePageFields((fields) => {
      const oldIndex = fields.findIndex((field) => field.id === active.id);
      const newIndex = fields.findIndex((field) => field.id === over.id);
      return arrayMove(fields, oldIndex, newIndex);
    });
  };

  const handleClose = async () => {
    if (!hasDraftContent()) {
      onClose();
      return;
    }

    setSaving(true);
    try {
      await persistDraft();
      onClose();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handlePublish = async () => {
    setError("");
    if (!title.trim()) {
      setError("Form title is required.");
      setConfigTab("form");
      return;
    }
    if (pages.every((page) => page.fields.length === 0)) {
      setError("Add at least one field before publishing.");
      return;
    }

    setSaving(true);
    try {
      const draft = await persistDraft();
      const published = await publishForm(draft.id, payload());
      onPublished(published);
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="form-builder-shell">
        <p>Loading form...</p>
      </div>
    );
  }

  return (
    <div className="form-builder-shell">
      <header className="form-builder-topbar">
        <div className="form-builder-brand">
          <img src={logoMark} alt="" />
          <span>8AM</span>
        </div>
        <div className="form-builder-topbar-title">
          <strong>{title || "Untitled form"}</strong>
          <span>{isPublished ? "Published" : "Draft"}</span>
        </div>
        <div className="form-builder-topbar-actions">
          <button type="button" className="secondary-button" onClick={handleClose} disabled={saving}>
            Back
          </button>
          <button
            type="button"
            className="secondary-button"
            onClick={() => setPreviewOpen(true)}
          >
            <i className="bi bi-eye"></i>
            Preview
          </button>
          <button type="button" className="primary-button" onClick={handlePublish} disabled={saving}>
            <i className="bi bi-send"></i>
            {saving ? "Publishing..." : "Publish"}
          </button>
        </div>
      </header>

      {error && <div className="form-builder-error">{error}</div>}

      <div className="form-builder-layout">
        <aside className="form-builder-sidebar">
          <div className="form-builder-tabs">
            <button type="button" className="is-active">
              Add Fields
            </button>
          </div>
          <label className="builder-search">
            <i className="bi bi-search"></i>
            <input
              type="search"
              value={fieldSearch}
              onChange={(event) => setFieldSearch(event.target.value)}
              placeholder="Search for fields"
            />
          </label>
          {groupedFields.map(({ group, items }) =>
            items.length === 0 ? null : (
              <div className="builder-field-group" key={group}>
                <h3>{group}</h3>
                {items.map((item) => (
                  <button
                    type="button"
                    className="builder-field-type"
                    key={item.value}
                    onClick={() => addField(item.value)}
                  >
                    <i className={`bi ${item.icon}`}></i>
                    <span>{item.label}</span>
                    <i className="bi bi-plus"></i>
                  </button>
                ))}
              </div>
            ),
          )}
        </aside>

        <main className="form-builder-canvas">
          <div className="builder-page-bar">
            {pages.map((page, index) => (
              <button
                type="button"
                key={page.id}
                className={index === activePageIndex ? "is-active" : ""}
                onClick={() => {
                  setActivePageIndex(index);
                  setSelectedFieldId("");
                }}
              >
                Page {index + 1}
              </button>
            ))}
            {pages.length > 1 && (
              <button
                type="button"
                className="builder-remove-page"
                onClick={() => {
                  setPages((prev) => prev.filter((_, index) => index !== activePageIndex));
                  setActivePageIndex((prev) => Math.max(0, prev - 1));
                  setSelectedFieldId("");
                }}
              >
                Remove page
              </button>
            )}
          </div>

          <div className="builder-canvas-card">
            <div className="builder-form-meta">
              <label htmlFor="builder-form-title">Form title</label>
              <input
                id="builder-form-title"
                className="builder-form-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Enter form title"
              />
              <label htmlFor="builder-form-description">Description</label>
              <textarea
                id="builder-form-description"
                className="builder-form-description"
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Enter form description"
                rows={2}
              />
            </div>

            {activePage.fields.length === 0 ? (
              <div className="builder-empty-canvas">
                <p>This page is blank. Add a field from the left to show it here.</p>
              </div>
            ) : (
              <DndContext sensors={sensors} collisionDetection={closestCenter} onDragEnd={handleDragEnd}>
                <SortableContext
                  items={activePage.fields.map((field) => field.id)}
                  strategy={verticalListSortingStrategy}
                >
                  <div className="builder-field-list">
                    {activePage.fields.map((field) => (
                      <SortableFieldCard
                        key={field.id}
                        field={field}
                        selected={field.id === selectedFieldId}
                        onSelect={() => {
                          setSelectedFieldId(field.id);
                          setConfigTab("field");
                        }}
                        onDuplicate={() => {
                          const copy = {
                            ...field,
                            id: crypto.randomUUID(),
                            options: [...field.options],
                          };
                          updateActivePageFields((fields) => {
                            const index = fields.findIndex((item) => item.id === field.id);
                            const next = [...fields];
                            next.splice(index + 1, 0, copy);
                            return next;
                          });
                          setSelectedFieldId(copy.id);
                          setConfigTab("field");
                        }}
                        onRemove={() => {
                          updateActivePageFields((fields) =>
                            fields.filter((item) => item.id !== field.id),
                          );
                          if (selectedFieldId === field.id) setSelectedFieldId("");
                        }}
                      />
                    ))}
                  </div>
                </SortableContext>
              </DndContext>
            )}

            <div className="builder-page-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() => {
                  setPages((prev) => [...prev, createEmptyPage()]);
                  setActivePageIndex(pages.length);
                  setSelectedFieldId("");
                }}
              >
                Next page
              </button>
            </div>
          </div>
        </main>

        <aside className="form-builder-config">
          <div className="form-builder-tabs">
            <button
              type="button"
              className={configTab === "field" ? "is-active" : ""}
              onClick={() => setConfigTab("field")}
            >
              Field Config
            </button>
            <button
              type="button"
              className={configTab === "form" ? "is-active" : ""}
              onClick={() => setConfigTab("form")}
            >
              Form Config
            </button>
          </div>

          {configTab === "form" ? (
            <div className="builder-config-block">
              <label htmlFor="builder-config-title">Title</label>
              <input
                id="builder-config-title"
                value={title}
                onChange={(event) => setTitle(event.target.value)}
                placeholder="Enter form title"
              />
              <label htmlFor="builder-config-description">Description</label>
              <textarea
                id="builder-config-description"
                rows={4}
                value={description}
                onChange={(event) => setDescription(event.target.value)}
                placeholder="Enter form description"
              />
            </div>
          ) : selectedField ? (
            <div className="builder-config-block">
              <h3>{getFieldTypeLabel(selectedField.type)}</h3>
              <label>Label</label>
              <input
                value={selectedField.label}
                onChange={(event) => updateSelectedField({ label: event.target.value })}
              />
              <label>Placeholder</label>
              <input
                value={selectedField.placeholder}
                onChange={(event) => updateSelectedField({ placeholder: event.target.value })}
              />
              <label>Help Text</label>
              <input
                value={selectedField.helpText}
                onChange={(event) => updateSelectedField({ helpText: event.target.value })}
              />
              <label className="builder-required-row">
                Required
                <input
                  type="checkbox"
                  checked={selectedField.required}
                  onChange={(event) => updateSelectedField({ required: event.target.checked })}
                />
              </label>

              {CHOICE_TYPES.has(selectedField.type) && (
                <OptionEditor
                  label="Options"
                  values={selectedField.options}
                  onChange={(options) => updateSelectedField({ options })}
                />
              )}
              {selectedField.type === "rating" && (
                <>
                  <label>Maximum rating</label>
                  <input
                    type="number"
                    min="3"
                    max="10"
                    value={selectedField.ratingMax}
                    onChange={(event) => updateSelectedField({ ratingMax: event.target.value })}
                  />
                </>
              )}
              {selectedField.type === "linear_scale" && (
                <>
                  <label>From</label>
                  <input
                    type="number"
                    value={selectedField.scaleMin}
                    onChange={(event) => updateSelectedField({ scaleMin: event.target.value })}
                  />
                  <label>To</label>
                  <input
                    type="number"
                    value={selectedField.scaleMax}
                    onChange={(event) => updateSelectedField({ scaleMax: event.target.value })}
                  />
                </>
              )}
              {selectedField.type === "file_upload" && (
                <>
                  <label>Allowed file types</label>
                  <input
                    value={selectedField.fileTypes}
                    onChange={(event) => updateSelectedField({ fileTypes: event.target.value })}
                    placeholder="pdf, jpg, png"
                  />
                </>
              )}
            </div>
          ) : (
            <p className="builder-config-empty">Select a field to edit its settings.</p>
          )}
        </aside>
      </div>

      {previewOpen && (
        <div className="builder-preview-overlay">
          <FormFillView
            form={payload()}
            preview
            onClose={() => setPreviewOpen(false)}
            onSubmit={async () => {}}
          />
        </div>
      )}
    </div>
  );
}
