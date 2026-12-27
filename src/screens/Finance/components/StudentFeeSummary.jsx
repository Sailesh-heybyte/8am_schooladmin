import { money, total } from "../overviewData.js";

function StudentFeeSummary({ accounts }) {
  const metrics = [
    ["Total fees", "expected"],
    ["Collected", "paid"],
    ["Outstanding", "balance"],
    ["Overdue", "overdue"],
  ];

  return (
    <div className="fees-summary">
      {metrics.map(([label, key]) => (
        <span key={key}>
          {label}
          <strong>{money(total(accounts, key))}</strong>
        </span>
      ))}
    </div>
  );
}
export default StudentFeeSummary;
