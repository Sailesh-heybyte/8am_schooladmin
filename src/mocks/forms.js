// Local mock storage for custom forms.
// Other files in src/api call real backend endpoints.
// Forms stay here until the backend adds /forms APIs.

const STORAGE_KEY = "school_custom_forms";
const ADMISSIONS_SEED_KEY = "school_admissions_mock_seeded_v1";

export const academicYears = [0, 1, 2].map((offset) => {
  const year = new Date().getFullYear() + offset;
  return year + "–" + String(year + 1).slice(-2);
});

export const FORM_FIELD_TYPES = [
  {
    value: "short_answer",
    label: "Text Input",
    group: "Basic Fields",
    icon: "bi-input-cursor-text",
  },
  {
    value: "paragraph",
    label: "Text Area",
    group: "Basic Fields",
    icon: "bi-textarea-resize",
  },
  { value: "number", label: "Number", group: "Basic Fields", icon: "bi-123" },
  {
    value: "phone",
    label: "Phone",
    group: "Basic Fields",
    icon: "bi-telephone",
  },
  {
    value: "dropdown",
    label: "Dropdown",
    group: "Basic Fields",
    icon: "bi-menu-button-wide",
  },
  {
    value: "multiple_choice",
    label: "Radio Group",
    group: "Basic Fields",
    icon: "bi-ui-radios",
  },
  {
    value: "checkboxes",
    label: "Checkboxes",
    group: "Basic Fields",
    icon: "bi-ui-checks",
  },
  {
    value: "date",
    label: "Date Picker",
    group: "Basic Fields",
    icon: "bi-calendar-event",
  },
  {
    value: "time",
    label: "Time Picker",
    group: "Basic Fields",
    icon: "bi-clock",
  },
  {
    value: "file_upload",
    label: "File Upload",
    group: "Advanced Fields",
    icon: "bi-upload",
  },
  {
    value: "image",
    label: "Image",
    group: "Advanced Fields",
    icon: "bi-image",
  },
  {
    value: "rating",
    label: "Rating",
    group: "Advanced Fields",
    icon: "bi-star",
  },
  {
    value: "linear_scale",
    label: "Slider",
    group: "Advanced Fields",
    icon: "bi-sliders",
  },
];

const CHOICE_TYPES = new Set(["multiple_choice", "checkboxes", "dropdown"]);

