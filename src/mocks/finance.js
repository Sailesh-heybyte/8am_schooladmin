// Standalone example installments for the Finance dashboard.
const students = [
  "Aarav",
  "Ira",
  "Diya",
  "Kabir",
  "Anaya",
  "Arjun",
  "Tara",
  "Dev",
  "Priya",
  "Kiran",
  "Mira",
  "Vihaan",
  "Nisha",
  "Aditya",
  "Ishaan",
  "Sara",
];
const surnames = [
  "Rao",
  "Patel",
  "Nair",
  "Das",
  "Ali",
  "Jain",
  "Kapoor",
  "Roy",
  "Shah",
  "Reddy",
];
const feeTypes = ["Tuition", "Transport", "Admission", "Activities", "Other"];
const rates = [3400, 1800, 4500, 1200, 900];
const seasonalFees = [
  400, -100, 900, 100, -200, 600, 200, 800, -100, 300, 1100, 500,
];

function studentName(index) {
  return (
    students[index % students.length] +
    " " +
    surnames[Math.floor(index / students.length) % surnames.length]
  );
}

function sampleInstallments(month, asOf, school = {}) {
  const {
    size = 160,
    classes = 10,
    fees = feeTypes,
    modes = ["UPI", "Cash", "Bank", "Card"],
  } = school;
  const days = new Date(2000, month + 1, 0).getDate();
  const start = new Date(2000, month, 1);
  const calendarMonth = start.getMonth();

  const ids =
    school.indices ?? Array.from({ length: size }, (_, index) => index);
  return ids.map((index) => {
    // Seed by month and account so switching views preserves the same records.
    let seed = ((month * 163 + index) * 16807) % 2147483647;
    const pick = (limit) => {
      seed = (seed * 16807) % 2147483647;
      return Math.floor((seed / 2147483647) * limit);
    };

    const due = new Date(start.getFullYear(), calendarMonth, 1 + pick(days));
    const grade = (index % classes) + 1;
    const category = pick(100) < 55 ? 0 : pick(fees.length);
    const expected =
      rates[category % rates.length] + seasonalFees[calendarMonth] + 50 * grade;
    const result = pick(100);
    const overdueRisk = 5 + grade + (calendarMonth % 4);
    let paid = expected;
    let status = "Paid";

    if (due > asOf) {
      paid = 0;
      status = "Upcoming";
    } else if (result < overdueRisk) {
      paid = 0;
      status = result < 2 ? "Failed" : "Unpaid";
    } else if (result < overdueRisk + 14) {
      paid = expected / 2;
      status = "Partial";
    }

    const mode = modes[pick(modes.length)];
    const timestamp = new Date(due);
    timestamp.setDate(Math.max(1, due.getDate() - pick(5)));
    timestamp.setHours(8 + pick(10), pick(60));
    const request = pick(100);
    const student = studentName(index);

    return {
      id: month + "-" + index,
      student,
      student_id: String(index),
      payment_at: paid || status === "Failed" ? timestamp : null,
      amount: status === "Failed" ? expected : paid,
      grade: "Class " + grade,
      fee: fees[category],
      due,
      expected,
      paid,
      balance: expected - paid,
      status,
      mode: paid || status === "Failed" ? mode : "—",
      needsApproval: due <= asOf && !paid && request < 15,
      refundRequested: paid > 0 && request === 99,
    };
  });
}

export { sampleInstallments, studentName };
