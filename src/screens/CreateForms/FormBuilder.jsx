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
  isDisplayField,
  publishForm,
  updateForm,
} from "../../mocks/forms.js";
import { readFormImage } from "../../utils/readFormImage.js";
import logoMark from "../../assets/8am-mark.png";
import FormFillView from "./FormFillView.jsx";
import FormImage from "./FormImage.jsx";
import "./FormBuilder.scss";

const CHOICE_TYPES = new Set(["multiple_choice", "checkboxes", "dropdown"]);
const PLACEHOLDER_TYPES = new Set([
  "short_answer",
  "paragraph",
  "number",
  "phone",
  "dropdown",
  "date",
  "time",
]);

function stopCardClick(event) {
  event.stopPropagation();
}

function OptionEditor({ values, onChange }) {
  return (
    <div className="builder-option-editor">
      {values.map((value, index) => (
        <div className="builder-option-row" key={`option-${index}`}>
          <input
            type="text"
            value={value}
            onClick={stopCardClick}
            onChange={(event) =>
              onChange(values.map((item, itemIndex) => (itemIndex === index ? event.target.value : item)))
            }
          />
          <button
            type="button"
            className="builder-option-remove"
            title="Remove option"
            onClick={(event) => {
              event.stopPropagation();
              onChange(values.filter((_, itemIndex) => itemIndex !== index));
            }}
            disabled={values.length === 1}
          >
            <i className="bi bi-x"></i>
          </button>
        </div>
      ))}
      <button
        type="button"
        className="secondary-button"
        onClick={(event) => {
          event.stopPropagation();
          onChange([...values, `Option ${values.length + 1}`]);
        }}
      >
        Add option
      </button>
    </div>
  );
}

