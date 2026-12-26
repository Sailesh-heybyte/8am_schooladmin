// Local mock storage for public form responses.
// Other files in src/api call real backend endpoints.

import { getAnswerFields } from "./forms.js";

const STORAGE_KEY = "school_custom_form_responses";

const MOCK_FORM_RESPONSES = [
  {
    id: "mock-response-parent-01",
    formId: "mock-form-parent-feedback",
    publicId: "mockfb001",
    submittedAt: "2026-12-25T08:15:00.000Z",
    answers: {
      "mock-field-name": "Anita Sharma",
      "mock-field-rating": 5,
      "mock-field-comments": "The morning bus arrived on time today.",
    },
  },
  {
    id: "mock-response-parent-02",
    formId: "mock-form-parent-feedback",
    publicId: "mockfb001",
    submittedAt: "2026-12-25T06:40:00.000Z",
    answers: {
      "mock-field-name": "Rahul Mehta",
      "mock-field-rating": 4,
      "mock-field-comments":
        "Driver was polite. Pickup was a few minutes late.",
    },
  },
  {
    id: "mock-response-parent-03",
    formId: "mock-form-parent-feedback",
    publicId: "mockfb001",
    submittedAt: "2026-12-24T14:20:00.000Z",
    answers: {
      "mock-field-name": "Priya Nair",
      "mock-field-rating": 3,
      "mock-field-comments": "Please share live location more consistently.",
    },
  },
  {
    id: "mock-response-parent-04",
    formId: "mock-form-parent-feedback",
    publicId: "mockfb001",
    submittedAt: "2026-12-24T09:05:00.000Z",
    answers: {
      "mock-field-name": "Suresh Iyer",
      "mock-field-rating": 5,
      "mock-field-comments": "",
    },
  },
  {
    id: "mock-response-parent-05",
    formId: "mock-form-parent-feedback",
    publicId: "mockfb001",
    submittedAt: "2026-12-23T16:50:00.000Z",
    answers: {
      "mock-field-name": "Meera Kapoor",
      "mock-field-rating": 2,
      "mock-field-comments": "The bus skipped our stop yesterday.",
    },
  },
  {
    id: "mock-response-parent-06",
    formId: "mock-form-parent-feedback",
    publicId: "mockfb001",
    submittedAt: "2026-12-23T11:10:00.000Z",
    answers: {
      "mock-field-name": "Vikram Singh",
      "mock-field-rating": 4,
      "mock-field-comments": "Good service overall.",
    },
  },
  {
    id: "mock-response-parent-07",
    formId: "mock-form-parent-feedback",
    publicId: "mockfb001",
    submittedAt: "2026-12-22T18:30:00.000Z",
    answers: {
      "mock-field-name": "Neha Gupta",
      "mock-field-rating": 5,
      "mock-field-comments": "Attendant helped my child board safely.",
    },
  },
  {
    id: "mock-response-parent-08",
    formId: "mock-form-parent-feedback",
    publicId: "mockfb001",
    submittedAt: "2026-12-22T07:45:00.000Z",
    answers: {
      "mock-field-name": "Arjun Patel",
      "mock-field-rating": 3,
      "mock-field-comments": "Need a clearer delay notification.",
    },
  },
  {
    id: "mock-response-parent-09",
    formId: "mock-form-parent-feedback",
    publicId: "mockfb001",
    submittedAt: "2026-12-21T13:00:00.000Z",
    answers: {
      "mock-field-name": "Kavya Reddy",
      "mock-field-rating": 4,
      "mock-field-comments": "Route timing is usually reliable.",
    },
  },
  {
    id: "mock-response-parent-10",
    formId: "mock-form-parent-feedback",
    publicId: "mockfb001",
    submittedAt: "2026-12-20T10:25:00.000Z",
    answers: {
      "mock-field-name": "Imran Khan",
      "mock-field-rating": 1,
      "mock-field-comments": "Bus did not arrive and no update was sent.",
    },
  },
  {
    id: "mock-response-parent-11",
    formId: "mock-form-parent-feedback",
    publicId: "mockfb001",
    submittedAt: "2026-12-19T15:35:00.000Z",
    answers: {
      "mock-field-name": "Divya Joshi",
      "mock-field-rating": 5,
      "mock-field-comments": "Very satisfied with the new stop.",
    },
  },
  {
    id: "mock-response-parent-12",
    formId: "mock-form-parent-feedback",
    publicId: "mockfb001",
    submittedAt: "2026-12-18T08:55:00.000Z",
    answers: {
      "mock-field-name": "Farhan Ali",
      "mock-field-rating": 4,
      "mock-field-comments": "Please keep the same driver on Route B.",
    },
  },
  {
    id: "mock-response-parent-13",
    formId: "mock-form-parent-feedback",
    publicId: "mockfb001",
    submittedAt: "2026-12-17T12:05:00.000Z",
    answers: {
      "mock-field-name": "Sneha Kulkarni",
      "mock-field-rating": 3,
      "mock-field-comments": "Seats were crowded this week.",
    },
  },
  {
    id: "mock-response-parent-14",
    formId: "mock-form-parent-feedback",
    publicId: "mockfb001",
    submittedAt: "2026-12-16T09:40:00.000Z",
    answers: {
      "mock-field-name": "Rohit Verma",
      "mock-field-rating": 5,
      "mock-field-comments": "Thank you for the festival schedule.",
    },
  },
  {
    id: "mock-response-trip-01",
    formId: "mock-form-trip-issue",
    publicId: "mockfb002",
    submittedAt: "2026-12-25T07:20:00.000Z",
    answers: {
      "mock-field-route": "Route A",
      "mock-field-issue": "Delay",
      "mock-field-date": "2026-12-25",
    },
  },
  {
    id: "mock-response-trip-02",
    formId: "mock-form-trip-issue",
    publicId: "mockfb002",
    submittedAt: "2026-12-24T17:10:00.000Z",
    answers: {
      "mock-field-route": "Route B",
      "mock-field-issue": "Missed stop",
      "mock-field-date": "2026-12-24",
    },
  },
  {
    id: "mock-response-trip-03",
    formId: "mock-form-trip-issue",
    publicId: "mockfb002",
    submittedAt: "2026-12-23T08:00:00.000Z",
    answers: {
      "mock-field-route": "Route C",
      "mock-field-issue": "Other",
      "mock-field-date": "2026-12-23",
    },
  },
  {
    id: "mock-response-trip-04",
    formId: "mock-form-trip-issue",
    publicId: "mockfb002",
    submittedAt: "2026-12-21T19:45:00.000Z",
    answers: {
      "mock-field-route": "Route A",
      "mock-field-issue": "Delay",
      "mock-field-date": "2026-12-21",
    },
  },
  {
    id: "mock-response-trip-05",
    formId: "mock-form-trip-issue",
    publicId: "mockfb002",
    submittedAt: "2026-12-18T06:30:00.000Z",
    answers: {
      "mock-field-route": "Route B",
      "mock-field-issue": "Missed stop",
      "mock-field-date": "2026-12-18",
    },
  },
];

