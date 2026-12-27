// Local mock storage for public form responses.
// Other files in src/api call real backend endpoints.

import { academicYears, getAnswerFields } from "./forms.js";

const STORAGE_KEY = "school_custom_form_responses";
const ADMISSIONS_RESPONSE_SEED_KEY = "school_admissions_responses_seeded_v1";

function isoDaysAgo(daysAgo, hour = 10, minute = 30) {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
}

const DEFAULT_YEAR = academicYears[1] || academicYears[0];

const MOCK_ADMISSION_RESPONSES = [
  {
    id: "mock-adm-resp-01",
    formId: "mock-form-admission-enquiry",
    publicId: "mockadm01",
    submittedAt: isoDaysAgo(0, 11, 15),
    answers: {
      "mock-form-admission-enquiry-admission-student": "Aarav Kulkarni",
      "mock-form-admission-enquiry-admission-parent": "Sneha Kulkarni",
      "mock-form-admission-enquiry-admission-phone": "9849012341",
      "mock-form-admission-enquiry-admission-email": "sneha.k@example.com",
      "mock-form-admission-enquiry-admission-grade": "Class 2",
      "mock-form-admission-enquiry-admission-year": DEFAULT_YEAR,
      "mock-form-admission-enquiry-admission-area": "Madhapur",
      "mock-adm-field-source": "Parent Referral",
      "mock-adm-field-notes": "Would like to visit the campus this Saturday morning.",
    },
  },
  {
    id: "mock-adm-resp-02",
    formId: "mock-form-kg-enquiry",
    publicId: "mockadm02",
    submittedAt: isoDaysAgo(0, 9, 40),
    answers: {
      "mock-form-kg-enquiry-admission-student": "Myra Reddy",
      "mock-form-kg-enquiry-admission-parent": "Karthik Reddy",
      "mock-form-kg-enquiry-admission-phone": "9849012342",
      "mock-form-kg-enquiry-admission-email": "karthik.r@example.com",
      "mock-form-kg-enquiry-admission-grade": "Nursery",
      "mock-form-kg-enquiry-admission-year": DEFAULT_YEAR,
      "mock-form-kg-enquiry-admission-area": "Kondapur",
      "mock-kg-field-transport": "Yes, school bus",
    },
  },
  {
    id: "mock-adm-resp-03",
    formId: "mock-form-admission-enquiry",
    publicId: "mockadm01",
    submittedAt: isoDaysAgo(1, 16, 20),
    answers: {
      "mock-form-admission-enquiry-admission-student": "Vihaan Sharma",
      "mock-form-admission-enquiry-admission-parent": "Rohit Sharma",
      "mock-form-admission-enquiry-admission-phone": "9849012343",
      "mock-form-admission-enquiry-admission-email": "rohit.sharma@example.com",
      "mock-form-admission-enquiry-admission-grade": "Class 5",
      "mock-form-admission-enquiry-admission-year": DEFAULT_YEAR,
      "mock-form-admission-enquiry-admission-area": "Gachibowli",
      "mock-adm-field-source": "Google Search",
      "mock-adm-field-notes": "Looking for CBSE curriculum details and fee structure.",
    },
  },
  {
    id: "mock-adm-resp-04",
    formId: "mock-form-kg-enquiry",
    publicId: "mockadm02",
    submittedAt: isoDaysAgo(1, 12, 5),
    answers: {
      "mock-form-kg-enquiry-admission-student": "Ananya Nair",
      "mock-form-kg-enquiry-admission-parent": "Priya Nair",
      "mock-form-kg-enquiry-admission-phone": "9849012344",
      "mock-form-kg-enquiry-admission-email": "priya.nair@example.com",
      "mock-form-kg-enquiry-admission-grade": "LKG",
      "mock-form-kg-enquiry-admission-year": DEFAULT_YEAR,
      "mock-form-kg-enquiry-admission-area": "Jubilee Hills",
      "mock-kg-field-transport": "No, self pickup",
    },
  },
  {
    id: "mock-adm-resp-05",
    formId: "mock-form-admission-enquiry",
    publicId: "mockadm01",
    submittedAt: isoDaysAgo(2, 14, 50),
    answers: {
      "mock-form-admission-enquiry-admission-student": "Reyansh Patel",
      "mock-form-admission-enquiry-admission-parent": "Meera Patel",
      "mock-form-admission-enquiry-admission-phone": "9849012345",
      "mock-form-admission-enquiry-admission-email": "meera.patel@example.com",
      "mock-form-admission-enquiry-admission-grade": "Class 1",
      "mock-form-admission-enquiry-admission-year": DEFAULT_YEAR,
      "mock-form-admission-enquiry-admission-area": "Manikonda",
      "mock-adm-field-source": "School Website",
      "mock-adm-field-notes": "Interested in mid-day meal and after-school sports.",
    },
  },
  {
    id: "mock-adm-resp-06",
    formId: "mock-form-admission-enquiry",
    publicId: "mockadm01",
    submittedAt: isoDaysAgo(3, 11, 10),
    answers: {
      "mock-form-admission-enquiry-admission-student": "Ira Verma",
      "mock-form-admission-enquiry-admission-parent": "Amit Verma",
      "mock-form-admission-enquiry-admission-phone": "9849012346",
      "mock-form-admission-enquiry-admission-email": "amit.verma@example.com",
      "mock-form-admission-enquiry-admission-grade": "Class 4",
      "mock-form-admission-enquiry-admission-year": DEFAULT_YEAR,
      "mock-form-admission-enquiry-admission-area": "Banjara Hills",
      "mock-adm-field-source": "Instagram / Facebook",
      "mock-adm-field-notes": "Relocating to Hyderabad next month; need transfer admission info.",
    },
  },
  {
    id: "mock-adm-resp-07",
    formId: "mock-form-kg-enquiry",
    publicId: "mockadm02",
    submittedAt: isoDaysAgo(3, 17, 30),
    answers: {
      "mock-form-kg-enquiry-admission-student": "Kabir Mehta",
      "mock-form-kg-enquiry-admission-parent": "Neha Mehta",
      "mock-form-kg-enquiry-admission-phone": "9849012347",
      "mock-form-kg-enquiry-admission-email": "neha.mehta@example.com",
      "mock-form-kg-enquiry-admission-grade": "UKG",
      "mock-form-kg-enquiry-admission-year": DEFAULT_YEAR,
      "mock-form-kg-enquiry-admission-area": "Kukatpally",
      "mock-kg-field-transport": "Yes, school bus",
    },
  },
  {
    id: "mock-adm-resp-08",
    formId: "mock-form-admission-enquiry",
    publicId: "mockadm01",
    submittedAt: isoDaysAgo(4, 10, 0),
    answers: {
      "mock-form-admission-enquiry-admission-student": "Zoya Khan",
      "mock-form-admission-enquiry-admission-parent": "Imran Khan",
      "mock-form-admission-enquiry-admission-phone": "9849012348",
      "mock-form-admission-enquiry-admission-email": "imran.khan@example.com",
      "mock-form-admission-enquiry-admission-grade": "Class 6",
      "mock-form-admission-enquiry-admission-year": DEFAULT_YEAR,
      "mock-form-admission-enquiry-admission-area": "Miyapur",
      "mock-adm-field-source": "Walk-in / Banner",
      "mock-adm-field-notes": "Please share bus route availability for Miyapur.",
    },
  },
  {
    id: "mock-adm-resp-09",
    formId: "mock-form-kg-enquiry",
    publicId: "mockadm02",
    submittedAt: isoDaysAgo(5, 15, 25),
    answers: {
      "mock-form-kg-enquiry-admission-student": "Advait Joshi",
      "mock-form-kg-enquiry-admission-parent": "Divya Joshi",
      "mock-form-kg-enquiry-admission-phone": "9849012349",
      "mock-form-kg-enquiry-admission-email": "divya.joshi@example.com",
      "mock-form-kg-enquiry-admission-grade": "LKG",
      "mock-form-kg-enquiry-admission-year": DEFAULT_YEAR,
      "mock-form-kg-enquiry-admission-area": "Madhapur",
      "mock-kg-field-transport": "Yes, school bus",
    },
  },
  {
    id: "mock-adm-resp-10",
    formId: "mock-form-admission-enquiry",
    publicId: "mockadm01",
    submittedAt: isoDaysAgo(6, 13, 15),
    answers: {
      "mock-form-admission-enquiry-admission-student": "Diya Iyer",
      "mock-form-admission-enquiry-admission-parent": "Suresh Iyer",
      "mock-form-admission-enquiry-admission-phone": "9849012350",
      "mock-form-admission-enquiry-admission-email": "suresh.iyer@example.com",
      "mock-form-admission-enquiry-admission-grade": "Class 3",
      "mock-form-admission-enquiry-admission-year": DEFAULT_YEAR,
      "mock-form-admission-enquiry-admission-area": "Kondapur",
      "mock-adm-field-source": "Parent Referral",
      "mock-adm-field-notes": "Sibling discount enquiry.",
    },
  },
  {
    id: "mock-adm-resp-11",
    formId: "mock-form-admission-enquiry",
    publicId: "mockadm01",
    submittedAt: isoDaysAgo(10, 11, 45),
    answers: {
      "mock-form-admission-enquiry-admission-student": "Arnav Bose",
      "mock-form-admission-enquiry-admission-parent": "Ritu Bose",
      "mock-form-admission-enquiry-admission-phone": "9849012351",
      "mock-form-admission-enquiry-admission-email": "ritu.bose@example.com",
      "mock-form-admission-enquiry-admission-grade": "Class 8",
      "mock-form-admission-enquiry-admission-year": DEFAULT_YEAR,
      "mock-form-admission-enquiry-admission-area": "Gachibowli",
      "mock-adm-field-source": "Google Search",
      "mock-adm-field-notes": "Asking about robotics & coding labs.",
    },
  },
  {
    id: "mock-adm-resp-12",
    formId: "mock-form-kg-enquiry",
    publicId: "mockadm02",
    submittedAt: isoDaysAgo(12, 10, 10),
    answers: {
      "mock-form-kg-enquiry-admission-student": "Saanvi Rao",
      "mock-form-kg-enquiry-admission-parent": "Kavya Rao",
      "mock-form-kg-enquiry-admission-phone": "9849012352",
      "mock-form-kg-enquiry-admission-email": "kavya.rao@example.com",
      "mock-form-kg-enquiry-admission-grade": "Nursery",
      "mock-form-kg-enquiry-admission-year": DEFAULT_YEAR,
      "mock-form-kg-enquiry-admission-area": "Manikonda",
      "mock-kg-field-transport": "No, self pickup",
    },
  },
];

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
      const initial = [...MOCK_ADMISSION_RESPONSES, ...MOCK_FORM_RESPONSES];
      writeStoredResponses(initial);
      localStorage.setItem(ADMISSIONS_RESPONSE_SEED_KEY, "1");
      return initial.map((item) => ({
        ...item,
        answers: { ...item.answers },
      }));
    }

    const parsed = JSON.parse(raw);
    const list = Array.isArray(parsed) ? parsed : [];
    if (list.length === 0) {
      const initial = [...MOCK_ADMISSION_RESPONSES, ...MOCK_FORM_RESPONSES];
      writeStoredResponses(initial);
      localStorage.setItem(ADMISSIONS_RESPONSE_SEED_KEY, "1");
      return initial.map((item) => ({
        ...item,
        answers: { ...item.answers },
      }));
    }

    if (!localStorage.getItem(ADMISSIONS_RESPONSE_SEED_KEY)) {
      const existingIds = new Set(list.map((item) => String(item.id)));
      const additions = MOCK_ADMISSION_RESPONSES.filter(
        (item) => !existingIds.has(String(item.id)),
      );
      const merged = [...additions, ...list];
      writeStoredResponses(merged);
      localStorage.setItem(ADMISSIONS_RESPONSE_SEED_KEY, "1");
      return merged;
    }

    return list;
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

export const getAllFormResponses = async () =>
  sortNewestFirst(readStoredResponses());

export function getAdmissionResponses() {
  return sortNewestFirst(readStoredResponses().filter((row) => row.admission));
}