function FieldPreview({ field }) {
  if (field.type === "paragraph") {
    return <textarea readOnly placeholder={field.placeholder || "Enter text"} />;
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

function FieldEditor({ field, selected, onChange, onImageError }) {
  return (
    <div className="builder-field-editor">
      <input
        className="builder-inline-label"
        value={field.label}
        onClick={stopCardClick}
        onChange={(event) => onChange({ label: event.target.value })}
        placeholder={isDisplayField(field) ? "Caption" : "Question"}
      />
      <input
        className="builder-inline-help"
        value={field.helpText}
        onClick={stopCardClick}
        onChange={(event) => onChange({ helpText: event.target.value })}
        placeholder="Help text"
      />

      {field.type === "image" ? (
        <div className="builder-image-preview">
          <FormImage field={field} resizable={selected} onResize={onChange} />
          <label className="builder-image-upload">
            {field.imageSrc ? "Replace image" : "Upload image or map"}
            <input
              type="file"
              accept="image/*"
              onClick={stopCardClick}
              onChange={async (event) => {
                const file = event.target.files?.[0];
                event.target.value = "";
                if (!file) return;
                try {
                  const imageSrc = await readFormImage(file);
                  onChange({ imageSrc });
                } catch (err) {
                  onImageError(err.message);
                }
              }}
            />
          </label>
          <div className="builder-inline-settings">
            <label>
              Width (%)
              <input
                type="number"
                min="20"
                max="100"
                value={field.imageWidth}
                onClick={stopCardClick}
                onChange={(event) =>
                  onChange({
                    imageWidth: Math.min(100, Math.max(20, Number(event.target.value) || 100)),
                  })
                }
              />
            </label>
            <label>
              Height (px)
              <input
                type="number"
                min="0"
                max="900"
                value={field.imageHeight}
                onClick={stopCardClick}
                onChange={(event) =>
                  onChange({
                    imageHeight: Math.min(900, Math.max(0, Number(event.target.value) || 0)),
                  })
                }
              />
            </label>
          </div>
          <div className="builder-image-align">
            {["left", "center", "right"].map((align) => (
              <button
                type="button"
                key={align}
                className={field.imageAlign === align ? "is-active" : ""}
                onClick={(event) => {
                  event.stopPropagation();
                  onChange({ imageAlign: align });
                }}
              >
                {align}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <>
          {CHOICE_TYPES.has(field.type) ? (
            <OptionEditor
              values={field.options}
              onChange={(options) => onChange({ options })}
            />
          ) : (
            <FieldPreview field={field} />
          )}
          {PLACEHOLDER_TYPES.has(field.type) && (
            <input
              value={field.placeholder}
              onClick={stopCardClick}
              onChange={(event) => onChange({ placeholder: event.target.value })}
              placeholder="Placeholder"
            />
          )}
          {field.type === "rating" && (
            <label className="builder-inline-setting">
              Maximum rating
              <input
                type="number"
                min="3"
                max="10"
                value={field.ratingMax}
                onClick={stopCardClick}
                onChange={(event) => onChange({ ratingMax: event.target.value })}
              />
            </label>
          )}
          {field.type === "linear_scale" && (
            <div className="builder-inline-settings">
              <label>
                From
                <input
                  type="number"
                  value={field.scaleMin}
                  onClick={stopCardClick}
                  onChange={(event) => onChange({ scaleMin: event.target.value })}
                />
              </label>
              <label>
                To
                <input
                  type="number"
                  value={field.scaleMax}
                  onClick={stopCardClick}
                  onChange={(event) => onChange({ scaleMax: event.target.value })}
                />
              </label>
            </div>
          )}
          {field.type === "file_upload" && (
            <input
              value={field.fileTypes}
              onClick={stopCardClick}
              onChange={(event) => onChange({ fileTypes: event.target.value })}
              placeholder="Allowed file types, e.g. pdf, jpg, png"
            />
          )}
          <label className="builder-required-row">
            Required
            <input
              type="checkbox"
              checked={field.required}
              onClick={stopCardClick}
              onChange={(event) => onChange({ required: event.target.checked })}
            />
          </label>
        </>
      )}
    </div>
  );
}

function SortableFieldCard({
  field,
  selected,
  onSelect,
  onRemove,
  onChange,
  onImageError,
}) {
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
      <div>
        <div className="builder-field-card-type">
          {getFieldTypeLabel(field.type)}
          {field.required && !isDisplayField(field) && <span>*</span>}
        </div>
        <FieldEditor
          field={field}
          selected={selected}
          onChange={onChange}
          onImageError={onImageError}
        />
      </div>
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
  const [fieldSearch, setFieldSearch] = useState("");
  const [previewOpen, setPreviewOpen] = useState(false);
  const [loading, setLoading] = useState(isEdit);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 6 } }));
  const activePage = pages[activePageIndex] || pages[0];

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
        label: isDisplayField(field)
          ? field.label.trim()
          : field.label.trim() || getFieldTypeLabel(field.type),
        options: field.options.map((option) => option.trim()).filter(Boolean),
        required: isDisplayField(field) ? false : field.required,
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
      return;
    }
    if (pages.every((page) => page.fields.length === 0)) {
      setError("Add at least one field before publishing.");
      return;
    }
    if (
      pages.some((page) =>
        page.fields.some((field) => isDisplayField(field) && !field.imageSrc),
      )
    ) {
      setError("Upload an image for every Image field before publishing.");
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
          <h2 className="builder-sidebar-title">Add Fields</h2>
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
                        onSelect={() => setSelectedFieldId(field.id)}
                        onRemove={() => {
                          updateActivePageFields((fields) =>
                            fields.filter((item) => item.id !== field.id),
                          );
                          if (selectedFieldId === field.id) setSelectedFieldId("");
                        }}
                        onChange={(patch) => {
                          updateActivePageFields((fields) =>
                            fields.map((item) =>
                              item.id === field.id ? { ...item, ...patch } : item,
                            ),
                          );
                        }}
                        onImageError={(message) => setError(message)}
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
