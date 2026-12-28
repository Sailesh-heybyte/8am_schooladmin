import { academicYears } from "./forms.js";
import { toYmd } from "../screens/FormResponses/responseHelpers.js";

const STATUS_STORAGE_KEY = "8am.admissions.enquiry_status.v1";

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

function toUiEnquiry(item) {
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
const DEFAULT_YEAR = academicYears[1] || academicYears[0];

export function enquiryDay(daysAgo) {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return date.toLocaleDateString("sv-SE");
}

function isoDaysAgo(daysAgo, hour = 10, minute = 30) {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  date.setHours(hour, minute, 0, 0);
  return date.toISOString();
}

const MOCK_ENQUIRIES = [
  {
    id: "enq-101",
    student: "Aarav Kulkarni",
    parent: "Sneha Kulkarni",
    phone: "9849012341",
    email: "sneha.k@example.com",
    grade: "Class 2",
    year: DEFAULT_YEAR,
    area: "Madhapur",
    source: "Admission Form",
    form: `Admission Enquiry ${DEFAULT_YEAR}`,
    status: "hot",
    submittedAt: isoDaysAgo(0, 11, 15),
    notes: "Requested campus tour this Saturday morning.",
  },
  {
    id: "enq-102",
    student: "Myra Reddy",
    parent: "Karthik Reddy",
    phone: "9849012342",
    email: "karthik.r@example.com",
    grade: "Nursery",
    year: DEFAULT_YEAR,
    area: "Kondapur",
    source: "Website",
    form: "Pre-Primary & Kindergarten Enquiry",
    status: "hot",
    submittedAt: isoDaysAgo(0, 9, 40),
    notes: "Enquired about bus route & daycare option.",
  },
  {
    id: "enq-103",
    student: "Vihaan Sharma",
    parent: "Rohit Sharma",
    phone: "9849012343",
    email: "rohit.sharma@example.com",
    grade: "Class 5",
    year: DEFAULT_YEAR,
    area: "Gachibowli",
    source: "Walk-in",
    form: "Front Desk Walk-in",
    status: "cold",
    submittedAt: isoDaysAgo(1, 16, 20),
    notes: "Collected prospectus and CBSE curriculum sheet.",
  },
  {
    id: "enq-104",
    student: "Ananya Nair",
    parent: "Priya Nair",
    phone: "9849012344",
    email: "priya.nair@example.com",
    grade: "LKG",
    year: DEFAULT_YEAR,
    area: "Jubilee Hills",
    source: "Referral",
    form: "Parent Referral",
    status: "hot",
    submittedAt: isoDaysAgo(1, 12, 5),
    notes: "Referred by Kabir Ali's parent; ready for interaction.",
  },
  {
    id: "enq-105",
    student: "Reyansh Patel",
    parent: "Meera Patel",
    phone: "9849012345",
    email: "meera.patel@example.com",
    grade: "Class 1",
    year: DEFAULT_YEAR,
    area: "Manikonda",
    source: "WhatsApp",
    form: "WhatsApp Enquiry",
    status: "cold",
    submittedAt: isoDaysAgo(2, 14, 50),
    notes: "Asked for fee breakup on WhatsApp.",
  },
  {
    id: "enq-106",
    student: "Ira Verma",
    parent: "Amit Verma",
    phone: "9849012346",
    email: "amit.verma@example.com",
    grade: "Class 4",
    year: DEFAULT_YEAR,
    area: "Banjara Hills",
    source: "Admission Form",
    form: `Admission Enquiry ${DEFAULT_YEAR}`,
    status: "cold",
    submittedAt: isoDaysAgo(3, 11, 10),
    notes: "Relocating to Hyderabad next month.",
  },
  {
    id: "enq-107",
    student: "Kabir Mehta",
    parent: "Neha Mehta",
    phone: "9849012347",
    email: "neha.mehta@example.com",
    grade: "UKG",
    year: DEFAULT_YEAR,
    area: "Kukatpally",
    source: "Website",
    form: "Pre-Primary & Kindergarten Enquiry",
    status: "dead",
    submittedAt: isoDaysAgo(3, 17, 30),
    notes: "Joined a school closer to residence.",
  },
  {
    id: "enq-108",
    student: "Zoya Khan",
    parent: "Imran Khan",
    phone: "9849012348",
    email: "imran.khan@example.com",
    grade: "Class 6",
    year: DEFAULT_YEAR,
    area: "Miyapur",
    source: "Walk-in",
    form: "Front Desk Walk-in",
    status: "hot",
    submittedAt: isoDaysAgo(4, 10, 0),
    notes: "Seeking immediate transfer certificate admission.",
  },
  {
    id: "enq-109",
    student: "Advait Joshi",
    parent: "Divya Joshi",
    phone: "9849012349",
    email: "divya.joshi@example.com",
    grade: "LKG",
    year: DEFAULT_YEAR,
    area: "Madhapur",
    source: "Instagram",
    form: "Instagram Campaign",
    status: "cold",
    submittedAt: isoDaysAgo(5, 15, 25),
    notes: "Requested callback after 5 pm.",
  },
  {
    id: "enq-110",
    student: "Diya Iyer",
    parent: "Suresh Iyer",
    phone: "9849012350",
    email: "suresh.iyer@example.com",
    grade: "Class 3",
    year: DEFAULT_YEAR,
    area: "Kondapur",
    source: "Referral",
    form: "Parent Referral",
    status: "dead",
    submittedAt: isoDaysAgo(6, 13, 15),
    notes: "Postponed relocation plans to next year.",
  },
  {
    id: "enq-111",
    student: "Arnav Bose",
    parent: "Ritu Bose",
    phone: "9849012351",
    email: "ritu.bose@example.com",
    grade: "Class 8",
    year: DEFAULT_YEAR,
    area: "Gachibowli",
    source: "Admission Form",
    form: `Admission Enquiry ${DEFAULT_YEAR}`,
    status: "cold",
    submittedAt: isoDaysAgo(10, 11, 45),
    notes: "Asked about robotics and coding labs.",
  },
  {
    id: "enq-112",
    student: "Saanvi Rao",
    parent: "Kavya Rao",
    phone: "9849012352",
    email: "kavya.rao@example.com",
    grade: "Nursery",
    year: DEFAULT_YEAR,
    area: "Manikonda",
    source: "WhatsApp",
    form: "WhatsApp Enquiry",
    status: "hot",
    submittedAt: isoDaysAgo(12, 10, 10),
    notes: "Scheduled campus visit with spouse.",
  },
];

function readStatusMap() {
  try {
    const raw = localStorage.getItem(STATUS_STORAGE_KEY);
    return raw ? JSON.parse(raw) : {};
  } catch {
    return {};
  }
}

export function getMockEnquiries(params = {}) {
  const statusMap = readStatusMap();
  return MOCK_ENQUIRIES.map((item) => ({
    ...item,
    status: statusMap[item.id] || item.status,
  }))
    .filter((item) => {
      if (
        params.source &&
        params.source !== "all" &&
        item.source !== params.source
      ) {
        return false;
      }
      if (
        params.status &&
        params.status !== "all" &&
        item.status !== params.status
      ) {
        return false;
      }
      return true;
    })
    .map(toUiEnquiry);
}

export function updateMockEnquiryStatus(id, status) {
  const normalized = normalizeEnquiryStatus(status);
  const statusMap = readStatusMap();
  statusMap[id] = normalized;
  localStorage.setItem(STATUS_STORAGE_KEY, JSON.stringify(statusMap));
  return { id, status: normalized };
}
