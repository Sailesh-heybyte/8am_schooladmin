import { academicYears, admissionFields } from "./forms.js";
import { getAdmissionResponses } from "./formResponses.js";

export function enquiryDay(daysAgo) {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return date.toLocaleDateString("sv-SE");
}

// Keep IDs stable so saved workflow edits still match their sample records.
const followUps = [
  {
    id: 7,
    student: "Tara Das",
    parent: "Amit Das",
    grade: "Class 2",
    source: "Referral",
    note: "Requested a second visit.",
    task: "Discuss admission fees",
    counselor: "Ravi Shah",
    due: enquiryDay(2),
  },
  {
    id: 5,
    student: "Diya Nair",
    parent: "Anil Nair",
    grade: "Class 3",
    source: "Website",
    note: "Interested in after-school activities.",
    task: "Confirm campus visit",
    counselor: "Neha Rao",
    due: enquiryDay(1),
  },
  {
    id: 1,
    student: "Anaya Rao",
    parent: "Kavya Rao",
    grade: "Class 1",
    source: "Website",
    note: "Prefers a morning visit.",
    task: "Arrange a school tour",
    counselor: "Priya Das",
    due: enquiryDay(0),
  },
  {
    id: 2,
    student: "Arjun Shah",
    parent: "Neha Shah",
    grade: "Class 4",
    source: "Referral",
    note: "Share the fee structure.",
    task: "Share fee structure",
    counselor: "Neha Rao",
    due: enquiryDay(0),
  },
  {
    id: 3,
    student: "Mira Patel",
    parent: "Ravi Patel",
    grade: "Class 2",
    source: "Walk-in",
    note: "Asked about transport routes.",
    task: "Confirm transport route",
    counselor: "Ravi Shah",
    due: enquiryDay(-2),
  },
  {
    id: 6,
    student: "Ishaan Roy",
    parent: "Riya Roy",
    grade: "Class 5",
    source: "Walk-in",
    note: "Call after 4 pm.",
    task: "Call after 4 pm",
    counselor: "Priya Das",
    due: enquiryDay(-4),
    done: true,
  },
];

const joinedStudents = [
  ["Kabir Ali", "Sara Ali", "Class 6", "A", "2015-04-16", "Madhapur", 0],
  ["Nitya Sen", "Anil Sen", "Class 2", "B", "2019-01-21", "Kondapur", 9000],
  ["Ved Rao", "Meena Rao", "Class 4", "A", "2017-05-03", "Manikonda", 15000],
  ["Ria Roy", "Sonia Roy", "Class 1", "C", "2020-02-12", "Jubilee Hills", 0],
  [
    "Dev Patel",
    "Ravi Patel",
    "Class 5",
    "B",
    "2016-03-11",
    "Gachibowli",
    12000,
  ],
].map(([student, parent, grade, section, dob, area, balance], index) => ({
  id: index + 1,
  admission: "ADM-26-" + (148 - index),
  student,
  parent,
  grade,
  section,
  dob,
  area,
  balance,
  phone: index ? "90000 3000" + index : "98765 43213",
  email: parent.toLowerCase().replace(" ", ".") + "@example.com",
  fees: balance ? "Part paid" : "Paid",
  transport: index % 2 ? "Self pickup" : "Route 0" + (index + 1),
}));

export const stages = [
  "Interested",
  "Application Started",
  "Application Submitted",
  "Fee Pending",
];
export const counselors = ["Neha Rao", "Ravi Shah", "Priya Das"];
export const methods = ["Phone", "WhatsApp", "Email", "In person"];
export const outcomes = [
  "Not contacted",
  "No answer",
  "Call back later",
  "Interested",
  "Campus visit scheduled",
  "Campus visited",
  "Not interested",
];

function answer(value) {
  if (Array.isArray(value)) return value.map(answer).join(", ");
  if (value && typeof value === "object")
    return value.name + " (" + value.size + " bytes)";
  return String(value ?? "");
}

function fromResponse(response) {
  const values = {};
  const fields = [];
  const answers = response.admission.fields.map((field) => {
    const text = answer(response.answers[field.id]);
    if (field.admissionKey) values[field.admissionKey] = text;
    fields.push([field.id, field.label]);
    return [field.label, text];
  });
  return {
    ...values,
    id: response.id,
    formId: response.formId,
    submittedAt: response.submittedAt,
    student: values.student || "Unnamed student",
    received: new Date(response.submittedAt).toLocaleDateString("sv-SE"),
    form: response.admission.title,
    source: "Custom form",
    answers,
    fields,
    step: "Enquiries",
    history: [{ at: response.submittedAt, label: "Enquiry received" }],
  };
}

function sample(row, step, index) {
  const received = enquiryDay(10 + index);
  const result = {
    year: academicYears[0],
    form: "School admission enquiry",
    source: "Website",
    counselor: counselors[index % 3],
    method: "Phone",
    time: "10:30",
    outcome: "Not contacted",
    ...row,
    step,
    received,
    id: step + "-" + row.id,
    history: [{ label: "Enquiry received", at: received + "T09:00" }],
  };
  result.answers = admissionFields.map(([key, label]) => [label, result[key]]);
  if (row.note) result.answers.push(["Message", row.note]);
  result.history.unshift({
    label: step,
    at: received + "T11:00",
    note: row.task,
  });
  return result;
}

const samples = [
  ...followUps.map((row, i) =>
    sample(
      { phone: "98765 4321" + (row.id - 1), done: false, ...row },
      "Follow-ups",
      i,
    ),
  ),
  ...["Aanya Kapoor", "Rahul Bose", "Sia Gill", "Rohan Verma"].map(
    (student, i) =>
      sample(
        {
          id: i,
          student,
          parent: ["Ritu Kapoor", "Vijay Bose", "Arya Gill", "Dev Verma"][i],
          phone: "90000 4000" + i,
          grade: "Class " + (i + 1),
          stage: stages[i],
          created: enquiryDay(i + 1),
        },
        "Leads",
        i,
      ),
  ),
  ...joinedStudents.map((row, i) =>
    sample(
      {
        ...row,
        joined: enquiryDay(i + 1),
        stage: "Confirmed",
        total: 30000,
        discount: 0,
        paid: 30000 - row.balance,
        route: row.transport === "Self pickup" ? "" : row.transport,
        stop: row.area,
        transport:
          row.transport === "Self pickup" ? "Self pickup" : "School bus",
      },
      "Joined Students",
      i,
    ),
  ),
];

const key = "8am.admissions.workflow.v1";
export function readAdmissions() {
  const edits = JSON.parse(sessionStorage.getItem(key) || "{}");
  return [...getAdmissionResponses().map(fromResponse), ...samples].map((row) =>
    edits[row.id] ? { ...row, ...edits[row.id] } : row,
  );
}

export function saveAdmission(row, changes, label, note) {
  const edits = JSON.parse(sessionStorage.getItem(key) || "{}");
  edits[row.id] = {
    ...row,
    ...changes,
    history: [{ at: new Date().toISOString(), label, note }, ...row.history],
  };
  sessionStorage.setItem(key, JSON.stringify(edits));
}
