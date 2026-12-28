import { useEffect, useRef } from "react";

import { money } from "./overviewData.js";

import "./ReceiptModal.scss";

function ReceiptModal({ receipt, onClose }) {
  // State management
  const dialogRef = useRef(null);

  // Effects
  useEffect(() => {
    const dialog = dialogRef.current;
    if (dialog && !dialog.open) dialog.showModal();
    return () => {
      if (dialog?.open) dialog.close();
    };
  }, []);

  // Data processing
  const formattedDate = receipt?.date
    ? new Date(
        receipt.date.length === 10 ? `${receipt.date}T00:00:00` : receipt.date,
      ).toLocaleDateString("en-IN", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })
    : "—";

  // UI rendering
  return !receipt ? null : (
    <dialog
      ref={dialogRef}
      className="fin-receipt-dialog"
      aria-labelledby="receipt-heading"
      onCancel={onClose}
    >
      <header className="fin-receipt-head">
        <div>
          <small>Fee payment receipt</small>
          <h2 id="receipt-heading">{receipt.receipt_no}</h2>
        </div>
        <button
          type="button"
          className="fin-receipt-close"
          aria-label="Close receipt"
          onClick={onClose}
        >
          <i className="bi bi-x-lg" aria-hidden="true" />
        </button>
      </header>

      <div className="fin-receipt-body">
        <div className="fin-receipt-amount">
          <span>Amount paid</span>
          <strong>{money(receipt.amount)}</strong>
          <small>
            Paid on {formattedDate} · {receipt.mode}
          </small>
        </div>

        <dl className="fin-receipt-facts">
          <div>
            <dt>Student</dt>
            <dd>{receipt.student}</dd>
          </div>
          <div>
            <dt>Admission no.</dt>
            <dd>{receipt.admission}</dd>
          </div>
          <div>
            <dt>Class &amp; section</dt>
            <dd>
              {receipt.grade} · {receipt.section}
            </dd>
          </div>
          <div>
            <dt>Payment mode</dt>
            <dd>{receipt.mode}</dd>
          </div>
          {receipt.reference && (
            <div>
              <dt>Reference</dt>
              <dd>{receipt.reference}</dd>
            </div>
          )}
          {receipt.note && (
            <div>
              <dt>Note</dt>
              <dd>{receipt.note}</dd>
            </div>
          )}
          {receipt.student_balance !== undefined && (
            <div>
              <dt>Remaining balance</dt>
              <dd>{money(receipt.student_balance)}</dd>
            </div>
          )}
        </dl>

        {Array.isArray(receipt.components) && receipt.components.length > 0 && (
          <div className="fin-receipt-components">
            <h3>Assigned fee structure</h3>
            <ul>
              {receipt.components.map((item) => (
                <li key={item.id || item.name}>
                  <span>{item.name}</span>
                  <b>{money(item.amount)}</b>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>

      <footer className="fin-receipt-foot">
        <button
          type="button"
          className="fin-receipt-btn"
          onClick={() => window.print()}
        >
          <i className="bi bi-printer" aria-hidden="true" />
          Print receipt
        </button>
        <button
          type="button"
          className="fin-receipt-btn is-primary"
          onClick={onClose}
        >
          Done
        </button>
      </footer>
    </dialog>
  );
}

export default ReceiptModal;
