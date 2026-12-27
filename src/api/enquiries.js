import { apiCall } from "./client.js";
import { toYmd } from "../screens/FormResponses/responseHelpers.js";

const useApi = import.meta.env.VITE_ADMISSIONS_API_ENABLED === "true";

export const ENQUIRY_STATUSES = [
  { value: "dead", label: "Dead Lead", shortLabel: "Dead" },
  { value: "cold", label: "Cold Lead", shortLabel: "Cold" },
  { value: "hot", label: "Hot Lead", shortLabel: "Hot" },
];

export function normalizeEnquiryStatus(value) {
  const raw = String(value || "")
    .trim()
    .toLowerCase();
  if (raw === "dead" || raw === "dead lead") return "dead";
  if (raw === "hot" || raw === "hot lead") return "hot";
  return "cold";
}

export function enquiryStatusLabel(value) {
  const normalized = normalizeEnquiryStatus(value);
  return (
    ENQUIRY_STATUSES.find((item) => item.value === normalized)?.label ||
    "Cold Lead"
  );
}

function toAnswersList(item) {
  if (Array.isArray(item.answers)) {
    return item.answers.map((entry) =>
      Array.isArray(entry)
        ? [entry[0], entry[1] ?? ""]
        : [entry?.label || "Question", entry?.value ?? ""],
    );
  }
  if (item.answers && typeof item.answers === "object") {
    return Object.entries(item.answers);
  }
  return [
    ["Student Name", item.student_name ?? item.student ?? ""],
    ["Parent Name", item.parent_name ?? item.parent ?? ""],
    ["Phone Number", item.phone ?? item.phone_number ?? ""],
    ["Email", item.email ?? ""],
    ["Applying Class", item.applying_class ?? item.grade ?? ""],
    ["Academic Year", item.academic_year ?? item.year ?? ""],
    ["Area", item.area ?? item.address ?? ""],
    ...(item.notes ? [["Notes", item.notes]] : []),
  ];
}

export function toUiEnquiry(item) {
  const submittedAt =
    item.submittedAt || item.submitted_at || item.created_at || "";
  return {
    id: item.id,
    student: item.student || item.student_name || "Unnamed student",
    parent: item.parent || item.parent_name || "",
    phone: item.phone || item.phone_number || "",
    email: item.email || "",
    grade: item.grade || item.applying_class || "",
    year: item.year || item.academic_year || "",
    area: item.area || item.address || "",
    source: item.source || "Website",
    form: item.form || item.form_title || item.source || "Enquiry",
    status: normalizeEnquiryStatus(item.status),
    submittedAt,
    received: item.received || toYmd(submittedAt),
    answers: toAnswersList(item),
  };
}

export async function getEnquiries(params = {}, signal) {
  if (!useApi) {
    const { getMockEnquiries } = await import("../mocks/admissions.js");
    return getMockEnquiries(params).map(toUiEnquiry);
  }

  const query = new URLSearchParams();
  if (params.source && params.source !== "all") {
    query.set("source", params.source);
  }
  if (params.status && params.status !== "all") {
    query.set("status", params.status);
  }
  if (params.search) {
    query.set("search", params.search);
  }

  const path = `/admissions/enquiries${query.size ? `?${query}` : ""}`;
  const data = await apiCall(path, { signal, cache: "no-store" });
  const list = Array.isArray(data) ? data : data?.enquiries || data?.results || [];
  return list.map(toUiEnquiry);
}

export async function updateEnquiryStatus(id, status, signal) {
  const normalized = normalizeEnquiryStatus(status);

  if (!useApi) {
    const { updateMockEnquiryStatus } = await import("../mocks/admissions.js");
    return updateMockEnquiryStatus(id, normalized);
  }

  return apiCall(`/admissions/enquiries/${id}`, {
    method: "PATCH",
    body: { status: normalized },
    signal,
  });
}
