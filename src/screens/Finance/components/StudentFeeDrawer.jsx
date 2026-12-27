import { useState, useEffect, useRef } from "react";

import { loadFeeAccount } from "../../../api/studentFees.js";
import { downloadExcel, toExcelFileName } from "../../../utils/exportExcel.js";
import { money } from "../overviewData.js";

function StudentFeeDrawer({ year, detail, close }) {
  // State management
  const [data, setData] = useState(null);
  const [error, setError] = useState(false);
  const [retry, setRetry] = useState(0);
  const [failed, setFailed] = useState(false);
  const dialog = useRef(null);

  // Effects
  useEffect(() => {
    const panel = dialog.current;
    panel.showModal();
    return () => panel.close();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    loadFeeAccount(year.id, detail.row.id, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setData(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, [year, detail, retry]);

  useEffect(() => {
    if (data && detail.history)
      dialog.current
        .querySelector(".fee-history")
        ?.scrollIntoView({ block: "nearest" });
  }, [data, detail]);

  // Data processing
  const account = data?.account || detail.row;
  const fees = new Map();
  for (const item of data?.installments || [])
    fees.set(item.fee, (fees.get(item.fee) || 0) + item.expected);
  const summary = data
    ? [
        ["Total fees", account.expected + account.concession],
        ["Concession", account.concession],
        ["Net payable", account.expected],
        ["Paid", account.paid],
        ["Outstanding", account.balance],
      ]
    : [];
  const date = (value) =>
    new Date(
      value.length === 10 ? value + "T00:00:00" : value,
    ).toLocaleDateString("en-IN", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  // Event handlers
  const handleRetry = () => {
    setError(false);
    setRetry((value) => value + 1);
  };
  const handleDownload = async () => {
    setFailed(false);
    try {
      await downloadExcel(
        toExcelFileName(account.admission + "-" + year.label, "statement"),
        [
          "Student",
          account.student,
          account.admission,
          account.grade,
          account.section,
          year.label,
        ],
        [
          ["As of", data.as_of],
          ...summary,
          [],
          ["Fee type", "Net amount"],
          ...fees,
          [],
          ["Installment", "Due", "Net amount", "Paid", "Balance", "Status"],
          ...data.installments.map((i) => [
            i.fee,
            i.due,
            i.expected,
            i.paid,
            i.balance,
            i.status,
          ]),
          [],
          ["Payment date", "Method", "Amount"],
          ...data.payments.map((i) => [date(i.date), i.mode, i.amount]),
        ],
      );
    } catch {
      setFailed(true);
    }
  };

  // UI rendering
  return (
    <dialog
      ref={dialog}
      className="fee-drawer"
      aria-labelledby="account-heading"
      onCancel={close}
    >
      <header>
        <div>
          <h2 id="account-heading">{account.student}</h2>
          <p>
            {account.admission} · {account.grade} · {account.section} ·{" "}
            {year.label}
          </p>
        </div>
        <button className="fee-control" aria-label="Close" onClick={close}>
          <i className="bi bi-x-lg" />
        </button>
      </header>
      {!data ? (
        <div className="finance-message" role="status">
          {error ? (
            <>
              Unable to load account.{" "}
              <button onClick={handleRetry}>Retry</button>
            </>
          ) : (
            "Loading account…"
          )}
        </div>
      ) : (
        <>
          <div className="fee-details">
            <section>
              <h3>Fee summary</h3>
              {summary.map(([label, value]) => (
                <div key={label}>
                  {label}
                  <strong>{money(value)}</strong>
                </div>
              ))}
            </section>
            <section>
              <h3>Fee breakdown</h3>
              {[...fees].map(([label, value]) => (
                <div key={label}>
                  {label}
                  <strong>{money(value)}</strong>
                </div>
              ))}
            </section>
            <section>
              <h3>Installments</h3>
              {data.installments.length === 0 && <p>No installments.</p>}
              {data.installments.map((item) => (
                <div key={item.id}>
                  <span>
                    {item.fee}
                    <small>Due {date(item.due)}</small>
                  </span>
                  <span className="finance-status" data-status={item.status}>
                    {item.status}
                  </span>
                  <strong>
                    {money(item.expected)}
                    <small>{money(item.balance)} due</small>
                  </strong>
                </div>
              ))}
            </section>
            <section className="fee-history">
              <h3>Payment history</h3>
              {data.payments.length === 0 && <p>No payments received.</p>}
              {data.payments.map((item) => (
                <div key={item.id}>
                  {date(item.date)}
                  <span>{item.mode}</span>
                  <strong>{money(item.amount)}</strong>
                </div>
              ))}
            </section>
          </div>
          <footer>
            {failed && <p role="alert">Download failed. Try again.</p>}
            <button className="fee-control" onClick={handleDownload}>
              <i className="bi bi-download" />
              Download statement
            </button>
            <button
              className="fee-submit"
              disabled
              title="Available when Collections is connected"
            >
              Collect fee
            </button>
          </footer>
        </>
      )}
    </dialog>
  );
}
export default StudentFeeDrawer;
