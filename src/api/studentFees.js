import { apiCall } from "./client.js";
import { sample } from "./finance.js";

function check(valid) {
  if (!valid) throw new Error("Invalid student fee response");
}

function checkProfile(row) {
  check(
    [
      "id",
      "student",
      "admission",
      "grade",
      "section",
      "section_id",
      "class_id",
    ].every((key) => typeof row[key] === "string" && row[key]),
  );
}
function checkAccount(row) {
  checkProfile(row);
  check(
    ["expected", "paid", "balance", "overdue"].every((key) =>
      Number.isFinite(row[key]),
    ),
  );
  check(["Paid", "Partial", "Pending"].includes(row.status));
}

async function request(action, params, signal) {
  if (sample) {
    const { mockFees } = await import("../mocks/feeDirectory.js");
    return mockFees(action, params);
  }
  const options = { signal, cache: "no-store" };
  const path = "/finance/student-fees/" + action;
  if (action === "search")
    return apiCall(path, { ...options, method: "POST", body: params });
  const query = new URLSearchParams(params);
  return apiCall(path + (query.size ? "?" + query : ""), options);
}

async function loadFeeOptions(signal) {
  const data = await request("options", {}, signal);
  const valid = (item) =>
    typeof item.id === "string" &&
    item.id &&
    typeof item.label === "string" &&
    item.label;
  check(
    data.academic_years.every(
      (year) =>
        valid(year) &&
        year.classes.every(
          (grade) => valid(grade) && grade.sections.every(valid),
        ),
    ),
  );
  check(
    !data.academic_years.length ||
      data.academic_years.some((item) => item.id === data.year),
  );
  return data;
}

async function loadSection(params, signal) {
  const data = await request("section", params, signal);
  check(
    data.year === params.year &&
      data.class_id === params.class_id &&
      data.section_id === params.section_id,
  );
  data.accounts.forEach((row) => {
    checkAccount(row);
    check(
      row.section_id === params.section_id && row.class_id === params.class_id,
    );
  });
  return data;
}

async function searchStudents(year, query, signal) {
  const data = await request("search", { year, query, limit: 10 }, signal);
  check(data.year === year && data.matches.length <= 10);
  data.matches.forEach(checkProfile);
  return data.matches;
}

async function loadFeeAccount(year, id, signal) {
  const data = await request("account", { year, id }, signal);
  check(data.year === year && data.account.id === id);
  checkAccount(data.account);
  check(Number.isFinite(data.account.concession));
  data.installments.forEach((row) =>
    check(
      row.student_id === id &&
        row.fee &&
        Number.isFinite(row.expected) &&
        Number.isFinite(row.balance) &&
        Number.isFinite(Date.parse(row.due)),
    ),
  );
  data.payments.forEach((row) =>
    check(
      row.mode &&
        Number.isFinite(row.amount) &&
        Number.isFinite(Date.parse(row.date)),
    ),
  );
  return data;
}

export { loadFeeOptions, loadSection, searchStudents, loadFeeAccount };
