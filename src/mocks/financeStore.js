const STORE_KEY = "8am.finance.simple.store.v1";

const PAYMENT_MODES = [
  "UPI",
  "Cash",
  "Card",
  "Bank Transfer",
  "Cheque",
];

function getCurrentAcademicStartYear(firstMonth = 3) {
  const today = new Date();
  return today.getFullYear() - Number(today.getMonth() < firstMonth);
}

const CURRENT_START_YEAR = getCurrentAcademicStartYear();
const CURRENT_YEAR_ID = String(CURRENT_START_YEAR);
const PREVIOUS_YEAR_ID = String(CURRENT_START_YEAR - 1);

const YEARS = [0, 1].map((offset) => {
  const startYear = CURRENT_START_YEAR - offset;
  return {
    id: String(startYear),
    label: `${startYear}–${String(startYear + 1).slice(-2)}`,
  };
});

const CLASSES = Array.from({ length: 10 }, (_, index) => {
  const gradeNumber = index + 1;
  const sections = (gradeNumber <= 4 ? ["A", "B"] : ["A", "B", "C"]).map(
    (id) => ({
      id,
      label: `Section ${id}`,
    }),
  );
  return {
    id: String(gradeNumber),
    label: `Class ${gradeNumber}`,
    sections,
  };
});

const FIRST_NAMES = [
  "Aarav",
  "Myra",
  "Vihaan",
  "Ananya",
  "Reyansh",
  "Ira",
  "Kabir",
  "Zoya",
  "Advait",
  "Diya",
  "Arnav",
  "Saanvi",
  "Dev",
  "Tara",
  "Ishaan",
  "Priya",
];

const LAST_NAMES = [
  "Kulkarni",
  "Reddy",
  "Sharma",
  "Nair",
  "Patel",
  "Verma",
  "Mehta",
  "Khan",
  "Joshi",
  "Iyer",
  "Bose",
  "Rao",
];

const PARENT_FIRST = [
  "Sneha",
  "Karthik",
  "Rohit",
  "Priya",
  "Meera",
  "Amit",
  "Neha",
  "Imran",
  "Divya",
  "Suresh",
  "Ritu",
  "Kavya",
];

function ymdDaysAgo(daysAgo) {
  const date = new Date();
  date.setDate(date.getDate() - daysAgo);
  return date.toLocaleDateString("sv-SE");
}

function defaultComponentsForClass(gradeNum, yearId) {
  const yearBump = yearId === CURRENT_YEAR_ID ? 0 : -2000;
  const tuition = 22000 + gradeNum * 1500 + yearBump;
  const books = 2500 + Math.floor(gradeNum / 3) * 500;
  const lab = gradeNum >= 5 ? 3000 : 1500;
  const transport = 6000;
  return [
    { id: `cmp-${yearId}-${gradeNum}-1`, name: "Tuition Fee", amount: tuition, note: "Annual academic fee" },
    { id: `cmp-${yearId}-${gradeNum}-2`, name: "Books & Stationery", amount: books, note: "Term kit" },
    { id: `cmp-${yearId}-${gradeNum}-3`, name: "Lab & Activities", amount: lab, note: "Co-curricular & labs" },
    { id: `cmp-${yearId}-${gradeNum}-4`, name: "Transport Fee", amount: transport, note: "Optional bus facility" },
  ];
}

