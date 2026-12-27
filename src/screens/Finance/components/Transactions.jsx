import DashboardCard from "./DashboardCard.jsx";

import { money } from "../overviewData.js";

function Transactions({ items, open, collections }) {
  // Data processing
  const title = collections ? "Recent receipts" : "Recent transactions";

  // Event handlers
  const handleExpand = () => open(title, collections ? "receipts" : "attempts");
  const handleRecord = (row) => open(row.student, [row]);

  // UI rendering
  return (
    <DashboardCard title={title} wide onExpand={handleExpand}>
      <div className="finance-table">
        <table>
          <thead>
            <tr>
              <th>Student</th>
              <th>Date</th>
              <th>Mode</th>
              <th>Status</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            {items.map((row) => (
              <tr key={row.id}>
                <td>
                  <button type="button" onClick={() => handleRecord(row)}>
                    {row.student}
                  </button>
                </td>
                <td>{row.paymentDate}</td>
                <td>{row.mode}</td>
                <td>
                  <span className="finance-status" data-status={row.status}>
                    {row.status}
                  </span>
                </td>
                <td>{money(row.amount)}</td>
              </tr>
            ))}
          </tbody>
        </table>
        {!items.length && <p>No payments in this period.</p>}
      </div>
    </DashboardCard>
  );
}

export default Transactions;
