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
  verticalListSortingStrategy,
} from "@dnd-kit/sortable";

import BuilderPageTabs from "./BuilderPageTabs.jsx";
import FormFillView from "./FormFillView.jsx";
import SortableCanvasField, {
  CanvasInlineEdit,
} from "./SortableCanvasField.jsx";

import { usePhoneScreen } from "./usePhonePreview.js";

import {
  FORM_FIELD_TYPES,
  createEmptyField,
  configureAdmissions,
  createEmptyPage,
  createForm,
  getForm,
  isDisplayField,
  publishForm,
  updateForm,
} from "../../mocks/forms.js";
import {
  DEFAULT_FORM_TITLE,
  FORM_TITLE_PLACEHOLDER,
  getEditableFormTitle,
} from "./formHelpers.js";

function FormBuilder({ formId, onClose, onPublished }) {
  const [savedFormId, setSavedFormId] = useState(formId);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [isAdmissions, setIsAdmissions] = useState(false);

  const [pages, setPages] = useState([createEmptyPage()]);
  const [activePageIndex, setActivePageIndex] = useState(0);
  const [selectedFieldId, setSelectedFieldId] = useState("");
  const [fieldSearch, setFieldSearch] = useState("");
  const [previewOpen, setPreviewOpen] = useState(false);

  const [loading, setLoading] = useState(Boolean(formId));
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const isPhoneScreen = usePhoneScreen();
  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 6 } }),
  );

  useEffect(() => {
    if (!formId) return undefined;
    let isMounted = true;
    setLoading(true);
    getForm(formId)
      .then((form) => {
        if (!isMounted) return;
        setSavedFormId(form.id);
        setTitle(getEditableFormTitle(form.title));
        setDescription(form.description || "");
        setIsAdmissions(Boolean(form.isAdmissions));
        setPages(
          configureAdmissions(
            form.pages?.length ? form.pages : [createEmptyPage()],
            form.isAdmissions,
          ),
        );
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

  const activeViewMode = isPhoneScreen ? "mobile" : "desktop";
  const activePage = pages[activePageIndex] || pages[0];

  const questionNumbers = useMemo(() => {
    const numbers = {};
    let nextNumber = 1;
    pages.forEach((page) => {
      page.fields.forEach((field) => {
        if (!isDisplayField(field)) {
          numbers[field.id] = nextNumber;
          nextNumber += 1;
        }
      });
    });
    return numbers;
  }, [pages]);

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

  const buildPayload = ({ fallbackTitle = false } = {}) => {
    const normalizedPages = pages.map((page) => ({
      ...page,
      fields: page.fields.map((field) => ({
        ...field,
        label: field.label.trim(),
        options: field.options.map((option) => option.trim()).filter(Boolean),
        required: isDisplayField(field) ? false : field.required,
      })),
    }));
    const filledPages = normalizedPages.filter(
      (page) => page.fields.length > 0,
    );
    const nextTitle = getEditableFormTitle(title);
    const previewPages =
      filledPages.length > 0
        ? normalizedPages.filter(
            (page, index) => index === 0 || page.fields.length > 0,
          )
        : normalizedPages;

    return {
      title: nextTitle || (fallbackTitle ? DEFAULT_FORM_TITLE : ""),
      description: description.trim(),
      isAdmissions,
      pages: previewPages,
    };
  };

  const hasDraftContent = () =>
    Boolean(savedFormId) ||
    Boolean(title.trim()) ||
    Boolean(description.trim()) ||
    pages.some((page) => page.fields.length > 0);

  const persistDraft = async () => {
    const data = buildPayload();
    if (savedFormId) return updateForm(savedFormId, data);
    const created = await createForm({ ...data, published: false });
    setSavedFormId(created.id);
    return created;
  };

  // Page and field changes
  const updateActivePageFields = (updater) => {
    setPages((prev) =>
      prev.map((page, index) =>
        index === activePageIndex
          ? { ...page, fields: updater(page.fields) }
          : page,
      ),
    );
  };

  const handleAdmissionsToggle = () => {
    setPages(configureAdmissions(pages, !isAdmissions));
    setIsAdmissions(!isAdmissions);
    setActivePageIndex(0);
    setSelectedFieldId("");
  };

  const handleSelectPage = (index) => {
    setActivePageIndex(index);
    setSelectedFieldId("");
  };

  const handleRemoveField = (field) => {
    updateActivePageFields((fields) =>
      fields.filter((item) => item.id !== field.id),
    );
    if (selectedFieldId === field.id) setSelectedFieldId("");
  };

  const handleFieldChange = (patch, field) => {
    updateActivePageFields((fields) =>
      fields.map((item) =>
        item.id === field.id ? { ...item, ...patch } : item,
      ),
    );
  };

  const handleAddPage = () => {
    setPages((prev) => [...prev, createEmptyPage()]);
    setActivePageIndex(pages.length);
    setSelectedFieldId("");
  };

  const handleAddField = (type) => {
    const field = createEmptyField(type);
    updateActivePageFields((fields) => [...fields, field]);
    setSelectedFieldId("");
  };

  const handleRemovePage = (indexToRemove) => {
    if (pages.length <= 1) return;
    const remaining = pages.filter((_, index) => index !== indexToRemove);
    const standard = pages[indexToRemove].fields.filter(
      (field) => field.admissionKey,
    );
    setPages(
      remaining.map((page, index) =>
        index ? page : { ...page, fields: [...standard, ...page.fields] },
      ),
    );
    setActivePageIndex((prev) => {
      if (indexToRemove < prev) return prev - 1;
      if (indexToRemove === prev)
        return Math.max(0, Math.min(prev, pages.length - 2));
      return prev;
    });
    setSelectedFieldId("");
  };

  const handleDragEnd = ({ active, over }) => {
    if (!over || active.id === over.id) return;
    updateActivePageFields((fields) => {
      const oldIndex = fields.findIndex((field) => field.id === active.id);
      const newIndex = fields.findIndex((field) => field.id === over.id);
      return arrayMove(fields, oldIndex, newIndex);
    });
  };

  // Save and publish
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
    if (!getEditableFormTitle(title)) {
      setError("Form title is required.");
      return;
    }
    if (
      isAdmissions &&
      pages.some((page) =>
        page.fields.some(
          (field) =>
            field.admissionKey &&
            (!field.label.trim() ||
              (field.type === "dropdown" &&
                !field.options.some((option) => option.trim()))),
        ),
      )
    ) {
      setError("Add a label and available options for each Admissions field.");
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
      const published = await publishForm(draft.id, buildPayload());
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
      {error && (
        <div className="form-builder-error" role="alert">
          <i className="bi bi-exclamation-circle" aria-hidden="true"></i>
          <span>{error}</span>
          <button
            type="button"
            className="form-builder-error-close"
            aria-label="Dismiss"
            onClick={() => setError("")}
          >
            <i className="bi bi-x"></i>
          </button>
        </div>
      )}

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
                    onClick={() => handleAddField(item.value)}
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
            <button
              type="button"
              className="form-builder-back"
              onClick={handleClose}
              disabled={saving}
              aria-label="Back"
            >
              <i className="bi bi-arrow-left"></i>
            </button>
            <button
              type="button"
              role="switch"
              aria-checked={isAdmissions}
              className={`builder-admissions-toggle${
                isAdmissions ? " is-active" : ""
              }`}
              onClick={handleAdmissionsToggle}
            >
              <span className="builder-admissions-switch" aria-hidden="true">
                <span className="builder-admissions-thumb" />
              </span>
              <span>Admissions</span>
            </button>
            <div className="builder-page-bar-actions">
              <button
                type="button"
                className="secondary-button"
                onClick={() => setPreviewOpen(true)}
              >
                <i className="bi bi-eye"></i>
                Preview
              </button>
              <button
                type="button"
                className="primary-button"
                onClick={handlePublish}
                disabled={saving}
              >
                <i className="bi bi-send"></i>
                {saving ? "Publishing..." : "Publish"}
              </button>
            </div>
          </div>

          <BuilderPageTabs
            pages={pages}
            activePageIndex={activePageIndex}
            onSelectPage={handleSelectPage}
            onAddPage={handleAddPage}
            onRemovePage={handleRemovePage}
          />

          <div className="builder-canvas-card">
            <div className="builder-canvas-body">
              <div
                className={`public-form-page is-builder-canvas${
                  activeViewMode === "mobile" ? " is-mobile-view" : ""
                }`}
                onClick={() => setSelectedFieldId("")}
              >
                <div
                  className={`question-step is-page-stack${
                    activePage.fields.length === 1 ? " is-single-field" : ""
                  }`}
                >
                  {activePageIndex === 0 && (
                    <div
                      className="page-form-header"
                      onClick={(event) => event.stopPropagation()}
                    >
                      <CanvasInlineEdit
                        value={getEditableFormTitle(title)}
                        placeholder={FORM_TITLE_PLACEHOLDER}
                        className="page-form-title builder-canvas-heading"
                        displayClassName="page-form-title"
                        selected
                        onChange={setTitle}
                      />
                      <CanvasInlineEdit
                        value={description}
                        placeholder="Form description"
                        className="page-form-description builder-canvas-help"
                        displayClassName="page-form-description"
                        selected
                        onChange={setDescription}
                      />
                    </div>
                  )}
                  {activePage.fields.length === 0 ? (
                    <div className="builder-empty-canvas">
                      <p>This page is blank. Add a field to show it here.</p>
                    </div>
                  ) : (
                    <DndContext
                      sensors={sensors}
                      collisionDetection={closestCenter}
                      onDragEnd={handleDragEnd}
                    >
                      <SortableContext
                        items={activePage.fields.map((field) => field.id)}
                        strategy={verticalListSortingStrategy}
                      >
                        <div className="page-field-list">
                          {activePage.fields.map((field) => (
                            <SortableCanvasField
                              key={field.id}
                              field={field}
                              questionNumber={questionNumbers[field.id]}
                              selected={field.id === selectedFieldId}
                              onSelect={() => setSelectedFieldId(field.id)}
                              onRemove={() => handleRemoveField(field)}
                              onChange={(patch) =>
                                handleFieldChange(patch, field)
                              }
                              onImageError={(message) => setError(message)}
                            />
                          ))}
                        </div>
                      </SortableContext>
                    </DndContext>
                  )}

                  <div
                    className="question-actions-bar"
                    onClick={(event) => event.stopPropagation()}
                  >
                    <button
                      type="button"
                      className="hero-register-btn"
                      onClick={handleAddPage}
                    >
                      <span>Next page</span>
                      <i
                        className="bi bi-arrow-right ok-arrow"
                        aria-hidden="true"
                      ></i>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>

      {previewOpen && (
        <div className="builder-preview-overlay">
          <FormFillView
            form={buildPayload({ fallbackTitle: true })}
            preview
            onClose={() => setPreviewOpen(false)}
            onSubmit={async () => {}}
          />
        </div>
      )}
    </div>
  );
}

export default FormBuilder;
