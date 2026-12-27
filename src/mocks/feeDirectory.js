import { studentName } from "./finance.js";
import { mockOverview } from "./financeOverview.js";

const classCount = 10;
const schoolSize = 160;
const classes = Array.from({ length: classCount }, (_, index) => ({
  id: String(index + 1),
  label: "Class " + (index + 1),
  sections: ["A", "B", "C"]
    .slice(0, index === 0 ? 1 : index % 2 ? 2 : 3)
    .map((id) => ({ id, label: "Section " + id })),
}));

function profile(index) {
  const grade = classes[index % classCount];
  const section =
    grade.sections[Math.floor(index / classCount) % grade.sections.length];
  return {
    id: String(index),
    student: studentName(index),
    admission: "ADM-" + (1001 + index),
    class_id: grade.id,
    grade: grade.label,
    section_id: section.id,
    section: section.label,
  };
}

function mockFees(action, params, now = new Date()) {
  if (action === "options") {
    const { year, academic_years } = mockOverview(
      {},
      "student-accounts",
      { size: 0 },
      now,
    );
    return {
      year,
      academic_years: academic_years.map((item) => ({ ...item, classes })),
    };
  }
  const { year, class_id, section_id, query, id } = params;
  const filters = { year };
  if (action === "search") {
    const matches = [];
    const term = query.trim().toLowerCase();
    for (let index = 0; index < schoolSize && matches.length < 10; index++) {
      const row = profile(index);
      const phone = String(9000000000 + index);
      if (
        [row.student.toLowerCase(), row.admission.toLowerCase(), phone].some(
          (value) => value.includes(term),
        )
      )
        matches.push(row);
    }
    return { year, matches };
  }
  if (action === "section") {
    const indices = [];
    for (
      let index = Number(class_id) - 1;
      index < schoolSize;
      index += classCount
    ) {
      if (index >= 0 && profile(index).section_id === section_id)
        indices.push(index);
    }
    const result = mockOverview(filters, "student-accounts", { indices }, now);
    return {
      year,
      class_id,
      section_id,
      as_of: result.as_of,
      accounts: result.accounts.map((row) => ({
        ...row,
        ...profile(Number(row.id)),
      })),
    };
  }
  const school = { indices: [Number(id)] };
  const { accounts, as_of } = mockOverview(
    filters,
    "student-accounts",
    school,
    now,
  );
  const { records } = mockOverview(filters, "student:" + id, school, now);
  return {
    year,
    as_of,
    account: { ...accounts[0], ...profile(Number(id)), concession: 0 },
    installments: records.map((row) => ({
      ...row,
      status: row.balance && row.due < as_of ? "Overdue" : row.status,
    })),
    payments: records
      .filter((row) => row.paid > 0)
      .map((row) => ({
        id: row.id,
        date: row.payment_at,
        mode: row.mode,
        amount: row.paid,
      }))
      .sort((a, b) => b.date.localeCompare(a.date)),
  };
}

export { mockFees };