function buildInitialStore() {
  const structures = {};
  const finalizedStructures = {};
  YEARS.forEach((year) => {
    CLASSES.forEach((grade) => {
      const gradeNum = Number(grade.id);
      grade.sections.forEach((section) => {
        const key = `${year.id}:${grade.id}:${section.id}`;
        structures[key] = defaultComponentsForClass(gradeNum, year.id);
        if (year.id === PREVIOUS_YEAR_ID) {
          finalizedStructures[key] = `${PREVIOUS_YEAR_ID}-06-01T09:00:00.000Z`;
        }
      });
    });
  });

  const students = [];
  const transactions = [];
  let txCounter = 1001;

  let studentSeq = 0;
  CLASSES.forEach((grade) => {
    grade.sections.forEach((section) => {
      for (let i = 0; i < 4; i++) {
        const idx = studentSeq++;
        const admission = `ADM-${1001 + idx}`;
        const last = LAST_NAMES[idx % LAST_NAMES.length];
        const studentName = `${FIRST_NAMES[idx % FIRST_NAMES.length]} ${last}`;
        const parentName = `${PARENT_FIRST[idx % PARENT_FIRST.length]} ${last}`;
        const phone = `98${String(49010000 + idx).slice(-8)}`;

        students.push({
          id: `stu-${idx + 1}`,
          admission,
          student: studentName,
          parent: parentName,
          phone,
          class_id: grade.id,
          grade: grade.label,
          section_id: section.id,
          section: section.label,
        });

        // Seed realistic payment transactions for the active academic year
        const components =
          structures[`${CURRENT_YEAR_ID}:${grade.id}:${section.id}`] || [];
        const total = components.reduce((s, c) => s + Number(c.amount || 0), 0);
        const mod = idx % 5;

        if (mod === 0 || mod === 1) {
          // Paid in full (1 or 2 installments)
          const firstPart = mod === 0 ? total : Math.round(total * 0.6);
          const daysAgo = (idx * 3) % 24;
          transactions.push({
            id: `tx-${txCounter}`,
            receipt_no: `RCP-${CURRENT_YEAR_ID}-${txCounter}`,
            year: CURRENT_YEAR_ID,
            student_id: `stu-${idx + 1}`,
            admission,
            student: studentName,
            class_id: grade.id,
            grade: grade.label,
            section_id: section.id,
            section: section.label,
            amount: firstPart,
            mode: PAYMENT_MODES[idx % PAYMENT_MODES.length],
            date: ymdDaysAgo(daysAgo + 4),
            reference: `REF${txCounter}`,
            note: mod === 0 ? "Annual lump-sum payment" : "First installment",
            collected_by: "Accounts Desk",
          });
          txCounter += 1;

          if (mod === 1 && total - firstPart > 0) {
            transactions.push({
              id: `tx-${txCounter}`,
              receipt_no: `RCP-${CURRENT_YEAR_ID}-${txCounter}`,
              year: CURRENT_YEAR_ID,
              student_id: `stu-${idx + 1}`,
              admission,
              student: studentName,
              class_id: grade.id,
              grade: grade.label,
              section_id: section.id,
              section: section.label,
              amount: total - firstPart,
              mode: PAYMENT_MODES[(idx + 1) % PAYMENT_MODES.length],
              date: ymdDaysAgo(daysAgo),
              reference: `REF${txCounter}`,
              note: "Final balance cleared",
              collected_by: "Accounts Desk",
            });
            txCounter += 1;
          }
        } else if (mod === 2 || mod === 3) {
          // Partial payment
          const paidAmount = Math.round(total * (mod === 2 ? 0.5 : 0.35));
          const daysAgo = (idx * 2) % 18;
          transactions.push({
            id: `tx-${txCounter}`,
            receipt_no: `RCP-${CURRENT_YEAR_ID}-${txCounter}`,
            year: CURRENT_YEAR_ID,
            student_id: `stu-${idx + 1}`,
            admission,
            student: studentName,
            class_id: grade.id,
            grade: grade.label,
            section_id: section.id,
            section: section.label,
            amount: paidAmount,
            mode: PAYMENT_MODES[(idx + 2) % PAYMENT_MODES.length],
            date: ymdDaysAgo(daysAgo),
            reference: `REF${txCounter}`,
            note: "Partial fee payment",
            collected_by: "PRO Officer",
          });
          txCounter += 1;
        }
      }
    });
  });

  transactions.sort((a, b) => b.date.localeCompare(a.date) || b.id.localeCompare(a.id));

  return {
    structures,
    finalizedStructures,
    students,
    transactions,
    nextReceiptNum: txCounter,
  };
}