function readStoredResponses() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      writeStoredResponses(MOCK_FORM_RESPONSES);
      return MOCK_FORM_RESPONSES.map((item) => ({
        ...item,
        answers: { ...item.answers },
      }));
    }

    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed) || parsed.length === 0) {
      writeStoredResponses(MOCK_FORM_RESPONSES);
      return MOCK_FORM_RESPONSES.map((item) => ({
        ...item,
        answers: { ...item.answers },
      }));
    }
    return parsed;
  } catch {
    return [];
  }
}

function writeStoredResponses(responses) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(responses));
}

function serializeAnswer(value) {
  if (Array.isArray(value)) {
    return value.map((item) =>
      item && typeof item === "object" && item.name
        ? { name: item.name, size: item.size, type: item.type }
        : item,
    );
  }

  return value ?? "";
}

function sortNewestFirst(responses) {
  return [...responses].sort(
    (a, b) =>
      new Date(b.submittedAt).getTime() - new Date(a.submittedAt).getTime(),
  );
}

export const deleteResponsesForForm = async (formId) => {
  writeStoredResponses(
    readStoredResponses().filter(
      (item) => String(item.formId) !== String(formId),
    ),
  );
};

export const submitPublicForm = async (form, values) => {
  const record = {
    id: crypto.randomUUID(),
    formId: form.id,
    admission: form.isAdmissions
      ? {
          title: form.title,
          fields: getAnswerFields(form).map(({ id, label, admissionKey }) => ({
            id,
            label,
            admissionKey,
          })),
        }
      : null,
    publicId: form.publicId,
    submittedAt: new Date().toISOString(),
    answers: Object.fromEntries(
      getAnswerFields(form).map((field) => [
        field.id,
        serializeAnswer(values[field.id]),
      ]),
    ),
  };

  writeStoredResponses([record, ...readStoredResponses()]);
  return record;
};

export const getFormResponses = async (formId) =>
  sortNewestFirst(
    readStoredResponses().filter(
      (item) => String(item.formId) === String(formId),
    ),
  );

export const getResponseCounts = async () => {
  const counts = {};
  readStoredResponses().forEach((item) => {
    const key = String(item.formId);
    counts[key] = (counts[key] || 0) + 1;
  });
  return counts;
};

export function getAdmissionResponses() {
  return sortNewestFirst(readStoredResponses().filter((row) => row.admission));
}
