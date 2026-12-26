const financeSections = [
  {
    id: "overview",
    label: "Overview",
    icon: "grid",
    description: "Student fees, payments and outstanding balances",
    views: [
      { id: "summary", label: "Summary" },
      { id: "collections", label: "Collections" },
    ],
  },
  {
    id: "student-fees",
    label: "Student Fees",
    icon: "person-vcard",
    description: "Fee accounts, installments and student balances",
    views: [
      { id: "all", label: "All", title: "All student accounts" },
      { id: "paid", label: "Paid", title: "Fully paid accounts" },
      { id: "partial", label: "Partial", title: "Partially paid accounts" },
      { id: "pending", label: "Pending", title: "Accounts awaiting payment" },
      { id: "overdue", label: "Overdue", title: "Overdue accounts" },
    ],
  },
  {
    id: "collections",
    label: "Collections",
    icon: "receipt",
    description: "Payments, receipts and refunds",
    views: [
      {
        id: "transactions",
        label: "Transactions",
        icon: "cash-coin",
        description: "Payments received and receipts issued",
      },
      {
        id: "payment-links",
        label: "Payment Links",
        icon: "link-45deg",
        description: "Open, paid and expired payment links",
      },
      {
        id: "refunds",
        label: "Refunds",
        icon: "arrow-counterclockwise",
        description: "Refund requests and returned payments",
      },
    ],
  },
  {
    id: "dues",
    label: "Dues",
    icon: "clock-history",
    description: "Due dates, late fines and reminders",
    views: [
      { id: "upcoming", label: "Upcoming", title: "Upcoming installments" },
      { id: "today", label: "Today", title: "Installments due today" },
      { id: "overdue", label: "Overdue", title: "Overdue installments" },
    ],
  },
  {
    id: "fee-plans",
    label: "Fee Plans",
    icon: "journal-text",
    description: "Class fees, installment schedules and fine rules",
    views: [
      {
        id: "plans",
        label: "Plans",
        title: "Plans by class and academic year",
      },
      { id: "fee-types", label: "Fee Types" },
      {
        id: "installments",
        label: "Installments",
        title: "Installment schedules",
      },
      { id: "fine-rules", label: "Fine Rules", title: "Late fee rules" },
    ],
  },
  {
    id: "approvals",
    label: "Approvals",
    icon: "clipboard-check",
    description: "Concessions, waivers and payment adjustments",
    views: [
      { id: "pending", label: "Pending", title: "Requests awaiting approval" },
      { id: "approved", label: "Approved", title: "Approved requests" },
      { id: "rejected", label: "Rejected", title: "Rejected requests" },
    ],
  },
  {
    id: "reports",
    label: "Reports",
    icon: "file-earmark-bar-graph",
    description: "Collection reports, reconciliation and audit history",
    views: [
      { id: "collection", label: "Collection", title: "Collection reports" },
      {
        id: "outstanding",
        label: "Outstanding",
        title: "Outstanding fee reports",
      },
      {
        id: "reconciliation",
        label: "Reconciliation",
        title: "Payment reconciliation",
      },
      { id: "audit", label: "Audit", title: "Audit history" },
    ],
  },
];

export default financeSections;
