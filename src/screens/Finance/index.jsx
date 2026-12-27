import { useEffect, useState } from "react";
import { Outlet, useLocation, useNavigate } from "react-router-dom";

import OverviewTab from "./OverviewTab.jsx";
import CollectFeesTab from "./CollectFeesTab.jsx";
import TransactionsTab from "./TransactionsTab.jsx";
import FeeStructureTab from "./FeeStructureTab.jsx";
import ReceiptModal from "./components/ReceiptModal.jsx";

import financeSections from "./financeSections.js";
import { getFinanceOptions } from "../../api/financeCollections.js";

import "./Finance.scss";

function Finance() {
  const location = useLocation();
  const navigate = useNavigate();

  const [options, setOptions] = useState(null);
  const [yearId, setYearId] = useState("");
  const [refreshTick, setRefreshTick] = useState(0);
  const [receipt, setReceipt] = useState(null);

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

  const currentYear = yearId || options?.year || "2026";
  const academicYears = options?.academic_years || [];
  const classes = options?.classes || [];
  const paymentModes = options?.payment_modes || [];

  const segment = location.pathname.replace(/^\/finance\/?/, "").split("/")[0];
  const activeTab = financeSections.some((item) => item.id === segment)
    ? segment
    : "overview";

  const handleDataChanged = () => setRefreshTick((prev) => prev + 1);

  return (
    <div className="finance">
      <Outlet />
      <div
        className="finance-page"
        id="finance-page"
        role="region"
        aria-label={
          financeSections.find((item) => item.id === activeTab)?.label ||
          "Finance"
        }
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
