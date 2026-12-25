// Local mock storage for custom forms.
// Other files in src/api call real backend endpoints.
// Forms stay here until the backend adds /forms APIs.

const STORAGE_KEY = "school_custom_forms";

export const FORM_FIELD_TYPES = [
  { value: "short_answer", label: "Short answer" },
  { value: "paragraph", label: "Paragraph" },
  { value: "multiple_choice", label: "Multiple choice" },
  { value: "checkboxes", label: "Checkboxes" },
  { value: "dropdown", label: "Dropdown" },
  { value: "file_upload", label: "File upload" },
  { value: "linear_scale", label: "Linear scale" },
  { value: "rating", label: "Rating" },
  { value: "multiple_choice_grid", label: "Multiple choice grid" },
  { value: "checkbox_grid", label: "Checkbox grid" },
  { value: "date", label: "Date" },
  { value: "time", label: "Time" },
];

const CHOICE_TYPES = new Set(["multiple_choice", "checkboxes", "dropdown"]);
const GRID_TYPES = new Set(["multiple_choice_grid", "checkbox_grid"]);

export const MOCK_FORMS = [
  {
    id: "mock-form-parent-feedback",
    publicId: "mockfb001",
    title: "Parent feedback",
    description: "Share feedback about school transport.",
    createdAt: "2026-12-20T09:00:00.000Z",
    fields: [
      {
        id: "mock-field-name",
        type: "short_answer",
        label: "Parent name",
        required: true,
      },
      {
        id: "mock-field-rating",
        type: "rating",
        label: "How satisfied are you with the bus service?",
        required: true,
        ratingMax: 5,
      },
      {
        id: "mock-field-comments",
        type: "paragraph",
        label: "Additional comments",
        required: false,
      },
    ],
  },
  {
    id: "mock-form-trip-issue",
    publicId: "mockfb002",
    title: "Trip issue report",
    description: "Report a delay, missed stop, or bus issue.",
    createdAt: "2026-12-22T11:30:00.000Z",
    fields: [
      {
        id: "mock-field-route",
        type: "dropdown",
        label: "Route",
        required: true,
        options: ["Route A", "Route B", "Route C"],
      },
      {
        id: "mock-field-issue",
        type: "multiple_choice",
        label: "Issue type",
        required: true,
        options: ["Delay", "Missed stop", "Other"],
      },
      {
        id: "mock-field-date",
        type: "date",
        label: "Trip date",
        required: true,
      },
    ],
  },
];

function normalizeField(field) {
  return {
    id: field.id,
    type: field.type,
    label: field.label || "",
    required: Boolean(field.required),
    options: Array.isArray(field.options) ? field.options : [],
    rows: Array.isArray(field.rows) ? field.rows : [],
    columns: Array.isArray(field.columns) ? field.columns : [],
    scaleMin: field.scaleMin ?? field.scale_min ?? 1,
    scaleMax: field.scaleMax ?? field.scale_max ?? 5,
    scaleMinLabel: field.scaleMinLabel || field.scale_min_label || "",
    scaleMaxLabel: field.scaleMaxLabel || field.scale_max_label || "",
    ratingMax: field.ratingMax ?? field.rating_max ?? 5,
    fileTypes: field.fileTypes || field.file_types || "",
    fileMaxSizeMb: field.fileMaxSizeMb ?? field.file_max_size_mb ?? 10,
    fileMaxCount: field.fileMaxCount ?? field.file_max_count ?? 1,
  };
}

function normalizeForm(form) {
  return {
    id: form.id,
    publicId: form.publicId || form.public_id || "",
    title: form.title || "",
    description: form.description || "",
    createdAt: form.createdAt || form.created_at,
    fields: Array.isArray(form.fields) ? form.fields.map(normalizeField) : [],
  };
}

function readStoredForms() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      writeStoredForms(MOCK_FORMS);
      return MOCK_FORMS.map(normalizeForm);
    }

    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.map(normalizeForm) : [];
  } catch {
    return [];
  }
}

function writeStoredForms(forms) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(forms));
}

function createPublicId() {
  return crypto.randomUUID().replace(/-/g, "").slice(0, 10);
}

function notFound(message) {
  const error = new Error(message);
  error.status = 404;
  return error;
}

export function getPublicFormUrl(form) {
  if (!form.publicId) return "";
  return `${window.location.origin}/f/${form.publicId}`;
}

export function createEmptyField(type) {
  return {
    id: crypto.randomUUID(),
    type,
    label: "",
    required: false,
    options: CHOICE_TYPES.has(type) ? ["Option 1"] : [],
    rows: GRID_TYPES.has(type) ? ["Row 1"] : [],
    columns: GRID_TYPES.has(type) ? ["Column 1"] : [],
    scaleMin: 1,
    scaleMax: 5,
    scaleMinLabel: "",
    scaleMaxLabel: "",
    ratingMax: 5,
    fileTypes: "",
    fileMaxSizeMb: 10,
    fileMaxCount: 1,
  };
}

export function getFieldTypeLabel(type) {
  return FORM_FIELD_TYPES.find((item) => item.value === type)?.label || type;
}

export const getForms = async () => readStoredForms();

export const getForm = async (formId) => {
  const form = readStoredForms().find((item) => String(item.id) === String(formId));
  if (!form) throw notFound("Form not found");
  return form;
};

export const createForm = async (form) => {
  const record = normalizeForm({
    id: crypto.randomUUID(),
    publicId: createPublicId(),
    createdAt: new Date().toISOString(),
    title: form.title,
    description: form.description,
    fields: form.fields,
  });
  writeStoredForms([record, ...readStoredForms()]);
  return record;
};

export const updateForm = async (formId, form) => {
  const forms = readStoredForms();
  const index = forms.findIndex((item) => String(item.id) === String(formId));
  if (index === -1) throw notFound("Form not found");

  const record = normalizeForm({
    ...forms[index],
    title: form.title,
    description: form.description,
    fields: form.fields,
  });
  forms[index] = record;
  writeStoredForms(forms);
  return record;
};

export const deleteForm = async (formId) => {
  writeStoredForms(
    readStoredForms().filter((item) => String(item.id) !== String(formId)),
  );
};

export const getPublicForm = async (publicId) => {
  const form = readStoredForms().find(
    (item) => String(item.publicId) === String(publicId),
  );
  if (!form) throw notFound("This form is not available.");
  return form;
};