const MOCK_FORMS = [
  {
    id: "mock-form-parent-feedback",
    publicId: "mockfb001",
    title: "Parent feedback",
    description: "Share feedback about school transport.",
    published: true,
    createdAt: "2026-12-20T09:00:00.000Z",
    pages: [
      {
        id: "mock-page-parent-1",
        fields: [
          {
            id: "mock-field-name",
            type: "short_answer",
            label: "Parent name",
            required: true,
            placeholder: "Type your full name...",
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
            placeholder: "Type your answer here...",
          },
        ],
      },
    ],
  },
  {
    id: "mock-form-trip-issue",
    publicId: "mockfb002",
    title: "Trip issue report",
    description: "Report a delay, missed stop, or bus issue.",
    published: true,
    createdAt: "2026-12-22T11:30:00.000Z",
    pages: [
      {
        id: "mock-page-trip-1",
        fields: [
          {
            id: "mock-field-route",
            type: "dropdown",
            label: "Route",
            required: true,
            options: ["Route A", "Route B", "Route C"],
          },
        ],
      },
      {
        id: "mock-page-trip-2",
        fields: [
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
    ],
  },
];

const MOCK_ADMISSION_FORMS = [
  {
    id: "mock-form-admission-enquiry",
    publicId: "mockadm01",
    title: `Admission Enquiry ${academicYears[1] || academicYears[0]}`,
    description: "Share student and parent details for admission counselling.",
    published: true,
    isAdmissions: true,
    createdAt: "2026-12-10T09:00:00.000Z",
    pages: [
      {
        id: "mock-page-adm-1",
        fields: [
          {
            id: "mock-adm-field-source",
            type: "dropdown",
            label: "How did you hear about us?",
            required: false,
            options: [
              "Google Search",
              "Parent Referral",
              "Instagram / Facebook",
              "School Website",
              "Walk-in / Banner",
            ],
          },
          {
            id: "mock-adm-field-notes",
            type: "paragraph",
            label: "Preferred visit date / questions",
            required: false,
            placeholder: "Type your answer here...",
          },
        ],
      },
    ],
  },
  {
    id: "mock-form-kg-enquiry",
    publicId: "mockadm02",
    title: "Pre-Primary & Kindergarten Enquiry",
    description: "Enquire for Nursery, LKG and UKG seats.",
    published: true,
    isAdmissions: true,
    createdAt: "2026-12-14T10:30:00.000Z",
    pages: [
      {
        id: "mock-page-kg-1",
        fields: [
          {
            id: "mock-kg-field-transport",
            type: "multiple_choice",
            label: "School transport required?",
            required: false,
            options: ["Yes, school bus", "No, self pickup"],
          },
        ],
      },
    ],
  },
];

function normalizeField(field) {
  return {
    id: field.id,
    admissionKey: field.admissionKey,
    autoAdmission: field.autoAdmission,
    type: field.type,
    label: field.label || "",
    placeholder:
      field.placeholder && field.placeholder !== "12-digit mobile number"
        ? field.placeholder
        : getDefaultPlaceholder(field.type),
    helpText: field.helpText || "",
    required: Boolean(field.required),
    options: Array.isArray(field.options) ? field.options : [],
    scaleMin: field.scaleMin ?? 1,
    scaleMax: field.scaleMax ?? 5,
    ratingMax: field.ratingMax ?? 5,
    fileTypes: field.fileTypes || "",
    fileMaxSizeMb: field.fileMaxSizeMb ?? 10,
    fileMaxCount: field.fileMaxCount ?? 1,
    imageSrc: field.imageSrc || "",
    imageWidth: field.imageWidth ?? 100,
    imageHeight: field.imageHeight ?? 0,
    imageAlign: field.imageAlign || "center",
  };
}

function normalizePage(page, index) {
  return {
    id: page.id || `page-${index + 1}`,
    fields: Array.isArray(page.fields) ? page.fields.map(normalizeField) : [],
  };
}

function getFormFields(form) {
  return Array.isArray(form?.pages)
    ? form.pages.flatMap((page) => page.fields || [])
    : [];
}

export function isDisplayField(field) {
  return field?.type === "image";
}

export function getAnswerFields(form) {
  return getFormFields(form).filter((field) => !isDisplayField(field));
}

function normalizeForm(form) {
  const pages =
    Array.isArray(form.pages) && form.pages.length > 0
      ? form.pages.map(normalizePage)
      : [
          {
            id: "page-1",
            fields: Array.isArray(form.fields)
              ? form.fields.map(normalizeField)
              : [],
          },
        ];

  return {
    id: form.id,
    publicId: form.publicId || "",
    title: form.title || "",
    description: form.description || "",
    published: form.published === undefined ? true : Boolean(form.published),
    isAdmissions: Boolean(form.isAdmissions),
    createdAt: form.createdAt,
    pages: form.isAdmissions
      ? configureAdmissions(pages, true, form.id)
      : pages,
  };
}

function readStoredForms() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      const initial = [...MOCK_ADMISSION_FORMS, ...MOCK_FORMS].map(
        normalizeForm,
      );
      writeStoredForms(initial);
      localStorage.setItem(ADMISSIONS_SEED_KEY, "1");
      return initial;
    }

    const parsed = JSON.parse(raw);
    const list = Array.isArray(parsed) ? parsed : [];
    if (!localStorage.getItem(ADMISSIONS_SEED_KEY)) {
      const existingIds = new Set(list.map((item) => String(item.id)));
      const additions = MOCK_ADMISSION_FORMS.filter(
        (item) => !existingIds.has(String(item.id)),
      );
      const merged = [...additions, ...list].map(normalizeForm);
      writeStoredForms(merged);
      localStorage.setItem(ADMISSIONS_SEED_KEY, "1");
      return merged;
    }

    return list.map(normalizeForm);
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
  if (!form?.published || !form.publicId) return "";
  return `${window.location.origin}/f/${form.publicId}`;
}

