import { useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";

import OverviewTab from "./OverviewTab.jsx";
import CollectFeesTab from "./CollectFeesTab.jsx";
import TransactionsTab from "./TransactionsTab.jsx";
import FeeStructureTab from "./FeeStructureTab.jsx";
import ReceiptModal from "./ReceiptModal.jsx";

import { getFinanceOptions } from "../../api/financeCollections.js";

import "./Finance.scss";

const FINANCE_SECTIONS = [
  { id: "overview", label: "Overview" },
  { id: "collect-fees", label: "Collect Fees" },
  { id: "transactions", label: "Transactions" },
  { id: "fee-structure", label: "Fee Structure" },
];

function Finance() {
  // State management
  const location = useLocation();
  const navigate = useNavigate();
  const [options, setOptions] = useState(null);
  const [yearId, setYearId] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);
  const [receipt, setReceipt] = useState(null);

  // Effects
  useEffect(() => {
    let active = true;
    getFinanceOptions().then((data) => {
      if (!active) return;
      setOptions(data);
      setYearId((prev) => prev || data.year);
    });
    return () => {
      active = false;
    };
  }, []);

  // Data processing
  const currentYear = yearId || options?.year || "2026";
  const academicYears = options?.academic_years || [];
  const classes = options?.classes || [];
  const paymentModes = options?.payment_modes || [];
  const segment = location.pathname.replace(/^\/finance\/?/, "").split("/")[0];
  const activeTab = FINANCE_SECTIONS.some((item) => item.id === segment)
    ? segment
    : "overview";
  const activeLabel =
    FINANCE_SECTIONS.find((item) => item.id === activeTab)?.label || "Finance";

  // Event handlers
  const handleDataChanged = () => setRefreshTick((prev) => prev + 1);

  // UI rendering
  return (
    <div className="finance">
      <Outlet />
      <div
        className="finance-page"
        id="finance-page"
        role="region"
        aria-label={activeLabel}
      >
        {activeTab === "overview" && (
          <OverviewTab
            year={currentYear}
            academicYears={academicYears}
            onYearChange={setYearId}
            refreshTick={refreshTick}
            onCollectFees={() => navigate("/finance/collect-fees")}
            onViewTransactions={() => navigate("/finance/transactions")}
            onOpenReceipt={setReceipt}
          />
        )}

        {activeTab === "collect-fees" && (
          <CollectFeesTab
            year={currentYear}
            academicYears={academicYears}
            classes={classes}
            paymentModes={paymentModes}
            onYearChange={setYearId}
            onPaymentRecorded={handleDataChanged}
            onOpenReceipt={setReceipt}
          />
        )}

        {activeTab === "transactions" && (
          <TransactionsTab
            year={currentYear}
            academicYears={academicYears}
            classes={classes}
            paymentModes={paymentModes}
            onYearChange={setYearId}
            refreshTick={refreshTick}
            onOpenReceipt={setReceipt}
          />
        )}

        {activeTab === "fee-structure" && (
          <FeeStructureTab
            year={currentYear}
            academicYears={academicYears}
            classes={classes}
            onYearChange={setYearId}
            onSaved={handleDataChanged}
          />
        )}
      </div>

      {receipt && (
        <ReceiptModal receipt={receipt} onClose={() => setReceipt(null)} />
      )}
    </div>
  );
}

export default Finance;