function readStore() {
  try {
    const raw = localStorage.getItem(STORE_KEY);
    if (!raw) {
      const initial = buildInitialStore();
      localStorage.setItem(STORE_KEY, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw);
    if (!parsed?.structures || !parsed?.students || !parsed?.transactions) {
      const initial = buildInitialStore();
      localStorage.setItem(STORE_KEY, JSON.stringify(initial));
      return initial;
    }
    if (!parsed.finalizedStructures) {
      parsed.finalizedStructures = {};
      Object.keys(parsed.structures).forEach((key) => {
        if (key.startsWith(`${PREVIOUS_YEAR_ID}:`)) {
          parsed.finalizedStructures[key] =
            `${PREVIOUS_YEAR_ID}-06-01T09:00:00.000Z`;
        }
      });
      localStorage.setItem(STORE_KEY, JSON.stringify(parsed));
    }
    return parsed;
  } catch {
    return buildInitialStore();
  }
}

function writeStore(store) {
  localStorage.setItem(STORE_KEY, JSON.stringify(store));
}

function structureKey(year, classId, sectionId) {
  return `${year}:${classId}:${sectionId}`;
}

function computeStudentSummary(store, year, student) {
  const components =
    store.structures[structureKey(year, student.class_id, student.section_id)] ||
    [];
  const totalFee = components.reduce(
    (sum, item) => sum + Number(item.amount || 0),
    0,
  );
  const studentTxs = store.transactions.filter(
    (tx) => tx.year === year && tx.student_id === student.id,
  );
  const paid = studentTxs.reduce((sum, tx) => sum + Number(tx.amount || 0), 0);
  const clampedPaid = Math.min(totalFee, paid);
  const balance = Math.max(0, totalFee - paid);
  const status =
    totalFee === 0
      ? "Pending"
      : balance === 0
        ? "Paid"
        : paid > 0
          ? "Partial"
          : "Pending";

  return {
    student,
    components,
    summary: {
      total_fee: totalFee,
      paid: clampedPaid,
      raw_paid: paid,
      balance,
      status,
    },
    transactions: studentTxs,
  };
}

export function getMockOptions() {
  return {
    year: YEARS[0].id,
    academic_years: YEARS,
    classes: CLASSES,
    payment_modes: PAYMENT_MODES,
  };
}

export function getMockFeeStructures(year) {
  const store = readStore();
  const structures = [];

  CLASSES.forEach((grade) => {
    grade.sections.forEach((section) => {
      const key = structureKey(year, grade.id, section.id);
      const components = store.structures[key] || [];
      const finalizedAt = store.finalizedStructures?.[key] || null;
      structures.push({
        id: `fs-${year}-${grade.id}-${section.id}`,
        year,
        class_id: grade.id,
        grade: grade.label,
        section_id: section.id,
        section: section.label,
        total: components.reduce((sum, item) => sum + Number(item.amount || 0), 0),
        components,
        finalized: Boolean(finalizedAt),
        finalized_at: finalizedAt,
      });
    });
  });

  return {
    year,
    academic_years: YEARS,
    classes: CLASSES,
    structures,
  };
}

export function saveMockFeeStructure({
  year,
  class_id,
  section_ids,
  components,
  finalize = false,
}) {
  const store = readStore();
  store.finalizedStructures = store.finalizedStructures || {};

  const lockedSection = section_ids.find(
    (sectionId) => store.finalizedStructures[structureKey(year, class_id, sectionId)],
  );
  if (lockedSection) {
    throw new Error(
      "This fee structure is finalized for the academic year and cannot be edited.",
    );
  }

  const cleanComponents = (components || [])
    .map((item, idx) => ({
      id: item.id || `cmp-${Date.now()}-${idx}`,
      name: String(item.name || "").trim(),
      amount: Math.max(0, Number(item.amount) || 0),
      note: String(item.note || "").trim(),
    }))
    .filter((item) => item.name);

  if (!cleanComponents.length) {
    throw new Error("Add at least one fee component before saving.");
  }

  const nowIso = new Date().toISOString();
  section_ids.forEach((sectionId) => {
    const key = structureKey(year, class_id, sectionId);
    store.structures[key] = cleanComponents;
    if (finalize) {
      store.finalizedStructures[key] = nowIso;
    }
  });

  writeStore(store);
  return getMockFeeStructures(year);
}

export function finalizeMockFeeStructures({ year, targets }) {
  const store = readStore();
  store.finalizedStructures = store.finalizedStructures || {};
  const nowIso = new Date().toISOString();

  if (Array.isArray(targets) && targets.length > 0) {
    targets.forEach(({ class_id, section_id }) => {
      const key = structureKey(year, class_id, section_id);
      if (!store.finalizedStructures[key]) {
        store.finalizedStructures[key] = nowIso;
      }
    });
  } else {
    CLASSES.forEach((grade) => {
      grade.sections.forEach((section) => {
        const key = structureKey(year, grade.id, section.id);
        if (!store.finalizedStructures[key]) {
          store.finalizedStructures[key] = nowIso;
        }
      });
    });
  }

  writeStore(store);
  return getMockFeeStructures(year);
}

export function lookupMockStudents(year, query) {
  const store = readStore();
  const term = String(query || "").trim().toLowerCase();
  if (!term) return [];

  const matches = store.students.filter((student) =>
    [student.admission, student.student, student.phone].some((field) =>
      String(field || "").toLowerCase().includes(term),
    ),
  );

  // Put exact admission matches first
  matches.sort((a, b) => {
    const aExact = a.admission.toLowerCase() === term ? 0 : 1;
    const bExact = b.admission.toLowerCase() === term ? 0 : 1;
    return aExact - bExact;
  });

  return matches.slice(0, 12).map((student) => {
    const detail = computeStudentSummary(store, year, student);
    return {
      ...student,
      ...detail.summary,
    };
  });
}

export function getMockSectionStudents(year, classId, sectionId) {
  const store = readStore();
  const accounts = store.students
    .filter(
      (student) =>
        student.class_id === classId && student.section_id === sectionId,
    )
    .map((student) => {
      const detail = computeStudentSummary(store, year, student);
      return {
        ...student,
        ...detail.summary,
      };
    });

  return { year, class_id: classId, section_id: sectionId, accounts };
}

export function getMockStudentFeeDetail(year, studentId) {
  const store = readStore();
  const student = store.students.find(
    (item) =>
      item.id === studentId ||
      item.admission.toLowerCase() === String(studentId).toLowerCase(),
  );
  if (!student) throw new Error("Student not found");
  return {
    year,
    ...computeStudentSummary(store, year, student),
  };
}

export function collectMockStudentFee({
  year,
  student_id,
  amount,
  mode,
  date,
  reference,
  note,
}) {
  const store = readStore();
  const student = store.students.find((item) => item.id === student_id);
  if (!student) throw new Error("Student not found.");

  const current = computeStudentSummary(store, year, student);
  const payAmount = Number(Number(amount).toFixed(2));
  if (!(payAmount > 0)) throw new Error("Enter an amount greater than zero.");
  if (payAmount > current.summary.balance) {
    throw new Error("Payment amount exceeds the remaining balance.");
  }

  const receiptNo = `RCP-${year}-${store.nextReceiptNum}`;
  const tx = {
    id: `tx-${store.nextReceiptNum}`,
    receipt_no: receiptNo,
    year,
    student_id: student.id,
    admission: student.admission,
    student: student.student,
    class_id: student.class_id,
    grade: student.grade,
    section_id: student.section_id,
    section: student.section,
    amount: payAmount,
    mode: mode || "UPI",
    date: date || ymdDaysAgo(0),
    reference: String(reference || "").trim(),
    note: String(note || "").trim(),
    collected_by: "Accounts Desk",
  };

  store.nextReceiptNum += 1;
  store.transactions.unshift(tx);
  writeStore(store);

  return {
    transaction: tx,
    detail: {
      year,
      ...computeStudentSummary(store, year, student),
    },
  };
}

export function getMockTransactions(year, filters = {}) {
  const store = readStore();
  const term = String(filters.search || "").trim().toLowerCase();

  return store.transactions
    .filter((tx) => {
      if (year && tx.year !== year) return false;
      if (filters.mode && filters.mode !== "all" && tx.mode !== filters.mode) {
        return false;
      }
      if (
        filters.class_id &&
        filters.class_id !== "all" &&
        tx.class_id !== filters.class_id
      ) {
        return false;
      }
      if (term) {
        const hay = [
          tx.receipt_no,
          tx.admission,
          tx.student,
          tx.grade,
          tx.mode,
          tx.reference,
          tx.note,
        ]
          .join(" ")
          .toLowerCase();
        if (!hay.includes(term)) return false;
      }
      return true;
    })
    .map((tx) => {
      const student = store.students.find((s) => s.id === tx.student_id);
      const detail = student
        ? computeStudentSummary(store, tx.year, student)
        : null;
      return {
        ...tx,
        total_fee: detail?.summary.total_fee ?? 0,
        student_balance: detail?.summary.balance ?? 0,
        components: detail?.components ?? [],
      };
    });
}

export function getMockFinanceOverview(year) {
  const store = readStore();
  const accounts = store.students.map((student) => ({
    ...student,
    ...computeStudentSummary(store, year, student).summary,
  }));

  const yearTxs = store.transactions.filter((tx) => tx.year === year);
  const totalExpected = accounts.reduce((s, a) => s + a.total_fee, 0);
  const totalCollected = accounts.reduce((s, a) => s + a.paid, 0);
  const totalBalance = accounts.reduce((s, a) => s + a.balance, 0);
  const dueAccounts = accounts.filter((a) => a.balance > 0).length;

  const statusCounts = {
    Paid: accounts.filter((a) => a.status === "Paid").length,
    Partial: accounts.filter((a) => a.status === "Partial").length,
    Pending: accounts.filter((a) => a.status === "Pending").length,
  };

  const modeMap = new Map();
  yearTxs.forEach((tx) => {
    modeMap.set(tx.mode, (modeMap.get(tx.mode) || 0) + tx.amount);
  });
  const byMode = [...modeMap.entries()]
    .map(([label, amount]) => ({ label, amount }))
    .sort((a, b) => b.amount - a.amount);

  const byClass = CLASSES.map((grade) => {
    const classAccounts = accounts.filter((a) => a.class_id === grade.id);
    const expected = classAccounts.reduce((s, a) => s + a.total_fee, 0);
    const paid = classAccounts.reduce((s, a) => s + a.paid, 0);
    return {
      class_id: grade.id,
      label: grade.label,
      expected,
      paid,
      balance: Math.max(0, expected - paid),
      rate: expected ? Math.round((paid / expected) * 100) : 0,
    };
  });

  const today = ymdDaysAgo(0);
  const todayCollected = yearTxs
    .filter((tx) => tx.date === today)
    .reduce((s, tx) => s + tx.amount, 0);

  return {
    year,
    academic_years: YEARS,
    classes: CLASSES,
    summary: {
      expected: totalExpected,
      collected: totalCollected,
      balance: totalBalance,
      today_collected: todayCollected,
      transactions_count: yearTxs.length,
      students_count: accounts.length,
      due_accounts: dueAccounts,
      collection_rate: totalExpected
        ? Math.round((totalCollected / totalExpected) * 100)
        : 0,
    },
    status_counts: statusCounts,
    by_mode: byMode,
    by_class: byClass,
    transactions: getMockTransactions(year),
  };
}
