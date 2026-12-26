import { academicYears, admissionFields } from "./forms.js";
import { getAdmissionResponses } from "./formResponses.js";

const leads = [
  ["Anaya Rao", "Kavya Rao", "1", "New", "Website", "Prefers a morning visit."],
  ["Arjun Shah", "Neha Shah", "4", "Called", "Referral", "Share the fee structure."],
  ["Mira Patel", "Ravi Patel", "2", "Visited", "Walk-in", "Asked about transport routes."],
  ["Kabir Ali", "Sara Ali", "6", "Joined", "WhatsApp", "Documents received."],
  ["Diya Nair", "Anil Nair", "3", "New", "Website", "Interested in after-school activities."],
  ["Ishaan Roy", "Riya Roy", "5", "Called", "Walk-in", "Call after 4 pm."],
  ["Tara Das", "Amit Das", "2", "Visited", "Referral", "Requested a second visit."],
  ["Aarav Jain", "Priya Jain", "7", "Lost", "Website", "Family relocated."],
].map(([student, parent, grade, stage, source, note], index) => ({
  id: index + 1, student, parent, grade: "Class " + grade, stage, source, note,
  phone: "98765 4321" + index, created: "2026-12-" + (24 - index),
  next: ["Joined", "Lost"].includes(stage) ? "" : "2026-12-" + (26 + index % 5),
}));

export function enquiryDay(daysAgo) {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return date.toLocaleDateString("sv-SE");
}

const followUps = [
  [6, "Discuss admission fees", "Ravi Shah", -2],
  [4, "Confirm campus visit", "Neha Rao", -1],
  [0, "Arrange a school tour", "Priya Das", 0],
  [1, "Share fee structure", "Neha Rao", 0],
  [2, "Confirm transport route", "Ravi Shah", 2],
  [5, "Call after 4 pm", "Priya Das", 4],
].map(([index, task, counselor, offset, done = false]) => {
  const due = new Date();
  due.setDate(due.getDate() + offset);
  return { ...leads[index], task, counselor, due: due.toLocaleDateString("sv-SE"), done };
});

const joinedStudents = [
  ["Kabir Ali", "Sara Ali", "6 A", "2015-04-16", "Madhapur", 0, 4, "22 Dec 2026"],
  ["Nitya Sen", "Anil Sen", "2 B", "2019-01-21", "Kondapur", 9000, 3, "20 Dec 2026"],
  ["Ved Rao", "Meena Rao", "4 A", "2017-05-03", "Manikonda", 15000, 2, "18 Dec 2026"],
  ["Ria Roy", "Sonia Roy", "1 C", "2020-02-12", "Jubilee Hills", 0, 4, "16 Dec 2026"],
  ["Dev Patel", "Ravi Patel", "5 B", "2016-03-11", "Gachibowli", 12000, 3, "12 Dec 2026"],
].map(([student, parent, grade, dob, area, balance, submitted, joined], index) => ({
  id: index + 1, admission: "ADM-26-" + (148 - index), student, parent, grade: "Class " + grade,
  dob, area, balance, submitted, joined, phone: index ? "90000 3000" + index : leads[3].phone,
  email: parent.toLowerCase().replace(" ", ".") + "@example.com",
  fees: balance ? "Part paid" : "Paid",
  transport: index % 2 ? "Self pickup" : "Route 0" + (index + 1),
}));

export const stages = ["Interested", "Application Started", "Application Submitted", "Fee Pending"];
export const counselors = ["Neha Rao", "Ravi Shah", "Priya Das"];
export const methods = ["Phone", "WhatsApp", "Email", "In person"];
export const outcomes = ["Not contacted", "No answer", "Call back later", "Interested",
  "Campus visit scheduled", "Campus visited", "Not interested"];

function answer(value) {
  if (Array.isArray(value)) return value.map(answer).join(", ");
  if (value && typeof value === "object") return value.name + " (" + value.size + " bytes)";
  return String(value ?? "");
}

function fromResponse(response) {
  const values = {};
  const answers = response.admission.fields.map(field => {
    const text = answer(response.answers[field.id]);
    if (field.admissionKey) values[field.admissionKey] = text;
    return [field.label, text];
  });
  return {
    ...values, id: response.id, student: values.student || "Unnamed student",
    received: new Date(response.submittedAt).toLocaleDateString("sv-SE"),
    form: response.admission.title, source: "Custom form", answers, step: "Enquiries",
    history: [{at:response.submittedAt, label:"Enquiry received"}],
  };
}

function sample(row, step, index) {
  const received = row.received || enquiryDay(10 + index);
  const result = {
    year: academicYears[0], form: "School admission enquiry", source: "Website",
    counselor: counselors[index % 3], method: "Phone", time: "10:30", outcome: "Not contacted",
    ...row, step, received, id: step + "-" + row.id,
    history: [{label:"Enquiry received", at:received + "T09:00"}],
  };
  result.answers = admissionFields.map(([key, label]) => [label, result[key]]);
  if (row.note) result.answers.push(["Message", row.note]);
  if (step !== "Enquiries") result.history.unshift({label:step, at: received + "T11:00", note:row.task || row.note});
  return result;
}

const samples = [
  ...followUps.map((row, i) => sample({...row, created:undefined, stage:undefined, done:i === 5}, "Follow-ups", i)),
  ...["Aanya Kapoor", "Rahul Bose", "Sia Gill", "Rohan Verma"].map((student, i) =>
    sample({id:i, student, parent:["Ritu Kapoor","Vijay Bose","Arya Gill","Dev Verma"][i],
      phone:"90000 4000"+i, grade:"Class "+(i+1), stage:stages[i], converted:enquiryDay(i+1), created:enquiryDay(i+1)}, "Leads", i)),
  ...joinedStudents.map((row, i) => sample({...row, grade:row.grade.split(" ").slice(0,2).join(" "),
    section:row.grade.slice(-1), joined:enquiryDay(i+1), stage:"Confirmed", total:30000,
    discount:0, paid:30000-row.balance, route:row.transport === "Self pickup" ? "" : row.transport, stop:row.area,
    transport:row.transport === "Self pickup" ? "Self pickup" : "School bus"}, "Joined Students", i)),
];

const key = "8am.admissions.workflow.v1";
export function readAdmissions() {
  const edits = JSON.parse(sessionStorage.getItem(key) || "{}");
  return [...getAdmissionResponses().map(fromResponse), ...samples].map(row => edits[row.id] || row);
}

export function saveAdmission(row, changes, label, note) {
  const edits = JSON.parse(sessionStorage.getItem(key) || "{}");
  edits[row.id] = {...row, ...changes, history:[{at:new Date().toISOString(), label, note}, ...row.history]};
  sessionStorage.setItem(key, JSON.stringify(edits));
}
