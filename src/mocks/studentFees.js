// Mirrors the student account summaries returned by the school for one academic year.
function studentAccounts(rows, asOf) {
  const accounts = new Map();

  for (const row of rows) {
    const id = row.student_id;
    if (!accounts.has(id)) {
      accounts.set(id, {
        id,
        student: row.student,
        grade: row.grade,
        group: "student:" + id,
        expected: 0,
        paid: 0,
        balance: 0,
        overdue: 0,
        due: null,
      });
    }

    const account = accounts.get(id);
    account.expected += row.expected;
    account.paid += row.paid;
    account.balance += row.balance;
    if (row.balance > 0) {
      if (row.due < asOf) account.overdue += row.balance;
      if (!account.due || row.due < account.due) account.due = row.due;
    }
  }

  return Array.from(accounts.values(), (account) => ({
    ...account,
    status:
      account.balance === 0 ? "Paid" : account.paid > 0 ? "Partial" : "Pending",
  })).sort(
    (a, b) => b.overdue - a.overdue || a.student.localeCompare(b.student),
  );
}

export { studentAccounts };