export function getDefaultPlaceholder(type) {
  if (type === "phone") return "10-digit mobile number";
  if (type === "date" || type === "time" || type === "dropdown") return "";
  return "Type your answer here...";
}

export function createEmptyField(type) {
  return {
    id: crypto.randomUUID(),
    type,
    label: "",
    placeholder: getDefaultPlaceholder(type),
    helpText: "",
    required: false,
    options: CHOICE_TYPES.has(type) ? ["Option 1"] : [],
    scaleMin: 1,
    scaleMax: 5,
    ratingMax: 5,
    fileTypes: "",
    fileMaxSizeMb: 10,
    fileMaxCount: 1,
    imageSrc: "",
    imageWidth: 100,
    imageHeight: 0,
    imageAlign: "center",
  };
}

export function createEmptyPage() {
  return {
    id: crypto.randomUUID(),
    fields: [],
  };
}

export const getForms = async () => readStoredForms();

export const getForm = async (formId) => {
  const form = readStoredForms().find(
    (item) => String(item.id) === String(formId),
  );
  if (!form) throw notFound("Form not found");
  return form;
};

export const createForm = async (form) => {
  const record = normalizeForm({
    id: crypto.randomUUID(),
    publicId: createPublicId(),
    createdAt: new Date().toISOString(),
    published: Boolean(form.published),
    isAdmissions: Boolean(form.isAdmissions),
    title: form.title,
    description: form.description,
    pages: form.pages,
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
    published: form.published ?? forms[index].published,
    isAdmissions:
      form.isAdmissions === undefined
        ? forms[index].isAdmissions
        : Boolean(form.isAdmissions),
    pages: form.pages,
  });
  forms[index] = record;
  writeStoredForms(forms);
  return record;
};

export const publishForm = async (formId, form) =>
  updateForm(formId, { ...form, published: true });

export const deleteForm = async (formId) => {
  writeStoredForms(
    readStoredForms().filter((item) => String(item.id) !== String(formId)),
  );
};

export const getPublicForm = async (publicId) => {
  const form = readStoredForms().find(
    (item) => String(item.publicId) === String(publicId),
  );
  if (!form || !form.published) throw notFound("This form is not available.");
  return form;
};

const admissionGrades = [
  "Nursery",
  "LKG",
  "UKG",
  ...Array.from({ length: 12 }, (_, i) => "Class " + (i + 1)),
];
const admissionFields = [
  ["student", "Student Name"],
  ["parent", "Parent Name"],
  ["phone", "Phone Number", "phone"],
  ["email", "Email"],
  ["grade", "Applying Class", "dropdown", admissionGrades],
  ["year", "Academic Year", "dropdown", academicYears],
  ["area", "Area"],
];

export function configureAdmissions(pages, enabled, formId) {
  const used = new Set();
  const result = pages.map((page) => ({
    ...page,
    fields: page.fields.flatMap((field) => {
      if (!enabled) {
        if (field.autoAdmission) return [];
        return [{ ...field, admissionKey: undefined }];
      }
      const match = admissionFields.find(
        ([key, label, type = "short_answer"]) =>
          field.admissionKey === key ||
          (type === field.type &&
            field.label.trim().toLowerCase() === label.toLowerCase()),
      );
      if (!match || used.has(match[0])) return [field];
      used.add(match[0]);
      return [{ ...field, admissionKey: match[0] }];
    }),
  }));
  if (enabled) {
    const missing = admissionFields.filter(([key]) => !used.has(key));
    result[0].fields.unshift(
      ...missing.map(([key, label, type = "short_answer", options = []]) => ({
        ...createEmptyField(type),
        ...(formId ? { id: formId + "-admission-" + key } : {}),
        label,
        options,
        admissionKey: key,
        autoAdmission: true,
        placeholder:
          key === "email" ? "name@example.com" : getDefaultPlaceholder(type),
        required: !["area", "email"].includes(key),
      })),
    );
  }
  return result;
}
