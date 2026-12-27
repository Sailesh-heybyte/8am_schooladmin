import { Link } from "react-router-dom";

import DashboardCard from "./DashboardCard.jsx";

import { money } from "../overviewData.js";

function PaymentStatus({ data, open }) {
  // Event handlers
  const handleExpand = () => open("Payment status", "attempts");
  const handleStatus = (status, group) => open(status + " payments", group);

  // UI rendering
  return (
    <DashboardCard title="Payment status" wide onExpand={handleExpand}>
      <div className="finance-attention">
        {!data.payment_statuses.length && <p>No payment attempts.</p>}
        {data.payment_statuses.map(
          ({ label: status, count, amount, group }) => {
            return (
              <button
                key={group}
                type="button"
                onClick={() => handleStatus(status, group)}
              >
                <span className="finance-status" data-status={status}>
                  {status}
                </span>
                <strong>{count} payments</strong>
                {money(amount)}
                <i className="bi bi-arrow-up-right" aria-hidden="true" />
              </button>
            );
          },
        )}
      </div>
      <nav className="finance-links" aria-label="Collection shortcuts">
        <Link to="?tab=collections">Transactions</Link>
        <Link to="?tab=collections&view=payment-links">Payment Links</Link>
        <Link to="?tab=collections&view=refunds">Refunds</Link>
      </nav>
    </DashboardCard>
  );
}

export default PaymentStatus;
